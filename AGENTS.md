# Agent guidance

**declass-css is a human-directed, AI-assisted open-source project.**
AI-assisted contributions from maintainers and external contributors are welcome and
meet the same quality standards as human-written contributions. Human maintainers
own architecture, security, licensing, code acceptance and releases.

## Work within the project

- Start with [README.md](README.md), [CONTRIBUTING.md](CONTRIBUTING.md) and the relevant
  [architecture](docs/engineering/architecture.md), [development](docs/engineering/build-testing.md) and
  [compatibility](docs/content/compatibility.md) guidance.
- Prefer semantic HTML first, completely classless styling and native CSS. Consumers
  need no JavaScript runtime, dependencies or required build step.
- Do not misuse semantic elements, ARIA, headings or attributes as presentation hooks.
  Preserve native controls, document flow, keyboard behavior and meaningful content.
- Keep changes readable, small and directly related to the request. Avoid speculative
  refactoring, abstractions, dependencies and changes to unrelated files.
- Use Conventional Commits 1.0.0 for every proposed or authorized commit message.
  Follow the [commit guidance](CONTRIBUTING.md#commit-messages-and-signatures) for the
  versioned hook, signed commits and linear history on `main`.
- Prefer browser-native functionality, logical properties, low-specificity `:where()`
  selectors, cascade layers and existing tokens. Use modern CSS within the documented
  browser target; do not add a runtime, polyfill or preprocessing requirement.
- Preserve the public loading/layer contract, theme attributes and all 53 public
  token names and defaults. Consult [public token reference](docs/content/tokens.md) before customization;
  inherited aliases and palette boundaries have deliberate behavior.
- Edit source rather than generated CSS. `npm run build` uses the pinned
  `lightningcss-cli@1.33.0` development dependency to bundle and minify the native entry
  point. Outputs belong in ignored `build/`; do not commit generated stylesheets.

## Maintain the backlog

- Read [BACKLOG.md](BACKLOG.md) before starting roadmap work. Use its stable task
  IDs, priorities, scope and acceptance criteria; do not start a later milestone
  before its prerequisites are met.
- Update the backlog as part of the relevant authorized task if scope, status,
  dependencies or release gates change. Record concise outcomes and remaining
  work; keep detailed evidence in the engineering guides, Git history and Actions.
- Distinguish implemented, validated and maintainer-accepted work. Do not close
  a release gate, change priorities or invent an accepted status without evidence
  and the required human decision. The backlog never authorizes releases.
- Keep the root backlog in English. It is the roadmap, not a second version
  authority or a replacement for the existing architecture and release policies.

## Validate and document

- Use Playwright Test and strict TypeScript for automated validation; retain existing
  tests, fixtures and the independent CSS integrity check. Follow
  [build and testing guide](docs/engineering/build-testing.md) for commands and appropriate profiles.
- Run build reproducibility (`npm run build:check`), type checking, static tests and
  the independent Shell/AWK source audit for source/tooling changes; verify
  modular/readable/minified parity in relevant browser tests. For docs
  changes, check local links and referenced commands. Do not add tests that only
  repeat a trivial documentation edit.
- Preserve strict assertions and release gates. Do not hide failures, convert
  regressions into skips or approve/update visual references just to pass a run.
  Baseline candidates require human visual review before acceptance.
- Report the commands actually run, environment, outcomes and any failures/skips.
  Separate verified results, expected browser failures, historical evidence and
  unverified requirements. An expected failure is a failed capability, not a pass.
  Do not infer native Safari, screen-reader, OS-preference or real-zoom coverage from
  emulation or a green CI job.
- Update the relevant documentation with changed behavior, compatibility limits and
  reproduction steps. Keep public Markdown under `docs/content/` and engineering guides under `docs/engineering/`; use Git history and
  Actions for historical run logs. Avoid duplicating guidance across documents.
- The native Zola project lives entirely in `docs/`. Preserve semantic, classless
  templates and scriptless core navigation. Use `@/` links between content pages;
  validate with `npm run docs:check` and the dedicated Playwright smoke coverage.
  Generated CSS assets and site output remain ignored. Published documentation must
  correspond to the framework's human-authorized Git tag.
- Disclose material AI assistance and review all submitted code, documentation,
  copyright and third-party license obligations. Never report an invented check.

## Human decision boundaries

Obtain human authorization before changing:

- Public APIs, design-token contracts, theme values or supported loading contracts.
- Core architecture or dependency strategy.
- Licensing or third-party redistribution terms.
- Release acceptance policies.
- Repository visibility or security settings.
- Production release workflows in a way that weakens controls.

An explicit instruction authorizing the specific change satisfies this requirement;
otherwise explain the proposed change and its impact for human review. Continue
independent, authorized work while a decision is pending.

Agents must not independently publish releases or approve their own contributions.
Human maintainers review and accept changes; passing automation grants no release
authority. Do not stage, commit or push unless the user explicitly authorizes it.
Git tags are the sole release-version authority; do not add a version file or derive
release identity from private development-package metadata.
Follow the [release workflow controls](docs/engineering/releasing.md) for
tag/commit binding, human approval and published-tag documentation delivery. Preserve
the three principal workflows, exact-source validation, least-privilege permissions
and strict extended visual gate; do not change remote settings or trigger publication
or deployment without explicit human authorization.
