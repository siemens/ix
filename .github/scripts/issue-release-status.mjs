/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 */

/**
 * Tells issue authors in which version the change for their issue ships.
 *
 * Source of truth is the Version Packages PR that changesets opens for each release branch
 * (`changeset-release/<branch>`), and the issues linked to the pull requests in its changelogs.
 * - The new top section of each `packages/<name>/CHANGELOG.md` names the pull requests of the
 *   release (`- [#123](...)`), its package.json the package and version. Only changes with a
 *   changeset get an entry, so others never notify issues.
 * - The issues of a pull request are its "Development" sidebar links. On LTS branches GitHub does
 *   not create them for closing keywords, so the description is parsed as well.
 * - While the Version Packages PR is open, the issues get a comment with the predicted version
 *   and a label.
 * - Once it is merged and a tag and GitHub release exist for every package it bumps, the issues
 *   get a new "Released in" comment.
 *
 * State between runs lives on the issue (label + hidden marker in the bot comment), so runs are
 * idempotent and every run reconciles. See .github/workflows/issue-release-status.yml.
 *
 * API usage is bounded like actions/stale: every request counts against `operationsPerRun` and is
 * refused once the budget is spent; the run then stops cleanly and the next run continues. An
 * Actions cache keeps the releases that are fully announced and a fingerprint of what each issue
 * was last told, so steady-state runs only cost a few requests. Tags are read with git, GitHub
 * releases with the API only once all tags exist; confirmed releases are cached.
 *
 * Runs inside actions/github-script and must stay free of dependencies.
 * Untrusted input (package.json and changelog files, PR bodies, comments) is only parsed, never executed.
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
const CHANGELOG_PATHSPEC = ':(glob)*/*/CHANGELOG.md';
/** Merged Version Packages PRs read per branch, newest first. */
const RELEASE_SEARCH = 20;
/** Pull requests resolved to their linked issues with one GraphQL request. */
const RESOLVE_BATCH = 20;
/** Requests needed to resolve one batch of pull requests to their issues. */
const RESOLVE_COST = 1;
/** Upper bound of requests to update one issue (read, comments, 2 comment writes, label, label setup). */
const ISSUE_COST = 7;
/** Requests to check that one GitHub release exists. */
const RELEASE_CHECK_COST = 1;
/** Requests every branch needs: open and merged Version Packages PRs, first page of labeled issues. */
const BRANCH_COST = 3;
/** LTS branches without a commit for this long are no longer checked. */
const ACTIVE_BRANCH_DAYS = 30;
/** Releases that are not announced after this long, e.g. never published, are given up. */
const RELEASE_DAYS = 30;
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

