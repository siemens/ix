/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 */

/**
 * Tells issue authors in which version the change for their issue ships.
 *
 * Source of truth are the merged pull requests on a release branch and the issues they close
 * (closing keyword in the description or a link in the "Development" sidebar) that add a
 * changeset. Changes without a changeset are not released and never notify issues.
 * - A release is a first-parent commit that changes the version of a published package, i.e. a
 *   Version Packages merge. Every pull request merged after the previous release belongs to it.
 * - A pull request merged after the latest release is pending: its issues get a comment with the
 *   predicted version (read from the Version Packages branch) and a label.
 * - Once the GitHub release of every package bumped by a release exists, the issues of its pull
 *   requests get a new "Released in" comment.
 *
 * State between runs lives on the issue (label + hidden marker in the bot comment), so runs are
 * idempotent and every run reconciles. See .github/workflows/issue-release-status.yml.
 *
 * API usage is bounded like actions/stale: every request counts against `operationsPerRun` and is
 * refused once the budget is spent; the run then stops cleanly and the next run continues. An
 * Actions cache keeps facts that never change (commit -> PR -> closed issues) and a fingerprint of
 * what each issue was last told, so steady-state runs only cost a few requests.
 *
 * Runs inside actions/github-script and must stay free of dependencies.
 * Untrusted input (package.json files, PR bodies, comments) is only parsed, never executed.
 */

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

export const LABEL = 'Status: Pending release';
const LABEL_COLOR = 'c5def5';
const LABEL_DESCRIPTION =
  'The change for this issue is merged but not yet published to npm';
