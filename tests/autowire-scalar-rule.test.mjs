import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const read = (path) => fs.readFileSync(path, 'utf8').replace(/\s+/g, ' ');

test('developer: new src/ classes in autowired packages have no required scalar constructor argument', () => {
  const text = read('agents/skills/controleonline/by-role-developer-README/SKILL.md');
  assert.match(text, /nao pode ter argumento escalar obrigatorio/);
  assert.match(text, /Excecoes nao tem construtor proprio/);
  assert.match(text, /fabrica estatica/);
});
