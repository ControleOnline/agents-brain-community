import test from 'node:test';
import assert from 'node:assert/strict';
import { parseGitmodules, resetIntegrationBranches, setGitmoduleBranches } from '../workers/automate/scripts/reset-integration-branches.mjs';
import { defaultOwner } from '../workers/automate/common/ecosystem-config.mjs';

const OWNER = defaultOwner();

process.env.GH_TOKEN ??= 'test-token';

test('parses nested submodule paths and rewrites each declared branch', () => {
  const source = [
    '[submodule "shared"]',
    '\tpath = packages/shared',
    `\turl = https://github.com/${OWNER}/shared.git`,
    '\tbranch = master',
    '',
    '[submodule "ui"]',
    '\tpath = packages/ui',
    `\turl = git@github.com:${OWNER}/ui.git`,
  ].join('\n');

  assert.deepEqual(parseGitmodules(source), [
    { name: 'shared', path: 'packages/shared', url: `https://github.com/${OWNER}/shared.git`, branch: 'master' },
    { name: 'ui', path: 'packages/ui', url: `git@github.com:${OWNER}/ui.git` },
  ]);
  assert.equal(setGitmoduleBranches(source, 'staging'), [
    '[submodule "shared"]',
    '\tpath = packages/shared',
    `\turl = https://github.com/${OWNER}/shared.git`,
    '\tbranch = staging',
    '',
    '[submodule "ui"]',
    '\tpath = packages/ui',
    `\turl = git@github.com:${OWNER}/ui.git`,
    '\tbranch = staging',
  ].join('\n'));
});

test('dry-run detects a stale gitlink and reports missing integration refs without writing', async () => {
  const calls = [];
  const gitmodules = Buffer.from([
    '[submodule "shared"]',
    '\tpath = packages/shared',
    `\turl = https://github.com/${OWNER}/shared.git`,
    '\tbranch = master',
  ].join('\n')).toString('base64');
  const response = (status, body) => ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  });
  const fetchImpl = async (input, options = {}) => {
    const url = new URL(String(input));
    const method = options.method ?? 'GET';
    calls.push({ method, path: `${url.pathname}${url.search}` });
    const routes = new Map([
      [`/orgs/${OWNER}/repos?type=all&per_page=100&page=1`, [
        { full_name: `${OWNER}/sample`, archived: false },
        { full_name: `${OWNER}/shared`, archived: false },
      ]],
      [`/repos/${OWNER}/sample/git/ref/heads/master`, { object: { sha: 'sample-master' } }],
      [`/repos/${OWNER}/sample/git/ref/heads/dev`, { object: { sha: 'sample-dev' } }],
      [`/repos/${OWNER}/sample/git/commits/sample-dev`, { tree: { sha: 'sample-tree' } }],
      [`/repos/${OWNER}/sample/git/trees/sample-tree?recursive=1`, { tree: [
        { path: '.gitmodules', type: 'blob', mode: '100644', sha: 'gitmodules-blob' },
        { path: 'packages/shared', type: 'commit', mode: '160000', sha: 'stale-child-sha' },
      ] }],
      [`/repos/${OWNER}/sample/git/blobs/gitmodules-blob`, { content: gitmodules }],
      [`/repos/${OWNER}/shared/git/ref/heads/dev`, { object: { sha: 'shared-dev' } }],
      [`/repos/${OWNER}/shared/git/ref/heads/master`, { object: { sha: 'shared-master' } }],
      [`/repos/${OWNER}/shared/git/commits/shared-master`, { tree: { sha: 'shared-tree' } }],
      [`/repos/${OWNER}/shared/git/ref/heads/staging`, { object: { sha: 'shared-staging' } }],
      [`/repos/${OWNER}/shared/git/commits/shared-staging`, { tree: { sha: 'shared-staging-tree' } }],
      [`/repos/${OWNER}/shared/git/commits/shared-dev`, { tree: { sha: 'shared-dev-tree' } }],
      [`/repos/${OWNER}/shared/git/trees/shared-dev-tree?recursive=1`, { tree: [] }],
      [`/repos/${OWNER}/shared/git/trees/shared-staging-tree?recursive=1`, { tree: [] }],
    ]);
    const route = routes.get(`${url.pathname}${url.search}`);
    if (route) return response(200, route);
    if (url.pathname === `/repos/${OWNER}/sample/git/ref/heads/staging`) {
      return response(404, { message: 'Not Found' });
    }
    throw new Error(`Unexpected fake GitHub request: ${method} ${url.pathname}${url.search}`);
  };
  const log = [];
  let result;
  try {
    result = await resetIntegrationBranches({ fetchImpl, log: (line) => log.push(line) });
  } catch (error) {
    throw new Error(error.errors?.map((item) => item.message).join('\n') || error.message);
  }

  assert.deepEqual(result, { repositories: 2, merged: 0, pending: 1, created: 1, unchanged: 2, errors: [] });
  assert.ok(log.some((line) => line.includes(`sample:dev/packages/shared -> ${OWNER}/shared:dev@shared-dev`)));
  assert.equal(calls.every(({ method }) => method === 'GET'), true);
});