/** Markdown without HTML comments and code, where closing keywords are only examples. */
function withoutCommentsAndCode(text) {
  return text
    .replace(/<!--[\s\S]*?(?:-->|(?![\s\S]))/g, ' ')
    .replace(
      /^[ \t]*(`{3,}|~{3,})[^\n]*\n[\s\S]*?(?:\n[ \t]*\1[`~]*[ \t]*(?=\n|(?![\s\S]))|(?![\s\S]))/gm,
      ' '
    )
    .replace(/(`+)[^\n]*?\1/g, ' ');
}

/** Same-repository issue numbers referenced with a GitHub closing keyword outside comments and code. */
export function parseClosingIssues(text, repoFullName) {
  const numbers = new Set();
  for (const match of withoutCommentsAndCode(text ?? '').matchAll(
    CLOSING_KEYWORD_PATTERN
  )) {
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

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Pull requests in the `## <version>` section of a changelog written by
 * @changesets/changelog-github, read from its top-level entries
 * `- [#123](https://github.com/<repo>/pull/123) ...`. Null if there is no such section.
 */
export function changelogPullRequests(changelog, version, repoFullName) {
  const lines = (changelog ?? '').split('\n');
  const start = lines.findIndex((line) => line.trimEnd() === `## ${version}`);
  if (start === -1) {
    return null;
  }
  const item = new RegExp(
    `^- \\[#(\\d+)\\]\\(https://github\\.com/${escapeRegExp(
      repoFullName
    )}/pull/\\1\\)`,
    'i'
  );
  const prs = new Set();
  for (const line of lines.slice(start + 1)) {
    if (/^#{1,2} /.test(line)) {
      break;
    }
    const number = Number(line.match(item)?.[1]);
    if (isIssueNumber(number)) {
      prs.add(number);
    }
  }
  return [...prs].sort(byNumber);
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

/**
 * Shows each fixed group once, by its first member in `versions`, because all of them share one
 * version. Returns [{ name, version }] sorted by name.
 */
export function displayPackages(versions, fixedGroups) {
  const result = new Map();
  for (const [name, version] of Object.entries(versions)) {
    const group = fixedGroups.find((members) => members.includes(name));
    const displayName = group
      ? group.find((member) => Object.hasOwn(versions, member))
      : name;
    if (!result.has(displayName)) {
      result.set(displayName, versions[displayName]);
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
 *   PRs of the open Version Packages PR, null if none is linked to this issue.
 * @param {{prs: number[], packages: {name: string, version: string}[]}[]} input.released
 *   Published releases on the branch with PRs for this issue, oldest first.
 * @param {number[]} [input.unresolved] PRs of a merged release whose tags do not all exist yet.
 * @param {number[]} [input.withdrawn] Tracked PRs that are in no release of the branch (anymore).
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
    // Rewritten only when the tracked PRs change, e.g. some of them shipped: without an open
    // Version Packages PR there is no current prediction, so none is shown.
    if (JSON.stringify(pendingEntry.marker.prs) !== JSON.stringify(tracked)) {
      ops.push({
        type: 'update',
        id: pendingEntry.comment.id,
        body: renderPendingComment({ branch, prs: tracked, predicted: [] }),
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

/**
 * Smallest budget that can still read the releases, resolve one batch of PRs, check one GitHub
 * release and update one issue.
 */
export const MIN_OPERATIONS_PER_RUN =
  BRANCH_COST + RESOLVE_COST + RELEASE_CHECK_COST + ISSUE_COST;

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
 * dropped. See the workflow for what the cache skips.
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

/**
 * `done`: merged Version Packages PRs that are fully announced, null before the first run.
 * `published`: tags (`name@version`) whose GitHub release was confirmed.
 */
const emptyBranchCache = () => ({ issues: {}, done: null, published: [] });

function isReleaseTag(tag) {
  const at = tag.lastIndexOf('@');
  return (
    at > 0 &&
    PACKAGE_NAME_PATTERN.test(tag.slice(0, at)) &&
    VERSION_PATTERN.test(tag.slice(at + 1))
  );
}

function parseBranchCache(data) {
  const cache = emptyBranchCache();
  if (Array.isArray(data?.done) && data.done.every(isIssueNumber)) {
    cache.done = [...data.done];
  }
  if (
    Array.isArray(data?.published) &&
    data.published.every(
      (tag) => typeof tag === 'string' && tag.length <= 256 && isReleaseTag(tag)
    )
  ) {
    cache.published = [...data.published];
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

function readFixedGroups(ref) {
  try {
    const config = JSON.parse(git(['show', `${ref}:.changeset/config.json`]));
    return Array.isArray(config.fixed) ? config.fixed : [];
  } catch {
    return [];
  }
}

function hasChangesets(ref) {
  return (gitOrNull(['ls-tree', '--name-only', `${ref}:.changeset`]) ?? '')
    .split('\n')
    .some((file) => file.endsWith('.md') && file !== 'README.md');
}

/**
 * What a Version Packages change from `from` to `to` releases: the published packages whose
 * version changes, and for each pull request the packages whose changelog gets a new entry for it.
 * `failed` if a changelog could not be read, so its pull requests may be missing.
 * @returns {{packages: Record<string, string>, prs: Map<number, Record<string, string>>, failed: boolean}}
 */
function readRelease(from, to, repoFullName) {
  const packages = bumpedVersions(from, to);
  const prs = new Map();
  let failed = false;
  const paths = (
    gitOrNull(['diff', '--name-only', from, to, '--', CHANGELOG_PATHSPEC]) ?? ''
  )
    .split('\n')
    .filter(Boolean);
  for (const path of paths) {
    const manifest = readPackage(
      to,
      path.replace(/CHANGELOG\.md$/, 'package.json')
    );
    const name = manifest?.name;
    if (
      typeof name !== 'string' ||
      !Object.hasOwn(packages, name) ||
      manifest.version !== packages[name]
    ) {
      continue;
    }
    const version = packages[name];
    const read = (ref) =>
      changelogPullRequests(
        gitOrNull(['show', `${ref}:${path}`]),
        version,
        repoFullName
      );
    if (read(from)) {
      continue; // Not a new section.
    }
    const entries = read(to);
    if (!entries) {
      failed = true;
      continue;
    }
    for (const pr of entries) {
      prs.set(pr, { ...prs.get(pr), [name]: version });
    }
  }
  return { packages, prs, failed };
}

/** Tags of the origin repository, read without API requests. */
function readTags() {
  return new Set(
    git(['ls-remote', '--tags', 'origin'])
      .split('\n')
      .map((line) => line.split('\t')[1] ?? '')
      .filter((ref) => ref.startsWith('refs/tags/'))
      .map((ref) => ref.slice('refs/tags/'.length).replace(/\^\{\}$/, ''))
  );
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
    const baseRef = `origin/${branch}`;
    const fixedGroups = readFixedGroups(baseRef);
    const head = `${owner}:changeset-release/${branch}`;
    /** Whether every release of the branch is known; tracked PRs are only withdrawn then. */
    let complete = true;

    /* Releases: the open Version Packages PR is the next one, merged ones are released. */
    const { data: open } = await github.rest.pulls.list({
      owner,
      repo,
      state: 'open',
      base: branch,
      head,
      per_page: 1,
    });
    const { data: closed } = await github.rest.pulls.list({
      owner,
      repo,
      state: 'closed',
      base: branch,
      head,
      sort: 'updated',
      direction: 'desc',
      per_page: RELEASE_SEARCH,
    });

    let next = null;
    if (open[0]) {
      const sha = open[0].head?.sha;
      const from =
        typeof sha === 'string' &&
        SHA_PATTERN.test(sha) &&
        gitOrNull(['merge-base', baseRef, sha]);
      if (from) {
        next = {
          number: open[0].number,
          ...readRelease(from, sha, repoFullName),
        };
        complete &&= !next.failed;
      } else {
        // Pushed after the checkout fetched it: the next run reads it.
        core.info(`${branch}: Version Packages PR #${open[0].number} changed.`);
        complete = false;
      }
    } else if (hasChangesets(baseRef)) {
      // Merged changes wait for their Version Packages PR.
      complete = false;
    }

    const releases = [];
    for (const pr of closed) {
      const mergedAt = Date.parse(pr.merged_at ?? '');
      const sha = pr.merge_commit_sha;
      if (!Number.isFinite(mergedAt)) {
        continue;
      }
      if (
        typeof sha !== 'string' ||
        !SHA_PATTERN.test(sha) ||
        !isAncestor(sha, baseRef)
      ) {
        complete = false;
        continue;
      }
      const release = readRelease(`${sha}^1`, sha, repoFullName);
      complete &&= !release.failed;
      releases.push({ number: pr.number, mergedAt, ...release });
    }
    releases.sort((a, b) => a.mergedAt - b.mergedAt);
    const releaseByNumber = new Map(
      releases.map((item) => [item.number, item])
    );
    const releaseOfPr = new Map();
    for (const item of releases) {
      for (const pr of item.prs.keys()) {
        releaseOfPr.set(pr, item);
      }
    }

    // Releases to announce: merged in the last RELEASE_DAYS days and not done yet. The first run
    // only announces the latest one and does not catch up on older releases.
    const recent = releases.filter(
      (item) => now - item.mergedAt <= RELEASE_DAYS * DAY_MS
    );
    cache.done ??= recent.slice(0, -1).map((item) => item.number);
    cache.done = cache.done.filter((number) =>
      recent.some((item) => item.number === number)
    );
    const active = recent.filter((item) => !cache.done.includes(item.number));
    const recentTags = new Set(
      recent.flatMap((item) =>
        Object.entries(item.packages).map(([name, version]) =>
          releaseKey({ name, version })
        )
      )
    );
    cache.published = cache.published.filter((tag) => recentTags.has(tag));

    /* Pull requests of the changelog entries -> linked issues. */
    const linked = new Map();
    const PR_FIELDS = `number body
      closingIssuesReferences(first: 50) {
        nodes { number repository { nameWithOwner } }
        pageInfo { hasNextPage endCursor }
      }`;
    const sameRepo = (node) =>
      node?.repository?.nameWithOwner?.toLowerCase() ===
      repoFullName.toLowerCase();
    /**
     * Sidebar links, and on LTS branches the closing keywords of the description: GitHub only
     * creates sidebar links for PRs into the default branch.
     */
    async function closingIssues(pr) {
      if (!pr) {
        return [];
      }
      const numbers = new Set(
        branch === 'main' ? [] : parseClosingIssues(pr.body, repoFullName)
      );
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
     * Resolves PRs to their issues, RESOLVE_BATCH PRs per request. Stops when the budget is needed
     * for issues; the remaining PRs are resolved next run.
     */
    async function resolve(prs) {
      const missing = [...new Set(prs)].filter((pr) => !linked.has(pr));
      for (let start = 0; start < missing.length; start += RESOLVE_BATCH) {
        if (!budget.has(RESOLVE_COST + ISSUE_COST)) {
          incomplete = true;
          return;
        }
        const batch = missing.slice(start, start + RESOLVE_BATCH);
        const variables = { owner, repo };
        batch.forEach((number, index) => (variables[`p${index}`] = number));
        let response;
        try {
          response = await github.graphql(
            `query($owner: String!, $repo: String!, ${batch
              .map((_, index) => `$p${index}: Int!`)
              .join(', ')}) {
              repository(owner: $owner, name: $repo) {
                ${batch
                  .map(
                    (_, index) =>
                      `p${index}: pullRequest(number: $p${index}) { ${PR_FIELDS} }`
                  )
                  .join('\n')}
              }
            }`,
            variables
          );
        } catch (error) {
          // A PR that no longer exists fails alone, the others are still returned.
          if (
            !error.data ||
            !error.errors?.every(({ type }) => type === 'NOT_FOUND')
          ) {
            throw error;
          }
          response = error.data;
        }
        for (const [index, number] of batch.entries()) {
          linked.set(
            number,
            await closingIssues(response.repository?.[`p${index}`])
          );
        }
      }
    }

    /** @type {Map<number, {pending: Set<number> | null, releases: Map<number, Set<number>>, withdrawn: Set<number>}>} */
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

    // Pending: PRs of the open Version Packages PR. Released: PRs of the releases to announce.
    // Resolved together, so small releases share one batch.
    const pendingPrs = [...(next?.prs.keys() ?? [])];
    await resolve([
      ...pendingPrs,
      ...active.flatMap((item) => [...item.prs.keys()]),
    ]);
    for (const pr of pendingPrs) {
      for (const number of linked.get(pr) ?? []) {
        (entry(number).pending ??= new Set()).add(pr);
      }
    }
    for (const item of active) {
      for (const pr of item.prs.keys()) {
        for (const number of linked.get(pr) ?? []) {
          addToRelease(number, item.number, pr);
        }
      }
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
        if (next?.prs.has(pr)) {
          // Still pending, also when the PR no longer links the issue: keep the prediction current.
          (entry(issue.number).pending ??= new Set()).add(pr);
        } else if (releaseOfPr.has(pr)) {
          addToRelease(issue.number, releaseOfPr.get(pr).number, pr);
        } else if (complete && !inChangelog(pr)) {
          entry(issue.number).withdrawn.add(pr);
        }
      }
    }
    /**
     * Whether a changelog entry of the branch is for the PR, i.e. it was released in a Version
     * Packages PR older than the searched ones. Its issue then keeps its state instead of being
     * withdrawn. Links to the PR in the summary of another entry do not count.
     */
    function inChangelog(pr) {
      return (
        gitOrNull([
          'grep',
          '-q',
          '-i',
          '-E',
          `^- \\[#${pr}\\]\\(https://github\\.com/${escapeRegExp(
            repoFullName
          )}/pull/${pr}\\)`,
          baseRef,
          '--',
          CHANGELOG_PATHSPEC,
        ]) !== null
      );
    }
    function pendingMarkerPrs(comments) {
      return comments
        .map((comment) => parseMarker(comment.body))
        .filter(
          (marker) => marker.state === 'pending' && marker.branch === branch
        )
        .flatMap((marker) => marker.prs);
    }

    /*
     * Published: a tag and a GitHub release for every bumped package. changesets pushes the tags
     * before it creates the releases, so a tag alone is not enough. Tags are free to read; releases
     * are only checked once all tags exist, and confirmed ones are cached.
     * true, false, or null when the budget does not allow the check.
     */
    let tags;
    const publishedState = new Map();
    async function published(item) {
      if (!publishedState.has(item.number)) {
        tags ??= readTags();
        const keys = Object.entries(item.packages).map(([name, version]) =>
          releaseKey({ name, version })
        );
        let state = keys.length > 0 && keys.every((key) => tags.has(key));
        for (const key of state ? keys : []) {
          if (cache.published.includes(key)) {
            continue;
          }
          if (!budget.has(RELEASE_CHECK_COST + ISSUE_COST)) {
            incomplete = true;
            state = null;
            break;
          }
          try {
            await github.rest.repos.getReleaseByTag({ owner, repo, tag: key });
          } catch (error) {
            if (error.status !== 404) {
              throw error;
            }
            state = false;
            break;
          }
          cache.published.push(key);
        }
        publishedState.set(item.number, state);
      }
      return publishedState.get(item.number);
    }
    const packagesOf = (item, prs) =>
      displayPackages(
        Object.assign({}, ...prs.map((pr) => item.prs.get(pr))),
        fixedGroups
      );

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
      const releasesOfIssue = [...item.releases.entries()].sort(
        ([a], [b]) =>
          releaseByNumber.get(a).mergedAt - releaseByNumber.get(b).mergedAt
      );
      let unknown = false;
      for (const [release, prs] of releasesOfIssue) {
        const releaseItem = releaseByNumber.get(release);
        const state = await published(releaseItem);
        if (state === null) {
          unknown = true;
          break;
        }
        if (state) {
          released.push({
            prs: sortedPrs(prs),
            packages: packagesOf(releaseItem, [...prs]),
          });
        } else {
          unresolved.push(...prs);
        }
      }
      const pending = item.pending && {
        prs: sortedPrs(item.pending),
        predicted: packagesOf(next, [...item.pending]),
        versionPr: next.number,
      };
      const withdrawn = sortedPrs(item.withdrawn);
      if (unknown) {
        continue;
      }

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
        // Not settled: its release stays open, so the next run comments once it is unlocked.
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
    for (const item of active) {
      if (![...item.prs.keys()].every((pr) => linked.has(pr))) {
        continue;
      }
      const linkedIssues = [...issues.entries()]
        .filter(([, issue]) => issue.releases.has(item.number))
        .map(([number]) => number);
      if (
        !linkedIssues.length ||
        (publishedState.get(item.number) === true &&
          linkedIssues.every((number) => settled.has(number)))
      ) {
        cache.done.push(item.number);
      }
    }

    // Keep the cache small: only what this branch can still need.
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
