import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// Regra única (issue #317):
// - Developer move apenas Ready -> Working da task que capturou (agents/roles/developer/agent.md).
// - Developer entrega abrindo e mergeando a PR task-{id} -> dev (shared-github-github-flow/SKILL.md).
const ROOTS = ['AGENTS.md', 'agents', 'workers', 'config'];
// Dispatcher legado aposentado em #321 (removido em dev, chega ao master na RC);
// não é fonte de regra e é excluído aqui para não conflitar com essa remoção.
const EXCLUDED = new Set(['workers/automate/scripts/developer-project-dispatch.mjs']);
const FORBIDDEN = [
  /sem abrir PR/i,
  /\(merge, sem PR\)/i,
  /n[ãa]o abra PR\*\*/i,
  /PR proibida/i,
  /proibicao de PR para `Developer`/i,
  /entrega em \*\*`dev`\*\*,? (por \*\*merge\*\* )?\(?sem PR/i,
  /CTO [ée] o [úu]nico respons[áa]vel por mover o board/i,
  /o CTO captura Ready/i,
  /Ready n[ãa]o [ée] capturado pelo Developer/i,
  /Board mutations belong exclusively to the CTO/i,
];

function* walk(entry) {
  const stat = fs.statSync(entry);
  if (stat.isDirectory()) {
    for (const name of fs.readdirSync(entry)) {
      if (name === 'node_modules' || name.startsWith('.')) continue;
      yield* walk(path.join(entry, name));
    }
  } else if (/\.(md|mjs|js|json|ya?ml)$/.test(entry) && !EXCLUDED.has(entry)) {
    yield entry;
  }
}

test('Working and PR rules have a single non-contradictory source', () => {
  const hits = [];
  for (const root of ROOTS) {
    if (!fs.existsSync(root)) continue;
    for (const file of walk(root)) {
      const text = fs.readFileSync(file, 'utf8');
      for (const re of FORBIDDEN) if (re.test(text)) hits.push(`${file}: ${re}`);
    }
  }
  assert.deepEqual(hits, []);
});

test('canonical sources state the rule', () => {
  const dev = fs.readFileSync('agents/roles/developer/agent.md', 'utf8');
  const flow = fs.readFileSync('agents/skills/controleonline/shared-github-github-flow/SKILL.md', 'utf8');
  assert.match(dev, /abre a PR branch da task → branch de integracao e a mergeia/);
  assert.match(dev, /plugin leva o card para `Working`; o Developer não move colunas/);
  assert.doesNotMatch(dev, /pega a task recebida em `Ready`/);
  assert.doesNotMatch(flow, /da task capturada/);
  assert.match(flow, /PR da branch da task → branch de integração/);
  assert.match(flow, /Abrir e mergear PR branch da task → branch de integracao \| \*\*sim\*\*/);
});
