// Leitura dos valores canonicos de config/ecosystem.config.json.
// Nomes concretos (org, repositorios) ficam so no config; o codigo le daqui.
import fs from 'node:fs';

const CONFIG_URL = new URL('../../../config/ecosystem.config.json', import.meta.url);

let cached;

export function ecosystemConfig() {
  if (cached === undefined) {
    try {
      cached = JSON.parse(fs.readFileSync(CONFIG_URL, 'utf8'));
    } catch {
      cached = {};
    }
  }
  return cached;
}

function required(value, key) {
  const text = String(value || '').trim();
  if (!text) throw new Error(`config/ecosystem.config.json: ${key} ausente.`);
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
