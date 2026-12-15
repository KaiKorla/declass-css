+++
title = "Contributor guidance"
description = "Focused contributions, transparent AI assistance and human responsibility."
template = "page.html"
weight = 30
+++

**declass-css is a human-directed, AI-assisted open-source project.**
Human and AI-assisted contributions are welcome and use the same review standards.
Using AI is optional. Human maintainers retain responsibility for architecture,
security, licensing, acceptance and releases.

## Issues and pull requests

1. Search existing issues and relevant [documentation](@/_index.md).
   Report bugs with a small semantic HTML example, expected/actual behavior,
   browser/OS versions and steps to reproduce. Use sample data and remove secrets.
2. Discuss substantial changes in an issue before implementation. Public APIs/tokens,
   architecture, dependency strategy, licensing, release policy and repository
   security/visibility require explicit maintainer authorization.
3. Make a focused branch and pull request. Explain the problem, resulting behavior,
   compatibility impact, relevant documentation and validation. Link the issue when
   available; small fixes do not require a separate issue.
4. A human maintainer reviews scope, correctness, accessibility, compatibility,
   security and rights, and requests revisions or accepts the contribution.
   Contributors and agents must not approve their own work. CI success alone does
   not establish acceptance or authorize publication.

For security concerns, use private vulnerability reporting if available; otherwise
request a private contact channel without posting sensitive details in a public issue.

Use [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/)
and sign your commits with a key GitHub can verify. Set `git config --local
core.hooksPath .githooks` to enable the versioned local check. The required CI
aggregate checks pull-request commits and commits pushed to `main`. Maintainers
enforce [linear history and signed commits](@/development/releasing.md#maintainer-github-setup).

## Coding and documentation

- Use semantic HTML, classless native CSS and existing browser functionality.
  Preserve native interaction and accessible names, labels and meaningful structure.
  Do not turn headings, ARIA or semantic elements into presentation hooks.
- Match nearby formatting: two-space indentation, readable selectors/declarations
  and strict TypeScript tests. Prefer logical properties, low specificity and
  existing tokens/layers. See [architecture](@/development/architecture.md).
- Consumers must need no JavaScript runtime or build step. Avoid unnecessary
  dependencies, generic abstractions and speculative refactoring.
- Preserve the [53-token contract](@/tokens.md), theme attributes and entry-point
  loading contract unless the maintainer has authorized a compatibility change.
- Edit `src/`, not generated stylesheets. Run the pinned Lightning CSS build for
  authorized source changes and keep `build/` outputs out of Git. Preserve test
  capabilities and the independent source-integrity gate.
- Update the appropriate Markdown guide under `docs/content/` for behavior, workflow or compatibility
  changes. Keep README concise and record historical runs in Git/Actions rather
  than growing another operational log.
- Follow the native Zola structure and `@/` content links for website changes.
  Preserve semantic templates, classless examples and scriptless core navigation;
  keep any documentation-specific layout CSS separate from framework source.

## Validation

Follow [build and testing guide](@/development/build-testing.md) for installation, commands and CI profiles.
Code/tooling changes require `npm run build:check`, type checking, static tests, the
independent Shell/AWK source audit and affected Playwright browser tests, including
source/readable/minified parity. Add meaningful regression coverage for behavioral
fixes. Documentation changes require `npm run docs:check` plus the relevant dedicated
Playwright documentation smoke cases for behavior/layout changes. Record external
links as unverified when they were not checked; do not add tests that mirror prose.

Report actual commands, environment and results, including failures, expected
failures, skips and unexecuted requirements. Do not present historical results or
emulation as fresh native-browser evidence. Visual changes require deliberate human
review; do not accept new baselines merely to turn CI green. Manual accessibility
and native-browser requirements remain in the
[release checklist](@/development/releasing.md).

## AI assistance and rights

Disclose material AI assistance in the pull request: identify the tool and summarize
its role (for example, drafting tests or implementing a fix). Detailed transcripts,
every prompt and minor completion logs are unnecessary. State what you personally
reviewed and verified; remain accountable for the full submitted contribution.

Submit only work you have the right to contribute. Check generated suggestions as
carefully as copied code for copyright, third-party licenses and required attribution.
Identify third-party code/assets, their source, terms and notices in the pull request.
Do not assume AI output is original or that an absent license grants reuse rights.
The project uses the maintainer-authorized MIT License in the repository's LICENSE
file. Changes to licensing or third-party redistribution terms need maintainer
authorization; do not invent a contribution license agreement.

AI coding agents must also follow [AGENTS.md](https://github.com/KaiKorla/declass-css/blob/main/AGENTS.md).
Release versions come only from human-authorized Git tags. The private development
package is not a release-version source, and contributors do not publish releases.
