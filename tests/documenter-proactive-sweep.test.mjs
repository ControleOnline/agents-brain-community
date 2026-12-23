import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const read = (path) => fs.readFileSync(path, 'utf8').replace(/\s+/g, ' ');
const skill = read('agents/skills/controleonline/by-role-marketing-assistant-README/SKILL.md');
const role = read('agents/roles/marketing-assistant/agent.md');
const config = JSON.parse(fs.readFileSync('config/ecosystem.config.json', 'utf8'));

test('documenter sweeps production by itself and keeps the help wiki updated (#461)', () => {
  assert.match(skill, /Wiki sempre atualizada: varredura proativa/);
  for (const term of [/releases e tags/, /PRs mergeados e issues fechadas/, /diffs de codigo/, /telas em producao/, /a propria wiki de ajuda/, /Como funciona por dentro/, /em desenvolvimento/, /investigue voce mesmo/]) {
    assert.match(skill, term);
  }
  assert.match(role, /Varredura proativa/);
  assert.match(skill, /sanitize antes de capturar/);
});

test('sweep rule stays only with the documenter, without addresses or client paths (#461)', () => {
  for (const path of ['agents/roles/developer/agent.md', 'agents/roles/cto/agent.md', 'agents/skills/controleonline/by-role-developer-README/SKILL.md', 'agents/skills/controleonline/by-role-cto-README/SKILL.md']) {
    assert.doesNotMatch(read(path), /varredura proativa|pagina da wiki no PR/i, path);
  }
  for (const text of [skill, role]) {
    assert.doesNotMatch(text, /https?:\/\/(?!github\.com\/<OWNER>)|\b\d{1,3}(\.\d{1,3}){3}\b|\.com\.br|\/home\//);
  }
  const extra = config.documentation.extra_context_sources;
  assert.equal(extra.placeholder, '<DOC_EXTRA_CONTEXT>');
  assert.equal(extra.value, '${DOC_EXTRA_CONTEXT:list?}');
});
