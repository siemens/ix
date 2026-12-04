/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 */

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  assertBranch,
  createBudget,
  displayPackages,
  issueFingerprint,
  parseCache,
  parseChangesetPackages,
  parseClosingIssues,
  parseMarker,
  planIssue,
  renderMarker,
  renderPendingComment,
  renderReleasedComment,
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
    const content = `---\n'@siemens/ix': patch\n"@siemens/ix-aggrid": minor\n@siemens/ix-react: major\n---\n\nFixes #1`;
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
    const ops = planIssue({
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
    const ops = planIssue({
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
    const ops = planIssue({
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
    const ops = planIssue({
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
      ['update', 'create', 'removeLabel']
    );
    assert.equal(parseMarker(ops[0].body).state, 'superseded');
    assert.match(
      ops[1].body,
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
    const ops = planIssue({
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
    const ops = planIssue({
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
      ['update', 'create']
    );
  });

  it('waits while a consumed changeset is not published yet', () => {
    const ops = planIssue({
      branch: 'main',
      repoFullName,
      pending: null,
      released: [],
      comments: [{ id: 1, body: pendingBody }],
      hasLabel: true,
    });
    assert.deepEqual(ops, []);
  });

  it('marks the pending comment as withdrawn when the change was reverted', () => {
    const ops = planIssue({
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
    const ops = planIssue({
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
        branch: 'main',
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
      }),
      'main'
    );
    assert.deepEqual(cache.prs, { [sha]: { number: 10, issues: [1, 2] } });
    assert.deepEqual(Object.keys(cache.issues), ['5', '6']);
  });

  it('starts empty for invalid JSON or another branch', () => {
    const empty = { v: 1, branch: 'main', prs: {}, issues: {} };
    assert.deepEqual(parseCache('{', 'main'), empty);
    assert.deepEqual(
      parseCache(
        JSON.stringify({ v: 1, branch: 'release-5.3.0', prs: {}, issues: {} }),
        'main'
      ),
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
  it('reports whether a cost still fits', () => {
    const budget = createBudget(3);
    budget.spend();
    budget.spend();
    assert.equal(budget.has(1), true);
    assert.equal(budget.has(2), false);
  });
});
