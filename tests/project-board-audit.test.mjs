import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {
  VERDICT,
  auditItem,
  evaluateProtectedColumns,
  evaluateWorkingBeforeWork,
  renderAuditMarkdown,
  summarizeAudit,
} from '../workers/automate/project/board-audit.mjs';
import { extractTimeline, parseArgs, parseIssueRef } from '../workers/automate/scripts/project-board-audit.mjs';

const t = (at, from, to, actor = 'agent') => ({ at, from, to, actor });

test('Working before first work passes', () => {
  const result = evaluateWorkingBeforeWork(
    [t('2026-12-10T10:00:00Z', 'Ready', 'Working')],
    [{ at: '2026-12-10T10:05:00Z', kind: 'commit', ref: 'abc' }]
  );
  assert.equal(result.verdict, VERDICT.PASS);
});

test('work before Working fails, and never entering Working fails', () => {
  const late = evaluateWorkingBeforeWork(
    [t('2026-12-10T11:00:00Z', 'Ready', 'Working')],
    [{ at: '2026-12-10T10:05:00Z', kind: 'commit', ref: 'abc' }]
  );
  assert.equal(late.verdict, VERDICT.FAIL);
  assert.match(late.reason, /precedes Working/);

  const never = evaluateWorkingBeforeWork(
    [t('2026-12-10T09:00:00Z', 'Ready', 'Deploy')],
    [{ at: '2026-12-10T10:05:00Z', kind: 'pull_request', ref: '#1' }]
  );
  assert.equal(never.verdict, VERDICT.FAIL);
  assert.match(never.reason, /never entered Working/);
});

test('no work evidence in window is not applicable', () => {
  const result = evaluateWorkingBeforeWork(
    [],
    [{ at: '2026-01-01T00:00:00Z', kind: 'commit', ref: 'old' }],
    { since: '2026-12-01T00:00:00Z' }
  );
  assert.equal(result.verdict, VERDICT.NOT_APPLICABLE);
});

test('any move into or out of Backlog/Blocked is reported; default placement is not', () => {
  const transitions = [
    t('2026-12-10T08:00:00Z', '', 'Backlog', 'github-project-automation'),
    t('2026-12-10T09:00:00Z', 'Backlog', 'Ready', 'luizkim'),
    t('2026-12-10T10:00:00Z', 'Ready', 'Working', 'luizkim'),
    t('2026-12-10T12:00:00Z', 'Working', 'Blocked', 'luizkim'),
  ];
  const all = evaluateProtectedColumns(transitions);
  assert.equal(all.verdict, VERDICT.TOUCHED);
  assert.deepEqual(all.touches.map((touch) => `${touch.from}->${touch.to}`), ['Backlog->Ready', 'Working->Blocked']);

  const windowed = evaluateProtectedColumns(transitions, { since: '2026-12-10T09:30:00Z', until: '2026-12-10T11:00:00Z' });
  assert.equal(windowed.verdict, VERDICT.UNTOUCHED);
});

test('summary and markdown answer each item individually', () => {
  const records = [
    auditItem({
      ref: 'example-org/x#1',
      currentStatus: 'Working',
      transitions: [t('2026-12-10T10:00:00Z', 'Ready', 'Working')],
      evidence: [{ at: '2026-12-10T10:01:00Z', kind: 'commit', ref: 'a' }],
    }),
    auditItem({
      ref: 'example-org/x#2',
      currentStatus: 'Backlog',
      transitions: [t('2026-12-10T10:00:00Z', 'Ready', 'Backlog')],
      evidence: [],
    }),
  ];
  const summary = summarizeAudit(records);
  assert.equal(summary.workingBeforeWork.PASS, 1);
  assert.equal(summary.protectedColumns.TOUCHED, 1);
  const markdown = renderAuditMarkdown(records);
  assert.match(markdown, /\| example-org\/x#1 \| Working \| PASS \|/);
  assert.match(markdown, /\| example-org\/x#2 \| .* \| Ready \| Backlog \| agent \|/);
});

test('timeline extraction keeps only Project #1 transitions and collects work evidence', () => {
  const { transitions, evidence } = extractTimeline(
    [
      { __typename: 'ProjectV2ItemStatusChangedEvent', createdAt: 'A', previousStatus: 'Ready', status: 'Working', actor: { login: 'x' }, project: { number: 1 } },
      { __typename: 'ProjectV2ItemStatusChangedEvent', createdAt: 'B', previousStatus: '', status: 'Todo', actor: { login: 'x' }, project: { number: 7 } },
      { __typename: 'ReferencedEvent', createdAt: 'C', commit: { oid: 'sha', committedDate: 'D' } },
      { __typename: 'CrossReferencedEvent', createdAt: 'E', source: { number: 9, createdAt: 'F', repository: { nameWithOwner: 'o/r' } } },
      { __typename: 'CrossReferencedEvent', createdAt: 'G', source: {} },
    ],
    [{ number: 10, createdAt: 'H', commits: { nodes: [{ commit: { oid: 'first', committedDate: 'I' } }] } }],
    1
  );
  assert.deepEqual(transitions, [{ at: 'A', from: 'Ready', to: 'Working', actor: 'x' }]);
  assert.deepEqual(evidence.map((entry) => `${entry.kind}:${entry.at}`), [
    'commit:D',
    'pull_request:F',
    'task_branch_pr:H',
    'task_branch_commit:I',
  ]);
});

test('CLI arguments require a selection and validate refs', () => {
  assert.deepEqual(parseIssueRef('example-org/agents-brain-community#324'), { owner: 'example-org', repo: 'agents-brain-community', number: 324 });
  assert.throws(() => parseIssueRef('agents-brain-community#324'), /Invalid issue ref/);
  assert.throws(() => parseArgs([]), /--issue, --column or --updated-since/);
  const options = parseArgs(['--column', 'Working', '--since', '2026-12-10T00:00:00Z', '--format', 'json']);
  assert.deepEqual(options.columns, ['Working']);
  assert.equal(options.format, 'json');
});

test('audit checklist references the board audit tool', () => {
  const checklist = fs.readFileSync('agents/skills/controleonline/shared-quality-review-checklists/SKILL.md', 'utf8');
  const flow = fs.readFileSync('agents/skills/controleonline/shared-github-github-flow/SKILL.md', 'utf8');
  assert.match(checklist, /project-board-audit\.mjs/);
  assert.match(checklist, /Working.*antes/i);
  assert.match(checklist, /Backlog.*Blocked/);
  assert.match(flow, /project-board-audit\.mjs/);
});

test('markdown cells escape backslashes before pipes so the table cannot be broken', () => {
  const markdown = renderAuditMarkdown([auditItem({ ref: 'a\\|b\nc', currentStatus: 'Ready' })]);
  assert.ok(markdown.includes('| a\\\\\\|b c | Ready |'));
});
