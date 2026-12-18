/**
 * Lista oficial das seis tags de entrega completa (agents-brain-community#318).
 *
 * Uma issue so esta completa quando carrega TODAS as seis labels abaixo.
 * Fonte unica: a secao "Entrega completa — seis tags" de
 * agents/skills/controleonline/shared-github-label-routing/SKILL.md repete
 * esta mesma lista, na mesma ordem (travado por tests/complete-delivery-tags.test.mjs).
 */
export const COMPLETE_DELIVERY_TAGS = Object.freeze([
  'agent:design-ux:prototype-accepted',
  'agent:developer:done',
  'agent:qa:accepted',
  'agent:security:accepted',
  'agent:devops:done',
  'agent:design-ux:accepted',
]);

function labelName(label) {
  return typeof label === 'string' ? label : label?.name;
}

/** Classifica uma issue pelas seis tags. Sem equivalencias: a label exata e exigida. */
export function classifyDelivery(labels = []) {
  const present = new Set(labels.map(labelName).filter(Boolean));
  const missing = COMPLETE_DELIVERY_TAGS.filter((tag) => !present.has(tag));
  return { complete: missing.length === 0, missing };
}

/** Consulta de busca do GitHub que devolve so as issues abertas completas. */
export function completeDeliverySearchQuery() {
  return ['is:issue', 'is:open', ...COMPLETE_DELIVERY_TAGS.map((tag) => `label:"${tag}"`)].join(' ');
}
