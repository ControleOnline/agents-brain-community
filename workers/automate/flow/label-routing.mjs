// Stage labels routed by the orchestrator GitHub plugin (agents-brain-community#307).
// Canonical rules: agents/skills/controleonline/shared-github-label-routing/SKILL.md

import { DBA_REJECTED_LABEL, DBA_STAGE_LABEL, databaseReviewPending } from './database-review.mjs';

export const STAGE_LABELS = {
  developer: 'agent:developer',
  // Conditional stage: only for tasks that change the database (agents-brain-community#717).
  dba: DBA_STAGE_LABEL,
  qa: 'agent:qa',
  security: 'agent:security',
  devops: 'agent:devops',
  'design-ux': 'agent:design-ux',
  cmo: 'agent:cmo',
  'marketing-manager': 'agent:marketing-manager',
  'marketing-analyst': 'agent:marketing-analyst',
  technicalDocumenter: 'agent:technical-documenter',
  marketingAssistant: 'agent:marketing-assistant',
  sysadmin: 'agent:sysadmin',
  // Post-publication closure stage (manager closure, after production + documentation).
  manager: 'agent:manager',
};

export const ALL_STAGE_LABELS = Object.values(STAGE_LABELS);

// Pre-publication pipeline, in order. Later stages win when several are present.
export const PIPELINE_STAGES = [
  STAGE_LABELS.developer,
  STAGE_LABELS.dba,
  STAGE_LABELS.qa,
  STAGE_LABELS.security,
  STAGE_LABELS.devops,
];

// The decision a stage needs before the plugin may hand the task to it.
const REQUIRED_DECISION = {
  [STAGE_LABELS.security]: 'agent:qa:accepted',
  [STAGE_LABELS.devops]: 'agent:security:accepted',
};

/**
 * Completion transitions: role → { outcome: next stage label }.
 * `null` means a terminal outcome: the role drops its stage label and adds only its
 * decision label (no next stage).
 */
export const NEXT_STAGE = {
  developer: { delivered: STAGE_LABELS.qa },
  dba: { accepted: STAGE_LABELS.qa, rejected: STAGE_LABELS.developer },
  qa: { accepted: STAGE_LABELS.security, rejected: STAGE_LABELS.developer },
  security: { accepted: STAGE_LABELS.devops, rejected: STAGE_LABELS.developer },
  // Single Design/UX agent (agents-brain-community#355): post-publication rejection goes to the Developer.
  'design-ux': { rejected: STAGE_LABELS.developer },
  // Documentation finished: decision label only. The plugin wakes the Manager once the
  // task is also in production (orchestrator fork issue #162), not this transition.
  'technical-documenter': { done: null },
  // Marketing Assistant (agents-brain-community#384): help-center tutorials end with
  // `done` (terminal, like the documenter); marketing tasks go to the Marketing Manager.
  'marketing-assistant': { done: null, delivered: STAGE_LABELS['marketing-manager'] },
  // Manager closure (agents-brain-community#369): both outcomes are terminal for the
  // intermediate flow. No rework → finished (issue closed); rework → improvement report.
  manager: { finished: null, 'improvement-suggested': null },
};

// Legacy labels kept readable after the Design/UX merge (#355) and the marketing
// hierarchy (#356, #384): old label -> current stage label.
export const LEGACY_STAGE_LABELS = {
  'agent:design': STAGE_LABELS['design-ux'],
  'agent:ux': STAGE_LABELS['design-ux'],
  'agent:marketing': STAGE_LABELS['marketing-analyst'],
  'agent:tutorial-assistant': STAGE_LABELS.marketingAssistant,
};

/** The current stage label for a (possibly legacy) label. */
export function canonicalStageLabel(label) {
  return LEGACY_STAGE_LABELS[label] ?? label;
}

export function isStageLabel(label) {
  return ALL_STAGE_LABELS.includes(label);
}

export function stageLabelsOf(labels) {
  return labels.filter(isStageLabel);
}

/**
 * The single pipeline stage an issue should carry when it has several.
 * Picks the most advanced stage whose prerequisite decision is present.
 * A rejection (`agent:qa:rejected` / `agent:security:rejected`) without a later
 * acceptance sends the task back to the Developer.
 * `agent:dba` is conditional: it waits for the Developer, and QA, Security and DevOps wait for it.
 */
export function resolvePipelineStage(labels) {
  const present = PIPELINE_STAGES.filter((stage) => labels.includes(stage));
  if (present.length === 0) return null;
  if (present.includes(STAGE_LABELS.developer) && present.includes(STAGE_LABELS.dba)) return STAGE_LABELS.developer;
  if (databaseReviewPending(labels) && !present.includes(STAGE_LABELS.developer)) return STAGE_LABELS.dba;
  for (const stage of [...present].reverse()) {
    const required = REQUIRED_DECISION[stage];
    if (!required || labels.includes(required)) return stage;
  }
  // Every present stage is still waiting for its gate: hand the task back to
  // the stage that owes the missing decision (Security waits for QA, #320).
  let stage = present[0];
  while (REQUIRED_DECISION[stage] && !labels.includes(REQUIRED_DECISION[stage])) {
    stage = PIPELINE_STAGES[PIPELINE_STAGES.indexOf(stage) - 1];
  }
  return stage;
}

/**
 * Labels after collapsing duplicate pipeline stages into one, or null when the
 * issue already has at most one pipeline stage label.
 */
export function collapsePipelineStages(labels) {
  const present = PIPELINE_STAGES.filter((stage) => labels.includes(stage));
  if (present.length <= 1) return null;
  const keep = resolvePipelineStage(labels);
  // agent:dba behind a live Developer is the memory of a pending review, not a duplicate stage.
  const waiting = keep === STAGE_LABELS.developer ? STAGE_LABELS.dba : null;
  const kept = labels.filter((label) => !PIPELINE_STAGES.includes(label) || label === keep || label === waiting);
  if (kept.length === labels.length) return null;
  return kept.includes(keep) ? kept : [...kept, keep];
}

/**
 * Labels after an agent finishes its stage: drops its own stage label and adds
 * the next one in a single write. A Developer delivery also drops the QA and
 * Security decisions of the previous round, so the new delivery is validated
 * again. With a database review due (agent:dba or agent:dba:rejected) it goes to the DBA
 * instead of QA; agent:dba:accepted stays, and the plugin asks again only when the database
 * files change. Returns null for an unknown transition.
 */
export function transitionLabels(labels, role, outcome) {
  const outcomes = NEXT_STAGE[role];
  if (!outcomes || !(outcome in outcomes)) return null;
  const next = role === 'developer' && databaseReviewPending(labels) ? STAGE_LABELS.dba : outcomes[outcome];
  const own = STAGE_LABELS[role] ?? `agent:${role}`;
  const stale = new Set([own]);
  if (role === 'developer') {
    for (const gate of ['qa', 'security']) {
      stale.add(`agent:${gate}:accepted`);
      stale.add(`agent:${gate}:rejected`);
    }
    stale.add(DBA_REJECTED_LABEL);
  } else {
    stale.add(`agent:${role}:accepted`);
    stale.add(`agent:${role}:rejected`);
  }
  // The Manager closes with exactly one decision: drop the other closure decision too.
  if (role === 'manager') {
    for (const closure of Object.keys(outcomes)) stale.add(`agent:manager:${closure}`);
  }
  const decision = role === 'developer' ? [] : [`agent:${role}:${outcome}`];
  const nextLabels = next ? [next] : [];
  return [...new Set([...labels.filter((label) => !stale.has(label)), ...decision, ...nextLabels])];
}
