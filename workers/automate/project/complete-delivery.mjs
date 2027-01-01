import { DBA_ACCEPTED_LABEL, databaseReviewPending } from '../flow/database-review.mjs';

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

/**
 * Task sem UI (agents-brain-community#520): o plugin do orquestrador aplica
 * `agent:design-ux:design-nao-aplicavel` na admissao. Para essa task a label cumpre as
 * duas tags de Design/UX (prototype-accepted e accepted); as outras quatro
 * continuam exigidas. Prototipo recusado anula a dispensa.
 */
export const DESIGN_NOT_APPLICABLE_TAG = 'agent:design-ux:design-nao-aplicavel';
/** Label anterior (#522): aceita na transicao, nunca reaplicada. */
export const LEGACY_DESIGN_NOT_APPLICABLE_TAG = 'agent:design-ux:not-applicable';
export const DESIGN_TAGS = Object.freeze(['agent:design-ux:prototype-accepted', 'agent:design-ux:accepted']);

/** Conditional gate (agents-brain-community#717): a task sent to the DBA is complete only after the acceptance. */
function databaseMissing(present) {
  return databaseReviewPending([...present]) ? [DBA_ACCEPTED_LABEL] : [];
}

function labelName(label) {
  return typeof label === 'string' ? label : label?.name;
}

/** Classifica uma issue pelas seis tags. Sem equivalencias: a label exata e exigida. */
export function classifyDelivery(labels = []) {
  const present = new Set(labels.map(labelName).filter(Boolean));
  const designWaived = (present.has(DESIGN_NOT_APPLICABLE_TAG) || present.has(LEGACY_DESIGN_NOT_APPLICABLE_TAG)) && !present.has('agent:design-ux:prototype-rejected');
  const missing = [
    ...COMPLETE_DELIVERY_TAGS.filter((tag) => !present.has(tag) && !(designWaived && DESIGN_TAGS.includes(tag))),
    ...databaseMissing(present),
  ];
  return { complete: missing.length === 0, missing };
}

/** Busca das completas sem UI: not-applicable + as quatro tags que nao sao de Design/UX (#520). */
export function notApplicableDeliverySearchQuery() {
  const rest = COMPLETE_DELIVERY_TAGS.filter((tag) => !DESIGN_TAGS.includes(tag));
  return ['is:issue', 'is:open', `label:"${DESIGN_NOT_APPLICABLE_TAG}"`, ...rest.map((tag) => `label:"${tag}"`)].join(' ');
}

/** Consulta de busca do GitHub que devolve so as issues abertas completas. */
export function completeDeliverySearchQuery() {
  return ['is:issue', 'is:open', ...COMPLETE_DELIVERY_TAGS.map((tag) => `label:"${tag}"`)].join(' ');
}
