import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const read = (path) => fs.readFileSync(path, 'utf8').replace(/\s+/g, ' ');

test('the system works on its own: no external scripts (developer, devops, QA)', () => {
  for (const path of [
    'agents/skills/controleonline/by-role-developer-README/SKILL.md',
    'agents/skills/controleonline/by-role-devops-README/SKILL.md',
    'agents/roles/devops/agent.md',
  ]) {
    const text = read(path);
    assert.match(text, /sem scripts externos/, path);
    assert.match(text, /bin\/console/, path);
    assert.match(text, /--dry-run/, path);
    assert.match(text, /idempotente/, path);
    assert.match(text, /mysqldump/, path);
  }
  assert.match(read('agents/skills/controleonline/shared-quality-review-checklists/SKILL.md'), /Se depender de script externo, reprovar/);
});
