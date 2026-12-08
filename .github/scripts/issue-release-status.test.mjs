/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 */

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  mkdtempSync,
  mkdirSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, describe, it } from 'node:test';
import {
  assertBranch,
  BudgetExhaustedError,
  createBudget,
  displayPackages,
  issueFingerprint,
  listActiveBranches,
  parseCache,
  parseClosingIssues,
  parseMarker,
  planIssue,
  renderMarker,
  renderPendingComment,
  renderReleasedComment,
  run,
} from './issue-release-status.mjs';

const repoFullName = 'siemens/ix';
const fixedGroups = [
  [
    '@siemens/ix',
    '@siemens/ix-angular',
    '@siemens/ix-react',
    '@siemens/ix-vue',
  ],
];

describe('assertBranch', () => {
  it('accepts release branches only', () => {
    assert.equal(assertBranch('main'), 'main');
    assert.equal(assertBranch('release-5.3.0'), 'release-5.3.0');
    assert.throws(() => assertBranch('feature/x'));
    assert.throws(() => assertBranch('main; rm -rf /'));
  });
});

describe('parseClosingIssues', () => {
  it('finds same-repository closing keywords only', () => {
    const body =
      'Fixes #12, closes siemens/ix#13 and resolves other/repo#14. Relates to #15. Fixed: #16';
    assert.deepEqual(parseClosingIssues(body, repoFullName), [12, 13, 16]);
  });

  it('ignores issue numbers that are not safe integers', () => {
    assert.deepEqual(
      parseClosingIssues('Closes #0 and #99999999999999999999', repoFullName),
      []
    );
  });
});

describe('parseMarker', () => {
  it('round-trips a marker', () => {
    const data = { v: 1, state: 'pending', branch: 'main', prs: [1] };
    assert.deepEqual(parseMarker(`${renderMarker(data)}\ntext`), data);
  });

  it('rejects malformed or foreign markers', () => {
    assert.equal(parseMarker('no marker'), null);
    assert.equal(parseMarker('<!-- ix-release-status {broken -->'), null);
    assert.equal(
      parseMarker(
        renderMarker({ v: 1, state: 'pending', branch: 'evil', prs: [] })
      ),
      null
    );
    assert.equal(
      parseMarker(
        renderMarker({ v: 1, state: 'pending', branch: 'main', prs: ['1'] })
      ),
      null
    );
  });
});

describe('displayPackages', () => {
  it('collapses a fixed group to its first package', () => {
    assert.deepEqual(
      displayPackages(
        {
          '@siemens/ix-react': '6.1.0',
          '@siemens/ix': '6.1.0',
          '@siemens/ix-aggrid': '6.0.1',
        },
        fixedGroups
      ),
      [
        { name: '@siemens/ix', version: '6.1.0' },
        { name: '@siemens/ix-aggrid', version: '6.0.1' },
      ]
    );
  });

  it('names the group by its first package when only a wrapper changed', () => {
    assert.deepEqual(
      displayPackages({ '@siemens/ix-vue': '6.1.0' }, fixedGroups),
      [{ name: '@siemens/ix', version: '6.1.0' }]
    );
  });
});

