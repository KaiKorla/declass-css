# Project backlog

This is the maintainer-directed roadmap for declass-css. It records work items,
priority and acceptance criteria, not release authority or historical run logs.
Git tags, reviewed source, Actions evidence and human acceptance remain authoritative.

Use stable task IDs. Keep this file current when scope, status or release gates
change. Mark work accepted only with maintainer approval; implementation and a
successful automated run are not equivalent to acceptance. Use the linked
engineering guides for detailed requirements and Git history/Actions for evidence.

## Before v1.0.0 — release priority

| ID | Task | Status |
| --- | --- | --- |
| T01 | Document architecture and establish design constraints | Accepted |
| T02 | Assess architecture and implementation gaps | Complete |
| T03 | Migrate the public token namespace | Accepted |
| T04 | Implement the semantic layout layer | Accepted; remaining qualification in T06 |
| T05 | Migrate and qualify korla.cloud as a reference consumer | Engineering evidence recorded; native/manual qualification remains open |
| T06 | Qualify accessibility, responsiveness, print/PDF and release evidence | Open; release-blocking |
| T07 | Simplify and harden tooling, tests, documentation and CI/CD | Implemented foundation; final verification remains open |
| T08 | Prepare final repository and publish v1.0.0 | Open; human release decision |
| T09 | Stabilize CI and approved visual comparisons | Implementation and hosted tag checks passed; maintainer acceptance pending |

### T01–T04 — accepted architecture and implementation

- T01/T02: HTML-first, semantic, classless native CSS; accessible by default,
  WCAG 2.2 AA orientation, print as a first-class concern, limited configuration
  and no required consumer build step or runtime.
- T03: original 49-token migration from `--sf-` to `--declass-` accepted.
  The subsequent approved layout changes establish the current 53-token contract;
  preserve names, defaults, inheritance, theme attributes and loading layers.
- T04: accepted layout contracts and native semantic structure. Do not infer
  browser or accessibility qualification from architectural acceptance.

References: [architecture](docs/content/development/architecture.md),
[public tokens](docs/content/tokens.md),
[layout and media](docs/content/layout-media.md),
[print](docs/content/print.md).

### T05 — reference-consumer integration

Qualify the korla.cloud migration using local Zola previews and the approved
framework contract; do not deploy the live consumer site as part of qualification.

- Static integration checks and the reviewed hosted extended engineering run
  have recorded positive evidence; expected browser failures remain limitations.
- Retain the native and manual cases requiring further qualification under T06.
- Keep future consumer changes separate from framework release authority.

Reference: [integration qualification](docs/content/development/integration-qualification.md).

### T06 — release qualification (release-blocking)

The reviewed snapshot and historical test evidence do not establish acceptance
of a new candidate. The current tagged candidate has successful automated release
workflow evidence; review the exact attempt and remaining manual gates.

- [ ] Required automated gates pass, including deterministic cross-platform
  distribution bytes, static and functional coverage, Zola checks, documentation
  smoke and the full independent approved visual matrix.
- [ ] Record and review remaining manual native-browser, keyboard/focus, real
  zoom/reflow, text spacing, assistive technology, platform preferences, media,
  international content and native print/PDF cases.
- [ ] Review fixture and contribution rights, notices and redistribution terms.
- [ ] Record unresolved limitations and obtain explicit maintainer decisions
  where the acceptance policy requires them.

References: [release gates](docs/content/development/releasing.md),
[accessibility](docs/content/accessibility.md),
[compatibility](docs/content/compatibility.md), [licensing](docs/content/development/licensing.md).

### T07 — engineering and CI/CD foundation

Retain the implemented native CSS build, Playwright/TypeScript checks,
independent Shell/AWK integrity audit, verified Zola setup, and three principal
GitHub Actions workflows. Finish applicable validation and maintain the
development and release guidance. Do not add a consumer runtime or new version source.

Reference: [build and testing](docs/content/development/build-testing.md).

### T09 — CI and visual-test stabilization (review pending)

The earlier v1.0.0-rc.2 visual gate failed. Native Playwright screenshot matching
was restored in `aceba48b`, retaining Playwright 1.64.1 and the 60 approved PNGs.
The implemented policy uses `threshold: 0.1` with `maxDiffPixels: 0`, retaining
the documented, narrowly guarded managed Firefox audio-track exception. This
is stricter than the originally discussed `maxDiffPixelRatio: 0.0001` proposal.
Both v1.0.0-rc.3 and v1.0.0 tag workflows report success on this commit.