const BOT_LOGIN = 'github-actions[bot]';
const MARKER_PREFIX = '<!-- ix-release-status ';
const MARKER_SUFFIX = ' -->';
const BRANCH_PATTERN = /^(main|release-\d+\.\d+\.\d+)$/;
const PACKAGE_NAME_PATTERN =
  /^(@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/;
const VERSION_PATTERN = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/;
const SHA_PATTERN = /^[0-9a-f]{40}$/;
const FINGERPRINT_PATTERN = /^[0-9a-f]{64}$/;
/** package.json files of the workspace packages, e.g. packages/core/package.json. */
const PACKAGE_PATHSPEC = ':(glob)*/*/package.json';
/** Commits resolved to their pull request with one GraphQL request. */
const RESOLVE_BATCH = 20;
/** Requests needed to resolve one batch of commits to their PRs and closed issues. */
const RESOLVE_COST = 1;
/** Upper bound of requests to update one issue (read, comments, 2 comment writes, label, label setup). */
const ISSUE_COST = 7;
/** LTS branches without a commit for this long are no longer checked. */
const ACTIVE_BRANCH_DAYS = 30;
/** Releases that are not announced after this long, e.g. never published, are given up. */
const RELEASE_DAYS = 30;
/** Commits searched for releases and pull requests when there is no release or cursor. */
const SEARCH_DEPTH = 200;
/** Commits without a PR are retried for this long, GitHub may not have linked the PR yet. */
const INDEX_DELAY_MS = 10 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const CLOSING_KEYWORD_PATTERN =
  /\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\b:?\s+(?:([A-Za-z0-9-]+\/[A-Za-z0-9._-]+))?#(\d+)\b/gi;

export function assertBranch(branch) {
  if (typeof branch !== 'string' || !BRANCH_PATTERN.test(branch)) {
    throw new Error(`Unsupported release branch: ${JSON.stringify(branch)}`);
  }
  return branch;
}

const isIssueNumber = (value) => Number.isSafeInteger(value) && value > 0;
const byNumber = (a, b) => a - b;

/** Same-repository issue numbers referenced with a GitHub closing keyword. */
export function parseClosingIssues(text, repoFullName) {
  const numbers = new Set();
  for (const match of (text ?? '').matchAll(CLOSING_KEYWORD_PATTERN)) {
    const number = Number(match[2]);
    if (
      isIssueNumber(number) &&
      (!match[1] || match[1].toLowerCase() === repoFullName.toLowerCase())
    ) {
      numbers.add(number);
    }
  }
  return [...numbers];
}

/** `name@version` of a published package, as recorded in released markers. */
export const releaseKey = ({ name, version }) => `${name}@${version}`;

function isReleaseKey(value) {
  if (typeof value !== 'string') {
    return false;
  }
  const at = value.lastIndexOf('@');
  return (
    at > 0 &&
    PACKAGE_NAME_PATTERN.test(value.slice(0, at)) &&
    VERSION_PATTERN.test(value.slice(at + 1))
  );
}

export function renderMarker(data) {
  return `${MARKER_PREFIX}${JSON.stringify(data)}${MARKER_SUFFIX}`;
}

export function parseMarker(body) {
  if (typeof body !== 'string') {
    return null;
  }
  const start = body.indexOf(MARKER_PREFIX);
  if (start === -1) {
    return null;
  }
  const end = body.indexOf(MARKER_SUFFIX, start + MARKER_PREFIX.length);
  if (end === -1) {
    return null;
  }
  try {
    const data = JSON.parse(body.slice(start + MARKER_PREFIX.length, end));
    if (
      data?.v !== 1 ||
      !['pending', 'released', 'superseded', 'withdrawn'].includes(
        data.state
      ) ||
      !BRANCH_PATTERN.test(data.branch) ||
      !Array.isArray(data.prs) ||
      !data.prs.every(isIssueNumber) ||
      (data.state === 'released' &&
        !(Array.isArray(data.releases) && data.releases.every(isReleaseKey)))
    ) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

/** Replaces the hidden marker of a bot comment and keeps its text. */
function replaceMarker(body, data) {
  const start = body.indexOf(MARKER_PREFIX);
  const end = body.indexOf(MARKER_SUFFIX, start + MARKER_PREFIX.length);
  return `${body.slice(0, start)}${renderMarker(data)}${body.slice(
    end + MARKER_SUFFIX.length
  )}`;
}

/**
 * Collapses packages of a fixed group to the group's first package, because all of them share
 * one version. Returns [{ name, version }] sorted by name.
 */
export function displayPackages(versions, fixedGroups) {
  const result = new Map();
  for (const [name, version] of Object.entries(versions)) {
    const group = fixedGroups.find((members) => members.includes(name));
    const displayName = group ? group[0] : name;
    if (!result.has(displayName)) {
      result.set(displayName, versions[displayName] ?? version);
    }
  }
  return [...result.entries()]
    .map(([name, version]) => ({ name, version }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function releaseUrl(repoFullName, { name, version }) {
  return `https://github.com/${repoFullName}/releases/tag/${encodeURIComponent(
    `${name}@${version}`
  )}`;
}

function formatPrs(prs) {
  const list = [...prs].sort(byNumber).map((pr) => `#${pr}`);
  const joined =
    list.length > 1
      ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`
      : list[0];
  return `${list.length > 1 ? 'changes' : 'change'} from ${joined}`;
}

function formatPackageList(packages, repoFullName, withLinks) {
  return packages
    .map((pkg) => {
      const label = `**\`${pkg.name}@${pkg.version}\`**`;
      return withLinks
        ? `${label} ([release notes](${releaseUrl(repoFullName, pkg)}))`
        : label;
    })
    .join(', ');
}

const sortedPrs = (prs) => [...new Set(prs)].sort(byNumber);

/**
 * @param {object} input
 * @param {string} input.branch
 * @param {number[]} input.prs Pull requests named in the text.
 * @param {number[]} [input.tracked] Pull requests the marker tracks, defaults to `prs`.
 */
export function renderPendingComment({
  branch,
  prs,
  tracked = prs,
  predicted,
  versionPr,
}) {
  const marker = renderMarker({
    v: 1,
    state: 'pending',
    branch,
    prs: sortedPrs(tracked),
  });
  const version = predicted.length
    ? `, currently predicted as ${formatPackageList(
        predicted,
        '',
        false
      )}. The version may still change until it is published.`
    : '.';
  const tracking = versionPr ? ` Tracking: #${versionPr}` : '';
  return `${marker}\n🤖 The ${formatPrs(
    prs
  )} is merged into \`${branch}\` and will be part of the next release${version}${tracking}`;
}

export function renderReleasedComment({ branch, prs, released, repoFullName }) {
  const marker = renderMarker({
    v: 1,
    state: 'released',
    branch,
    prs: sortedPrs(prs),
    releases: released.map(releaseKey).sort(),
  });
  return `${marker}\n🤖 Released in ${formatPackageList(
    released,
    repoFullName,
    true
  )}. Thanks for reporting!`;
}

export function renderSupersededComment({ branch, prs, released }) {
  const marker = renderMarker({
    v: 1,
    state: 'superseded',
    branch,
    prs: sortedPrs(prs),
  });
  return `${marker}\n🤖 ~~Pending release on \`${branch}\`.~~ Released in ${formatPackageList(
    released,
    '',
    false
  )}, see the release comment below.`;
}

export function renderWithdrawnComment({ branch, prs }) {
  const marker = renderMarker({
    v: 1,
    state: 'withdrawn',
    branch,
    prs: sortedPrs(prs),
  });
  return `${marker}\n🤖 ~~Pending release on \`${branch}\`.~~ The change is no longer part of \`${branch}\`.`;
}

function mergePackages(releases) {
  const byKey = new Map();
  for (const pkg of releases.flatMap((release) => release.packages)) {
    byKey.set(releaseKey(pkg), pkg);
  }
  return [...byKey.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Plans the writes for one issue on one branch. Pure, so it can be unit tested.
 *
 * Every published `name@version` is announced once per branch, so an issue fixed by several PRs
 * gets one comment per release, e.g. one for 5.3.1 on an LTS branch and one for 6.0.1 on main.
 * The pending comment keeps tracking PRs until each one is released or withdrawn.
 *
 * @param {object} input
 * @param {string} input.branch
 * @param {string} input.repoFullName
 * @param {{prs: number[], predicted: {name: string, version: string}[], versionPr?: number} | null} input.pending
 *   PRs merged into the branch after its latest release, null if none closes this issue.
 * @param {{prs: number[], packages: {name: string, version: string}[]}[]} input.released
 *   Published releases on the branch with PRs for this issue, oldest first.
 * @param {number[]} [input.unresolved] PRs of a release that is not published yet.
 * @param {number[]} [input.withdrawn] Tracked PRs that are no longer part of the branch.
 * @param {{id: number, body: string}[]} input.comments Existing bot comments on the issue.
 * @param {boolean} input.hasLabel
 * @returns {{ops: ({type: 'create', body: string} | {type: 'update', id: number, body: string} | {type: 'addLabel' | 'removeLabel'})[], tracked: number[]}}
 *   The writes, in order, and the PRs the pending comment tracks afterwards.
 */
export function planIssue({
  branch,
  repoFullName,
  pending,
  released,
  unresolved = [],
  withdrawn = [],
  comments,
  hasLabel,
}) {
  const ops = [];
  const markers = comments
    .map((comment) => ({ comment, marker: parseMarker(comment.body) }))
    .filter(({ marker }) => marker);
  const announced = new Set(
    markers
      .filter(
        ({ marker }) => marker.state === 'released' && marker.branch === branch
      )
      .flatMap(({ marker }) => marker.releases)
  );
  const pendingEntry = markers.find(
    ({ marker }) => marker.state === 'pending' && marker.branch === branch
  );
  const otherBranchPending = markers.some(
    ({ marker }) => marker.state === 'pending' && marker.branch !== branch
  );

  const releasedPrs = new Set(released.flatMap((release) => release.prs));
  const withdrawnPrs = new Set(withdrawn);
  const tracked = sortedPrs([
    ...(pending?.prs ?? []),
    ...unresolved,
    ...(pendingEntry?.marker.prs ?? []).filter(
      (pr) => !releasedPrs.has(pr) && !withdrawnPrs.has(pr)
    ),
  ]);

  // Released comments first: the pending comment may point to them.
  for (const release of released) {
    const packages = release.packages.filter(
      (pkg) => !announced.has(releaseKey(pkg))
    );
    if (packages.length) {
      packages.forEach((pkg) => announced.add(releaseKey(pkg)));
      ops.push({
        type: 'create',
        body: renderReleasedComment({
          branch,
          prs: release.prs,
          released: packages,
          repoFullName,
        }),
      });
    }
  }

  if (pending) {
    const body = renderPendingComment({ branch, ...pending, tracked });
    if (!pendingEntry) {
      ops.push({ type: 'create', body });
    } else if (pendingEntry.comment.body !== body) {
      ops.push({ type: 'update', id: pendingEntry.comment.id, body });
    }
  } else if (pendingEntry && tracked.length) {
    if (JSON.stringify(pendingEntry.marker.prs) !== JSON.stringify(tracked)) {
      ops.push({
        type: 'update',
        id: pendingEntry.comment.id,
        body: replaceMarker(pendingEntry.comment.body, {
          ...pendingEntry.marker,
          prs: tracked,
        }),
      });
    }
  } else if (pendingEntry) {
    const prs = pendingEntry.marker.prs;
    const releasedPackages = mergePackages(
      released.filter((release) => release.prs.some((pr) => prs.includes(pr)))
    );
    ops.push({
      type: 'update',
      id: pendingEntry.comment.id,
      body: releasedPackages.length
        ? renderSupersededComment({ branch, prs, released: releasedPackages })
        : renderWithdrawnComment({ branch, prs }),
    });
  }

  const stillPending =
    Boolean(pending) ||
    otherBranchPending ||
    (Boolean(pendingEntry) && tracked.length > 0);
  if (stillPending && !hasLabel) {
    ops.push({ type: 'addLabel' });
  } else if (!stillPending && hasLabel) {
    ops.push({ type: 'removeLabel' });
  }
  return { ops, tracked };
}

/** Smallest budget that can still resolve one batch of commits and update one issue. */
export const MIN_OPERATIONS_PER_RUN = RESOLVE_COST + ISSUE_COST;

export class BudgetExhaustedError extends Error {}

/**
 * Hard per-run limit of API requests: `spend` runs before every request (including each page of
 * a paginated call) and refuses it once the budget is used up. `has` lets callers stop earlier, at
 * a point where no work is left half done.
 */
export function createBudget(limit) {
  let used = 0;
  return {
    spend: () => {
      if (used >= limit) {
        throw new BudgetExhaustedError(
          `Reached the limit of ${limit} API requests`
        );
      }
      used++;
    },
    has: (cost) => used + cost <= limit,
    get used() {
      return used;
    },
  };
}

/** One request hook per client, counting against the budget of the branch being updated. */
const activeBudgets = new WeakMap();
function useBudget(github, budget) {
  if (!activeBudgets.has(github)) {
    const holder = { budget };
    activeBudgets.set(github, holder);
    github.hook.before('request', () => holder.budget.spend());
  }
  activeBudgets.get(github).budget = budget;
}

/**
 * Reads the Actions cache file. The content is validated strictly and anything unexpected is
 * dropped, the cache only saves requests and is never trusted for more than that.
 */
export function parseCache(text) {
  const cache = { v: 1, branches: {} };
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return cache;
  }
  if (data?.v !== 1 || typeof data.branches !== 'object' || !data.branches) {
    return cache;
  }
  for (const [branch, entry] of Object.entries(data.branches)) {
    if (BRANCH_PATTERN.test(branch)) {
      cache.branches[branch] = parseBranchCache(entry);
    }
  }
  return cache;
}

const emptyBranchCache = () => ({
  prs: {},
  issues: {},
  cursor: null,
  releases: {},
});

function parseBranchCache(data) {
  const cache = emptyBranchCache();
  if (typeof data?.cursor === 'string' && SHA_PATTERN.test(data.cursor)) {
    cache.cursor = data.cursor;
  }
  for (const [sha, release] of Object.entries(data?.releases ?? {})) {
    if (SHA_PATTERN.test(sha) && Number.isSafeInteger(release?.at)) {
      cache.releases[sha] = { at: release.at };
    }
  }
  for (const [sha, pr] of Object.entries(data?.prs ?? {})) {
    if (!SHA_PATTERN.test(sha)) {
      continue;
    }
    if (pr === null) {
      cache.prs[sha] = null;
    } else if (
      isIssueNumber(pr?.number) &&
      Array.isArray(pr.issues) &&
      pr.issues.every(isIssueNumber)
    ) {
      cache.prs[sha] = { number: pr.number, issues: [...pr.issues] };
    }
  }
  for (const [number, record] of Object.entries(data?.issues ?? {})) {
    if (
      /^[1-9]\d*$/.test(number) &&
      (record?.fingerprint === null ||
        FINGERPRINT_PATTERN.test(record?.fingerprint)) &&
      Array.isArray(record.pending) &&
      record.pending.every(isIssueNumber)
    ) {
      cache.issues[number] = {
        fingerprint: record.fingerprint,
        pending: [...record.pending],
      };
    }
  }
  return cache;
}

/** Stable hash of everything an issue is told about this branch; unchanged input means no work. */
export function issueFingerprint({
  branch,
  pending,
  released,
  unresolved = [],
  withdrawn = [],
}) {
  const input = {
    branch,
    pending: pending && {
      prs: sortedPrs(pending.prs),
      predicted: pending.predicted,
      versionPr: pending.versionPr ?? null,
    },
    released: released
      .map((release) => ({
        prs: sortedPrs(release.prs),
        packages: release.packages,
      }))
      .sort((a, b) => a.prs[0] - b.prs[0]),
    unresolved: sortedPrs(unresolved),
    withdrawn: sortedPrs(withdrawn),
  };
  return createHash('sha256').update(JSON.stringify(input)).digest('hex');
}

/* ------------------------------------------------------------------------------------------------
 * I/O: git and GitHub API, exercised by the workflow (use dry_run to try it safely).
 * ---------------------------------------------------------------------------------------------- */

function git(args) {
  return execFileSync('git', args, {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

function gitOrNull(args) {
  try {
    return git(args);
  } catch {
    return null;
  }
}

const isAncestor = (ancestor, ref) =>
  gitOrNull(['merge-base', '--is-ancestor', ancestor, ref]) !== null;

function readPackage(ref, path) {
  try {
    const data = JSON.parse(gitOrNull(['show', `${ref}:${path}`]) ?? '');
    return data && typeof data === 'object' ? data : null;
  } catch {
    return null;
  }
}

/**
 * Published (non-private) workspace packages whose version differs between two commits, as
 * `{ name: version at "to" }`. A package is compared at the same path in both commits.
 */
function bumpedVersions(from, to) {
  const paths = (
    gitOrNull(['diff', '--name-only', from, to, '--', PACKAGE_PATHSPEC]) ?? ''
  )
    .split('\n')
    .filter(Boolean);
  const versions = {};
  for (const path of paths) {
    const after = readPackage(to, path);
    const before = readPackage(from, path);
    if (
      after &&
      before &&
      after.private !== true &&
      typeof after.name === 'string' &&
      PACKAGE_NAME_PATTERN.test(after.name) &&
      after.name === before.name &&
      typeof after.version === 'string' &&
      VERSION_PATTERN.test(after.version) &&
      typeof before.version === 'string' &&
      VERSION_PATTERN.test(before.version) &&
      after.version !== before.version
    ) {
      versions[after.name] = after.version;
    }
  }
  return versions;
}

/** Whether a first-parent commit (squash or merge of a PR) adds a changeset. */
function addsChangeset(sha) {
  return Boolean(
    gitOrNull([
      'diff',
      '--name-only',
      '--diff-filter=A',
      `${sha}^1`,
      sha,
      '--',
      ':(glob).changeset/*.md',
      ':(exclude).changeset/README.md',
    ])
  );
}

function readFixedGroups(ref) {
  try {
    const config = JSON.parse(git(['show', `${ref}:.changeset/config.json`]));
    return Array.isArray(config.fixed) ? config.fixed : [];
  } catch {
    return [];
  }
}

/** First-parent commits that touch a package.json, newest first. */
function packageCommits(args) {
  return (
    gitOrNull([
      'log',
      '--first-parent',
      '--format=%H',
      ...args,
      '--',
      PACKAGE_PATHSPEC,
    ]) ?? ''
  )
    .split('\n')
    .filter((sha) => SHA_PATTERN.test(sha));
}

/**
 * First-parent commits after `from` up to and including `to`, newest first. Without `from` the
 * search is limited to SEARCH_DEPTH commits.
 */
function firstParentCommits(from, to) {
  const range = from ? [`${from}..${to}`] : [`--max-count=${SEARCH_DEPTH}`, to];
  return (
    gitOrNull(['log', '--first-parent', '--format=%H %ct', ...range]) ?? ''
  )
    .split('\n')
    .map((line) => line.split(' '))
    .filter(([sha]) => SHA_PATTERN.test(sha))
    .map(([sha, time]) => ({ sha, time: Number(time) * 1000 }));
}

/**
 * @param {object} options
 * @param {import('@octokit/rest').Octokit & { graphql: Function, paginate: Function }} options.github
 * @param {{ repo: { owner: string, repo: string } }} options.context
 * @param {{ info: Function, notice: Function }} options.core
 * @param {string[]} [options.branches] Release branches, e.g. `main` or `release-5.3.0`. Defaults to
 *   main and the active LTS branches.
 * @param {boolean} options.dryRun Only log the planned writes, the cache file is not written.
 * @param {number} options.operationsPerRun Upper bound of API requests per branch.
 * @param {string} [options.cachePath] JSON file restored from and saved to the Actions cache.
 * @param {number} [options.writeDelayMs] Pause before each write to respect secondary rate limits.
 * @param {number} [options.now] Current time in milliseconds.
 */
export async function run({
  github,
  context,
  core,
  branches,
  dryRun,
  operationsPerRun,
  cachePath,
  writeDelayMs = 1000,
  now = Date.now(),
}) {
  if (
    !Number.isInteger(operationsPerRun) ||
    operationsPerRun < MIN_OPERATIONS_PER_RUN
  ) {
    throw new Error(
      `operationsPerRun must be an integer of at least ${MIN_OPERATIONS_PER_RUN}`
    );
  }
  const targets = branches ?? listActiveBranches(now);
  targets.forEach(assertBranch);
  let cacheText = '';
  try {
    cacheText = cachePath ? readFileSync(cachePath, 'utf8') : '';
  } catch {
    // No cache yet.
  }
  const cache = parseCache(cacheText);
  if (!branches) {
    for (const branch of Object.keys(cache.branches)) {
      if (!targets.includes(branch)) {
        delete cache.branches[branch];
      }
    }
  }
  // One branch after the other: the label is shared by all branches, so concurrent updates of one
  // issue could leave it behind. A failing branch does not stop the others.
  const failures = [];
  try {
    for (const branch of targets) {
      cache.branches[branch] ??= emptyBranchCache();
      try {
        await updateBranch({
          github,
          context,
          core,
          branch,
          dryRun,
          operationsPerRun,
          cache: cache.branches[branch],
          writeDelayMs,
          now,
        });
      } catch (error) {
        core.error(`${branch}: ${error.message}`);
        failures.push(error);
      }
    }
  } finally {
    if (cachePath && !dryRun) {
      writeFileSync(cachePath, JSON.stringify(cache));
    }
  }
  if (failures.length) {
    throw failures[0];
  }
}

/**
 * main and the LTS branches that received a commit in the last ACTIVE_BRANCH_DAYS days. Reads the
 * remote-tracking refs, the workflow fetches them beforehand.
 */
export function listActiveBranches(now = Date.now()) {
  const since = (now - ACTIVE_BRANCH_DAYS * DAY_MS) / 1000;
  const active = (
    gitOrNull([
      'for-each-ref',
      '--format=%(committerdate:unix) %(refname:strip=3)',
      'refs/remotes/origin/',
    ]) ?? ''
  )
    .split('\n')
    .map((line) => line.split(' '))
    .filter(
      ([date, branch]) =>
        branch !== 'main' &&
        BRANCH_PATTERN.test(branch ?? '') &&
        Number(date) >= since
    )
    .map(([, branch]) => branch)
    .sort();
  return ['main', ...active];
}

async function updateBranch({
  github,
  context,
  core,
  branch,
  dryRun,
  operationsPerRun,
  cache,
  writeDelayMs,
  now,
}) {
  const budget = createBudget(operationsPerRun);
  useBudget(github, budget);
  let incomplete = false;
  try {
    await update();
  } catch (error) {
    // Every write is planned from the issue's current comments and an issue is only remembered
    // once all its writes succeeded, so stopping anywhere is safe: the next run continues.
    if (!(error instanceof BudgetExhaustedError)) {
      throw error;
    }
    incomplete = true;
  }
  core.info(
    `${dryRun ? '[dry run] ' : ''}${branch}: used ${
      budget.used
    } of ${operationsPerRun} API requests.`
  );
  if (incomplete) {
    core.notice(
      `${branch}: reached the limit of ${operationsPerRun} API requests; the next run continues.`
    );
  }

  async function update() {
    const { owner, repo } = context.repo;
    const repoFullName = `${owner}/${repo}`;
    const headSha = git(['rev-parse', `origin/${branch}^{commit}`]);
    const versionRef = `origin/changeset-release/${branch}`;
    const hasVersionRef =
      gitOrNull(['rev-parse', '--verify', `${versionRef}^{commit}`]) !== null;
    const fixedGroups = readFixedGroups(headSha);

    /* Releases: first-parent commits that bump a published package. */
    const bumpedMemo = new Map();
    const bumped = (sha) => {
      if (!bumpedMemo.has(sha)) {
        bumpedMemo.set(sha, bumpedVersions(`${sha}^`, sha));
      }
      return bumpedMemo.get(sha);
    };
    const isRelease = (sha) => Object.keys(bumped(sha)).length > 0;
    const latestRelease = (ref) =>
      packageCommits([`--max-count=${SEARCH_DEPTH}`, ref]).find(isRelease) ??
      null;

    // Releases to announce: every release since the previous run, or the latest one on the first
    // run. They stay in the cache until each linked issue is told, so a release followed by more
    // commits, an unpublished release or a run that hit the request limit lose nothing.
    const newReleases =
      cache.cursor && isAncestor(cache.cursor, headSha)
        ? packageCommits([`${cache.cursor}..${headSha}`]).filter(isRelease)
        : [latestRelease(headSha)].filter(Boolean);
    for (const sha of newReleases) {
      cache.releases[sha] ??= { at: now };
    }
    cache.cursor = headSha;
    for (const [sha, { at }] of Object.entries(cache.releases)) {
      if (now - at > RELEASE_DAYS * DAY_MS || !isAncestor(sha, headSha)) {
        delete cache.releases[sha];
      }
    }

    /* Commits -> merged PR into this branch -> closed issues. */
    const prCache = new Map();
    const usedShas = new Set();
    const PR_FIELDS = `number merged baseRefName body
      closingIssuesReferences(first: 50) {
        nodes { number repository { nameWithOwner } }
        pageInfo { hasNextPage endCursor }
      }`;
    const sameRepo = (node) =>
      node?.repository?.nameWithOwner?.toLowerCase() ===
      repoFullName.toLowerCase();
    /**
     * Description keywords and sidebar links. The keywords are parsed as well, because GitHub
     * only links them for PRs into the default branch.
     */
    async function closingIssues(pr) {
      const numbers = new Set(parseClosingIssues(pr.body, repoFullName));
      let references = pr.closingIssuesReferences;
      for (;;) {
        for (const node of references?.nodes ?? []) {
          if (sameRepo(node) && isIssueNumber(node.number)) {
            numbers.add(node.number);
          }
        }
        if (!references?.pageInfo?.hasNextPage) {
          break;
        }
        const response = await github.graphql(
          `query($owner: String!, $repo: String!, $number: Int!, $after: String) {
            repository(owner: $owner, name: $repo) {
              pullRequest(number: $number) {
                closingIssuesReferences(first: 100, after: $after) {
                  nodes { number repository { nameWithOwner } }
                  pageInfo { hasNextPage endCursor }
                }
              }
            }
          }`,
          {
            owner,
            repo,
            number: pr.number,
            after: references.pageInfo.endCursor,
          }
        );
        references = response.repository.pullRequest.closingIssuesReferences;
      }
      return [...numbers].sort(byNumber);
    }
    /**
     * Resolves commits to the merged PR into this branch, RESOLVE_BATCH commits per request.
     * Stops when the budget is needed for issues; the remaining commits are resolved next run.
     */
    async function resolveCommits(commits) {
      const missing = [];
      for (const commit of commits) {
        usedShas.add(commit.sha);
        if (!prCache.has(commit.sha) && Object.hasOwn(cache.prs, commit.sha)) {
          prCache.set(commit.sha, cache.prs[commit.sha]);
        }
        if (!prCache.has(commit.sha) && !addsChangeset(commit.sha)) {
          // Only changes with a changeset are released, so others never notify issues.
          prCache.set(commit.sha, null);
        }
        if (!prCache.has(commit.sha)) {
          missing.push(commit);
        }
      }
      for (let start = 0; start < missing.length; start += RESOLVE_BATCH) {
        if (!budget.has(RESOLVE_COST + ISSUE_COST)) {
          incomplete = true;
          return;
        }
        const batch = missing.slice(start, start + RESOLVE_BATCH);
        const variables = { owner, repo };
        batch.forEach(({ sha }, index) => (variables[`c${index}`] = sha));
        const response = await github.graphql(
          `query($owner: String!, $repo: String!, ${batch
            .map((_, index) => `$c${index}: GitObjectID!`)
            .join(', ')}) {
            repository(owner: $owner, name: $repo) {
              ${batch
                .map(
                  (_, index) => `c${index}: object(oid: $c${index}) {
                ... on Commit { associatedPullRequests(first: 5) { nodes { ${PR_FIELDS} } } }
              }`
                )
                .join('\n')}
            }
          }`,
          variables
        );
        for (const [index, { sha, time }] of batch.entries()) {
          const pr = (
            response.repository[`c${index}`]?.associatedPullRequests?.nodes ??
            []
          ).find((node) => node?.merged && node.baseRefName === branch);
          const resolved = pr
            ? { number: pr.number, issues: await closingIssues(pr) }
            : null;
          prCache.set(sha, resolved);
          if (resolved || now - time > INDEX_DELAY_MS) {
            cache.prs[sha] = resolved;
          }
        }
      }
    }

    /** @type {Map<number, {pending: Set<number> | null, releases: Map<string, Set<number>>, withdrawn: Set<number>}>} */
    const issues = new Map();
    const entry = (number) => {
      if (!issues.has(number)) {
        issues.set(number, {
          pending: null,
          releases: new Map(),
          withdrawn: new Set(),
        });
      }
      return issues.get(number);
    };
    const addToRelease = (number, release, pr) => {
      const prs = entry(number).releases.get(release) ?? new Set();
      prs.add(pr);
      entry(number).releases.set(release, prs);
    };

    // Pending: PRs merged after the latest release.
    const pendingCommits = firstParentCommits(latestRelease(headSha), headSha);
    await resolveCommits(pendingCommits);
    const pendingPrs = new Set();
    for (const { sha } of pendingCommits) {
      const pr = prCache.get(sha);
      if (pr) {
        pendingPrs.add(pr.number);
        for (const number of pr.issues) {
          (entry(number).pending ??= new Set()).add(pr.number);
        }
      }
    }

    // Released: PRs merged between the previous release and the release, without the Version
    // Packages merge itself.
    const releaseCommits = new Map();
    const releaseOfPr = new Map();
    async function loadRelease(release) {
      if (releaseCommits.has(release)) {
        return;
      }
      const commits = firstParentCommits(
        latestRelease(`${release}^`),
        `${release}^`
      );
      releaseCommits.set(release, commits);
      await resolveCommits(commits);
      for (const { sha } of commits) {
        const pr = prCache.get(sha);
        if (pr) {
          releaseOfPr.set(pr.number, release);
          pr.issues.forEach((number) =>
            addToRelease(number, release, pr.number)
          );
        }
      }
    }
    for (const release of Object.keys(cache.releases)) {
      await loadRelease(release);
    }

    // ... and PRs of issues still pending for this branch from earlier runs, e.g. after the cache
    // was lost or when a PR no longer links the issue.
    const commentsCache = new Map();
    async function botComments(number) {
      if (!commentsCache.has(number)) {
        const comments = await github.paginate(
          github.rest.issues.listComments,
          {
            owner,
            repo,
            issue_number: number,
            per_page: 100,
          }
        );
        commentsCache.set(
          number,
          comments
            .filter(
              (comment) =>
                comment.user?.login === BOT_LOGIN && parseMarker(comment.body)
            )
            .map((comment) => ({ id: comment.id, body: comment.body }))
        );
      }
      return commentsCache.get(number);
    }
    const labeled = await github.paginate(github.rest.issues.listForRepo, {
      owner,
      repo,
      labels: LABEL,
      state: 'all',
      per_page: 100,
    });
    const labeledNumbers = new Set();
    const unknownPrs = new Map();
    for (const issue of labeled.filter((item) => !item.pull_request)) {
      labeledNumbers.add(issue.number);
      let record = cache.issues[issue.number];
      if (!record) {
        if (!budget.has(1 + ISSUE_COST)) {
          incomplete = true;
          continue;
        }
        record = {
          fingerprint: null,
          pending: pendingMarkerPrs(await botComments(issue.number)),
        };
        cache.issues[issue.number] = record;
      }
      for (const pr of record.pending) {
        if (pendingPrs.has(pr)) {
          continue;
        }
        if (releaseOfPr.has(pr)) {
          addToRelease(issue.number, releaseOfPr.get(pr), pr);
        } else {
          unknownPrs.set(pr, [...(unknownPrs.get(pr) ?? []), issue.number]);
        }
      }
    }
    function pendingMarkerPrs(comments) {
      return comments
        .map((comment) => parseMarker(comment.body))
        .filter(
          (marker) => marker.state === 'pending' && marker.branch === branch
        )
        .flatMap((marker) => marker.prs);
    }

    /**
     * Where a tracked PR went: the release that contains it, 'withdrawn' when it is not part of
     * the branch (anymore), or null while it is still pending or unknown.
     */
    async function locatePr(number) {
      if (!budget.has(1 + ISSUE_COST)) {
        incomplete = true;
        return null;
      }
      let pr;
      try {
        const response = await github.graphql(
          `query($owner: String!, $repo: String!, $number: Int!) {
            repository(owner: $owner, name: $repo) {
              pullRequest(number: $number) { merged baseRefName mergeCommit { oid } }
            }
          }`,
          { owner, repo, number }
        );
        pr = response.repository.pullRequest;
      } catch (error) {
        if (!error.errors?.some(({ type }) => type === 'NOT_FOUND')) {
          throw error;
        }
      }
      const oid = pr?.mergeCommit?.oid;
      if (
        !pr?.merged ||
        pr.baseRefName !== branch ||
        typeof oid !== 'string' ||
        !SHA_PATTERN.test(oid) ||
        !isAncestor(oid, headSha)
      ) {
        return 'withdrawn';
      }
      return (
        packageCommits(['--reverse', `${oid}..${headSha}`]).find(isRelease) ??
        null
      );
    }
    for (const [pr, numbers] of unknownPrs) {
      const location = await locatePr(pr);
      if (location === 'withdrawn') {
        numbers.forEach((number) => entry(number).withdrawn.add(pr));
      } else if (location) {
        cache.releases[location] ??= { at: now };
        await loadRelease(location);
        numbers.forEach((number) => addToRelease(number, location, pr));
      }
    }

    /* Published state of releases and the predicted next version. */
    const releaseCache = new Map();
    async function releaseExists(pkg) {
      const tag = releaseKey(pkg);
      if (!releaseCache.has(tag)) {
        try {
          await github.rest.repos.getReleaseByTag({ owner, repo, tag });
          releaseCache.set(tag, true);
        } catch (error) {
          if (error.status !== 404) {
            throw error;
          }
          releaseCache.set(tag, false);
        }
      }
      return releaseCache.get(tag);
    }
    /** Packages of a release once all of them are published, otherwise null. */
    const publishedMemo = new Map();
    async function publishedPackages(release) {
      if (!publishedMemo.has(release)) {
        const packages = displayPackages(bumped(release), fixedGroups);
        let published = true;
        for (const pkg of packages) {
          published = published && (await releaseExists(pkg));
        }
        publishedMemo.set(release, published ? packages : null);
      }
      return publishedMemo.get(release);
    }
    const commitTime = (sha) => Number(git(['log', '-1', '--format=%ct', sha]));

    const predicted = hasVersionRef
      ? displayPackages(bumpedVersions(headSha, versionRef), fixedGroups)
      : [];
    let versionPr;
    if (hasVersionRef && [...issues.values()].some((item) => item.pending)) {
      const { data } = await github.rest.pulls.list({
        owner,
        repo,
        state: 'open',
        head: `${owner}:changeset-release/${branch}`,
        per_page: 1,
      });
      versionPr = data[0]?.number;
    }

    /** Issues whose comments are up to date with this run. */
    const settled = new Set();
    let updated = 0;
    for (const [number, item] of [...issues.entries()].sort(
      ([a], [b]) => a - b
    )) {
      if (!budget.has(ISSUE_COST)) {
        incomplete = true;
        break;
      }

      const released = [];
      const unresolved = [];
      const releases = [...item.releases.entries()].sort(
        ([a], [b]) => commitTime(a) - commitTime(b)
      );
      for (const [release, prs] of releases) {
        const packages = await publishedPackages(release);
        if (packages) {
          released.push({ prs: sortedPrs(prs), packages });
        } else {
          unresolved.push(...prs);
        }
      }
      const pending = item.pending && {
        prs: sortedPrs(item.pending),
        predicted,
        versionPr,
      };
      const withdrawn = sortedPrs(item.withdrawn);

      const fingerprint = issueFingerprint({
        branch,
        pending,
        released,
        unresolved,
        withdrawn,
      });
      if (cache.issues[number]?.fingerprint === fingerprint) {
        settled.add(number);
        continue;
      }
      const remember = (tracked) => {
        settled.add(number);
        if (!dryRun) {
          cache.issues[number] = { fingerprint, pending: tracked };
        }
      };

      let issue;
      try {
        ({ data: issue } = await github.rest.issues.get({
          owner,
          repo,
          issue_number: number,
        }));
      } catch (error) {
        if (error.status === 404 || error.status === 410) {
          remember([]);
          continue;
        }
        throw error;
      }
      if (issue.pull_request) {
        remember([]);
        continue;
      }
      if (issue.locked) {
        // Not remembered: once unlocked, the next run comments.
        settled.add(number);
        continue;
      }

      const comments = await botComments(number);
      const { ops, tracked } = planIssue({
        branch,
        repoFullName,
        pending,
        released,
        unresolved,
        withdrawn,
        comments,
        hasLabel: issue.labels.some(
          (label) => (typeof label === 'string' ? label : label.name) === LABEL
        ),
      });
      if (!ops.length) {
        remember(tracked);
        continue;
      }
      updated++;

      for (const op of ops) {
        core.info(
          `${dryRun ? '[dry run] ' : ''}#${number}: ${op.type}${
            'body' in op ? `\n${op.body}` : ''
          }`
        );
        if (dryRun) {
          continue;
        }
        await sleep(writeDelayMs);
        if (op.type === 'create') {
          await github.rest.issues.createComment({
            owner,
            repo,
            issue_number: number,
            body: op.body,
          });
        } else if (op.type === 'update') {
          await github.rest.issues.updateComment({
            owner,
            repo,
            comment_id: op.id,
            body: op.body,
          });
        } else if (op.type === 'addLabel') {
          await ensureLabel(github, owner, repo);
          await github.rest.issues.addLabels({
            owner,
            repo,
            issue_number: number,
            labels: [LABEL],
          });
        } else if (op.type === 'removeLabel') {
          await github.rest.issues.removeLabel({
            owner,
            repo,
            issue_number: number,
            name: LABEL,
          });
        }
      }
      remember(tracked);
    }

    // A release is done once all its PRs are resolved and every linked issue is told, or right
    // away when no issue is linked.
    for (const release of Object.keys(cache.releases)) {
      const commits = releaseCommits.get(release) ?? [];
      if (!commits.every(({ sha }) => prCache.has(sha))) {
        continue;
      }
      const linked = [...issues.entries()]
        .filter(([, item]) => item.releases.has(release))
        .map(([number]) => number);
      if (
        !linked.length ||
        (publishedMemo.get(release) &&
          linked.every((number) => settled.has(number)))
      ) {
        delete cache.releases[release];
      }
    }

    // Keep the cache small: only what this branch can still need.
    for (const sha of Object.keys(cache.prs)) {
      if (!usedShas.has(sha)) {
        delete cache.prs[sha];
      }
    }
    for (const number of Object.keys(cache.issues)) {
      if (!issues.has(Number(number)) && !labeledNumbers.has(Number(number))) {
        delete cache.issues[number];
      }
    }
    core.info(
      `${dryRun ? '[dry run] ' : ''}Updated ${updated} issue(s) for ${branch}.`
    );
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let labelEnsured = false;
async function ensureLabel(github, owner, repo) {
  if (labelEnsured) {
    return;
  }
  try {
    await github.rest.issues.getLabel({ owner, repo, name: LABEL });
  } catch (error) {
    if (error.status !== 404) {
      throw error;
    }
    await github.rest.issues.createLabel({
      owner,
      repo,
      name: LABEL,
      color: LABEL_COLOR,
      description: LABEL_DESCRIPTION,
    });
  }
  labelEnsured = true;
}
