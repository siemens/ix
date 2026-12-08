/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 */

/**
 * Tells issue authors in which version the change for their issue ships.
 *
 * Source of truth are the changeset files on a release branch:
 * - A changeset present on the branch is pending: the issues closed by the PR that added it get a
 *   comment with the predicted version (read from the Version Packages branch) and a label.
 * - A changeset deleted from the branch was consumed by a Version Packages merge: once the GitHub
 *   release for that version exists, the issues get a new "Released in" comment.
 *
 * State between runs lives on the issue (label + hidden marker in the bot comment), so runs are
 * idempotent and every run reconciles. See .github/workflows/issue-release-status.yml.
 *
 * API usage is bounded like actions/stale: every request counts against `operationsPerRun` and is
 * refused once the budget is spent; the run then stops cleanly and the next run continues. An Actions cache keeps
 * facts that never change (commit -> PR -> closed issues) and a fingerprint of what each issue
 * was last told, so steady-state runs only cost a few requests.
 *
 * Runs inside actions/github-script and must stay free of dependencies.
 * Untrusted input (changeset text, PR bodies, comments) is only parsed, never executed.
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
const CHANGESET_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const PACKAGE_NAME_PATTERN =
  /^(@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/;
const VERSION_PATTERN = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/;
const RELEASE_TYPES = new Set(['major', 'minor', 'patch']);
const SHA_PATTERN = /^[0-9a-f]{40}$/;
const FINGERPRINT_PATTERN = /^[0-9a-f]{64}$/;
/** Requests needed to resolve one commit to its PR and closed issues. */
const RESOLVE_COST = 2;
/** Upper bound of requests to update one issue (read, comments, 2 comment writes, label, label setup). */
const ISSUE_COST = 7;
/** LTS branches without a commit for this long are no longer checked. */
const ACTIVE_BRANCH_DAYS = 30;
/** Consumed changesets whose release is not announced after this long are given up. */
const CONSUMED_DAYS = 30;
/** Commits searched for the last consumed changesets when there is no cursor yet. */
const CONSUMED_SEARCH_DEPTH = 200;
const DAY_MS = 24 * 60 * 60 * 1000;
const CLOSING_KEYWORD_PATTERN =
  /\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\b:?\s+(?:([A-Za-z0-9-]+\/[A-Za-z0-9._-]+))?#(\d+)\b/gi;

export function assertBranch(branch) {
  if (typeof branch !== 'string' || !BRANCH_PATTERN.test(branch)) {
    throw new Error(`Unsupported release branch: ${JSON.stringify(branch)}`);
  }
  return branch;
}

