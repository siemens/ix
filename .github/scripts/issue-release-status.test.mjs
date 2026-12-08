/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 */

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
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
  parseChangesetPackages,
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

describe('parseChangesetPackages', () => {
  it('reads quoted and unquoted package entries', () => {
    const content = `---\n'@siemens/ix': patch\n"@siemens/ix-aggrid": minor # theme\n@siemens/ix-react: major\n---\n\nFixes #1`;
    assert.deepEqual(parseChangesetPackages(content), [
      '@siemens/ix',
      '@siemens/ix-aggrid',
      '@siemens/ix-react',
    ]);
  });

  it('returns nothing for empty changesets and invalid entries', () => {
    assert.deepEqual(parseChangesetPackages('---\n---\n\nInternal'), []);
    assert.deepEqual(parseChangesetPackages('---\n$(evil): patch\n---'), []);
    assert.deepEqual(parseChangesetPackages('no front matter'), []);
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
    const data = { v: 1, state: 'pending', branch: 'main', changesets: ['a'] };
    assert.deepEqual(parseMarker(`${renderMarker(data)}\ntext`), data);
  });

  it('rejects malformed or foreign markers', () => {
    assert.equal(parseMarker('no marker'), null);
    assert.equal(parseMarker('<!-- ix-release-status {broken -->'), null);
    assert.equal(
      parseMarker(
        renderMarker({ v: 1, state: 'pending', branch: 'evil', changesets: [] })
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
    changesets: ['fix-a'],
    prs: [100],
    predicted: [{ name: '@siemens/ix', version: '6.0.1' }],
    versionPr: 3031,
  };
  const pendingBody = renderPendingComment({ branch: 'main', ...pending });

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
      pending: {
        ...pending,
        predicted: [{ name: '@siemens/ix', version: '6.1.0' }],
      },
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
      released: [
        {
          changesets: ['fix-a'],
          packages: [{ name: '@siemens/ix', version: '6.1.0' }],
        },
      ],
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

  it('announces a release only once', () => {
    const released = [
      {
        changesets: ['fix-a'],
        packages: [{ name: '@siemens/ix', version: '6.1.0' }],
      },
    ];
    const { ops } = planIssue({
      branch: 'main',
      repoFullName,
      pending: null,
      released,
      comments: [
        {
          id: 2,
          body: renderReleasedComment({
            branch: 'main',
            changesets: ['fix-a'],
            released: released[0].packages,
            repoFullName,
          }),
        },
      ],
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
      released: [
        {
          changesets: ['fix-a'],
          packages: [{ name: '@siemens/ix', version: '6.1.0' }],
        },
      ],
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

  it('waits while a consumed changeset is not published yet', () => {
    const { ops } = planIssue({
      branch: 'main',
      repoFullName,
      pending: null,
      released: [],
      comments: [{ id: 1, body: pendingBody }],
      hasLabel: true,
    });
    assert.deepEqual(ops, []);
  });

  const releasedComment = (changesets, packages, branch = 'main') => ({
    id: 2,
    body: renderReleasedComment({
      branch,
      changesets,
      released: packages,
      repoFullName,
    }),
  });
  const ix = (version) => ({ name: '@siemens/ix', version });

  it('announces a version once even when its changesets are found in separate runs', () => {
    const { ops } = planIssue({
      branch: 'main',
      repoFullName,
      pending: null,
      released: [{ changesets: ['fix-a', 'fix-b'], packages: [ix('6.0.1')] }],
      comments: [releasedComment(['fix-a'], [ix('6.0.1')])],
      hasLabel: false,
    });
    assert.deepEqual(ops, []);
  });

  it('announces only the packages of a release that are not announced yet', () => {
    const aggrid = { name: '@siemens/ix-aggrid', version: '6.0.1' };
    const { ops } = planIssue({
      branch: 'main',
      repoFullName,
      pending: null,
      released: [
        { changesets: ['fix-a', 'fix-b'], packages: [aggrid, ix('6.0.1')] },
      ],
      comments: [releasedComment(['fix-a'], [ix('6.0.1')])],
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
      released: [{ changesets: ['fix-lts'], packages: [ix('5.3.1')] }],
      comments: [releasedComment(['fix-a'], [ix('6.0.1')])],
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
        { changesets: ['fix-a'], packages: [ix('6.0.1')] },
        { changesets: ['fix-b'], packages: [ix('6.0.2')] },
      ],
      comments: [releasedComment(['fix-a'], [ix('6.0.1')])],
      hasLabel: false,
    });
    assert.deepEqual(
      followUp.ops.map((op) => parseMarker(op.body).releases),
      [['@siemens/ix@6.0.2']]
    );
  });

  it('keeps tracking a consumed changeset until its release is published', () => {
    const both = renderPendingComment({
      branch: 'main',
      ...pending,
      changesets: ['fix-a', 'fix-b'],
    });
    const stillPending = planIssue({
      branch: 'main',
      repoFullName,
      pending,
      released: [],
      unresolved: ['fix-b'],
      comments: [{ id: 1, body: both }],
      hasLabel: true,
    });
    assert.deepEqual(stillPending.ops, []);
    assert.deepEqual(stillPending.tracked, ['fix-a', 'fix-b']);

    const partlyReleased = planIssue({
      branch: 'main',
      repoFullName,
      pending: null,
      released: [{ changesets: ['fix-a'], packages: [ix('6.0.1')] }],
      unresolved: ['fix-b'],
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
      changesets: ['fix-b'],
    });
    assert.deepEqual(partlyReleased.tracked, ['fix-b']);
  });

  it('marks the pending comment as withdrawn when the change was reverted', () => {
    const { ops } = planIssue({
      branch: 'main',
      repoFullName,
      pending: null,
      released: [],
      withdrawn: ['fix-a'],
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
          changesets: ['fix-a'],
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
              'not-a-sha': { number: 11, issues: [3] },
              ['c'.repeat(40)]: { number: 12, issues: ['$(rm -rf)'] },
            },
            issues: {
              5: { fingerprint, pending: ['fix-a'] },
              6: { fingerprint: null, pending: [] },
              7: { fingerprint: 'evil', pending: [] },
              8: { fingerprint, pending: ['../x'] },
            },
          },
          'release-5.3.0': {
            prs: 'evil',
            cursor: sha,
            consumed: {
              'fix-a': { commit: sha, at: 1 },
              'fix-b': { commit: 'evil', at: 1 },
              'fix-c': { commit: sha, at: '1' },
            },
          },
          'feature/x': { prs: {}, issues: {} },
        },
      })
    );
    assert.deepEqual(Object.keys(cache.branches), ['main', 'release-5.3.0']);
    assert.deepEqual(cache.branches.main.prs, {
      [sha]: { number: 10, issues: [1, 2] },
    });
    assert.deepEqual(Object.keys(cache.branches.main.issues), ['5', '6']);
    assert.deepEqual(cache.branches['release-5.3.0'], {
      prs: {},
      issues: {},
      cursor: sha,
      consumed: { 'fix-a': { commit: sha, at: 1 } },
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
    changesets: ['b', 'a'],
    prs: [2, 1],
    predicted: [{ name: '@siemens/ix', version: '6.1.0' }],
    versionPr: 3031,
  };

  it('ignores ordering and changes with the predicted version', () => {
    const base = { branch: 'main', released: [], withdrawn: [] };
    const fingerprint = issueFingerprint({ ...base, pending });
    assert.equal(
      issueFingerprint({
        ...base,
        pending: { ...pending, changesets: ['a', 'b'], prs: [1, 2] },
      }),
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
    prs: new Map(), // commit sha -> { number, body, base }
    releases: new Set(),
    issues: new Map(), // number -> { labels: Set, comments: [], locked }
    requests: 0,
    writes: [],
    nextCommentId: 1,
  };
  const hooks = [];
  const call = (fn) => async (params) => {
    for (const hook of hooks) {
      hook();
    }
    state.requests++;
    return fn(params);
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
  const github = {
    hook: { before: (_name, fn) => hooks.push(fn) },
    graphql: call(() => ({
      repository: {
        pullRequest: {
          closingIssuesReferences: {
            nodes: [],
            pageInfo: { hasNextPage: false, endCursor: null },
          },
        },
      },
    })),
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
        listPullRequestsAssociatedWithCommit: call(({ commit_sha }) => {
          const pr = state.prs.get(commit_sha);
          return {
            data: pr
              ? [{ ...pr, merged_at: '2026-01-01', base: { ref: pr.base } }]
              : [],
          };
        }),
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
  const setVersion = (version) =>
    write(
      'packages/core/package.json',
      JSON.stringify({ name: '@siemens/ix', version })
    );
  const currentBranch = () => git('rev-parse', '--abbrev-ref', 'HEAD');
  /** Commits on the current branch and moves its origin ref, returns the commit sha. */
  const commit = (message) => {
    git('add', '-A');
    git('commit', '-q', '--allow-empty', '-m', message);
    git('update-ref', `refs/remotes/origin/${currentBranch()}`, 'HEAD');
    return git('rev-parse', 'HEAD');
  };
  /** Merges a PR with one changeset that closes the given issues. */
  const mergeFix = (fake, id, prNumber, issues) => {
    write(`.changeset/${id}.md`, `---\n'@siemens/ix': patch\n---\n\nFix`);
    const sha = commit(`fix ${id}`);
    fake.state.prs.set(sha, {
      number: prNumber,
      base: currentBranch(),
      body: issues.map((number) => `Closes #${number}`).join('\n'),
    });
  };
  const release = (fake, version, ids) => {
    ids.forEach((id) => rmSync(join(directory, `.changeset/${id}.md`)));
    setVersion(version);
    commit(`Version Packages ${version}`);
    fake.state.releases.add(`@siemens/ix@${version}`);
  };
  const runOnce = (fake, options = {}) => {
    const notices = [];
    return run({
      github: fake.github,
      context: { repo: { owner: 'siemens', repo: 'ix' } },
      core: { info: () => {}, notice: (text) => notices.push(text) },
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
    mergeFix(fake, 'fix-a', 101, [1]);
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 1), ['pending']);
    assert.ok(fake.issue(1).labels.has('Status: Pending release'));

    release(fake, '6.0.1', ['fix-a']);
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 1), ['superseded', 'released']);
    assert.equal(fake.issue(1).labels.size, 0);

    fake.state.writes = [];
    await runOnce(fake);
    assert.deepEqual(fake.state.writes, []);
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
    mergeFix(fake, 'fix-main', 101, [1]);
    ltsBranch('release-5.3.0', '5.3.1');
    mergeFix(fake, 'fix-lts', 102, [1]);
    await runOnce(fake, { branches: undefined });
    assert.deepEqual(commentStates(fake, 1), ['pending', 'pending']);

    release(fake, '5.3.2', ['fix-lts']);
    await runOnce(fake, { branches: undefined });
    assert.deepEqual(commentStates(fake, 1), [
      'pending',
      'superseded',
      'released',
    ]);
    assert.ok(fake.issue(1).labels.has('Status: Pending release'));

    git('checkout', '-q', 'main');
    release(fake, '6.0.1', ['fix-main']);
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
    mergeFix(fake, 'fix-a', 101, [1]);
    release(fake, '6.0.1', ['fix-a']);
    commit('docs');
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 1), ['released']);
  });

  it('announces the latest release on the first run', async () => {
    const fake = fakeGithub();
    mergeFix(fake, 'fix-a', 101, [1]);
    release(fake, '6.0.1', ['fix-a']);
    commit('docs');
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 1), ['released']);
  });

  it('waits for the release to be published', async () => {
    const fake = fakeGithub();
    await runOnce(fake);
    mergeFix(fake, 'fix-a', 101, [1]);
    release(fake, '6.0.1', ['fix-a']);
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

  it('announces a release after the package directory moved', async () => {
    const fake = fakeGithub();
    mergeFix(fake, 'fix-a', 101, [1]);
    await runOnce(fake);
    release(fake, '6.0.1', ['fix-a']);
    git('mv', 'packages/core', 'packages/core-next');
    commit('move core');
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 1), ['superseded', 'released']);
  });

  it('comments once a locked issue is unlocked', async () => {
    const fake = fakeGithub();
    mergeFix(fake, 'fix-a', 101, [1]);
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
      mergeFix(fake, `fix-${number}`, 100 + number, [number]);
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
      runOnce(fakeGithub(), { operationsPerRun: 8 }),
      /at least 9/
    );
  });
});
