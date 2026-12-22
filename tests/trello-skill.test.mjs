import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const SKILL = 'agents/skills/controleonline/shared-operations-trello/SKILL.md';

test('trello skill covers read and write operations with curl examples (#293)', () => {
  const s = fs.readFileSync(SKILL, 'utf8');
  for (const op of ['/members/me/boards', '/boards/$TRELLO_BOARD_ID/lists', '/lists/$LIST_ID/cards', 'checklists',
    'filter=commentCard', '/boards/$TRELLO_BOARD_ID/members', '/boards/$TRELLO_BOARD_ID/labels', '-X POST -H "$AUTH" "$TRELLO/cards"',
    '--data-urlencode "idList=$TARGET_LIST_ID"', '/actions/comments', '/checkItem/', '/idLabels']) {
    assert.ok(s.includes(op), `missing ${op}`);
  }
});

test('trello credentials only come from the environment, sent in a header', () => {
  const s = fs.readFileSync(SKILL, 'utf8');
  assert.match(s, /TRELLO_API_KEY.*TRELLO_TOKEN.*somente do ambiente/s);
  assert.doesNotMatch(s, /[?&](key|token)=/);
  assert.match(s, /Authorization: OAuth/);
});

test('trello skill keeps intake with the plugin and is referenced by the marketing roles', () => {
  const s = fs.readFileSync(SKILL, 'utf8');
  assert.match(s, /Nenhum agent busca cards para trabalhar/);
  assert.match(s, /só atualiza o card da task que recebeu/);
  for (const role of ['cmo', 'marketing-manager', 'marketing-analyst', 'marketing-assistant']) {
    assert.match(fs.readFileSync(`agents/roles/${role}/agent.md`, 'utf8'), /shared-operations-trello\/SKILL\.md/);
  }
});
