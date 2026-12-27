import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const baseline = readFileSync(
  new URL('../agents/skills/controleonline/shared-operations-agent-execution-baseline/SKILL.md', import.meta.url),
  'utf8',
);

test('every agent creates DNS in company zones; customer zones only with an explicit order (#655)', () => {
  assert.match(baseline, /## DNS no Cloudflare \(todos os agents\)/);
  assert.match(baseline, /cria qualquer registro DNS nas zonas da propria empresa/);
  assert.match(baseline, /sem abrir task para o SysAdmin/);
  assert.match(baseline, /Zonas de clientes.*so com ordem expressa do dono/s);
  assert.match(baseline, /restrito por IP/);
  assert.match(baseline, /Arquitetura definida na task.*prevalece/s);
  assert.match(baseline, /nao e\s+impedimento enquanto o cofre e os servidores nao foram consultados/);
});