- [x] Restore native Playwright screenshot matching for ordinary comparisons;
  retain the separately documented Firefox exception and existing references.
- [x] Qualify the current tagged commit in hosted release CI.
- [ ] Review the final evidence and obtain explicit maintainer acceptance.
  Requalify any changed release candidate; a green functional-only run is
  insufficient. Do not install Firefox locally, relax thresholds, mask failures
  or replace baselines without human review.

References: [visual baseline qualification](docs/content/development/visual-baselines.md),
[visual reference approval](docs/content/development/visual-reference-approval.md),
[release gates](docs/content/development/releasing.md).

### T08 — first stable release (after T09 and T06)

- [ ] Confirm destination repository controls, stable public API and SemVer
  commitment, licensing and all required hosted/manual release gates.
- [x] RC3 published and its tag workflow passed on `aceba48b`. The v1.0.0 tag
  workflow also succeeded; a stable publication was not visible in the release
  listing checked on 2026-12-17. Do not recreate or move tags.
- [ ] Confirm the current draft/release and review exact-candidate evidence;
  keep prerelease failures and limitations visible.
- [ ] Obtain explicit human acceptance and publish v1.0.0 through the existing
  signed-tag, extended-CI, immutable draft/release and verified Pages process.
  Only a maintainer authorizes tags and publication.

Reference: [release lifecycle](docs/content/development/releasing.md).

## Immediately after v1.0.0 — highest technical priority

### T10 — Documentation Lifecycle Decoupling

**Status:** Planned. Start only after publication of v1.0.0. This is a technical
milestone, not a CSS version increment.

**Goal:** Decouple the documentation website lifecycle from the framework
release lifecycle. Production documentation uses the latest verified,
published stable framework assets; its content and templates come from
protected `main`.

| Event | CSS release required | Automatic Pages deployment |
| --- | --- | --- |
| Documentation site inputs change on main | No | Yes, after successful validation |
| Unreleased framework CSS changes | No | No |
| CI/CD or test-only changes | No | No |
| New release tag / draft | Existing release workflow | No |
| Prerelease published | Existing release workflow | No |
| Stable release published | Existing release workflow | Yes, after successful verification and validation |

Manual recovery must use the same verified stable-release policy. An older
release event must not cause an inadvertent downgrade; define deterministic
stable SemVer selection and concurrency behavior. Mixed changes that include
website inputs follow the documentation deployment path, without using
unreleased CSS.

**Work packages**

- [ ] Reassess the existing `.github/workflows/ci.yml`, `release.yml`,
  `docs.yml`, release verifier/policy, Zola preparation and asset checks.
  Preserve three principal workflows; avoid new services, dependency layers,
  long-lived credentials and a separate deployment repository.
- [ ] Separate development (current source build, including extended CI)
  from production (release assets only). Build/validate production docs
  from an exact reviewed main revision with verified stable CSS and LICENSE.
- [ ] Resolve the latest stable published release deterministically; reject
  drafts, prereleases and missing or invalid evidence. Preserve the existing
  signed annotated tag, immutable release, exact tag/commit/release binding,
  maintainer authorization, native extended-CI provenance, manifest digest,
  asset checksums, license and independent tagged-source rebuild comparison.
  Reuse existing verification logic rather than create a second trust policy.
- [ ] Adjust documentation delivery triggers and path classification. Validate
  the exact deployment inputs, including Zola internal links, project path,
  asset parity and appropriate browser smoke checks, before deployment.
  Preserve SHA-pinned actions, verified Zola, least privilege and isolated
  Pages deployment. No deployment from pull-request code or failed verification.
- [ ] Record documentation commit, CSS tag/commit/release ID, manifest SHA-256
  and Zola version in deployment evidence. Identify the stable CSS version
  on the site and keep guidance for unreleased features explicitly separate.
- [ ] Cover the event matrix, invalid signatures/provenance/assets, missing stable
  release, interrupted builds and concurrent events with positive and negative
  tests. Failed verification or validation must leave the deployed site intact.
- [ ] Update README, AGENTS.md and relevant development/release documentation
  to describe the new policy when implemented. Until then, the current
  published-tag delivery contract remains binding.

**Acceptance criteria:** All event paths behave as listed, production contains
only the verified released framework bytes, no security control is weakened,
and a docs-only change does not require a Git version tag or CSS release.
Demonstrate the behavior with reviewed hosted evidence before closing T10.

## Later milestones

Add only agreed work items here. Do not interpret an unprioritized idea as
authorization to change public contracts, introduce dependencies or publish.
