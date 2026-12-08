<!--
SPDX-FileCopyrightText: 2024 Siemens AG

SPDX-License-Identifier: MIT

This source code is licensed under the MIT license found in the
LICENSE file in the root directory of this source tree.
-->

<!-- omit in toc -->

# Contributing to Siemens Industrial Experience

First off, thanks for taking the time to contribute! ❤️

All types of contributions are encouraged and valued. See the [Table of Contents](#table-of-contents) for different ways to help and details about how this project handles them. Please make sure to read the relevant section before making your contribution. It will make it a lot easier for us maintainers and smooth out the experience for all involved. The community looks forward to your contributions. 🎉

> And if you like the project, but just don't have time to contribute, that's fine. There are other easy ways to support the project and show your appreciation, which we would also be very happy about:
>
> - Star the project
> - Tweet about it
> - Refer this project in your project's readme
> - Mention the project at local meetups and tell your friends/colleagues

<!-- omit in toc -->

## Table of Contents

- [Contributing to Siemens Industrial Experience](#contributing-to-siemens-industrial-experience)
  - [Table of Contents](#table-of-contents)
  - [Code of Conduct](#code-of-conduct)
  - [I Want To Contribute](#i-want-to-contribute)
    - [Reporting Bugs](#reporting-bugs)
      - [How Do I Submit a Good Bug Report?](#how-do-i-submit-a-good-bug-report)
      - [Issue workflow](#issue-workflow)
    - [Suggesting Enhancements](#suggesting-enhancements)
      - [Before Submitting an Enhancement](#before-submitting-an-enhancement)
      - [How Do I Submit a Good Enhancement Suggestion?](#how-do-i-submit-a-good-enhancement-suggestion)
  - [Your First Code Contribution](#your-first-code-contribution)
    - [I want to contribute a new component](#i-want-to-contribute-a-new-component)
    - [I want to contribute a bugfix or an component enhancement](#i-want-to-contribute-a-bugfix-or-an-component-enhancement)
  - [Setup](#setup)
    - [Modifying Core Components](#modifying-core-components)
    - [Modifying Angular, React, and Vue](#modifying-angular-react-and-vue)
      - [Modifying Files](#modifying-files)
    - [Preview Changes](#preview-changes)
      - [Core](#core)
      - [Angular](#angular)
      - [React](#react)
      - [Vue](#vue)
      - [Web Components](#web-components)
      - [Lint changes](#lint-changes)
      - [Building changes](#building-changes)
    - [Unit testing](#unit-testing)
    - [Visual regression testing](#visual-regression-testing)
    - [Modify and preview documentation](#modify-and-preview-documentation)
      - [Preview and example code](#preview-and-example-code)
      - [Registry overview: patterns vs examples](#registry-overview-patterns-vs-examples)
    - [Submit Pull Request](#submit-pull-request)
  - [Attribution](#attribution)

## Code of Conduct

This project and everyone participating in it is governed by the
[Siemens Industrial Experience Code of Conduct](CODE_OF_CONDUCT.md).
By participating, you are expected to uphold this code. Please report unacceptable behavior
to <daniel.leroux@siemens.com> or <lukas.maurer@siemens.com>.

## I Want To Contribute

> ### Legal Notice <!-- omit in toc -->
>
> When contributing to this project, you must agree that you have authored 100% of the content, that you have the necessary rights to the content and that the content you contribute may be provided under the project license.

### Reporting Bugs

<!-- omit in toc -->

#### How Do I Submit a Good Bug Report?

> You must never report security related issues, vulnerabilities or bugs including sensitive information to the issue tracker, or elsewhere in public. Instead sensitive bugs must be sent by email to <lukas.maurer@siemens.com> or <daniel.leroux@siemens.com>.

We use GitHub issues to track bugs and errors. If you run into an issue with the project:

- Open an [Issue](https://github.com/siemens/ix/issues/new?assignees=&labels=triage&projects=&template=bug_report.yml). (Since we can't be sure at this point whether it is a bug or not, we ask you not to talk about a bug yet and not to label the issue.)
- Explain the behavior you would expect and the actual behavior.
- Please provide as much context as possible and describe the _reproduction steps_ that someone else can follow to recreate the issue on their own. This usually includes your code. For good bug reports you should isolate the problem and create a reduced test case.
- Provide the information you collected in the previous section.

Once it's filed:

#### Issue workflow

- The project team will label the issue accordingly. `Backlog`
- A team member will try to reproduce the issue with your provided steps. If there are no reproduction steps or no obvious way to reproduce the issue, the team will ask you for those steps and mark the issue as `needs reproduction`. Bugs with the `needs reproduction` label will not be addressed until the steps to reproduce it have been provided. Ideally you can provide a link to a running example (e.g. StackBlitz).
- If the team is able to reproduce the issue, it will be marked `type: bug`.
- When the pull request that resolves the issue is merged, the issue is closed. If the pull request contains a changeset, a bot comment tells you which version the change is predicted to ship in as soon as the next release is prepared (the `Version Packages` pull request), and the issue is labeled `Status: Pending release`. The predicted version can still change until it is published, for example from a patch to a minor release; the comment is updated in place. Once the release is published, the comment tells you the released version.
- Once the release is published, the bot posts a new comment with the released version and a link to the release notes. Changes backported to an active LTS release branch (one with a commit in the last 30 days) get a separate comment for that release. For large releases these comments can take a few hours, as the bot updates issues in batches to stay within GitHub API limits.

### Suggesting Enhancements

<!-- omit in toc -->

#### Before Submitting an Enhancement

- Read the [documentation](https://ix.siemens.io/docs/getting-started/) carefully and find out if the functionality is already covered, maybe by an individual configuration.
- Perform a [search](https://github.com/siemens/ix/issues) to see if the enhancement has already been suggested. If it has, add a comment to the existing issue instead of opening a new one.
- Find out whether your idea fits with the scope and aims of the project. It's up to you to make a strong case to convince the project's developers of the merits of this feature. Keep in mind that we want features that will be useful to the majority of our users and not just a small subset. If you're just targeting a minority of users, consider writing an add-on/plugin library.

<!-- omit in toc -->

#### How Do I Submit a Good Enhancement Suggestion?

Enhancement suggestions are tracked as [GitHub issues](https://github.com/siemens/ix/issues).

- Use a **clear and descriptive title** for the issue to identify the suggestion.
- Provide a **step-by-step description of the suggested enhancement** in as many details as possible.
- **Describe the current behavior** and **explain which behavior you expected to see instead** and why. At this point you can also tell which alternatives do not work for you.
- You may want to **include screenshots and animated GIFs** which help you demonstrate the steps or point out the part which the suggestion is related to. You can use [this tool](https://www.cockos.com/licecap/) to record GIFs on macOS and Windows, and [this tool](https://github.com/colinkeenan/silentcast) or [this tool](https://github.com/GNOME/byzanz) on Linux. <!-- this should only be included if the project has a GUI -->
- **Explain why this enhancement would be useful** to most Siemens iX users. You may also want to point out the other projects that solved it better and which could serve as inspiration.

## Your First Code Contribution

### I want to contribute a new component

Contributions are always welcome. Here's how to get started to make sure your contribution fits seamlessly into the Siemens Industrial Experience design system:

- Before you dive in, open a GitHub issue or drop us an email at team.ix.industry@siemens.com. This helps us stay in sync and avoid duplicate work.
- Design the component in Figma specifying the anatomy, options, variants, overflow and resizing behavior, plus interaction and accessibility. Use iX design tokens for consistency.
- Share your design with us to discuss and refine it before you start coding.
- Once the design is approved, you can start building your component. See [#setup](#setup).

### I want to contribute a bugfix or an component enhancement

- Before you dive in, open a GitHub issue. This helps us stay in sync and avoid duplicate work.

## Setup

1. **Node.js Setup**: Install the Node.js LTS version defined in the `engines.node` property of `<root>/package.json` (for example with the [Node.js installer](https://nodejs.org/) or a version manager of your choice), then [install pnpm](https://pnpm.io/installation).
2. Fork this repository.
3. Clone your fork.
4. Create a new branch from main for your change.
5. Run `pnpm install` to install dependencies.
6. Navigate into the directory of the package you wish to modify (core, angular, etc.).
7. Follow the steps for the specific package below.

> **Architecture Note**: IX is a multi-framework design system built on Stencil Web Components with auto-generated framework wrappers. The `packages/core/` contains the source of truth, while `packages/react/`, `packages/angular/`, and `packages/vue/` are auto-generated - never edit these directly.

### Modifying Core Components

1. Locate the component(s) to modify inside `/packages/core/src/components/[component-name]/`.
2. Each component follows this structure: `[component].tsx`, `[component].scss`, tests, and documentation.
3. Take a look at the [Stencil Documentation](https://stenciljs.com/docs/introduction/) and other components to understand the implementation. Use `@Component`, `@Prop`, `@Event`, `@Listen` decorators from Stencil.
4. Make your changes to the component. If the change is overly complex or out of the ordinary, add comments so we can understand the changes.
5. Use SPDX license headers in all source files.
6. [Preview your changes](#preview-changes) locally.
7. [Modify the documentation](#modify-and-preview-documentation) if needed.
8. [Run lint](#lint-changes) on the directory and make sure there are no errors.
9. [Build the project](#building-changes).

### Modifying Angular, React, and Vue

```
Stencil's primary goal is to remove the need for components to be written using a specific framework's API. It accomplishes this by using standardized web platform APIs that work across all modern browsers. Using the low-level component model that is provided by the browser (which all frameworks are built on) allows Stencil components to work inside a framework or without one.

The experience of integrating web components directly into existing applications can be tricky at times, as frameworks have varying support for vanilla web components. In order to accommodate the various issues the Stencil team has created Framework Wrappers to make the process simpler.
```

Read more about the [Stencil Output Targets here](https://stenciljs.com/docs/overview)

> Please be aware you can not modify angular, react and vue components directly.
> Some files are marked with a jsdocs `/* auto-generated react proxies */`. These files will be overwritten by each build!

#### Modifying Files

1. Locate the files inside the relevant root directory:

- Angular: [`/packages/angular`](/packages/angular/src)
- React: [`/packages/react`](/packages/react/src)
- Vue: [`/packages/vue`](/packages/vue/src)

2. Make your changes to the files. If the change is overly complex or out of the ordinary, add comments so we can understand the changes.
3. Run lint on the directory and make sure there are no errors.
4. Build the project.
5. After the build is finished, commit the changes.
6. [Submit a Pull Request](#submit-pull-request) of your changes.

### Preview Changes

**Quick Development Commands**:

```bash
# Development server with watch mode
pnpm storybook                     # Component development

# Package-specific development
pnpm start --filter angular-test-app    # Angular examples
pnpm start --filter react-test-app      # React examples
pnpm start --filter vue-test-app        # Vue examples
pnpm start --filter html-test-app       # Web Components examples
```

#### Core

1. Run `pnpm run storybook` from within the `root` directory.
2. A browser should open at `http://localhost:6006/`.

#### Angular

1. Run `pnpm start --filter angular-test-app` from within the `root` directory.
2. A browser should open at `http://localhost:4201/preview/buttons`.
3. Edit or add an example in `packages/angular-test-app/src/preview-examples`.
4. Navigate to `http://localhost:4201/preview/{your-example-file-name}` to review your changes.

#### React

1. Run `pnpm start --filter react-test-app` from within the `root` directory.
2. A browser should open at `http://localhost:5173/preview/buttons`.
3. Edit or add an example in `packages/react-test-app/src/preview-examples/buttons`.
4. Navigate to `http://localhost:5173/preview/{your-example-file-name}` to review your changes.

#### Vue

1. Run `pnpm start --filter vue-test-app` from within the `root` directory.
2. A browser should open at `http://localhost:5173/preview/buttons`.
3. Edit or add an example in `packages/vue-test-app/src/preview-examples/buttons`.
4. Navigate to `http://localhost:5173/preview/{your-example-file-name}` to review your changes.

#### Web Components

1. Run `pnpm start --filter html-test-app` from within the `root` directory.
2. A browser should open at `http://localhost:5173/preview-examples/buttons.html`.
3. Edit or add an example in `packages/html-test-app/src/preview-examples/buttons`.
4. Navigate to `http://localhost:5173/preview-examples/{your-example-file-name}.html` to test and preview your changes.

#### Lint changes

1. Run `pnpm lint` from within the `root` directory.

#### Building changes

1. Run `pnpm build` from within the `root` directory.
2. For single packages: `pnpm build --filter @siemens/ix`
3. Make sure you have committed all changes.

> **Important**: Always build before running tests, especially visual regression tests.

### Unit testing

```sh
# All tests (requires build first)
pnpm test

# Specific package tests
pnpm test --filter @siemens/ix          # Core Stencil tests (Jest)
pnpm test --filter @siemens/ix-react    # React tests (Vitest)
```

**Test Types**:

- **Unit Tests**: `.spec.ts` files (Jest for Stencil)
- **Component Tests**: `.ct.ts` files (Playwright)
- **Visual Regression**: `.e2e.ts` files (Docker-based Playwright)

### Visual regression testing

**_Docker cli must be installed on your system_**  
Visual regression tests run across multiple themes: `theme-community-light`, `theme-community-dark`, and brand variants.

If you execute the visual-regression tests, please be sure to execute the build step before.

Fixtures in `testing/visual-testing` normally load `tests/utils/test/runtime/main.ts`,
which includes foundation, utility, reset, and base styles. Fixtures that use native
compatibility controls such as `.ix-form-control` or `.ix-form-label` should load
`tests/utils/test/runtime/legacy.ts` instead to opt in to `legacy.css`.

1. Build the library: `pnpm build --filter \!documentation`

2. Start the playwright docker container mounting the current working directory into the container's _work_ directory:

```sh
docker run -v $(pwd):/work/ -w /work -it mcr.microsoft.com/playwright:v1.64.1-noble /bin/bash
```

3. Install _pnpm_ within the container: `npm install -g pnpm`

4. Install the chromium browser within the container: `pnpm playwright install chromium`

5. Run the test suite:

- Run all tests: `pnpm visual-regression`

**Package-specific tests**:

- `@siemens/ix-aggrid` => `pnpm visual-regression --filter @siemens/ix-aggrid`
- `@siemens/ix-echarts` => `pnpm visual-regression --filter @siemens/ix-echarts`
- `@siemens/ix` (core) => `pnpm visual-regression --filter visual-testing`

6. Adapt and update snapshots with: `pnpm --filter visual-testing run visual-regression <test name> -u`

7. Check the results by opening the test report in your browser: `packages/<workspace>/playwright-report/index.html`

8. Check the git diff and commit changes 🎉

### Modify and preview documentation

The documentation source is maintained in a separate repository: [siemens/ix-docs](https://github.com/siemens/ix-docs). This repository contains all relevant markdown files and Figma assets.

If you need to update only the preview or code examples, you can do so by following the instructions in the next section.

#### Preview and example code

- html-test-app
- angular-test-app
- react-test-app
- vue-test-app

These packages contain playground applications to explore and test the respective `ix` components.
The preview source code for the documentation is also located inside the `x-test-app`'s. (`src/preview-examples`)
These preview-examples will be translated to markdown files and get copied into `./packages/documentation/docs/auto-generated/previews`.

#### Registry overview: unified catalog

The registry content for `patterns`, `examples` and component API metadata is exposed through a single registry file and built from different sources:

| Topic             | Unified registry                                                                                                                                           |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Registry file     | `tooling/registry/registry.json` (template)                                                                                                                |
| Patterns source   | Manual JSON files in `./patterns/*.json`                                                                                                                   |
| Examples source   | Generated JSON files in `tooling/registry/dist/examples/*.json`                                                                                            |
| Components source | `packages/core/component-doc.json`                                                                                                                         |
| LLM docs          | Generated `tooling/registry/dist/llms.txt` and split Markdown files in `tooling/registry/dist/llms/`                                                       |
| Schemas           | `tooling/registry/registry.schema.json`, plus `pattern.schema.json`, `example.schema.json`, and repository-only `authored-pattern.schema.json`             |
| Build steps       | `updatePatternsRegistry(...)`, `updateExamplesRegistry(...)`, `updateComponentsRegistry(...)`, and central search generation update the same version entry |
| Template behavior | `dist-tags` and `versions` are overwritten during build/deploy                                                                                             |

Contributor guidance:

- For a **new pattern**, add or update a JSON definition in `./patterns` and ensure its
  `variants` use one repository-only `sourcePath` per file (for example from
  `react-patterns` / `angular-standalone-patterns`). The registry derives the
  framework-prefixed public path from each source basename.
- For a **new example**, add matching preview files in `./examples/<framework>-examples/src/preview-examples`; do not hand-write JSON in `dist/examples`.
- `tooling/registry/registry.json` is a template; runtime entries are generated dynamically during registry build/deployment.
- Generated LLM docs use existing registry JSON only; relationships not represented in JSON, such as pattern-to-component usage, are marked unavailable.
- Rebuild the registry (`pnpm --filter registry build`) to refresh the generated `registry.json` in `tooling/registry/dist`.

### Submit Pull Request

1. [Create a new pull request](https://github.com/siemens/ix/compare) with the `main` branch as the `base`. You may need to click on `compare across forks` to find your changes.
2. See the [Creating a pull request from a fork](https://help.github.com/articles/creating-a-pull-request-from-a-fork/) GitHub help article for more information.
3. Please fill out the provided Pull Request template to the best of your ability and include any issues that are related.
4. Create a [changeset](https://github.com/changesets/changesets/blob/main/docs/adding-a-changeset.md) using `pnpm changeset` to help us prepare a release. If you are not sure what to do just skip this step, a maintainer will comment on the pull request.

**Release Process**: This project uses changesets for version management. Snapshot releases are available for PR testing, and version bumps automatically regenerate framework wrappers.

#### Title

Follow the rule `<type>[optional <scope>]: <description>`

Examples are:

- `fix(core): correct button color in dark theme`
- `feat(core/select): add feature X to component select`

##### Commit message with ! to draw attention to breaking change

- `feat!: correct button color in dark theme`
- `feat(core/select)!: add feature X to component select`

##### Allowed types without scope

- `chore`
- `docs`
- `refactor`
- `test`

#### Description

- Check that the pull request description explains the user-facing impact, motivation, and important implementation details.
- If the description is insufficient for reviewers or future maintainers to understand the effect of the change, request that it be expanded.
- Do use the provided template pull requests which changes the pull request template can be rejected
- Link every GitHub issue the pull request resolves in the description with `Closes`, `Fixes` or `Resolves #<issue-number>`. If the description cannot be edited, for example for pull requests from external contributors, link the issue in the Development section of the pull request sidebar instead. This is mandatory: the issue closes when the pull request is merged, and if the pull request contains a changeset, the issue author is notified in which version the change is released (see [Issue workflow](#issue-workflow)). GitHub only closes issues automatically for pull requests into `main`; for pull requests into an LTS release branch, close the issue manually after the merge (the release notification works for both). Issues that are only mentioned (for example `#123` or `Related to #123`) and pull requests without a changeset get no release notification.

#### Changesets

- Treat a missing changeset as a review issue when a pull request includes user-facing or consumer-relevant changes.
- Consider a changeset required for public API updates, component behavior changes, styling or theming changes, accessibility changes, and bug fixes that materially affect users.
- If a pull request does not include a changeset, verify whether the author clearly established that the change is internal-only. If not, call it out in the review.
- Mention packages in the changeset only when they are relevant to the change. For example, if a pull request only changes `@siemens/ix`, do not require unrelated packages in the changeset summary.
- If the change is major, ensure that the changeset summary clearly describes the breaking nature of the change and the migration steps consumers need.
- Link resolved GitHub issues in the pull request description, not in the changeset summary. The changelog already links the pull request.

#### Accessibility

- For component changes, check that accessibility coverage exists with an axe-based component test. Prefer the existing pattern used in `packages/core/src/components/tabs/test/tabs.ct.ts`.
- Ensure the relevant framework accessibility coverage is still present in `testing/framework-tests/tests/working-with-axe.spec.ts` and `testing/framework-tests/tests/working.spec.ts` when the change affects component behavior that those tests should cover.
- If an accessibility-relevant change lacks appropriate automated coverage, raise it as a review finding.

#### Storybook

- Require a story for any new component or significant variation of an existing component, including new user-visible states, themes, or interactions.
- Check that storybook accessibility coverage remains valid for the affected component. If a story or accessibility coverage is missing for a user-visible change, raise it in the review.

#### Requirement Linking

- Check that the pull request description or commit message includes a GitHub issue reference or Jira reference matching `EIX-<issue-number>` when the work is tied to a tracked requirement.

#### Review Priorities

- Focus first on correctness, regressions, accessibility, release impact, and missing validation.
- Prefer review comments that are concrete and actionable.
- When a rule does not apply because the change is internal-only, state that explicitly rather than assuming it.

#### Component changes

##### Adding new component, new property, new method or new event

- Ensure that each new component, property, method, or event has a JSDocs which contains a `@since` tag with the version number of the release in which it was added. For example, if a new component is added in version 4.2.0, the JSDocs should include `@since 4.2.0`.
- If the current version is `4.2.0` and a changeset exist with a `major` change then the `@since` tag should be `5.0.0` because the change will be released in next major release.
- If the current version is `4.2.0` and a changeset exist with a `minor` change then the `@since` tag should be `4.3.0` because the change will be released in next minor release.
- Suggest the correct version number for the `@since` tag based on the current version and the type of change (major, minor, patch) if it is missing or incorrect.

## Attribution

This guide is based on the **contributing-gen**. [Make your own](https://github.com/bttger/contributing-gen)!