/** Returns the package names listed in a changeset's front matter, or [] for an empty changeset. */
export function parseChangesetPackages(content) {
  const match = /^---\r?\n([\s\S]*?)\r?\n?---/.exec(content);
  if (!match) {
    return [];
  }
  const packages = [];
  for (const line of match[1].split(/\r?\n/)) {
    const entry =
      /^\s*["']?([^"':\s]+)["']?\s*:\s*["']?(\w+)["']?\s*(?:#.*)?$/.exec(line);
    if (
      entry &&
      PACKAGE_NAME_PATTERN.test(entry[1]) &&
      RELEASE_TYPES.has(entry[2])
    ) {
      packages.push(entry[1]);
    }
  }
  return packages;
}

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
      !Array.isArray(data.changesets) ||
      !data.changesets.every((id) => CHANGESET_ID_PATTERN.test(id)) ||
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
  const list = [...prs].sort((a, b) => a - b).map((pr) => `#${pr}`);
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

export function renderPendingComment({
  branch,
  changesets,
  prs,
  predicted,
  versionPr,
}) {
  const marker = renderMarker({
    v: 1,
    state: 'pending',
    branch,
    changesets: [...changesets].sort(),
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

export function renderReleasedComment({
  branch,
  changesets,
  released,
  repoFullName,
}) {
  const marker = renderMarker({
    v: 1,
    state: 'released',
    branch,
    changesets: [...changesets].sort(),
    releases: released.map(releaseKey).sort(),
  });
  return `${marker}\n🤖 Released in ${formatPackageList(
    released,
    repoFullName,
    true
  )}. Thanks for reporting!`;
}

export function renderSupersededComment({ branch, changesets, released }) {
  const marker = renderMarker({
    v: 1,
    state: 'superseded',
    branch,
    changesets: [...changesets].sort(),
  });
  return `${marker}\n🤖 ~~Pending release on \`${branch}\`.~~ Released in ${formatPackageList(
    released,
    '',
    false
  )}, see the release comment below.`;
}

export function renderWithdrawnComment({ branch, changesets }) {
  const marker = renderMarker({
    v: 1,
    state: 'withdrawn',
    branch,
    changesets: [...changesets].sort(),
  });
  return `${marker}\n🤖 ~~Pending release on \`${branch}\`.~~ The change was removed from \`${branch}\` before it was released.`;
}

function mergePackages(releases) {
  const byKey = new Map();
  for (const pkg of releases.flatMap((release) => release.packages)) {
    byKey.set(`${pkg.name}@${pkg.version}`, pkg);
  }
  return [...byKey.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Plans the writes for one issue on one branch. Pure, so it can be unit tested.
 *
 * Every published `name@version` is announced once per branch, so an issue fixed by several PRs
 * gets one comment per release, e.g. one for 5.3.1 on an LTS branch and one for 6.0.1 on main.
 * The pending comment keeps tracking changesets until each one is released or withdrawn.
 *
 * @param {object} input
 * @param {string} input.branch
 * @param {string} input.repoFullName
 * @param {{changesets: string[], prs: number[], predicted: {name: string, version: string}[], versionPr?: number} | null} input.pending
 *   What should be pending for this issue on the branch, null if nothing.
 * @param {{changesets: string[], packages: {name: string, version: string}[]}[]} input.released
 *   Published releases on the branch that contain changes for this issue.
 * @param {string[]} [input.unresolved] Changesets consumed from the branch whose release is not published yet.
 * @param {string[]} [input.withdrawn] Changesets removed from the branch without a release.
 * @param {{id: number, body: string}[]} input.comments Existing bot comments on the issue.
 * @param {boolean} input.hasLabel
 * @returns {{ops: ({type: 'create', body: string} | {type: 'update', id: number, body: string} | {type: 'addLabel' | 'removeLabel'})[], tracked: string[]}}
 *   The writes, in order, and the changesets the pending comment tracks afterwards.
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

  const releasedIds = new Set(
    released.flatMap((release) => release.changesets)
  );
  const withdrawnIds = new Set(withdrawn);
  const tracked = [
    ...new Set([
      ...(pending?.changesets ?? []),
      ...unresolved,
      ...(pendingEntry?.marker.changesets ?? []).filter(
        (id) => !releasedIds.has(id) && !withdrawnIds.has(id)
      ),
    ]),
  ].sort();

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
          changesets: release.changesets,
          released: packages,
          repoFullName,
        }),
      });
    }
  }

  if (pending) {
    const body = renderPendingComment({
      branch,
      ...pending,
      changesets: tracked,
    });
    if (!pendingEntry) {
      ops.push({ type: 'create', body });
    } else if (pendingEntry.comment.body !== body) {
      ops.push({ type: 'update', id: pendingEntry.comment.id, body });
    }
  } else if (pendingEntry && tracked.length) {
    const marker = { ...pendingEntry.marker, changesets: tracked };
    if (
      JSON.stringify(pendingEntry.marker.changesets) !== JSON.stringify(tracked)
    ) {
      ops.push({
        type: 'update',
        id: pendingEntry.comment.id,
        body: replaceMarker(pendingEntry.comment.body, marker),
      });
    }
  } else if (pendingEntry) {
    const ids = pendingEntry.marker.changesets;
    const releasedPackages = mergePackages(
      released.filter((release) =>
        release.changesets.some((id) => ids.includes(id))
      )
    );
    ops.push({
      type: 'update',
      id: pendingEntry.comment.id,
      body: releasedPackages.length
        ? renderSupersededComment({
            branch,
            changesets: ids,
            released: releasedPackages,
          })
        : renderWithdrawnComment({ branch, changesets: ids }),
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

/** Smallest budget that can still resolve one commit and update one issue. */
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

const isIssueNumber = (value) => Number.isSafeInteger(value) && value > 0;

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
  consumed: {},
});

function parseBranchCache(data) {
  const cache = emptyBranchCache();
  if (typeof data?.cursor === 'string' && SHA_PATTERN.test(data.cursor)) {
    cache.cursor = data.cursor;
  }
  for (const [id, consumed] of Object.entries(data?.consumed ?? {})) {
    if (
      CHANGESET_ID_PATTERN.test(id) &&
      typeof consumed?.commit === 'string' &&
      SHA_PATTERN.test(consumed.commit) &&
      Number.isSafeInteger(consumed.at)
    ) {
      cache.consumed[id] = { commit: consumed.commit, at: consumed.at };
    }
  }
  for (const [sha, pr] of Object.entries(data?.prs ?? {})) {
    if (
      SHA_PATTERN.test(sha) &&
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
      record.pending.every(
        (id) => typeof id === 'string' && CHANGESET_ID_PATTERN.test(id)
      )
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
  withdrawn,
}) {
  const input = {
    branch,
    pending: pending && {
      changesets: [...pending.changesets].sort(),
      prs: [...pending.prs].sort((a, b) => a - b),
      predicted: pending.predicted,
      versionPr: pending.versionPr ?? null,
    },
    released: released
      .map((release) => ({
        changesets: [...release.changesets].sort(),
        packages: release.packages,
      }))
      .sort((a, b) => a.changesets[0].localeCompare(b.changesets[0])),
    unresolved: [...unresolved].sort(),
    withdrawn: [...withdrawn].sort(),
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

function changesetIdFromPath(path) {
  const match = /^\.changeset\/(.+)\.md$/.exec(path);
  return match && match[1] !== 'README' && CHANGESET_ID_PATTERN.test(match[1])
    ? match[1]
    : null;
}

function listChangesetIds(ref) {
  return git(['ls-tree', '--name-only', ref, '.changeset/'])
    .split('\n')
    .map(changesetIdFromPath)
    .filter(Boolean);
}

function readPackageDirectories(ref) {
  const directories = new Map();
  const paths = git(['ls-tree', '-r', '--name-only', ref])
    .split('\n')
    .filter((path) => /^[^/]+\/[^/]+\/package\.json$/.test(path));
  for (const path of paths) {
    try {
      const name = JSON.parse(gitOrNull(['show', `${ref}:${path}`]))?.name;
      if (typeof name === 'string' && PACKAGE_NAME_PATTERN.test(name)) {
        directories.set(name, path);
      }
    } catch {
      // Not a package we can read.
    }
  }
  return directories;
}

function readVersions(ref, names, directories) {
  const versions = {};
  for (const name of names) {
    const path = directories.get(name);
    try {
      const version = path
        ? JSON.parse(gitOrNull(['show', `${ref}:${path}`]))?.version
        : undefined;
      if (typeof version === 'string' && VERSION_PATTERN.test(version)) {
        versions[name] = version;
      }
    } catch {
      // Unknown version, the package is left out.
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

function lastCommitTouching(ref, filter, id) {
  return (
    gitOrNull([
      'log',
      '-1',
      '--format=%H',
      `--diff-filter=${filter}`,
      ref,
      '--',
      `.changeset/${id}.md`,
    ]) || null
  );
}

/**
 * Changesets deleted on the first-parent history from `cursor` to `head`. Without a usable cursor
 * (first run, force push) only the latest commit that deleted changesets is taken.
 */
function consumedSince(cursor, head) {
  const fromCursor =
    cursor && gitOrNull(['merge-base', '--is-ancestor', cursor, head]) !== null;
  const output =
    gitOrNull([
      'log',
      '--first-parent',
      '--diff-filter=D',
      '--name-only',
      '--format=%H',
      ...(fromCursor
        ? [`${cursor}..${head}`]
        : [`--max-count=${CONSUMED_SEARCH_DEPTH}`, head]),
      '--',
      '.changeset/',
    ]) ?? '';
  const deletions = [];
  let commit = null;
  for (const line of output.split('\n')) {
    if (SHA_PATTERN.test(line)) {
      if (!fromCursor && deletions.length) {
        break;
      }
      commit = line;
    } else {
      const id = changesetIdFromPath(line);
      if (id && commit) {
        deletions.push({ id, commit });
      }
    }
  }
  return deletions;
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
    const head = `origin/${branch}`;
    const versionRef = `origin/changeset-release/${branch}`;
    const hasVersionRef =
      gitOrNull(['rev-parse', '--verify', `${versionRef}^{commit}`]) !== null;

    const directories = readPackageDirectories(head);
    const fixedGroups = readFixedGroups(head);

    const prCache = new Map();
    async function closingIssues(pr) {
      const numbers = new Set(parseClosingIssues(pr.body, repoFullName));
      let after = null;
      do {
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
          { owner, repo, number: pr.number, after }
        );
        const references =
          response.repository.pullRequest.closingIssuesReferences;
        for (const node of references.nodes) {
          if (
            node.repository.nameWithOwner.toLowerCase() ===
            repoFullName.toLowerCase()
          ) {
            numbers.add(node.number);
          }
        }
        after = references.pageInfo.hasNextPage
          ? references.pageInfo.endCursor
          : null;
      } while (after);
      return [...numbers];
    }
    const usedShas = new Set();
    /**
     * The merged PR into this branch that introduced the commit, with the issues it closes.
     * Returns undefined when the budget is spent, the commit is then retried by the next run.
     */
    async function resolvePr(sha) {
      usedShas.add(sha);
      if (!prCache.has(sha) && cache.prs[sha]) {
        prCache.set(sha, cache.prs[sha]);
      }
      if (!prCache.has(sha)) {
        if (!budget.has(RESOLVE_COST + ISSUE_COST)) {
          incomplete = true;
          return undefined;
        }
        const { data } =
          await github.rest.repos.listPullRequestsAssociatedWithCommit({
            owner,
            repo,
            commit_sha: sha,
          });
        const pr = data.find(
          (candidate) => candidate.merged_at && candidate.base.ref === branch
        );
        const resolved = pr
          ? { number: pr.number, issues: await closingIssues(pr) }
          : null;
        prCache.set(sha, resolved);
        // A missing PR can be a short indexing delay, so only found PRs are cached.
        if (resolved) {
          cache.prs[sha] = resolved;
        }
      }
      return prCache.get(sha);
    }

    /** @type {Map<number, {pending: {changesets: Set<string>, prs: Set<number>, packages: Set<string>} | null, released: Set<string>}>} */
    const issues = new Map();
    const entry = (number) => {
      if (!issues.has(number)) {
        issues.set(number, { pending: null, released: new Set() });
      }
      return issues.get(number);
    };

    // Pending: changesets present on the branch.
    const pendingIds = new Set(listChangesetIds(head));
    for (const id of pendingIds) {
      const packages = parseChangesetPackages(
        gitOrNull(['show', `${head}:.changeset/${id}.md`]) ?? ''
      );
      const sha = packages.length ? lastCommitTouching(head, 'A', id) : null;
      const pr = sha ? await resolvePr(sha) : null;
      for (const number of pr?.issues ?? []) {
        const item = entry(number);
        item.pending ??= {
          changesets: new Set(),
          prs: new Set(),
          packages: new Set(),
        };
        item.pending.changesets.add(id);
        item.pending.prs.add(pr.number);
        packages.forEach((name) => item.pending.packages.add(name));
      }
    }

    // Released: changesets consumed since the previous run. They stay in the cache until the
    // release of each linked issue is announced, so a Version Packages merge followed by more
    // commits, an unpublished release or a run that hit the request limit lose nothing.
    const headSha = git(['rev-parse', `${head}^{commit}`]);
    for (const { id, commit } of consumedSince(cache.cursor, headSha)) {
      cache.consumed[id] ??= { commit, at: now };
    }
    cache.cursor = headSha;
    const consumedIssues = new Map();
    for (const [id, consumed] of Object.entries(cache.consumed)) {
      if (now - consumed.at > CONSUMED_DAYS * DAY_MS) {
        delete cache.consumed[id];
        continue;
      }
      const sha = lastCommitTouching(`${consumed.commit}^`, 'A', id);
      const pr = sha ? await resolvePr(sha) : null;
      if (pr === undefined) {
        continue;
      }
      if (!pr?.issues.length) {
        delete cache.consumed[id];
        continue;
      }
      consumedIssues.set(id, pr.issues);
      for (const number of pr.issues) {
        entry(number).released.add(id);
      }
    }

    // ... and changesets of issues still pending for this branch from earlier runs.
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
          pending: pendingMarkerChangesets(await botComments(issue.number)),
        };
        cache.issues[issue.number] = record;
      }
      const gone = record.pending.filter((id) => !pendingIds.has(id));
      if (gone.length) {
        const item = entry(issue.number);
        gone.forEach((id) => item.released.add(id));
      }
    }
    function pendingMarkerChangesets(comments) {
      return comments
        .map((comment) => parseMarker(comment.body))
        .filter(
          (marker) => marker.state === 'pending' && marker.branch === branch
        )
        .flatMap((marker) => marker.changesets);
    }

    const releaseCache = new Map();
    async function releaseExists(pkg) {
      const tag = `${pkg.name}@${pkg.version}`;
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
    /**
     * How a changeset left the branch: consumed by a published release, withdrawn (deleted without a
     * version bump, e.g. a revert), or null while it is still unknown or not published yet.
     */
    const releaseByChangeset = new Map();
    const directoriesByCommit = new Map();
    async function resolveRelease(id) {
      if (!releaseByChangeset.has(id)) {
        let result = null;
        const sha = lastCommitTouching(head, 'D', id);
        if (sha) {
          const names = parseChangesetPackages(
            gitOrNull(['show', `${sha}^:.changeset/${id}.md`]) ?? ''
          );
          if (!directoriesByCommit.has(sha)) {
            directoriesByCommit.set(sha, readPackageDirectories(sha));
          }
          const directoriesAtRelease = directoriesByCommit.get(sha);
          const after = readVersions(sha, names, directoriesAtRelease);
          const before = readVersions(`${sha}^`, names, directoriesAtRelease);
          const bumped = names.filter(
            (name) => after[name] && after[name] !== before[name]
          );
          const known = names.every((name) => after[name] && before[name]);
          if (!bumped.length) {
            // Withdrawn only when all versions are known to be unchanged.
            result = known ? { status: 'withdrawn' } : null;
          } else {
            const packages = displayPackages(
              Object.fromEntries(bumped.map((name) => [name, after[name]])),
              fixedGroups
            );
            let published = true;
            for (const pkg of packages) {
              published = published && (await releaseExists(pkg));
            }
            result = published
              ? { status: 'released', commit: sha, packages }
              : null;
          }
        }
        releaseByChangeset.set(id, result);
      }
      return releaseByChangeset.get(id);
    }

    let versionPr;
    if (hasVersionRef) {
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

      const released = new Map();
      const unresolved = [];
      const withdrawn = [];
      for (const id of item.released) {
        const release = await resolveRelease(id);
        if (!release) {
          unresolved.push(id);
        } else if (release.status === 'withdrawn') {
          withdrawn.push(id);
        } else {
          const group = released.get(release.commit) ?? {
            changesets: [],
            packages: [],
          };
          group.changesets.push(id);
          group.packages = mergePackages([group, release]);
          released.set(release.commit, group);
        }
      }

      const pending = item.pending && {
        changesets: [...item.pending.changesets],
        prs: [...item.pending.prs],
        predicted: hasVersionRef
          ? displayPackages(
              readVersions(versionRef, item.pending.packages, directories),
              fixedGroups
            )
          : [],
        versionPr,
      };

      const fingerprint = issueFingerprint({
        branch,
        pending,
        released: [...released.values()],
        unresolved,
        withdrawn,
      });
      if (cache.issues[number]?.fingerprint === fingerprint) {
        settled.add(number);
        continue;
      }
      const remember = (pendingChangesets) => {
        settled.add(number);
        if (!dryRun) {
          cache.issues[number] = { fingerprint, pending: pendingChangesets };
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
        released: [...released.values()],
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

    for (const [id, numbers] of consumedIssues) {
      if (
        releaseByChangeset.get(id) &&
        numbers.every((number) => settled.has(number))
      ) {
        delete cache.consumed[id];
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
