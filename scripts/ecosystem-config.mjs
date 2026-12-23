#!/usr/bin/env node
// CLI da configuracao do ecossistema (agents-brain-community#561).
//
//   node scripts/ecosystem-config.mjs resolve [--out <arquivo>]
//       Gera config/ecosystem.config.resolved.json (fora do git) com os valores das
//       Secrets. E o arquivo que os agentes leem para resolver placeholders.
//   node scripts/ecosystem-config.mjs check
//       Lista as Secrets sem valor (so nomes) e sai com erro se faltar alguma.
//   node scripts/ecosystem-config.mjs fields
//       Tabela markdown campo -> Secret -> tipo (documentacao, sem valores).
//   node scripts/ecosystem-config.mjs workflow-env
//       Imprime o bloco env: do workflow de verificacao (uma linha por Secret).
//   node scripts/ecosystem-config.mjs env-example
//       Imprime o modelo KEY= de todas as Secrets (config/ecosystem.env.example).
//   node scripts/ecosystem-config.mjs push-secrets [--repo OWNER/REPO | --org ORG] [--dry-run]
//       Grava cada Secret (uma por campo) no GitHub a partir do ambiente/arquivo local.
//       Usa o gh autenticado; o valor vai por stdin e nunca aparece em log.
//   node scripts/ecosystem-config.mjs extract <config-antigo.json>
//       Migracao: le um ecosystem.config.json com valores reais e imprime o
//       arquivo KEY=VALUE equivalente (stdout; redirecione para config/ecosystem.env).
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import {
  ecosystemTemplate,
  resolveTemplate,
  secretFields,
  secretSource,
} from '../workers/automate/common/ecosystem-config.mjs';

const DEFAULT_OUT = new URL('../config/ecosystem.config.resolved.json', import.meta.url);

function argValue(args, name) {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
}

// Uma Secret por nome; o mesmo nome pode aparecer em mais de um campo.
export function uniqueSecrets(fields) {
  const seen = new Map();
  for (const field of fields) {
    if (!seen.has(field.secret)) seen.set(field.secret, { ...field, paths: [] });
    seen.get(field.secret).paths.push(field.path);
  }
  return [...seen.values()];
}

function getPath(object, path) {
  return path
    .replace(/\[(\d+)\]/g, '.$1')
    .split('.')
    .reduce((node, key) => (node === undefined || node === null ? undefined : node[key]), object);
}

// Caminhos que mudaram de nome na estrutura generica (#561).
const LEGACY_PATHS = {
  'infrastructure.tenancies.company.tenancy': 'infrastructure.targets.orchestrator.tenancy',
  'infrastructure.tenancies.owner.tenancy': 'infrastructure.ssh_gateway.tenancy',
};

export function extractEnv(template, legacy) {
  const lines = [];
  for (const secret of uniqueSecrets(secretFields(template))) {
    let value;
    for (const path of secret.paths) {
      value = getPath(legacy, LEGACY_PATHS[path] || path);
      if (value !== undefined && value !== null && !(typeof value === 'string' && value.startsWith('${'))) break;
      value = undefined;
    }
    if (value === undefined && secret.paths.some((path) => path.startsWith('infrastructure.tenancies.'))) {
      const tenancies = legacy?.infrastructure?.tenancies || {};
      const type = secret.paths[0].includes('.company.') ? 'PJ' : 'PF';
      const entry = Object.values(tenancies).find((item) => item && item.type === type);
      value = entry?.hosts;
    }
    const text = Array.isArray(value) ? value.join(',') : value === undefined || value === null ? '' : String(value);
    lines.push(`${secret.secret}=${text}`);
  }
  return `${lines.join('\n')}\n`;
}

function main(argv) {
  const [command, ...args] = argv;
  const template = ecosystemTemplate();
  const fields = secretFields(template);
  const secrets = uniqueSecrets(fields);
  const lookup = secretSource();

  switch (command) {
    case 'resolve': {
      const out = argValue(args, '--out') || DEFAULT_OUT;
      fs.writeFileSync(out, `${JSON.stringify(resolveTemplate(template, lookup), null, 2)}\n`, { mode: 0o600 });
      const missing = secrets.filter((secret) => !secret.optional && !lookup(secret.secret)).map((secret) => secret.secret);
      console.log(`resolved ${secrets.length - missing.length}/${secrets.length} secrets -> ${out instanceof URL ? out.pathname : out}`);
      if (missing.length) console.log(`missing: ${missing.join(', ')}`);
      return 0;
    }
    case 'check': {
      const missing = secrets.filter((secret) => !secret.optional && !lookup(secret.secret)).map((secret) => secret.secret);
      console.log(`secrets: ${secrets.length}, present: ${secrets.length - missing.length}, missing: ${missing.length}`);
      if (missing.length) {
        console.log(`missing: ${missing.join(', ')}`);
        return 1;
      }
      return 0;
    }
    case 'fields': {
      console.log('| Secret | Tipo | Campo(s) |');
      console.log('|--------|------|----------|');
      for (const secret of secrets) {
        console.log(`| \`${secret.secret}\` | ${secret.type}${secret.optional ? ' (opcional)' : ''} | ${secret.paths.map((path) => `\`${path}\``).join(', ')} |`);
      }
      return 0;
    }
    case 'workflow-env': {
      for (const secret of secrets) console.log(`          ${secret.secret}: \${{ secrets.${secret.secret} }}`);
      return 0;
    }
    case 'env-example': {
      console.log('# Modelo das Secrets da configuracao do ecossistema (agents-brain-community#561).');
      console.log('# Copie para config/ecosystem.env (fora do git) e preencha; listas separadas por virgula.');
      for (const secret of secrets) console.log(`${secret.secret}=`);
      return 0;
    }
    case 'push-secrets': {
      const org = argValue(args, '--org');
      const repo = argValue(args, '--repo');
      const dryRun = args.includes('--dry-run');
      if (!org && !repo) throw new Error('push-secrets: informe --repo OWNER/REPO ou --org ORG.');
      let failures = 0;
      for (const secret of secrets) {
        const value = lookup(secret.secret);
        if (!value) {
          console.log(`skip ${secret.secret} (sem valor)`);
          continue;
        }
        if (dryRun) {
          console.log(`would set ${secret.secret}`);
          continue;
        }
        const target = org ? ['--org', org, '--visibility', 'all'] : ['--repo', repo];
        const result = spawnSync('gh', ['secret', 'set', secret.secret, ...target], { input: value, encoding: 'utf8' });
        if (result.status === 0) {
          console.log(`set ${secret.secret}`);
        } else {
          failures += 1;
          console.log(`FAIL ${secret.secret}: ${(result.stderr || '').trim().split('\n')[0]}`);
        }
      }
      return failures ? 1 : 0;
    }
    case 'extract': {
      const file = args[0];
      if (!file) throw new Error('extract: informe o arquivo de configuracao antigo.');
      process.stdout.write(extractEnv(template, JSON.parse(fs.readFileSync(file, 'utf8'))));
      return 0;
    }
    default:
      console.log('uso: node scripts/ecosystem-config.mjs <resolve|check|fields|workflow-env|env-example|push-secrets|extract>');
      return command ? 1 : 0;
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
