import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

import { planTransition } from '../scripts/agent-handoff.mjs';
import { databaseFilesOfDiff, missingDatabaseGate } from '../workers/automate/flow/database-review.mjs';
import { collapsePipelineStages, resolvePipelineStage, transitionLabels } from '../workers/automate/flow/label-routing.mjs';
import { COMPLETE_DELIVERY_TAGS, classifyDelivery } from '../workers/automate/project/complete-delivery.mjs';
import { parseArgs } from '../workers/automate/scripts/rc-release.mjs';

const read = (path) => fs.readFileSync(path, 'utf8');
const file = (path, ...lines) => `diff --git a/${path} b/${path}\nindex 1..2 100644\n--- a/${path}\n+++ b/${path}\n@@ -1,3 +1,3 @@\n${lines.join('\n')}\n`;

test('the RC reads database changes from the commits, without trusting the label (#717)', () => {
  const diff = [
    file('migrations/Version1.php', '+class Version1 {}'),
    file('src/Entity/Invoice.php', "+    #[ORM\\Column(type: 'string')]"),
    file('src/Entity/Device.php', "-    #[Column(name: 'alias', length: 50)]"),
    file('src/Entity/Multi.php', ' #[ORM\\Index(', "     name: 'a',", "+    columns: ['people_id']", ' )]'),
    file('src/Command/Install.php', "+$db->executeStatement('ALTER TABLE a ADD b INT');"),
    file('scripts/fix.sql', '+create index a on b (c);'),
  ].join('');
  assert.equal(databaseFilesOfDiff(diff).length, 6);

  const other = [
    file('src/Entity/Invoice.php', " #[ORM\\Column(type: 'string')]", "+#[Groups(['a'])]"),
    file('src/Service/A.php', '+// this used to create table rows', "+$db->executeStatement('UPDATE a SET b = 1');"),
    file('tests/Database/RuleTest.php', '+CREATE TABLE a (id INT)'),
    file('docs/patches/migrations/Version1.php', '+x'),
    file('README.md', '+ALTER TABLE'),
  ].join('');
  assert.deepEqual(databaseFilesOfDiff(other), []);
});

test('a database change needs the acceptance; a task without one does not (#717)', () => {
  const files = ['migrations/Version1.php'];
  assert.equal(missingDatabaseGate([], files), 'agent:dba:accepted');
  assert.equal(missingDatabaseGate(['agent:dba:accepted'], files), null);
  assert.equal(missingDatabaseGate(['agent:dba:accepted', 'agent:dba'], files), 'agent:dba:accepted');
  assert.equal(missingDatabaseGate(['agent:dba:rejected'], []), 'agent:dba:accepted');
  assert.equal(missingDatabaseGate([], []), null);
  assert.equal(parseArgs(['freeze', '--dir', '.', '--repo', 'o/r', '--tasks', '1', '--issue-repo', 'o/app']).issueRepo, 'o/app');
  const rc = read('workers/automate/scripts/rc-release.mjs');
  assert.match(rc, /missingDatabaseGate\(labels, files\)[\s\S]*throw new Error[\s\S]*if \(!opts\.apply\) return plan/);
  assert.match(read('workers/automate/scripts/cto-staging-promotion.mjs'), /databaseReviewPending\(issueLabels\(issue\)\)\) continue/);
});

