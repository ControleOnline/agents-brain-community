import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COMPLETE_DELIVERY_TAGS, classifyDelivery, completeDeliverySearchQuery } from '../workers/automate/project/complete-delivery.mjs';
import { auditIssues, parseArgs, renderMarkdown } from '../workers/automate/scripts/complete-delivery-audit.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('official list has exactly six distinct tags (#318)', () => {
  assert.equal(COMPLETE_DELIVERY_TAGS.length, 6);
  assert.equal(new Set(COMPLETE_DELIVERY_TAGS).size, 6);
  assert.ok(COMPLETE_DELIVERY_TAGS.includes('agent:devops:done'));
  assert.ok(COMPLETE_DELIVERY_TAGS.includes('agent:developer:done'));
});

test('classification is unambiguous: all six or incomplete with missing list', () => {
  assert.deepEqual(classifyDelivery([...COMPLETE_DELIVERY_TAGS, 'bug']), { complete: true, missing: [] });
  const partial = classifyDelivery(COMPLETE_DELIVERY_TAGS.filter((tag) => tag !== 'agent:devops:done').map((name) => ({ name })));
  assert.deepEqual(partial, { complete: false, missing: ['agent:devops:done'] });
  // legacy split labels do not stand in for the unified Design/UX acceptance
  const legacy = classifyDelivery([...COMPLETE_DELIVERY_TAGS.filter((tag) => tag !== 'agent:design-ux:accepted'), 'agent:design:accepted', 'agent:ux:accepted']);
  assert.equal(legacy.complete, false);
  assert.deepEqual(classifyDelivery([]).missing, [...COMPLETE_DELIVERY_TAGS]);
});

test('audit splits open issues into complete and incomplete', () => {
  const rows = auditIssues('ControleOnline/x', [
    { number: 1, title: 'done', labels: COMPLETE_DELIVERY_TAGS.map((name) => ({ name })) },
    { number: 2, title: 'published, open', labels: [{ name: 'agent:qa:accepted' }, { name: 'agent:security:accepted' }] },
  ]);
  assert.deepEqual(rows.map((row) => row.complete), [true, false]);
  const markdown = renderMarkdown(rows);
  assert.match(markdown, /Completas \(1\)[\s\S]*#1 done/);
  assert.match(markdown, /Incompletas \(1\)[\s\S]*#2 published, open — faltam: agent:design-ux:prototype-accepted/);
  assert.deepEqual(parseArgs(['--repo', 'a/b', '--format', 'json']).repos, ['a/b']);
  assert.throws(() => parseArgs([]));
});

test('search query requires every one of the six labels', () => {
  const query = completeDeliverySearchQuery();
  for (const tag of COMPLETE_DELIVERY_TAGS) assert.ok(query.includes(`label:"${tag}"`), tag);
});

test('repo docs carry the same six tags in the same order', () => {
  const routing = read('agents/skills/controleonline/shared-github-label-routing/SKILL.md');
  const section = routing.split('## Entrega completa — seis tags')[1].split('\n## ')[0];
  const listed = [...section.matchAll(/^\d\. `([^`]+)`/gm)].map((match) => match[1]);
  assert.deepEqual(listed, [...COMPLETE_DELIVERY_TAGS]);
  assert.ok(section.includes(completeDeliverySearchQuery()));

  const agents = read('AGENTS.md');
  assert.match(agents, new RegExp(COMPLETE_DELIVERY_TAGS.map((tag) => `\`${tag}\``).join('[\\s+]*')));
  assert.match(read('agents/roles/devops/agent.md'), /`agent:devops:done` é a conclusão do DevOps/);
  assert.match(read('agents/roles/developer/agent.md'), /adicionar `agent:qa` \+ `agent:developer:done`/);
  assert.match(read('agents/roles/cto/agent.md'), /voce confere a lista no\s+fechamento/);
});
