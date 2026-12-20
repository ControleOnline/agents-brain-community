import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

const read = (path) => fs.readFileSync(new URL(path, import.meta.url), 'utf8');

test('QA decides in the orchestrator, reads test results from CI and never runs tests on the server (#432)', () => {
  const policy = [
    read('../AGENTS.md'),
    read('../agents/roles/qa/agent.md'),
    read('../workers/automation/qa/base.md'),
    read('../workers/automate/quality-assurance.md'),
    read('../agents/skills/controleonline/by-role-qa-README/SKILL.md'),
  ].join('\n');

  assert.match(policy, /não aprovam, reprovam, bloqueiam/i);
  assert.match(policy, /Nao rode testes,\s+build, typecheck nem lint/);
  assert.match(policy, /resultado d(os|e) testes/i);
  // Regression guard: QA texts must not tell agents to run tests on the orchestrator.
  assert.doesNotMatch(policy, /execute-os|executando os testes|executa os testes adequados localmente|execucao local registrada|validar no workspace do orquestrador/i);
  assert.equal(fs.existsSync(new URL('../workers/automate/workflows/qa-project-review.yml', import.meta.url)), false);
});

test('legacy GitHub QA reviewer is disabled', () => {
  const script = new URL('../workers/automate/scripts/qa-project-review.mjs', import.meta.url);
  const result = spawnSync(process.execPath, [script.pathname], { encoding: 'utf8' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /legacy GitHub QA reviewer is disabled/i);
  assert.match(result.stderr, /QA approval must be performed locally by the orchestrator QA agent/);
});

test('GitHub Manager workflow cannot infer QA approval or promote In Review', () => {
  const script = read('../workers/automate/scripts/github-operations.mjs');
  const workflow = read('../.github/workflows/github-operations.yml');
  assert.doesNotMatch(script, /detectQaApproval|promote-approved-work-item|GITHUB_MANAGER_QA/);
  assert.doesNotMatch(script, /timelineItems\s*\(|comments\s*\(|reviews\s*\(/);
  assert.doesNotMatch(workflow, /GITHUB_MANAGER_QA|agent:qa:accepted|agent:qa:rejected/);
});