test('the DBA sits between the Developer and QA only when there is a database change (#717)', () => {
  assert.deepEqual(transitionLabels(['agent:developer'], 'developer', 'delivered'), ['agent:qa']);
  assert.deepEqual(transitionLabels(['agent:developer', 'agent:dba'], 'developer', 'delivered'), ['agent:dba']);
  assert.deepEqual(transitionLabels(['agent:developer', 'agent:dba:rejected'], 'developer', 'delivered'), ['agent:dba']);
  assert.deepEqual(transitionLabels(['agent:developer', 'agent:dba:accepted', 'agent:qa:rejected'], 'developer', 'delivered'), ['agent:dba:accepted', 'agent:qa']);
  assert.deepEqual(transitionLabels(['agent:dba', 'agent:dba:rejected'], 'dba', 'accepted'), ['agent:dba:accepted', 'agent:qa']);
  assert.deepEqual(transitionLabels(['agent:dba'], 'dba', 'rejected'), ['agent:dba:rejected', 'agent:developer']);

  assert.equal(resolvePipelineStage(['agent:qa', 'agent:dba']), 'agent:dba');
  assert.equal(resolvePipelineStage(['agent:devops', 'agent:dba:rejected', 'agent:security:accepted']), 'agent:dba');
  assert.equal(resolvePipelineStage(['agent:developer', 'agent:dba']), 'agent:developer');
  assert.equal(collapsePipelineStages(['agent:developer', 'agent:dba']), null);
  assert.deepEqual(collapsePipelineStages(['agent:qa', 'agent:dba']), ['agent:dba']);
});

test('hand-off script and delivery audit know the DBA (#717)', () => {
  const plan = (agent, result, currentLabels) => planTransition({ action: 'hand-off', agent, result, currentColumn: 'Working', currentLabels });
  assert.equal(plan('developer', 'done', ['agent:developer', 'agent:dba']).nextAgent, 'dba');
  assert.equal(plan('developer', 'done', ['agent:developer']).nextAgent, 'qa');
  assert.equal(plan('dba', 'approved', ['agent:dba']).nextAgent, 'qa');
  assert.equal(plan('dba', 'rejected', ['agent:dba']).nextAgent, 'developer');
  const on = planTransition({ action: 'hand-on', agent: 'developer', currentColumn: 'Ready', currentLabels: ['agent:dba', 'agent:qa'] });
  assert.deepEqual(on.labelsRemove, ['agent:qa']);
  const gates = ['agent:devops', 'agent:developer:done', 'agent:qa:accepted', 'agent:security:accepted', 'agent:design-ux:design-nao-aplicavel'];
  assert.equal(plan('devops', 'done', gates).ok, true);
  assert.match(plan('devops', 'done', [...gates, 'agent:dba:rejected']).errors.join(), /agent:dba:accepted/);

  assert.deepEqual(classifyDelivery([...COMPLETE_DELIVERY_TAGS, 'agent:dba']).missing, ['agent:dba:accepted']);
  assert.equal(classifyDelivery([...COMPLETE_DELIVERY_TAGS, 'agent:dba:accepted']).complete, true);
});

test('role and skill keep the owner rules: reuse first, critical, fixes the branch, never production (#717)', () => {
  const role = read('agents/roles/dba/agent.md');
  const skill = read('agents/skills/controleonline/by-role-dba-README/SKILL.md');
  const order = ['Tabela e contexto que já existem', 'Novo contexto, tipo ou categoria', '`extra_data`', 'Coluna nova', 'Tabela nova'];
  const section = skill.split('## Ordem de decisão')[1].split('\n## ')[0];
  const at = order.map((step) => section.indexOf(step));
  assert.ok(at.every((i) => i >= 0) && at.every((i, n) => n === 0 || i > at[n - 1]), String(at));
  for (const table of ['people_link', 'people_category', 'category', 'status', 'extra_data', 'config', 'files', 'device_configs', 'orders', 'tasks', 'invoice', 'wallet', 'document_type', 'integration', 'log']) {
    assert.ok(skill.includes(`\`${table}\``), table);
  }
  assert.match(skill, /Medida de saúde é da\s+pessoa/);
  assert.match(skill, /\*\*Corrija você mesmo\*\*/);
  for (const text of [role, skill]) {
    assert.match(text, /nunca execut[ea] migration em produção/i);
    assert.match(text, /banco `controleonline` da Locaweb nunca/);
  }
  const routing = read('agents/skills/controleonline/shared-github-label-routing/SKILL.md');
  assert.match(routing, /\| `agent:dba` \|/);
  assert.match(routing, /Tarefa sem banco não passa por ele/);
  assert.match(read('agents/roles/developer/agent.md'), /troque `agent:developer` por `agent:dba`/);
});
