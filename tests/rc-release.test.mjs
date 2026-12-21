import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

import {
  buildManifest,
  nextRc,
  nextVersion,
  parseArgs,
  parseTasks,
  selectTaskCommits,
} from '../workers/automate/scripts/rc-release.mjs';

const A = 'a'.repeat(40);
const B = 'b'.repeat(40);
const C = 'c'.repeat(40);

test('next version is the patch bump of the highest stable tag (#377)', () => {
  assert.equal(nextVersion(['v0.3.9', 'v0.3.66', 'v0.3.67', 'v0.2.99', 'v1.0.0-rc.1']), '0.3.68');
  assert.equal(nextVersion([], undefined), '0.1.0');
  assert.equal(nextVersion(['v0.3.67'], '0.4.0'), '0.4.0');
  assert.throws(() => nextVersion([], '0.4'), /invalid version/);
});

test('rc number grows per version', () => {
  assert.equal(nextRc('0.3.68', []), 1);
  assert.equal(nextRc('0.3.68', ['rc/0.3.68-rc.1', 'rc/0.3.68-rc.2', 'rc/0.3.67-rc.5']), 3);
});

test('an RC holds 1 to 5 unique tasks', () => {
  assert.deepEqual(parseTasks('320, 346,320'), [320, 346]);
  assert.throws(() => parseTasks(''), /1\.\.5/);
  assert.throws(() => parseTasks('1,2,3,4,5,6'), /1\.\.5/);
});

test('only task commits are picked, oldest first; integration content fails closed', () => {
  const log = [`${C}\tdocs: readme (#346)\t`, `${B}\tfix: cancel the run\tRefs #346`, `${A}\tgov: rule (#346)\t`].join('\n');
  assert.deepEqual(selectTaskCommits(346, log), [A, B, C]);
  assert.deepEqual(selectTaskCommits(346, log, new Set([B])), [A, C]);
  assert.throws(() => selectTaskCommits(346, `${A}\tfeat: other work (#3460)\t`), /do not reference #346/);
  assert.throws(() => selectTaskCommits(346, `${A}\tMerge branch dev\t`), /integration branch content/);
});

test('manifest is frozen and names branch, base and composition', () => {
  const manifest = buildManifest({ version: '0.3.68', rc: 1, baseMaster: A, baseTag: 'v0.3.67', tasks: [346], repo: 'o/r', headSha: B, picks: { 346: [C] } });
  assert.equal(manifest.branch, 'rc/0.3.68-rc.1');
  assert.equal(manifest.frozen, true);
  assert.deepEqual(manifest.repositories, { 'o/r': B });
  assert.deepEqual(manifest.composition, { 'task-346': [C] });
});

test('dry-run is the default and arguments are validated', () => {
  const opts = parseArgs(['freeze', '--dir', '.', '--repo', 'o/r', '--tasks', '346']);
  assert.equal(opts.apply, false);
  assert.equal(opts.prod, 'master');
  assert.throws(() => parseArgs(['promote', '--dir', '.', '--repo', 'o/r']), /freeze or publish/);
  assert.throws(() => parseArgs(['publish', '--dir', '.', '--repo', 'o/r']), /--pr/);
});

test('publish merges with a merge commit, never squash, and the DevOps role points to the script', () => {
  const source = fs.readFileSync('workers/automate/scripts/rc-release.mjs', 'utf8');
  assert.match(source, /merge_method=merge/);
  assert.doesNotMatch(source, /merge_method=squash/);
  const devops = fs.readFileSync('agents/roles/devops/agent.md', 'utf8');
  assert.match(devops, /rc-release\.mjs/);
});