describe('planIssue', () => {
  const pending = {
    prs: [100],
    predicted: [{ name: '@siemens/ix', version: '6.0.1' }],
    versionPr: 3031,
  };
  const pendingBody = renderPendingComment({ branch: 'main', ...pending });
  const ix = (version) => ({ name: '@siemens/ix', version });

  it('creates the pending comment and label on first sight', () => {
    const { ops } = planIssue({
      branch: 'main',
      repoFullName,
      pending,
      released: [],
      comments: [],
      hasLabel: false,
    });
    assert.deepEqual(ops, [
      { type: 'create', body: pendingBody },
      { type: 'addLabel' },
    ]);
    assert.match(pendingBody, /change from #100 is merged into `main`/);
    assert.match(pendingBody, /`@siemens\/ix@6\.0\.1`/);
    assert.match(pendingBody, /Tracking: #3031/);
  });

  it('does nothing when the pending comment is up to date', () => {
    const { ops } = planIssue({
      branch: 'main',
      repoFullName,
      pending,
      released: [],
      comments: [{ id: 1, body: pendingBody }],
      hasLabel: true,
    });
    assert.deepEqual(ops, []);
  });

  it('edits the pending comment in place when the predicted version changes', () => {
    const { ops } = planIssue({
      branch: 'main',
      repoFullName,
      pending: { ...pending, predicted: [ix('6.1.0')] },
      released: [],
      comments: [{ id: 1, body: pendingBody }],
      hasLabel: true,
    });
    assert.equal(ops.length, 1);
    assert.equal(ops[0].type, 'update');
    assert.equal(ops[0].id, 1);
    assert.match(ops[0].body, /6\.1\.0/);
  });

  it('announces the release, supersedes the pending comment and removes the label', () => {
    const { ops } = planIssue({
      branch: 'main',
      repoFullName,
      pending: null,
      released: [{ prs: [100], packages: [ix('6.1.0')] }],
      comments: [{ id: 1, body: pendingBody }],
      hasLabel: true,
    });
    assert.deepEqual(
      ops.map((op) => op.type),
      ['create', 'update', 'removeLabel']
    );
    assert.equal(parseMarker(ops[1].body).state, 'superseded');
    assert.match(
      ops[0].body,
      /Released in \*\*`@siemens\/ix@6\.1\.0`\*\* \(\[release notes\]\(https:\/\/github\.com\/siemens\/ix\/releases\/tag\/%40siemens%2Fix%406\.1\.0\)\)/
    );
  });

  const releasedComment = (prs, packages, branch = 'main') => ({
    id: 2,
    body: renderReleasedComment({
      branch,
      prs,
      released: packages,
      repoFullName,
    }),
  });

  it('announces a release only once', () => {
    const { ops } = planIssue({
      branch: 'main',
      repoFullName,
      pending: null,
      released: [{ prs: [100, 101], packages: [ix('6.1.0')] }],
      comments: [releasedComment([100], [ix('6.1.0')])],
      hasLabel: false,
    });
    assert.deepEqual(ops, []);
  });

  it('keeps the label while the same issue is pending on another release branch', () => {
    const ltsPending = renderPendingComment({
      branch: 'release-5.3.0',
      ...pending,
    });
    const { ops } = planIssue({
      branch: 'main',
      repoFullName,
      pending: null,
      released: [{ prs: [100], packages: [ix('6.1.0')] }],
      comments: [
        { id: 1, body: pendingBody },
        { id: 3, body: ltsPending },
      ],
      hasLabel: true,
    });
    assert.deepEqual(
      ops.map((op) => op.type),
      ['create', 'update']
    );
  });

  it('waits while the release is not published yet', () => {
    const { ops, tracked } = planIssue({
      branch: 'main',
      repoFullName,
      pending: null,
      released: [],
      unresolved: [100],
      comments: [{ id: 1, body: pendingBody }],
      hasLabel: true,
    });
    assert.deepEqual(ops, []);
    assert.deepEqual(tracked, [100]);
  });

  it('announces only the packages of a release that are not announced yet', () => {
    const aggrid = { name: '@siemens/ix-aggrid', version: '6.0.1' };
    const { ops } = planIssue({
      branch: 'main',
      repoFullName,
      pending: null,
      released: [{ prs: [100], packages: [aggrid, ix('6.0.1')] }],
      comments: [releasedComment([100], [ix('6.0.1')])],
      hasLabel: false,
    });
    assert.equal(ops.length, 1);
    assert.deepEqual(parseMarker(ops[0].body).releases, [
      '@siemens/ix-aggrid@6.0.1',
    ]);
  });

  it('announces each version of an issue fixed in several releases', () => {
    const lts = planIssue({
      branch: 'release-5.3.0',
      repoFullName,
      pending: null,
      released: [{ prs: [200], packages: [ix('5.3.1')] }],
      comments: [releasedComment([100], [ix('6.0.1')])],
      hasLabel: false,
    });
    assert.deepEqual(
      lts.ops.map((op) => op.type),
      ['create']
    );
    const followUp = planIssue({
      branch: 'main',
      repoFullName,
      pending: null,
      released: [
        { prs: [100], packages: [ix('6.0.1')] },
        { prs: [101], packages: [ix('6.0.2')] },
      ],
      comments: [releasedComment([100], [ix('6.0.1')])],
      hasLabel: false,
    });
    assert.deepEqual(
      followUp.ops.map((op) => parseMarker(op.body).releases),
      [['@siemens/ix@6.0.2']]
    );
  });

  it('keeps tracking a PR until its release is published', () => {
    const both = renderPendingComment({
      branch: 'main',
      ...pending,
      tracked: [100, 101],
    });
    const partlyReleased = planIssue({
      branch: 'main',
      repoFullName,
      pending: null,
      released: [{ prs: [100], packages: [ix('6.0.1')] }],
      unresolved: [101],
      comments: [{ id: 1, body: both }],
      hasLabel: true,
    });
    assert.deepEqual(
      partlyReleased.ops.map((op) => op.type),
      ['create', 'update']
    );
    assert.deepEqual(parseMarker(partlyReleased.ops[1].body), {
      v: 1,
      state: 'pending',
      branch: 'main',
      prs: [101],
    });
    assert.deepEqual(partlyReleased.tracked, [101]);
  });

  it('marks the pending comment as withdrawn when the PR left the branch', () => {
    const { ops } = planIssue({
      branch: 'main',
      repoFullName,
      pending: null,
      released: [],
      withdrawn: [100],
      comments: [{ id: 1, body: pendingBody }],
      hasLabel: true,
    });
    assert.deepEqual(
      ops.map((op) => op.type),
      ['update', 'removeLabel']
    );
    assert.equal(parseMarker(ops[0].body).state, 'withdrawn');
  });

  it('announces a release for an issue that never got a pending comment', () => {
    const { ops } = planIssue({
      branch: 'main',
      repoFullName,
      pending: null,
      released: [
        {
          prs: [100],
          packages: [{ name: '@siemens/ix-aggrid', version: '6.0.1' }],
        },
      ],
      comments: [],
      hasLabel: false,
    });
    assert.deepEqual(
      ops.map((op) => op.type),
      ['create']
    );
  });
});

describe('parseCache', () => {
  const sha = 'a'.repeat(40);
  const fingerprint = 'b'.repeat(64);

  it('keeps valid entries and drops anything unexpected', () => {
    const cache = parseCache(
      JSON.stringify({
        v: 1,
        branches: {
          main: {
            prs: {
              [sha]: { number: 10, issues: [1, 2] },
              ['d'.repeat(40)]: null,
              'not-a-sha': { number: 11, issues: [3] },
              ['c'.repeat(40)]: { number: 12, issues: ['$(rm -rf)'] },
            },
            issues: {
              5: { fingerprint, pending: [10] },
              6: { fingerprint: null, pending: [] },
              7: { fingerprint: 'evil', pending: [] },
              8: { fingerprint, pending: ['../x'] },
            },
          },
          'release-5.3.0': {
            prs: 'evil',
            cursor: sha,
            releases: {
              [sha]: { at: 1 },
              evil: { at: 1 },
              ['c'.repeat(40)]: { at: '1' },
            },
          },
          'feature/x': { prs: {}, issues: {} },
        },
      })
    );
    assert.deepEqual(Object.keys(cache.branches), ['main', 'release-5.3.0']);
    assert.deepEqual(cache.branches.main.prs, {
      [sha]: { number: 10, issues: [1, 2] },
      ['d'.repeat(40)]: null,
    });
    assert.deepEqual(Object.keys(cache.branches.main.issues), ['5', '6']);
    assert.deepEqual(cache.branches['release-5.3.0'], {
      prs: {},
      issues: {},
      cursor: sha,
      releases: { [sha]: { at: 1 } },
    });
  });

  it('starts empty for invalid JSON or another format', () => {
    const empty = { v: 1, branches: {} };
    assert.deepEqual(parseCache('{'), empty);
    assert.deepEqual(parseCache(JSON.stringify({ v: 2, branches: {} })), empty);
    assert.deepEqual(
      parseCache(JSON.stringify({ v: 1, branches: null })),
      empty
    );
  });
});

describe('issueFingerprint', () => {
  const pending = {
    prs: [2, 1],
    predicted: [{ name: '@siemens/ix', version: '6.1.0' }],
    versionPr: 3031,
  };

  it('ignores ordering and changes with the predicted version', () => {
    const base = { branch: 'main', released: [] };
    const fingerprint = issueFingerprint({ ...base, pending });
    assert.equal(
      issueFingerprint({ ...base, pending: { ...pending, prs: [1, 2] } }),
      fingerprint
    );
    assert.notEqual(
      issueFingerprint({
        ...base,
        pending: {
          ...pending,
          predicted: [{ name: '@siemens/ix', version: '7.0.0' }],
        },
      }),
      fingerprint
    );
  });
});

describe('createBudget', () => {
  it('reports whether a cost still fits and refuses requests beyond the limit', () => {
    const budget = createBudget(3);
    budget.spend();
    budget.spend();
    assert.equal(budget.has(1), true);
    assert.equal(budget.has(2), false);
    budget.spend();
    assert.throws(() => budget.spend(), BudgetExhaustedError);
    assert.equal(budget.used, 3);
  });
});

/* ------------------------------------------------------------------------------------------------
 * run(): a temporary git repository and an in-memory GitHub API.
 * ---------------------------------------------------------------------------------------------- */

const BOT = 'github-actions[bot]';

function fakeGithub({ pageSize = 100 } = {}) {
  const state = {
    prs: new Map(), // merge commit sha -> { number, body, base, sidebar: number[] }
    releases: new Set(),
    issues: new Map(), // number -> { labels: Set, comments: [], locked }
    requests: 0,
    graphqlRequests: 0,
    writes: [],
    nextCommentId: 1,
  };
  const hooks = [];
  const call =
    (fn) =>
    async (...args) => {
      for (const hook of hooks) {
        hook();
      }
      state.requests++;
      return fn(...args);
    };
  const issue = (number) => {
    if (!state.issues.has(number)) {
      state.issues.set(number, { labels: new Set(), comments: [] });
    }
    return state.issues.get(number);
  };
  const notFound = () => Object.assign(new Error('Not Found'), { status: 404 });
  const page = (items, number = 1) =>
    items.slice((number - 1) * pageSize, number * pageSize);
  const references = (pr, first, after) => {
    const start = after ? Number(after) : 0;
    const nodes = (pr.sidebar ?? []).slice(start, start + first);
    const end = start + nodes.length;
    return {
      nodes: nodes.map((number) => ({
        number,
        repository: { nameWithOwner: 'siemens/ix' },
      })),
      pageInfo: {
        hasNextPage: end < (pr.sidebar ?? []).length,
        endCursor: String(end),
      },
    };
  };
  const byNumber = (number) =>
    [...state.prs.entries()].find(([, pr]) => pr.number === number);
  const github = {
    hook: { before: (_name, fn) => hooks.push(fn) },
    graphql: call((query, variables) => {
      state.graphqlRequests++;
      if (query.includes('associatedPullRequests')) {
        const repository = {};
        for (const [key, sha] of Object.entries(variables)) {
          if (!/^c\d+$/.test(key)) {
            continue;
          }
          const pr = state.prs.get(sha);
          repository[key] = {
            associatedPullRequests: {
              nodes: pr
                ? [
                    {
                      number: pr.number,
                      merged: true,
                      baseRefName: pr.base,
                      body: pr.body,
                      closingIssuesReferences: references(pr, 50),
                    },
                  ]
                : [],
            },
          };
        }
        return { repository };
      }
      const found = byNumber(variables.number);
      if (query.includes('mergeCommit')) {
        return {
          repository: {
            pullRequest: found && {
              merged: true,
              baseRefName: found[1].base,
              mergeCommit: { oid: found[0] },
            },
          },
        };
      }
      return {
        repository: {
          pullRequest: {
            closingIssuesReferences: references(found[1], 100, variables.after),
          },
        },
      };
    }),
    paginate: async (method, params) => {
      const all = [];
      for (let number = 1; ; number++) {
        const { data } = await method({ ...params, page: number });
        all.push(...data);
        if (data.length < pageSize) {
          return all;
        }
      }
    },
    rest: {
      repos: {
        getReleaseByTag: call(({ tag }) => {
          if (!state.releases.has(tag)) {
            throw notFound();
          }
          return { data: {} };
        }),
      },
      pulls: { list: call(() => ({ data: [] })) },
      issues: {
        get: call(({ issue_number }) => {
          const item = issue(issue_number);
          return {
            data: {
              number: issue_number,
              locked: Boolean(item.locked),
              labels: [...item.labels].map((name) => ({ name })),
            },
          };
        }),
        listForRepo: call(({ labels, page: number }) => ({
          data: page(
            [...state.issues.entries()]
              .filter(([, item]) => item.labels.has(labels))
              .map(([number]) => ({ number })),
            number
          ),
        })),
        listComments: call(({ issue_number, page: number }) => ({
          data: page(issue(issue_number).comments, number),
        })),
        createComment: call(({ issue_number, body }) => {
          state.writes.push({ type: 'create', issue: issue_number, body });
          issue(issue_number).comments.push({
            id: state.nextCommentId++,
            body,
            user: { login: BOT },
          });
          return { data: {} };
        }),
        updateComment: call(({ comment_id, body }) => {
          for (const [number, item] of state.issues) {
            const comment = item.comments.find(({ id }) => id === comment_id);
            if (comment) {
              state.writes.push({ type: 'update', issue: number, body });
              comment.body = body;
            }
          }
          return { data: {} };
        }),
        addLabels: call(({ issue_number, labels }) => {
          state.writes.push({ type: 'addLabel', issue: issue_number });
          labels.forEach((name) => issue(issue_number).labels.add(name));
          return { data: {} };
        }),
        removeLabel: call(({ issue_number, name }) => {
          state.writes.push({ type: 'removeLabel', issue: issue_number });
          issue(issue_number).labels.delete(name);
          return { data: {} };
        }),
        getLabel: call(() => ({ data: {} })),
        createLabel: call(() => ({ data: {} })),
      },
    },
  };
  return { github, state, issue };
}

describe('run', () => {
  const cwd = process.cwd();
  let directory;
  let cachePath;
  const git = (...args) =>
    execFileSync('git', args, { cwd: directory, encoding: 'utf8' }).trim();
  const write = (path, content) => {
    mkdirSync(join(directory, path, '..'), { recursive: true });
    writeFileSync(join(directory, path), content);
  };
  const setVersion = (
    version,
    name = '@siemens/ix',
    dir = 'packages/core',
    extra = {}
  ) =>
    write(`${dir}/package.json`, JSON.stringify({ name, version, ...extra }));
  const currentBranch = () => git('rev-parse', '--abbrev-ref', 'HEAD');
  /** Commits on the current branch and moves its origin ref, returns the commit sha. */
  const commit = (message) => {
    git('add', '-A');
    git('commit', '-q', '--allow-empty', '-m', message);
    git('update-ref', `refs/remotes/origin/${currentBranch()}`, 'HEAD');
    return git('rev-parse', 'HEAD');
  };
  /**
   * Squash merges a PR without a changeset. `issues` are closed with a keyword in the description,
   * `sidebar` only with a link in the Development sidebar.
   */
  const mergeFix = (
    fake,
    prNumber,
    issues,
    { sidebar = [], keyword = 'Closes', changeset = true } = {}
  ) => {
    write(`src/fix-${prNumber}.ts`, `export const fix = ${prNumber};`);
    if (changeset) {
      write(
        `.changeset/fix-${prNumber}.md`,
        `---\n'@siemens/ix': patch\n---\n\nFix ${prNumber}`
      );
    }
    const sha = commit(`fix (#${prNumber})`);
    fake.state.prs.set(sha, {
      number: prNumber,
      base: currentBranch(),
      body: issues.map((number) => `${keyword} #${number}`).join('\n'),
      sidebar,
    });
    return sha;
  };
  const release = (fake, version) => {
    for (const file of readdirSync(join(directory, '.changeset'))) {
      if (file.endsWith('.md')) {
        rmSync(join(directory, '.changeset', file));
      }
    }
    setVersion(version);
    commit(`Version Packages ${version}`);
    fake.state.releases.add(`@siemens/ix@${version}`);
  };
  const runOnce = (fake, options = {}) => {
    const notices = [];
    return run({
      github: fake.github,
      context: { repo: { owner: 'siemens', repo: 'ix' } },
      core: {
        info: () => {},
        notice: (text) => notices.push(text),
        error: (text) => {
          throw new Error(text);
        },
      },
      branches: ['main'],
      dryRun: false,
      operationsPerRun: 100,
      cachePath,
      writeDelayMs: 0,
      ...options,
    }).then(() => notices);
  };
  const commentStates = (fake, number) =>
    fake.issue(number).comments.map(({ body }) => parseMarker(body).state);

  before(() => {
    directory = mkdtempSync(join(tmpdir(), 'issue-release-status-'));
    process.chdir(directory);
  });
  after(() => {
    process.chdir(cwd);
    rmSync(directory, { recursive: true, force: true });
  });
  beforeEach(() => {
    rmSync(directory, { recursive: true, force: true });
    mkdirSync(directory);
    process.chdir(directory);
    cachePath = join(directory, '..', `${directory.split('/').pop()}.json`);
    rmSync(cachePath, { force: true });
    git('init', '-q', '-b', 'main');
    git('config', 'user.email', 'test@example.com');
    git('config', 'user.name', 'test');
    write('.changeset/config.json', JSON.stringify({ fixed: [] }));
    setVersion('6.0.0');
    commit('initial');
  });

  it('announces the release after the Version Packages merge', async () => {
    const fake = fakeGithub();
    mergeFix(fake, 101, [1]);
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 1), ['pending']);
    assert.ok(fake.issue(1).labels.has('Status: Pending release'));

    release(fake, '6.0.1');
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 1), ['superseded', 'released']);
    assert.match(fake.issue(1).comments[1].body, /@siemens\/ix@6\.0\.1/);
    assert.equal(fake.issue(1).labels.size, 0);

    fake.state.writes = [];
    await runOnce(fake);
    assert.deepEqual(fake.state.writes, []);
  });

  it('finds issues by Fixes, Resolves and the Development sidebar', async () => {
    const fake = fakeGithub();
    mergeFix(fake, 101, [1], { keyword: 'Fixes' });
    mergeFix(fake, 102, [2], { keyword: 'Resolves' });
    mergeFix(fake, 103, [], { sidebar: [3] });
    await runOnce(fake);
    for (const number of [1, 2, 3]) {
      assert.deepEqual(commentStates(fake, number), ['pending']);
    }
  });

  it('reads every page of sidebar links', async () => {
    const fake = fakeGithub();
    const sidebar = Array.from({ length: 120 }, (_, index) => index + 1);
    mergeFix(fake, 101, [], { sidebar });
    await runOnce(fake, { operationsPerRun: 2000 });
    assert.deepEqual(commentStates(fake, 120), ['pending']);
  });

  it('ignores pull requests without a changeset', async () => {
    const fake = fakeGithub();
    mergeFix(fake, 101, [1], { changeset: false });
    mergeFix(fake, 102, [2]);
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 1), []);
    assert.deepEqual(commentStates(fake, 2), ['pending']);
  });

  it('ignores pull requests merged into another branch', async () => {
    const fake = fakeGithub();
    const sha = mergeFix(fake, 101, [1]);
    fake.state.prs.get(sha).base = 'release-5.3.0';
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 1), []);
  });

  it('resolves many commits with few requests', async () => {
    const fake = fakeGithub();
    for (let pr = 1; pr <= 30; pr++) {
      mergeFix(fake, 100 + pr, []);
    }
    await runOnce(fake);
    // 31 commits (with the initial one) in batches of 20
    assert.equal(fake.state.graphqlRequests, 2);
  });

  it('shows every package bumped by the release', async () => {
    write(
      '.changeset/config.json',
      JSON.stringify({ fixed: [['@siemens/ix', '@siemens/ix-react']] })
    );
    setVersion('6.0.0', '@siemens/ix-react', 'packages/react');
    setVersion('6.0.0', '@siemens/ix-aggrid', 'packages/aggrid');
    setVersion('1.0.0', 'test-app', 'packages/test-app', { private: true });
    commit('more packages');
    const fake = fakeGithub();
    mergeFix(fake, 101, [1]);
    setVersion('6.0.1', '@siemens/ix-react', 'packages/react');
    setVersion('6.0.1', '@siemens/ix-aggrid', 'packages/aggrid');
    setVersion('1.0.1', 'test-app', 'packages/test-app', { private: true });
    fake.state.releases.add('@siemens/ix-aggrid@6.0.1');
    release(fake, '6.0.1');
    await runOnce(fake);
    const body = fake.issue(1).comments[0].body;
    assert.deepEqual(parseMarker(body).releases, [
      '@siemens/ix-aggrid@6.0.1',
      '@siemens/ix@6.0.1',
    ]);
    assert.doesNotMatch(body, /test-app|ix-react/);
  });

  /** An LTS branch from the initial commit, its last commit made at the given time. */
  const ltsBranch = (branch, version, date = new Date()) => {
    git('checkout', '-q', '-b', branch);
    git('reset', '-q', '--hard', git('rev-list', '--max-parents=0', 'HEAD'));
    setVersion(version);
    git('add', '-A');
    execFileSync('git', ['commit', '-q', '-m', `start ${branch}`], {
      cwd: directory,
      env: { ...process.env, GIT_COMMITTER_DATE: date.toISOString() },
    });
    git('update-ref', `refs/remotes/origin/${branch}`, 'HEAD');
  };

  it('lists main and the LTS branches with recent commits', () => {
    const old = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000);
    ltsBranch('release-5.2.2', '5.2.2', old);
    ltsBranch('release-5.3.0', '5.3.0');
    git('update-ref', 'refs/remotes/origin/changeset-release/main', 'HEAD');
    git('update-ref', 'refs/remotes/origin/release-registry/x', 'HEAD');
    assert.deepEqual(listActiveBranches(), ['main', 'release-5.3.0']);
  });

  it('announces a fix released on main and on an LTS branch separately', async () => {
    const fake = fakeGithub();
    mergeFix(fake, 101, [1]);
    ltsBranch('release-5.3.0', '5.3.1');
    mergeFix(fake, 102, [1]);
    await runOnce(fake, { branches: undefined });
    assert.deepEqual(commentStates(fake, 1), ['pending', 'pending']);

    release(fake, '5.3.2');
    await runOnce(fake, { branches: undefined });
    assert.deepEqual(commentStates(fake, 1), [
      'pending',
      'superseded',
      'released',
    ]);
    assert.ok(fake.issue(1).labels.has('Status: Pending release'));

    git('checkout', '-q', 'main');
    release(fake, '6.0.1');
    await runOnce(fake, { branches: undefined });
    assert.deepEqual(commentStates(fake, 1), [
      'superseded',
      'superseded',
      'released',
      'released',
    ]);
    assert.match(fake.issue(1).comments[2].body, /5\.3\.2/);
    assert.match(fake.issue(1).comments[3].body, /6\.0\.1/);
    assert.equal(fake.issue(1).labels.size, 0);
  });

  it('announces a release that is followed by more commits', async () => {
    const fake = fakeGithub();
    await runOnce(fake);
    mergeFix(fake, 101, [1]);
    release(fake, '6.0.1');
    mergeFix(fake, 102, [2]);
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 1), ['released']);
    assert.deepEqual(commentStates(fake, 2), ['pending']);
  });

  it('announces only the latest release on the first run', async () => {
    const fake = fakeGithub();
    mergeFix(fake, 100, [9]);
    release(fake, '6.0.1');
    mergeFix(fake, 101, [1]);
    release(fake, '6.0.2');
    commit('docs');
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 1), ['released']);
    assert.deepEqual(commentStates(fake, 9), []);
  });

  it('waits for the release to be published', async () => {
    const fake = fakeGithub();
    await runOnce(fake);
    mergeFix(fake, 101, [1]);
    release(fake, '6.0.1');
    fake.state.releases.delete('@siemens/ix@6.0.1');
    commit('docs');
    await runOnce(fake);
    await runOnce(fake);
    assert.deepEqual(
      fake.issue(1).comments.filter(({ body }) => /6\.0\.1/.test(body)),
      []
    );

    fake.state.releases.add('@siemens/ix@6.0.1');
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 1).at(-1), 'released');
  });

  it('finds the release of a pending issue after the cache was lost', async () => {
    const fake = fakeGithub();
    mergeFix(fake, 101, [1]);
    await runOnce(fake);
    release(fake, '6.0.1');
    mergeFix(fake, 102, []);
    release(fake, '6.0.2');
    rmSync(cachePath);
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 1), ['superseded', 'released']);
    assert.match(fake.issue(1).comments[1].body, /6\.0\.1/);
  });

  it('does not treat a moved package as a release', async () => {
    const fake = fakeGithub();
    mergeFix(fake, 101, [1]);
    git('mv', 'packages/core', 'packages/core-next');
    commit('move core');
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 1), ['pending']);
  });

  it('comments once a locked issue is unlocked', async () => {
    const fake = fakeGithub();
    mergeFix(fake, 101, [1]);
    fake.issue(1).locked = true;
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 1), []);

    fake.issue(1).locked = false;
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 1), ['pending']);
  });

  it('never exceeds the request budget and continues in the next run', async () => {
    const fake = fakeGithub({ pageSize: 2 });
    for (let number = 1; number <= 6; number++) {
      mergeFix(fake, 100 + number, [number]);
    }
    const budget = 20;
    const notices = await runOnce(fake, { operationsPerRun: budget });
    assert.ok(fake.state.requests <= budget);
    assert.match(notices.join(), /limit of 20 API requests/);

    for (let runs = 0; runs < 5; runs++) {
      fake.state.requests = 0;
      await runOnce(fake, { operationsPerRun: budget });
      assert.ok(fake.state.requests <= budget);
    }
    for (let number = 1; number <= 6; number++) {
      assert.deepEqual(commentStates(fake, number), ['pending']);
    }
  });

  it('stops inside a paginated call once the budget is spent', async () => {
    const fake = fakeGithub({ pageSize: 2 });
    for (let number = 1; number <= 40; number++) {
      fake.issue(number).labels.add('Status: Pending release');
    }
    const notices = await runOnce(fake, { operationsPerRun: 10 });
    assert.equal(fake.state.requests, 10);
    assert.match(notices.join(), /limit of 10 API requests/);
  });

  it('rejects budgets that cannot update a single issue', async () => {
    await assert.rejects(
      runOnce(fakeGithub(), { operationsPerRun: 7 }),
      /at least 8/
    );
  });
});
