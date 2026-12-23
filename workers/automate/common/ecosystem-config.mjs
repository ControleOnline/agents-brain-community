// Leitura da configuracao do ecossistema (agents-brain-community#561).
// config/ecosystem.config.json e so a estrutura: cada campo especifico da empresa
// cita a sua Secret como "${NAME}" ("${NAME:list}" = lista separada por virgula,
// "${NAME:number}" = numero; sufixo "?" = opcional, ex.: "${NAME:list?}"). Os valores vem do ambiente, nesta ordem:
//   1. process.env[NAME] (Secret exportada no job ou variavel do host);
//   2. ECOSYSTEM_SECRETS_JSON (objeto JSON, ex.: ${{ toJSON(secrets) }} no CI);
//   3. arquivo local KEY=VALUE fora do git (ECOSYSTEM_ENV_FILE ou config/ecosystem.env).
// Sem valor, o campo resolve vazio ("" / [] / null) e os chamadores falham fechado.
import fs from 'node:fs';

const CONFIG_URL = new URL('../../../config/ecosystem.config.json', import.meta.url);
const DEFAULT_ENV_FILE_URL = new URL('../../../config/ecosystem.env', import.meta.url);
const PLACEHOLDER = /^\$\{([A-Z][A-Z0-9_]*)(?::(list|number))?(\?)?\}$/;

let cached;

export function parseEnvFile(text) {
  const values = {};
  for (const raw of String(text || '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq < 1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (value.length >= 2 && value[0] === value[value.length - 1] && (value[0] === '"' || value[0] === "'")) {
      value = value.slice(1, -1);
    }
    values[key] = value;
  }
  return values;
}

function readEnvFile(env) {
  const file = env.ECOSYSTEM_ENV_FILE ? env.ECOSYSTEM_ENV_FILE : DEFAULT_ENV_FILE_URL;
  try {
    return parseEnvFile(fs.readFileSync(file, 'utf8'));
  } catch {
    return {};
  }
}

function readSecretsJson(env) {
  if (!env.ECOSYSTEM_SECRETS_JSON) return {};
  try {
    const parsed = JSON.parse(env.ECOSYSTEM_SECRETS_JSON);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

// Fonte unica de valores: env do processo > JSON de Secrets > arquivo local.
export function secretSource(env = process.env) {
  const file = readEnvFile(env);
  const json = readSecretsJson(env);
  return (name) => {
    for (const source of [env, json, file]) {
      const value = source[name];
      if (value !== undefined && value !== null && String(value) !== '') return String(value);
    }
    return '';
  };
}

function coerce(value, type) {
  if (type === 'list') {
    return value ? value.split(',').map((item) => item.trim()).filter(Boolean) : [];
  }
  if (type === 'number') {
    if (!value) return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  }
  return value;
}

// Percorre a estrutura e troca cada "${NAME}" pelo valor da Secret.
export function resolveTemplate(node, lookup) {
  if (Array.isArray(node)) return node.map((item) => resolveTemplate(item, lookup));
  if (node && typeof node === 'object') {
    return Object.fromEntries(Object.entries(node).map(([key, value]) => [key, resolveTemplate(value, lookup)]));
  }
  if (typeof node === 'string') {
    const match = PLACEHOLDER.exec(node);
    if (match) return coerce(lookup(match[1]), match[2]);
  }
  return node;
}

// Lista campo -> Secret declarada na estrutura (para docs, check e sync).
export function secretFields(node, path = '') {
  const fields = [];
  if (Array.isArray(node)) {
    node.forEach((item, index) => fields.push(...secretFields(item, `${path}[${index}]`)));
  } else if (node && typeof node === 'object') {
    for (const [key, value] of Object.entries(node)) {
      fields.push(...secretFields(value, path ? `${path}.${key}` : key));
    }
  } else if (typeof node === 'string') {
    const match = PLACEHOLDER.exec(node);
    if (match) fields.push({ path, secret: match[1], type: match[2] || 'string', optional: Boolean(match[3]) });
  }
  return fields;
}

export function ecosystemTemplate() {
  return JSON.parse(fs.readFileSync(CONFIG_URL, 'utf8'));
}

export function ecosystemConfig() {
  if (cached === undefined) {
    try {
      cached = resolveTemplate(ecosystemTemplate(), secretSource());
    } catch {
      cached = {};
    }
  }
  return cached;
}

// Testes e scripts que mudam o ambiente em tempo de execucao.
export function resetEcosystemConfigCache() {
  cached = undefined;
}

function required(value, key) {
  const text = String(value || '').trim();
  if (!text) throw new Error(`config/ecosystem.config.json: ${key} ausente (defina a Secret correspondente; ver config/README.md).`);
  return text;
}

// Org canonica (owner.value). Overrides por env continuam nos chamadores.
export function defaultOwner() {
  return required(ecosystemConfig()?.owner?.value, 'owner.value');
}

// Repositorio central de agents/skills (github.core_repository.value), sempre OWNER/repo.
export function defaultCoreRepository() {
  const value = required(ecosystemConfig()?.github?.core_repository?.value, 'github.core_repository.value');
  return value.includes('/') ? value : `${defaultOwner()}/${value}`;
}

// Regex que casa "<owner>/<repo>" para a org canonica.
export function ownerRepositoryPattern() {
  return new RegExp(`^${escapeRegExp(defaultOwner())}\\/[A-Za-z0-9_.-]+$`);
}

export function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function userAgent(name) {
  return `agents-brain-community-${name}`;
}
