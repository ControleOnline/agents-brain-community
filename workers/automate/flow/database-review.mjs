// DBA gate (agents-brain-community#717): a task that changes the database enters an RC
// only with agent:dba:accepted. Canonical rules: shared-github-label-routing/SKILL.md,
// "Mudanca de banco". The orchestrator plugin applies the label from the pull request files
// (fork issue #416, src/database-review.ts); this module reads the commits of the RC itself,
// so a task without the label is refused too. Keep both detections equal.

export const DBA_STAGE_LABEL = 'agent:dba';
export const DBA_ACCEPTED_LABEL = 'agent:dba:accepted';
export const DBA_REJECTED_LABEL = 'agent:dba:rejected';

const IGNORED_PATH = /(^|\/)(tests?|docs?|vendor|node_modules)\//i;
const MIGRATION_PATH = /(^|\/)migrations\/.*\.(php|sql)$/i;
const ENTITY_PATH = /(^|\/)entity\/.*\.php$/i;
const DDL = String.raw`\b(?:CREATE|ALTER|DROP|RENAME|TRUNCATE)\s+(?:OR\s+REPLACE\s+|TEMPORARY\s+|UNIQUE\s+|FULLTEXT\s+|SPATIAL\s+)*(?:TABLE|INDEX|VIEW|TRIGGER|PROCEDURE|FUNCTION|EVENT|DATABASE|SCHEMA)\b`;
const DDL_SQL = new RegExp(DDL, 'i');
// In code the statement is upper case; lower case is prose in a comment.
const DDL_CODE = new RegExp(DDL);
const MAPPING = /#\[\s*(?:ORM\\|(?:Table|Entity|Column|Index|UniqueConstraint|Id|GeneratedValue|JoinColumn|InverseJoinColumn|JoinTable|ManyToOne|OneToMany|ManyToMany|OneToOne|InheritanceType|DiscriminatorColumn|DiscriminatorMap|MappedSuperclass|Embeddable|Embedded)\b)|@ORM\\/;

/** A changed line that is a Doctrine mapping attribute, or sits inside a multi-line one. */
function changesMapping(patch) {
  let inside = false;
  for (const line of patch.split('\n')) {
    if (line.startsWith('@@')) {
      inside = false;
      continue;
    }
    const text = line.slice(1);
    const opens = MAPPING.test(text);
    if ((opens || inside) && /^[+-]/.test(line)) return true;
    if (opens) inside = !/\]\s*(\/\/.*)?$/.test(text) && !text.includes('@ORM');
    else if (inside && /\)\s*\]/.test(text)) inside = false;
  }
  return false;
}

/** Paths of a `git diff`/`git show` text that change the database. */
export function databaseFilesOfDiff(diff) {
  const found = new Set();
  for (const block of diff.split(/^diff --git /m).slice(1)) {
    const path = /^(?:"?a\/.*?"?) "?b\/(.*?)"?$/m.exec(block.split('\n', 1)[0])?.[1];
    if (!path || IGNORED_PATH.test(path)) continue;
    const start = block.search(/^@@/m);
    const patch = start === -1 ? '' : block.slice(start);
    const changed = patch.split('\n').filter((line) => /^[+-]/.test(line)).map((line) => line.slice(1));
    const ddl = /\.sql$/i.test(path) ? DDL_SQL : DDL_CODE;
    if (
      MIGRATION_PATH.test(path)
      || (ENTITY_PATH.test(path) && changesMapping(patch))
      || (/\.(php|sql|sh)$/i.test(path) && changed.some((line) => ddl.test(line)))
    ) found.add(path);
  }
  return [...found];
}

/** The DBA still owes a decision, or the last one was a refusal. */
export function databaseReviewPending(labels) {
  return labels.includes(DBA_STAGE_LABEL) || labels.includes(DBA_REJECTED_LABEL);
}

/** What is missing for the database gate: null = satisfied. */
export function missingDatabaseGate(labels, databaseFiles = []) {
  if (databaseReviewPending(labels)) return DBA_ACCEPTED_LABEL;
  return databaseFiles.length > 0 && !labels.includes(DBA_ACCEPTED_LABEL) ? DBA_ACCEPTED_LABEL : null;
}
