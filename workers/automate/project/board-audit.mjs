/**
 * Pure audit rules for GitHub Project #1 column history.
 *
 * Business rules audited (see shared-github-github-flow, "Project Status"):
 * - an issue must be in `Working` before any work evidence exists
 *   (commit, pull request or branch tied to the issue);
 * - `Backlog` and `Blocked` are human-only columns: agents never move items
 *   into or out of them.
 *
 * Input transitions come from the issue timeline
 * (`ProjectV2ItemStatusChangedEvent`), which GitHub records with previous
 * status, new status, actor and timestamp. This module only classifies data;
 * fetching lives in `workers/automate/scripts/project-board-audit.mjs`.
 */

export const WORKING_STATUS = 'working';
export const PROTECTED_STATUSES = new Set(['backlog', 'blocked']);
export const PROJECT_DEFAULT_ACTORS = new Set(['github-project-automation']);

export const VERDICT = Object.freeze({
  PASS: 'PASS',
  FAIL: 'FAIL',
  NOT_APPLICABLE: 'NOT_APPLICABLE',
  TOUCHED: 'TOUCHED',
  UNTOUCHED: 'UNTOUCHED',
});

function normalize(value) {
  return String(value || '').trim().toLowerCase();
}

function toMs(value) {
  const parsed = Date.parse(value || '');
  return Number.isFinite(parsed) ? parsed : null;
}

function inWindow(ms, window = {}) {
  if (ms === null) return false;
  const since = toMs(window.since);
  const until = toMs(window.until);
  if (since !== null && ms < since) return false;
  if (until !== null && ms > until) return false;
  return true;
}

/** Sort transitions chronologically and drop entries without a valid date. */
export function normalizeTransitions(transitions = []) {
  return transitions
    .map((entry) => ({
      at: entry?.at || entry?.createdAt || null,
      from: entry?.from ?? entry?.previousStatus ?? '',
      to: entry?.to ?? entry?.status ?? '',
      actor: entry?.actor?.login ?? entry?.actor ?? null,
    }))
    .filter((entry) => toMs(entry.at) !== null)
    .sort((left, right) => toMs(left.at) - toMs(right.at));
}

/** Sort work evidence chronologically and drop entries without a valid date. */
export function normalizeWorkEvidence(evidence = []) {
  return evidence
    .filter((entry) => toMs(entry?.at) !== null)
    .sort((left, right) => toMs(left.at) - toMs(right.at));
}

/**
 * The project's own "item added" workflow sets the first status (usually
 * Backlog). That initial placement is not an agent touch.
 */
export function isProjectDefaultPlacement(transition) {
  return normalize(transition.from) === '' && PROJECT_DEFAULT_ACTORS.has(normalize(transition.actor));
}

/**
 * Did the issue enter `Working` before the first work evidence?
 * Only work evidence inside the audit window is considered.
 */
export function evaluateWorkingBeforeWork(transitions, evidence, window = {}) {
  const sortedTransitions = normalizeTransitions(transitions);
  const work = normalizeWorkEvidence(evidence).filter((entry) => inWindow(toMs(entry.at), window));
  const firstWork = work[0] || null;
  const workingEntries = sortedTransitions.filter((entry) => normalize(entry.to) === WORKING_STATUS);

  if (!firstWork) {
    return {
      verdict: VERDICT.NOT_APPLICABLE,
      reason: 'no work evidence in the audit window',
      firstWork: null,
      workingEntry: workingEntries[0] || null,
    };
  }

  const firstWorkMs = toMs(firstWork.at);
  const workingBefore = workingEntries.filter((entry) => toMs(entry.at) <= firstWorkMs).pop() || null;
  if (workingBefore) {
    return {
      verdict: VERDICT.PASS,
      reason: `entered Working at ${workingBefore.at} before first work at ${firstWork.at}`,
      firstWork,
      workingEntry: workingBefore,
    };
  }

  const lateWorking = workingEntries.find((entry) => toMs(entry.at) > firstWorkMs) || null;
  return {
    verdict: VERDICT.FAIL,
    reason: lateWorking
      ? `first work at ${firstWork.at} precedes Working at ${lateWorking.at}`
      : `first work at ${firstWork.at} and the issue never entered Working`,
    firstWork,
    workingEntry: lateWorking,
  };
}

