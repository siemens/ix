/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 */

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdtempSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, describe, it } from 'node:test';
import {
  assertBranch,
  BudgetExhaustedError,
  changelogPullRequests,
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
      parseClosingIssues(
        'Closes #0 and fixes #99999999999999999999',
        repoFullName
      ),
      []
    );
  });

  it('ignores closing keywords in HTML comments and code', () => {
    const body = [
      '<!-- Keep "Closes #1" for every issue -->',
      'Closes #2, see `Fixes #3`.',
      '```md',
      'Fixes #4',
      '```',
      '~~~',
      'Resolves #5',
      '~~~',
      'Fixes #6',
      '<!-- unterminated Closes #7',
    ].join('\n');
    assert.deepEqual(parseClosingIssues(body, repoFullName), [2, 6]);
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

  it('names the group by the wrapper when only the wrapper changed', () => {
    assert.deepEqual(
      displayPackages({ '@siemens/ix-vue': '6.1.0' }, fixedGroups),
      [{ name: '@siemens/ix-vue', version: '6.1.0' }]
    );
  });
});

describe('changelogPullRequests', () => {
  const changelog = [
    '# @siemens/ix',
    '',
    '## 6.1.0',
    '',
    '### Minor Changes',
    '',
    '- [#12](https://github.com/siemens/ix/pull/12) [`abc1234`](https://github.com/siemens/ix/commit/abc1234) Thanks [@a](https://github.com/a)! - Feature',
    '  - [#99](https://github.com/siemens/ix/pull/99) nested, not an entry',
    '',
    '### Patch Changes',
    '',
    '- [#11](https://github.com/siemens/ix/pull/11) Fix, see [#98](https://github.com/siemens/ix/pull/98)',
    '- [#13](https://github.com/other/repo/pull/13) Foreign',
    '- [#14](https://github.com/siemens/ix/pull/15) Mismatch',
    '- Updated dependencies [`abc1234`]',
    '',
    '## 6.0.0',
    '',
    '- [#10](https://github.com/siemens/ix/pull/10) Older',
  ].join('\n');

  it('reads the top-level entries of one version', () => {
    assert.deepEqual(
      changelogPullRequests(changelog, '6.1.0', repoFullName),
      [11, 12]
    );
    assert.deepEqual(changelogPullRequests(changelog, '6.0.0', repoFullName), [
      10,
    ]);
  });

  it('returns null without a section for the version', () => {
    assert.equal(changelogPullRequests(changelog, '6.0.1', repoFullName), null);
    assert.equal(changelogPullRequests(null, '6.0.1', repoFullName), null);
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
    // The visible text drops the shipped PR and its outdated prediction.
    assert.match(partlyReleased.ops[1].body, /change from #101 is merged/);
    assert.doesNotMatch(partlyReleased.ops[1].body, /#100|predicted/);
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
  const fingerprint = 'b'.repeat(64);

  it('keeps valid entries and drops anything unexpected', () => {
    const cache = parseCache(
      JSON.stringify({
        v: 1,
        branches: {
          main: {
            done: [3031, 2748],
            published: ['@siemens/ix@6.0.1'],
            issues: {
              5: { fingerprint, pending: [10] },
              6: { fingerprint: null, pending: [] },
              7: { fingerprint: 'evil', pending: [] },
              8: { fingerprint, pending: ['../x'] },
            },
          },
          'release-5.3.0': {
            done: ['$(rm -rf)'],
            published: ['$(rm -rf)@1.0.0'],
            issues: 'evil',
          },
          'feature/x': { done: [], issues: {} },
        },
      })
    );
    assert.deepEqual(Object.keys(cache.branches), ['main', 'release-5.3.0']);
    assert.deepEqual(cache.branches.main.done, [3031, 2748]);
    assert.deepEqual(cache.branches.main.published, ['@siemens/ix@6.0.1']);
    assert.deepEqual(Object.keys(cache.branches.main.issues), ['5', '6']);
    assert.deepEqual(cache.branches['release-5.3.0'], {
      issues: {},
      done: null,
      published: [],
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
const PACKAGE_DIRS = {
  '@siemens/ix': 'packages/core',
  '@siemens/ix-react': 'packages/react',
  '@siemens/ix-aggrid': 'packages/aggrid',
  'test-app': 'packages/test-app',
};

function fakeGithub({ pageSize = 100 } = {}) {
  const state = {
    prs: new Map(), // number -> { body, sidebar: number[] }
    versionPrs: [], // Version Packages PRs, as returned by pulls.list
    nextVersionPr: 3000,
    clock: Date.now() - 60 * 60 * 1000,
    issues: new Map(), // number -> { labels: Set, comments: [], locked }
    releases: new Set(), // tags with a GitHub release
    releaseChecks: [],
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
  const page = (items, number = 1) =>
    items.slice((number - 1) * pageSize, number * pageSize);
  const references = (pr, first, after) => {
    const start = after ? Number(after) : 0;
    const nodes = pr.sidebar.slice(start, start + first);
    const end = start + nodes.length;
    return {
      nodes: nodes.map((number) => ({
        number,
        repository: { nameWithOwner: 'siemens/ix' },
      })),
      pageInfo: {
        hasNextPage: end < pr.sidebar.length,
        endCursor: String(end),
      },
    };
  };
  const github = {
    hook: { before: (_name, fn) => hooks.push(fn) },
    graphql: call((query, variables) => {
      state.graphqlRequests++;
      if ('after' in variables) {
        return {
          repository: {
            pullRequest: {
              closingIssuesReferences: references(
                state.prs.get(variables.number),
                100,
                variables.after
              ),
            },
          },
        };
      }
      const repository = {};
      let missing = false;
      for (const [key, number] of Object.entries(variables)) {
        if (!/^p\d+$/.test(key)) {
          continue;
        }
        const pr = state.prs.get(number);
        missing ||= !pr;
        repository[key] = pr && {
          number,
          body: pr.body,
          closingIssuesReferences: references(pr, 50),
        };
      }
      if (missing) {
        throw Object.assign(new Error('Could not resolve to a PullRequest'), {
          data: { repository },
          errors: [{ type: 'NOT_FOUND' }],
        });
      }
      return { repository };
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
          state.releaseChecks.push(tag);
          if (!state.releases.has(tag)) {
            throw Object.assign(new Error('Not Found'), { status: 404 });
          }
          return { data: {} };
        }),
      },
      pulls: {
        list: call(({ state: prState, base, head, per_page }) => ({
          data: state.versionPrs
            .filter(
              (pr) =>
                pr.state === prState &&
                pr.base === base &&
                head === `siemens:changeset-release/${base}`
            )
            .reverse()
            .slice(0, per_page),
        })),
      },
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
  const read = (path) =>
    existsSync(join(directory, path))
      ? readFileSync(join(directory, path), 'utf8')
      : null;
  const setVersion = (version, name = '@siemens/ix', extra = {}) =>
    write(
      `${PACKAGE_DIRS[name]}/package.json`,
      JSON.stringify({ name, version, ...extra })
    );
  const currentBranch = () => git('rev-parse', '--abbrev-ref', 'HEAD');
  /** Commits on the current branch and moves its origin ref, returns the commit sha. */
  const commit = (message) => {
    git('add', '-A');
    git('commit', '-q', '--allow-empty', '-m', message);
    git('update-ref', `refs/remotes/origin/${currentBranch()}`, 'HEAD');
    return git('rev-parse', 'HEAD');
  };
  /**
   * Squash merges a PR with a changeset for `packages`. `issues` are closed with a keyword in the
   * description, which GitHub turns into sidebar links on main only. `sidebar` adds links.
   */
  const mergeFix = (
    fake,
    prNumber,
    issues,
    {
      sidebar = [],
      keyword = 'Closes',
      packages = ['@siemens/ix'],
      changeset = true,
    } = {}
  ) => {
    write(`src/fix-${prNumber}.ts`, `export const fix = ${prNumber};`);
    if (changeset) {
      write(
        `.changeset/fix-${prNumber}.md`,
        `---\n${packages
          .map((name) => `'${name}': patch`)
          .join('\n')}\n---\n\nFix ${prNumber}`
      );
    }
    commit(`fix (#${prNumber})`);
    fake.state.prs.set(prNumber, {
      body: issues.map((number) => `${keyword} #${number}`).join('\n'),
      sidebar: [...(currentBranch() === 'main' ? issues : []), ...sidebar],
    });
  };
  /**
   * Opens or updates the Version Packages PR of the current branch like changesets does: consumes
   * the changesets, bumps the packages to `versions` and adds a changelog section to each.
   */
  const openVersionPr = (fake, versions) => {
    const base = currentBranch();
    const changesets = readdirSync(join(directory, '.changeset')).filter(
      (file) => /^fix-\d+\.md$/.test(file)
    );
    const entries = {};
    for (const file of changesets) {
      const pr = Number(file.match(/\d+/)[0]);
      for (const [, name] of read(`.changeset/${file}`).matchAll(
        /^'(.+)': patch$/gm
      )) {
        (entries[name] ??= []).push(pr);
      }
    }
    git('checkout', '-q', '-B', `changeset-release/${base}`);
    changesets.forEach((file) => rmSync(join(directory, '.changeset', file)));
    for (const [name, version] of Object.entries(versions)) {
      const dir = PACKAGE_DIRS[name];
      const manifest = JSON.parse(read(`${dir}/package.json`));
      write(`${dir}/package.json`, JSON.stringify({ ...manifest, version }));
      const [title, ...rest] = (
        read(`${dir}/CHANGELOG.md`) ?? `# ${name}\n`
      ).split('\n');
      const items = (entries[name] ?? [])
        .sort((a, b) => a - b)
        .map(
          (pr) =>
            `- [#${pr}](https://github.com/siemens/ix/pull/${pr}) [\`abc1234\`](https://github.com/siemens/ix/commit/abc1234) Thanks [@dev](https://github.com/dev)! - Fix ${pr}`
        );
      write(
        `${dir}/CHANGELOG.md`,
        [
          title,
          '',
          `## ${version}`,
          '',
          '### Patch Changes',
          '',
          ...items,
          '- Updated dependencies [`abc1234`]',
          ...rest,
        ].join('\n')
      );
    }
    const sha = commit('Version Packages');
    git('checkout', '-q', base);
    let pr = fake.state.versionPrs.find(
      (item) => item.base === base && item.state === 'open'
    );
    if (!pr) {
      pr = { number: fake.state.nextVersionPr++, base, state: 'open' };
      fake.state.versionPrs.push(pr);
    }
    Object.assign(pr, { head: { sha }, versions });
    return pr.number;
  };
  /**
   * Squash merges the Version Packages PR of the current branch, tags the packages and creates
   * their GitHub releases.
   */
  const mergeVersionPr = (fake, { untagged = [], unreleased = [] } = {}) => {
    const base = currentBranch();
    const pr = fake.state.versionPrs.find(
      (item) => item.base === base && item.state === 'open'
    );
    git('merge', '-q', '--squash', `changeset-release/${base}`);
    const sha = commit(`Version Packages (#${pr.number})`);
    fake.state.clock += 1000;
    Object.assign(pr, {
      state: 'closed',
      merged_at: new Date(fake.state.clock).toISOString(),
      merge_commit_sha: sha,
    });
    for (const [name, version] of Object.entries(pr.versions)) {
      if (!untagged.includes(name)) {
        git('update-ref', `refs/tags/${name}@${version}`, sha);
        if (!unreleased.includes(name)) {
          fake.state.releases.add(`${name}@${version}`);
        }
      }
    }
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
  const LABEL = 'Status: Pending release';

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
    // Tags are read with `git ls-remote origin`.
    git('remote', 'add', 'origin', directory);
    write('.changeset/config.json', JSON.stringify({ fixed: [] }));
    write('.changeset/README.md', 'Changesets');
    setVersion('6.0.0');
    commit('initial');
  });

  it('announces the predicted and then the released version', async () => {
    const fake = fakeGithub();
    mergeFix(fake, 101, [1]);
    const versionPr = openVersionPr(fake, { '@siemens/ix': '6.0.1' });
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 1), ['pending']);
    const pending = fake.issue(1).comments[0].body;
    assert.match(pending, /`@siemens\/ix@6\.0\.1`/);
    assert.match(pending, new RegExp(`Tracking: #${versionPr}`));
    assert.ok(fake.issue(1).labels.has(LABEL));

    mergeVersionPr(fake);
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 1), ['superseded', 'released']);
    assert.match(fake.issue(1).comments[1].body, /@siemens\/ix@6\.0\.1/);
    assert.equal(fake.issue(1).labels.size, 0);

    fake.state.writes = [];
    await runOnce(fake);
    assert.deepEqual(fake.state.writes, []);
  });

  it('updates the predicted version when the Version Packages PR changes', async () => {
    const fake = fakeGithub();
    mergeFix(fake, 101, [1]);
    openVersionPr(fake, { '@siemens/ix': '6.0.1' });
    await runOnce(fake);
    mergeFix(fake, 102, []);
    openVersionPr(fake, { '@siemens/ix': '6.1.0' });
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 1), ['pending']);
    assert.match(fake.issue(1).comments[0].body, /`@siemens\/ix@6\.1\.0`/);
  });

  it('reads sidebar links, and closing keywords on LTS branches only', async () => {
    const fake = fakeGithub();
    mergeFix(fake, 101, [1], { keyword: 'Fixes' });
    mergeFix(fake, 102, [2]);
    fake.state.prs.get(102).sidebar = [];
    openVersionPr(fake, { '@siemens/ix': '6.0.1' });
    ltsBranch('release-5.3.0', '5.3.0');
    mergeFix(fake, 103, [3], { keyword: 'Resolves' });
    openVersionPr(fake, { '@siemens/ix': '5.3.1' });
    await runOnce(fake, { branches: undefined });
    assert.deepEqual(commentStates(fake, 1), ['pending']);
    assert.deepEqual(commentStates(fake, 2), []);
    assert.deepEqual(commentStates(fake, 3), ['pending']);
  });

  it('reads every page of sidebar links', async () => {
    const fake = fakeGithub();
    const sidebar = Array.from({ length: 120 }, (_, index) => index + 1);
    mergeFix(fake, 101, [], { sidebar });
    openVersionPr(fake, { '@siemens/ix': '6.0.1' });
    await runOnce(fake, { operationsPerRun: 2000 });
    assert.deepEqual(commentStates(fake, 120), ['pending']);
  });

  it('ignores pull requests without a changelog entry', async () => {
    const fake = fakeGithub();
    mergeFix(fake, 101, [1], { changeset: false });
    mergeFix(fake, 102, [2]);
    openVersionPr(fake, { '@siemens/ix': '6.0.1' });
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 1), []);
    assert.deepEqual(commentStates(fake, 2), ['pending']);
  });

  it('skips pull requests that no longer exist', async () => {
    const fake = fakeGithub();
    mergeFix(fake, 101, [1]);
    mergeFix(fake, 102, [2]);
    fake.state.prs.delete(101);
    openVersionPr(fake, { '@siemens/ix': '6.0.1' });
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 2), ['pending']);
  });

  it('resolves many pull requests with few requests', async () => {
    const fake = fakeGithub();
    for (let pr = 1; pr <= 30; pr++) {
      mergeFix(fake, 100 + pr, []);
    }
    openVersionPr(fake, { '@siemens/ix': '6.0.1' });
    await runOnce(fake);
    // 30 pull requests in batches of 20
    assert.equal(fake.state.graphqlRequests, 2);
  });

  it('shows the published packages of each pull request, a fixed group once', async () => {
    write(
      '.changeset/config.json',
      JSON.stringify({ fixed: [['@siemens/ix', '@siemens/ix-react']] })
    );
    setVersion('6.0.0', '@siemens/ix-react');
    setVersion('6.0.0', '@siemens/ix-aggrid');
    setVersion('1.0.0', 'test-app', { private: true });
    commit('more packages');
    const fake = fakeGithub();
    mergeFix(fake, 101, [1], {
      packages: ['@siemens/ix', '@siemens/ix-react'],
    });
    mergeFix(fake, 102, [2], { packages: ['@siemens/ix-aggrid'] });
    mergeFix(fake, 103, [3], { packages: ['test-app'] });
    openVersionPr(fake, {
      '@siemens/ix': '6.0.1',
      '@siemens/ix-react': '6.0.1',
      '@siemens/ix-aggrid': '6.0.1',
      'test-app': '1.0.1',
    });
    mergeVersionPr(fake, { untagged: ['test-app'] });
    await runOnce(fake);
    const releases = (number) =>
      parseMarker(fake.issue(number).comments[0].body).releases;
    assert.deepEqual(releases(1), ['@siemens/ix@6.0.1']);
    assert.deepEqual(releases(2), ['@siemens/ix-aggrid@6.0.1']);
    assert.deepEqual(commentStates(fake, 3), []);
  });

  it('waits for a tag of every bumped package', async () => {
    write(
      '.changeset/config.json',
      JSON.stringify({ fixed: [['@siemens/ix', '@siemens/ix-react']] })
    );
    setVersion('6.0.0', '@siemens/ix-react');
    commit('react');
    const fake = fakeGithub();
    mergeFix(fake, 101, [1]);
    openVersionPr(fake, {
      '@siemens/ix': '6.0.1',
      '@siemens/ix-react': '6.0.1',
    });
    await runOnce(fake);
    mergeVersionPr(fake, { untagged: ['@siemens/ix-react'] });
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 1), ['pending']);

    git('update-ref', 'refs/tags/@siemens/ix-react@6.0.1', 'HEAD');
    fake.state.releases.add('@siemens/ix-react@6.0.1');
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 1), ['superseded', 'released']);
  });

  it('waits for the GitHub release of every package of a fixed group', async () => {
    write(
      '.changeset/config.json',
      JSON.stringify({ fixed: [['@siemens/ix', '@siemens/ix-react']] })
    );
    setVersion('6.0.0', '@siemens/ix-react');
    commit('react');
    const fake = fakeGithub();
    mergeFix(fake, 101, [1]);
    openVersionPr(fake, {
      '@siemens/ix': '6.0.1',
      '@siemens/ix-react': '6.0.1',
    });
    await runOnce(fake);
    // Both tags exist, only the wrapper's GitHub release is missing.
    mergeVersionPr(fake, { unreleased: ['@siemens/ix-react'] });
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 1), ['pending']);

    fake.state.releases.add('@siemens/ix-react@6.0.1');
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 1), ['superseded', 'released']);
  });

  it('waits for the GitHub release of every tag', async () => {
    const fake = fakeGithub();
    mergeFix(fake, 101, [1]);
    mergeFix(fake, 102, [2]);
    openVersionPr(fake, { '@siemens/ix': '6.0.1' });
    await runOnce(fake);
    mergeVersionPr(fake, { unreleased: ['@siemens/ix'] });
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 1), ['pending']);
    assert.deepEqual(fake.state.releaseChecks, ['@siemens/ix@6.0.1']);

    fake.state.releases.add('@siemens/ix@6.0.1');
    fake.state.releaseChecks = [];
    fake.issue(2).locked = true;
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 1), ['superseded', 'released']);
    // Confirmed once and cached while the locked issue keeps the release open.
    fake.state.releaseChecks = [];
    await runOnce(fake);
    assert.deepEqual(fake.state.releaseChecks, []);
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
    openVersionPr(fake, { '@siemens/ix': '6.0.1' });
    ltsBranch('release-5.3.0', '5.3.0');
    mergeFix(fake, 102, [1]);
    openVersionPr(fake, { '@siemens/ix': '5.3.1' });
    await runOnce(fake, { branches: undefined });
    assert.deepEqual(commentStates(fake, 1), ['pending', 'pending']);

    mergeVersionPr(fake);
    await runOnce(fake, { branches: undefined });
    assert.deepEqual(commentStates(fake, 1), [
      'pending',
      'superseded',
      'released',
    ]);
    assert.ok(fake.issue(1).labels.has(LABEL));

    git('checkout', '-q', 'main');
    mergeVersionPr(fake);
    await runOnce(fake, { branches: undefined });
    assert.deepEqual(commentStates(fake, 1), [
      'superseded',
      'superseded',
      'released',
      'released',
    ]);
    assert.match(fake.issue(1).comments[2].body, /5\.3\.1/);
    assert.match(fake.issue(1).comments[3].body, /6\.0\.1/);
    assert.equal(fake.issue(1).labels.size, 0);
  });

  it('announces a release that is followed by the next one', async () => {
    const fake = fakeGithub();
    await runOnce(fake);
    mergeFix(fake, 101, [1]);
    openVersionPr(fake, { '@siemens/ix': '6.0.1' });
    mergeVersionPr(fake);
    mergeFix(fake, 102, [2]);
    openVersionPr(fake, { '@siemens/ix': '6.0.2' });
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 1), ['released']);
    assert.deepEqual(commentStates(fake, 2), ['pending']);
  });

  it('announces only the latest release on the first run', async () => {
    const fake = fakeGithub();
    mergeFix(fake, 100, [9]);
    openVersionPr(fake, { '@siemens/ix': '6.0.1' });
    mergeVersionPr(fake);
    mergeFix(fake, 101, [1]);
    openVersionPr(fake, { '@siemens/ix': '6.0.2' });
    mergeVersionPr(fake);
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 1), ['released']);
    assert.deepEqual(commentStates(fake, 9), []);
  });

  it('finds the release of a pending issue after the cache was lost', async () => {
    const fake = fakeGithub();
    mergeFix(fake, 101, [1]);
    openVersionPr(fake, { '@siemens/ix': '6.0.1' });
    await runOnce(fake);
    mergeVersionPr(fake);
    mergeFix(fake, 102, []);
    openVersionPr(fake, { '@siemens/ix': '6.0.2' });
    mergeVersionPr(fake);
    rmSync(cachePath);
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 1), ['superseded', 'released']);
    assert.match(fake.issue(1).comments[1].body, /6\.0\.1/);
  });

  it('keeps the predicted version current when the sidebar link is removed', async () => {
    const fake = fakeGithub();
    mergeFix(fake, 101, [1]);
    openVersionPr(fake, { '@siemens/ix': '6.0.1' });
    await runOnce(fake);
    fake.state.prs.get(101).sidebar = [];
    mergeFix(fake, 102, []);
    openVersionPr(fake, { '@siemens/ix': '6.1.0' });
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 1), ['pending']);
    assert.match(fake.issue(1).comments[0].body, /`@siemens\/ix@6\.1\.0`/);
  });

  it('does not withdraw a change released before the searched releases', async () => {
    const fake = fakeGithub();
    mergeFix(fake, 101, [1]);
    openVersionPr(fake, { '@siemens/ix': '6.0.1' });
    await runOnce(fake);
    fake.issue(1).locked = true;
    mergeVersionPr(fake);
    await runOnce(fake);
    // Many newer releases later, its Version Packages PR is no longer searched.
    fake.state.versionPrs = [];
    fake.issue(1).locked = false;
    fake.state.writes = [];
    await runOnce(fake);
    assert.deepEqual(fake.state.writes, []);
    assert.deepEqual(commentStates(fake, 1), ['pending']);
  });

  it('withdraws a change that left the Version Packages PR', async () => {
    const fake = fakeGithub();
    mergeFix(fake, 101, [1]);
    openVersionPr(fake, { '@siemens/ix': '6.0.1' });
    await runOnce(fake);
    rmSync(join(directory, '.changeset/fix-101.md'));
    commit('revert (#102)');
    mergeFix(fake, 103, []);
    openVersionPr(fake, { '@siemens/ix': '6.0.1' });
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 1), ['withdrawn']);
    assert.equal(fake.issue(1).labels.size, 0);
  });

  it('withdraws a change that another changelog entry only links to', async () => {
    write(
      `${PACKAGE_DIRS['@siemens/ix']}/CHANGELOG.md`,
      [
        '# @siemens/ix',
        '',
        '## 6.0.0',
        '',
        '- [#90](https://github.com/siemens/ix/pull/90) Thanks! - Prepares [#101](https://github.com/siemens/ix/pull/101)',
      ].join('\n')
    );
    commit('changelog');
    const fake = fakeGithub();
    mergeFix(fake, 101, [1]);
    openVersionPr(fake, { '@siemens/ix': '6.0.1' });
    await runOnce(fake);
    rmSync(join(directory, '.changeset/fix-101.md'));
    commit('revert (#102)');
    mergeFix(fake, 103, []);
    openVersionPr(fake, { '@siemens/ix': '6.0.1' });
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 1), ['withdrawn']);
  });

  it('does not withdraw a change while a changelog cannot be read', async () => {
    const fake = fakeGithub();
    mergeFix(fake, 101, [1]);
    const versionPr = openVersionPr(fake, { '@siemens/ix': '6.0.1' });
    await runOnce(fake);
    git('checkout', '-q', 'changeset-release/main');
    const path = `${PACKAGE_DIRS['@siemens/ix']}/CHANGELOG.md`;
    write(path, read(path).replace('## 6.0.1', '## 6.0.1 (unexpected)'));
    const sha = commit('unexpected changelog');
    git('checkout', '-q', 'main');
    fake.state.versionPrs.find((pr) => pr.number === versionPr).head.sha = sha;
    fake.state.writes = [];
    await runOnce(fake);
    assert.deepEqual(fake.state.writes, []);
    assert.deepEqual(commentStates(fake, 1), ['pending']);
  });

  it('keeps tracking while the next release is unknown', async () => {
    const fake = fakeGithub();
    mergeFix(fake, 101, [1]);
    openVersionPr(fake, { '@siemens/ix': '6.0.1' });
    await runOnce(fake);
    fake.state.writes = [];
    // Pushed after the checkout fetched it.
    fake.state.versionPrs[0].head.sha = 'f'.repeat(40);
    await runOnce(fake);
    // Closed without merging, the changesets wait for the next one.
    fake.state.versionPrs[0].state = 'closed';
    await runOnce(fake);
    assert.deepEqual(fake.state.writes, []);
    assert.deepEqual(commentStates(fake, 1), ['pending']);
  });

  it('comments once a locked issue is unlocked', async () => {
    const fake = fakeGithub();
    mergeFix(fake, 101, [1]);
    openVersionPr(fake, { '@siemens/ix': '6.0.1' });
    mergeVersionPr(fake);
    fake.issue(1).locked = true;
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 1), []);

    fake.issue(1).locked = false;
    await runOnce(fake);
    assert.deepEqual(commentStates(fake, 1), ['released']);
  });

  it('never exceeds the request budget and continues in the next run', async () => {
    const fake = fakeGithub({ pageSize: 2 });
    for (let number = 1; number <= 6; number++) {
      mergeFix(fake, 100 + number, [number]);
    }
    openVersionPr(fake, { '@siemens/ix': '6.0.1' });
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
      fake.issue(number).labels.add(LABEL);
    }
    const notices = await runOnce(fake, { operationsPerRun: 12 });
    assert.equal(fake.state.requests, 12);
    assert.match(notices.join(), /limit of 12 API requests/);
  });

  it('announces a release next to an open Version Packages PR with the minimum budget', async () => {
    const fake = fakeGithub();
    mergeFix(fake, 101, [1]);
    openVersionPr(fake, { '@siemens/ix': '6.0.1' });
    mergeVersionPr(fake);
    mergeFix(fake, 102, [2]);
    openVersionPr(fake, { '@siemens/ix': '6.0.2' });
    await runOnce(fake, { operationsPerRun: 12 });
    assert.deepEqual(commentStates(fake, 1), ['released']);
  });

  it('rejects budgets that cannot update a single issue', async () => {
    await assert.rejects(
      runOnce(fakeGithub(), { operationsPerRun: 11 }),
      /at least 12/
    );
  });
});
