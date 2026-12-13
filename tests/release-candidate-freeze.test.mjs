import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const flow = fs.readFileSync('agents/skills/controleonline/shared-github-github-flow/SKILL.md', 'utf8');
const publication = fs.readFileSync('agents/skills/controleonline/shared-github-master-publication/SKILL.md', 'utf8');
const rc = fs.readFileSync('agents/skills/controleonline/shared-github-release-candidate/SKILL.md', 'utf8');
const staging = fs.readFileSync('workers/automate/staging-merge.md', 'utf8');

test('release flow uses frozen RC with at most five tasks', () => {
  assert.match(rc, /1 a 5/);
  assert.match(rc, /frozen: true/);
  assert.match(rc, /branch de RC[\s\S]*X\.Y\.Z-rc\.N/i);
  assert.match(publication, /mesma RC/i);
  assert.match(publication, /Nunca use a branch de homologação como origem/i);
});

test('integration remains task-only while homologation and production are RC-only', () => {
  assert.match(flow, /Branch de integração: origem obrigatória na branch da task/i);
  assert.match(flow, /Branch de homologação: recebe RC congelada/i);
  assert.match(flow, /Branch de produção: sua árvore de dependências deve apontar somente para as branches de produção/i);
  assert.match(flow, /branch de homologação.*branch de homologação nos submódulos/i);
  assert.match(staging, /branch de homologação.*composição congelada/is);
});

test('mutating a frozen RC requires a new candidate', () => {
  assert.match(rc, /rc\.N\+1/);
  assert.match(staging, /rc\.N\+1/);
  assert.match(publication, /rc\.N\+1/);
});
