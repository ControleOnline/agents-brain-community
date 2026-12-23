import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  parseEnvFile,
  resolveTemplate,
  secretFields,
  secretSource,
} from '../workers/automate/common/ecosystem-config.mjs';
import { extractEnv, uniqueSecrets } from '../scripts/ecosystem-config.mjs';

const raw = fs.readFileSync('config/ecosystem.config.json', 'utf8');
const template = JSON.parse(raw);

test('versioned config holds no company-specific value (#561)', () => {
  const text = raw.replace(/agents\/skills\/controleonline\//g, '');
  assert.doesNotMatch(text, /controle\s?online/i);
  assert.doesNotMatch(text, /\b\d{1,3}(\.\d{1,3}){3}\b/);
  assert.doesNotMatch(text, /\/home\/|https?:\/\/|@[a-z0-9-]+\.[a-z]/i);
  assert.doesNotMatch(text, /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i);
  assert.ok(!fs.existsSync('config/ecosystem.config.example.json'), 'the structure itself is the example');
});

test('one Secret per field, declared in the structure and in the env example', () => {
  const secrets = uniqueSecrets(secretFields(template));
  assert.ok(secrets.length >= 80);
  const example = parseEnvFile(fs.readFileSync('config/ecosystem.env.example', 'utf8'));
  assert.deepEqual(Object.keys(example).sort(), secrets.map((s) => s.secret).sort());
  assert.ok(Object.values(example).every((value) => value === ''), 'env example carries no values');
  assert.equal(template.owner.value, '${OWNER}');
  assert.equal(template.runners.defaults.DEVELOPER_WORKING_LIMIT, '5', 'generic limits stay literal');
  const ignored = fs.readFileSync('.gitignore', 'utf8');
  assert.match(ignored, /^config\/ecosystem\.env$/m);
  assert.match(ignored, /^config\/ecosystem\.config\.resolved\.json$/m);
});

test('loader resolves strings, lists, numbers and optional fields from the env', () => {
  const lookup = secretSource({ A: 'x', L: 'a, b,,c', N: '42' });
  const resolved = resolveTemplate({ a: '${A}', l: '${L:list}', n: '${N:number}', o: '${O:list?}', m: '${M}', k: 'keep' }, lookup);
  assert.deepEqual(resolved, { a: 'x', l: ['a', 'b', 'c'], n: 42, o: [], m: '', k: 'keep' });
});

test('loader order: process env, then local env file', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'eco-'));
  const file = path.join(dir, 'ecosystem.env');
  fs.writeFileSync(file, '# comment\nA=file\nB=file\nC="quoted"\n');
  const lookup = secretSource({ A: 'env', ECOSYSTEM_ENV_FILE: file });
  assert.equal(lookup('A'), 'env');
  assert.equal(lookup('B'), 'file');
  assert.equal(lookup('C'), 'quoted');
  assert.equal(lookup('D'), '');
});

test('extract maps a legacy valued config to one KEY=VALUE per Secret', () => {
  const legacy = {
    owner: { value: 'Org' },
    github: { product_repositories: { value: ['Org/a', 'Org/b'] } },
    infrastructure: { ssh_gateway: { tenancy: 'person' }, targets: { orchestrator: { tenancy: 'org' } }, tenancies: { x: { type: 'PJ', hosts: ['h1'] }, y: { type: 'PF', hosts: ['h2'] } } },
  };
  const env = parseEnvFile(extractEnv(template, legacy));
  assert.equal(env.OWNER, 'Org');
  assert.equal(env.PRODUCT_REPOSITORIES, 'Org/a,Org/b');
  assert.equal(env.INFRA_COMPANY_TENANCY, 'org');
  assert.equal(env.INFRA_OWNER_TENANCY, 'person');
  assert.equal(env.INFRA_COMPANY_TENANCY_HOSTS, 'h1');
  assert.equal(env.INFRA_OWNER_TENANCY_HOSTS, 'h2');
});

test('workflows calling the owner loader export the Secrets they need', () => {
  for (const file of ['integration-source-gate', 'reset-aggregate-branches', 'apply-github-governance', 'github-operations']) {
    const yml = fs.readFileSync(`.github/workflows/${file}.yml`, 'utf8');
    assert.match(yml, /OWNER: \$\{\{ secrets\.OWNER \}\}/, file);
  }
  const check = fs.readFileSync('.github/workflows/ecosystem-config-check.yml', 'utf8');
  assert.match(check, /scripts\/ecosystem-config\.mjs check/);
  // GitHub refuses runs that expand toJSON(secrets); each Secret is exported by name.
  assert.doesNotMatch(check, /toJSON\(secrets\)/);
  for (const { secret } of uniqueSecrets(secretFields(template))) {
    assert.ok(check.includes(`${secret}: \${{ secrets.${secret} }}`), `ecosystem-config-check.yml exports ${secret}`);
  }
});