/**
 * List every transition into or out of Backlog/Blocked inside the window,
 * excluding the project's default placement when the item is added.
 */
export function evaluateProtectedColumns(transitions, window = {}) {
  const touches = normalizeTransitions(transitions).filter(
    (entry) =>
      inWindow(toMs(entry.at), window) &&
      !isProjectDefaultPlacement(entry) &&
      (PROTECTED_STATUSES.has(normalize(entry.from)) || PROTECTED_STATUSES.has(normalize(entry.to)))
  );
  return {
    verdict: touches.length ? VERDICT.TOUCHED : VERDICT.UNTOUCHED,
    touches,
  };
}

/** Full per-item audit record. */
export function auditItem({ ref, currentStatus = null, transitions = [], evidence = [] }, window = {}) {
  return {
    ref,
    currentStatus,
    workingBeforeWork: evaluateWorkingBeforeWork(transitions, evidence, window),
    protectedColumns: evaluateProtectedColumns(transitions, window),
    history: normalizeTransitions(transitions),
    evidence: normalizeWorkEvidence(evidence),
  };
}

/** Totals by verdict so an audit can be read at a glance. */
export function summarizeAudit(records) {
  const summary = {
    items: records.length,
    workingBeforeWork: { PASS: 0, FAIL: 0, NOT_APPLICABLE: 0 },
    protectedColumns: { TOUCHED: 0, UNTOUCHED: 0 },
  };
  for (const record of records) {
    summary.workingBeforeWork[record.workingBeforeWork.verdict] += 1;
    summary.protectedColumns[record.protectedColumns.verdict] += 1;
  }
  return summary;
}

function cell(value) {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\|/g, '\\|')
    .replace(/\r?\n/g, ' ');
}

/** Markdown report: one line per item, then the Backlog/Blocked touches. */
export function renderAuditMarkdown(records, window = {}) {
  const summary = summarizeAudit(records);
  const lines = [
    '# Auditoria do Project #1',
    '',
    `Janela: ${window.since || 'inicio'} -> ${window.until || 'agora'}`,
    '',
    `Itens: ${summary.items} | Working antes do trabalho: PASS ${summary.workingBeforeWork.PASS}, ` +
      `FAIL ${summary.workingBeforeWork.FAIL}, N/A ${summary.workingBeforeWork.NOT_APPLICABLE} | ` +
      `Backlog/Blocked: TOUCHED ${summary.protectedColumns.TOUCHED}, UNTOUCHED ${summary.protectedColumns.UNTOUCHED}`,
    '',
    '| Issue | Coluna atual | Working antes do trabalho | Motivo | Backlog/Blocked |',
    '| --- | --- | --- | --- | --- |',
  ];
  for (const record of records) {
    lines.push(
      `| ${cell(record.ref)} | ${cell(record.currentStatus || '-')} | ${record.workingBeforeWork.verdict} | ` +
        `${cell(record.workingBeforeWork.reason)} | ${record.protectedColumns.verdict} |`
    );
  }
  const touched = records.filter((record) => record.protectedColumns.touches.length);
  if (touched.length) {
    lines.push('', '## Movimentos em Backlog/Blocked', '', '| Issue | Quando | De | Para | Ator |', '| --- | --- | --- | --- | --- |');
    for (const record of touched) {
      for (const touch of record.protectedColumns.touches) {
        lines.push(
          `| ${cell(record.ref)} | ${cell(touch.at)} | ${cell(touch.from || '-')} | ${cell(touch.to)} | ${cell(touch.actor || '-')} |`
        );
      }
    }
  }
  return `${lines.join('\n')}\n`;
}
