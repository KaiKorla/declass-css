# Project backlog

This is the maintainer-directed roadmap for declass-css. It records work items,
priority and acceptance criteria, not release authority or historical run logs.
Git tags, reviewed source, Actions evidence and human acceptance remain authoritative.

Use stable task IDs. Keep this file current when scope, status or release gates
change. Mark work accepted only with maintainer approval; implementation and a
successful automated run are not equivalent to acceptance. Use the linked
engineering guides for detailed requirements and Git history/Actions for evidence.

## v1.0.0 — release work and remaining evidence

| ID | Task | Status |
| --- | --- | --- |
| T01 | Document architecture and establish design constraints | Accepted |
| T02 | Assess architecture and implementation gaps | Complete |
| T03 | Migrate the public token namespace | Accepted |
| T04 | Implement the semantic layout layer | Accepted; remaining qualification in T06 |
| T05 | Migrate and qualify korla.cloud as a reference consumer | Engineering evidence recorded; native/manual qualification remains open |
| T06 | Qualify accessibility, responsiveness, print/PDF and release evidence | Open evidence and review; policy still applies to future candidates |
| T07 | Simplify and harden tooling, tests, documentation and CI/CD | Implemented foundation; final verification remains open |
| T08 | Prepare final repository and publish v1.0.0 | Published; outstanding evidence and decisions remain open |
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

References: [architecture](docs/engineering/architecture.md),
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

Reference: [integration qualification](docs/engineering/integration-qualification.md).

### T06 — release qualification

The [v1.0.0 release workflow attempt](https://github.com/KaiKorla/declass-css/actions/runs/49876018715/attempts/1)
completed successfully for the exact tag. Publication does not record the
outcomes of each manual gate. Review the remaining evidence and apply the
existing acceptance policy to future candidates.

- [x] Historical v1.0.0 automated tag evidence recorded, including deterministic
  cross-platform distribution, static and functional coverage, Zola and
  documentation smoke, and the independent approved visual matrix. Requalify
  future candidates under the existing policy.
- [ ] Record and review remaining manual native-browser, keyboard/focus, real
  zoom/reflow, text spacing, assistive technology, platform preferences, media,
  international content and native print/PDF cases.
- [ ] Review fixture and contribution rights, notices and redistribution terms.
- [ ] Record unresolved limitations and obtain explicit maintainer decisions
  where the acceptance policy requires them.

References: [release gates](docs/engineering/releasing.md),
[accessibility](docs/content/accessibility.md),
[compatibility](docs/content/compatibility.md), [licensing](docs/engineering/licensing.md).

### T07 — engineering and CI/CD foundation

Retain the implemented native CSS build, Playwright/TypeScript checks,
independent Shell/AWK integrity audit, verified Zola setup, and three principal
GitHub Actions workflows. Finish applicable validation and maintain the
development and release guidance. Do not add a consumer runtime or new version source.

Reference: [build and testing](docs/engineering/build-testing.md).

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

References: [visual baseline qualification](docs/engineering/visual-baselines.md),
[visual reference approval](docs/engineering/visual-reference-approval.md),
[release gates](docs/engineering/releasing.md).

### T08 — first stable release

- [x] GitHub lists [v1.0.0](https://github.com/KaiKorla/declass-css/releases/tag/v1.0.0)
  as published and immutable on 17 December 2026 at `aceba48` (release
  ID `485305451`). RC3 was also
  published from that commit. Preserve the existing tags.
- [ ] Reconcile the exact-candidate evidence and record any outstanding repository,
  API/SemVer, licensing and maintainer decisions. Manual qualification remains
  open under T05/T06 and final visual evidence review remains open under T09.

Reference: [release lifecycle](docs/engineering/releasing.md).

## Open documentation delivery qualification

### T10 — Documentation Lifecycle Decoupling

**Status:** v1.0.0 publication prerequisite met. The maintainer approved the
T10.1 architecture and accepted T10.2 and T10.3. The maintainer confirmed
Azure Static Web Apps in A05. T10.4 is implemented with a hard-disabled Azure
upload job. The maintainer reviewed T10.4 and reports the SWA resource and
custom domain are provisioned. T10.5 passed non-deploying hosted production builds and queue checks.
The protected documentation push at `55f08ef` also passed. The maintainer
accepted the first Azure deployment qualification. The second unattended
deployment replaced the site successfully on both origins. The positive
stable release build and removal of a previously published path still need
evidence. After the repository returned to public visibility, read-only
checks confirmed effective main protection and active release-tag rulesets.
GitHub reports administrative bypass enabled for the production environment,
and Azure reports a GitHub-linked source. Both differ from the runbook and
remain open alongside qualification of the next eligible upload.
This milestone requires no CSS release or version increment.

**Original T10 goal, superseded by T12.5.1:** Build from protected main
and published CSS. Migrate the
production site to Azure Static Web Apps (`Microsoft.Web/staticSites`),
preferably on the Free plan. Deploy only validated Zola output with
`skip_app_build: true` through the existing GitHub Actions architecture.
The production base URL remains configurable. The maintainer confirmed
`https://declass.korla.cloud/` as canonical after DNS and HTTPS reachability
checks. GitHub remains the authority for source, releases, validation
and provenance. T12.5.1 supersedes the earlier trigger and trust policy.
Only stable Latest publication and input-free Latest recovery can deploy.
The following T10 records describe earlier qualification.

| ID | Work package | Dependencies and exit criteria |
| --- | --- | --- |
| T10.1 | Technical architecture and deployment policy | Approved. Documented A01–A05, trust boundaries, platform limits, trigger behavior, verification and acceptance cases. |
| T10.2 | Stable release selection and verification | Accepted. T12.3c supersedes numeric selection with GitHub Latest and retains verified bytes and manifest evidence. |
| T10.3 | Separate production documentation build and validation | Accepted after local validation at a root and subpath, with public v1.0.0 release inputs, isolated tagged rebuild, Chromium smoke, asset failure and unreleased CSS contamination checks. Produces a validated static tree and provenance. No hosting changes. |
| T10.4 | Integrate triggers, serialization and recovery | Historical workflow. Local policy and regression tests covered triggers, relay authorization, freshness, artifact integrity and live verification failures. The app-scoped token path and the mutable Azure client image are documented for maintainer review. No Azure run or cutover. |
| T10.5 | Qualify deployment behavior | Maintainer accepted the official SHA-pinned Azure action and Microsoft's mutable client image. The canonical URL and release floor are verified. The first automated upload is bound to the signed cutover push. Hosted builds passed with verified artifacts and identical site bytes. Both pending requests were retained, human relay impersonation was rejected, and both deployment paths skipped. A protected documentation push also passed. T12.5.1 supersedes relay qualification with direct stable publication. |
| T10.6 | Maintainer-approved cutover and handoff | First Azure qualification accepted. Cleanup is on main. Run `50131109370` replaced the site with artifact `17151919555`, independently verified on both origins. Pages is unavailable. Effective main protection is restored. Retiring the legacy deploy permission and observing the next regular stable publication remain open. |

The [T10 architecture](docs/engineering/architecture.md#t10-documentation-deployment-architecture)
owns deployment policy and acceptance cases. The signed cutover push verified
Azure delivery. Pages retirement settings remain subject to maintainer review.
Existing CSS release gates and manual qualification remain in force.

## Next milestone — public documentation quality

### T13 — Documentation content, information architecture, usability and visual design

**Status:** The maintainer accepted T13.1, T13.2 and T13.4. T13.3 is
implemented for review. The maintainer approved the T13.5 documentation
design and selected Semantic Fusion as the visual identity. The final branding
and visual refinements await maintainer acceptance and browser checks.
T13 remains a prerequisite for T11. The maintainer separately authorized the T12
audit, architecture baseline and local build slice. Remaining T10 qualification,
production settings discrepancies and Pages retirement stay open.

**Goal:** Give readers a clear path from choosing a stylesheet to building,
customizing and checking a semantic document. Keep public API and release guidance
current, make examples usable and keep engineering procedures in the repository.
Use declass-css as the styling foundation, with semantic classless markup,
scriptless core navigation and minimal site CSS.

| ID | Work package | Dependencies and exit criteria |
| --- | --- | --- |
| T13.1 | Documentation content audit | Accepted. Inventoried generated pages, templates and assets and proposed a public hierarchy, page dispositions and implementation order. [Audit for maintainer review](docs/t13-content-audit.md). |
| T13.2 | Publication boundary and information architecture | Accepted. Engineering guides live outside Zola publication inputs, consumer routes remain, and the approved indexes and primary navigation are in place. [Navigation capability assessment](docs/engineering/navigation-capabilities.md). |
| T13.3 | Consumer guides, API and releases | Implemented for review. Public guides describe v1.0.0 behavior, distinguish tested capabilities from native gaps, and direct release downloads and checksums to GitHub Releases. Existing routes and useful fragments are retained. |
| T13.4 | Examples | Accepted. Four standalone examples share their source with the copyable listings. Root and subpath builds, links and source consistency pass locally. Native browser interaction and print review remain open. |
| T13.5 | Navigation, usability and visual design | Open. The maintainer visually accepted the Semantic Fusion branding and documentation design. Published document titles use a shared convention and standalone examples have a separate utility bar with an exact stylesheet allowlist entry. Final hosted browser smoke and maintainer acceptance are pending. [Earlier WebKit keyboard evidence](docs/engineering/browser-qualification.md#theme-explorer-radio-group-boundary). |
| T13.6 | Readiness review | CI and production share a version and digest pin for Zola. The provisioning fixture uses a relative archive path to avoid GNU tar's Windows drive-colon interpretation. Exact-revision hosted Windows and documentation qualification remain open. Review generated root/subpath outputs, link and smoke results, native/manual observations and remaining issues. Maintainer acceptance ends T13. Production delivery and repository visibility remain separate decisions. |

## After T13 — technical milestones

### T11 — CI/CD execution scope optimization

**Status:** Deferred until T13 is maintainer-accepted and applicable T10 prerequisites are met. Begin with a workflow and dependency analysis.

- Map existing events, path filters, job dependencies and required check names.
  Avoid framework CI and site deployment work for Markdown changes confined to
  repository guides. Classify rendered documentation and test or control changes
  by their actual effects.
- Propose targeted validation and reuse an existing checked documentation
  artifact or result where that proves the same inputs and assertions. Remove
  duplicate work only where the validation coverage is equivalent.
- Prefer native GitHub Actions functionality and the existing workflows.
  Mixed changes receive the union of applicable checks. Ambiguous diffs or
  incomplete classification retain the broader validation path.
- Preserve mandatory full release validation, stable required status checks
  and security controls. Validate representative repository-only, docs-only,
  framework, tooling and mixed changes before acceptance.

### T12 — Native Tooling First

**Status:** T12.1 audit complete. The maintainer approved the T12.2
[architecture baseline](docs/engineering/architecture.md#t12-native-tooling-first)
and authorized migration through T12.5.2. The
[reviewed T12.3a.1 CI attempt](https://github.com/KaiKorla/declass-css/actions/runs/51950693431/attempts/2)
passed required validation on `dac8f73`, including Windows static checks and
three-platform byte identity. Exact-tag extended validation remains a release gate.

- **T12.3a / T12.3a.1** complete. Local packaging uses the compact MIT header,
  accompanying full `LICENSE`, reproducible standalone bundles and SHA-256 manifest.
- **T12.3b** implemented for review. Git, GitHub CLI and native workflow jobs
  prepare a four-attachment draft for human publication. Preserve the existing
  draft evidence contract and immutable v1.0.0. Qualify the exact
  revision in hosted CI and confirm draft behavior on a separately authorized
  signed candidate. Maintainer acceptance remains open.
- **T12.3b.1** fixes the [Windows publication fixture failure](https://github.com/KaiKorla/declass-css/actions/runs/51950693431/job/161976461477)
  by matching Ubuntu checksum formatting in the offline test. Retain all three
  static platforms. Windows and Linux passed on the corrected baseline.
- **T12.3c** implemented. GitHub Latest supplies immutable CSS and
  LICENSE with four GitHub digests, manifest and exact extended CI evidence.
  Maintainer approved moving independent rebuild verification to release
  qualification only. Zola, browser smoke and asset checks remain. PR review
  owns HTML conventions. T12.5.1 supersedes historical CI replay.
  [Baseline run 52469394904](https://github.com/KaiKorla/declass-css/actions/runs/52469394904)
  failed required validation after both macOS jobs were cancelled and byte
  comparison skipped. Hosted qualification and maintainer acceptance remain open.
  T12.4 changes routine runner selection. Release qualification still needs macOS.
- **T12.3d** historical implementation. Main builds verify GitHub Latest and hand
  the smoke-tested site to the then main-only Azure job by native ID and digest.
  Retired deployment history, downgrade floors and broad probes. Control-only
  pushes qualify the build without uploading. Fresh manual recovery remains
  available after probe failures. Four `.mts` files remained at T12.3d. Hosted acceptance
  was superseded by T12.5.1. Retain artifact, failure/recovery and
  public CSS evidence. [Baseline run 52542446202](https://github.com/KaiKorla/declass-css/actions/runs/52542446202)
  failed required validation after two macOS cancellations. Full hosted
  qualification remains open. T13 acceptance gates remain pending.
- **T12.4** implemented for review. The [approved profile boundary](docs/engineering/architecture.md#t124--ci-profile-boundaries)
  requires Standard (6) on main and PRs. Manual Compatibility (8) includes the
  aggregate. Exact-candidate Extended (14) remains mandatory for releases.
  [Pre-split CI](https://github.com/KaiKorla/declass-css/actions/runs/52553647612)
  failed after GitHub reported macOS runner acquisition failures.
  [Production build](https://github.com/KaiKorla/declass-css/actions/runs/52553647616)
  passed without Azure upload. Local static and gate fixtures passed, including
  historical v1.0.0 verification. Qualify the exact revision on hosted PR/main,
  Compatibility and Extended, including native jobs, byte equality, visual
  evidence and tag-attempt binding. Retain T12.3d hosted delivery checks,
  T13 and release acceptance gates. T11 scope classification remains deferred.

- **T12.5** implemented for review. The [tooling checkpoint](docs/engineering/architecture.md#t125--tooling-checkpoint)
  recorded three release and production modules. Static WAV integrity replaces
  generator comparison. [T12.4 Standard](https://github.com/KaiKorla/declass-css/actions/runs/52582324256)
  passed all six jobs on attempt one at `72f5c121`.
- **T12.5.1** implemented for review. Zero `.mts` files remain. The
  maintainer authorizes production by publishing immutable stable Latest.
  Tagged documentation uses native asset verification and prebuilt smoke.
  Retired historical release replay, main publication and relay. v1.0.0 has
  verifiable assets but lacks compatible tagged production inputs.
- **T12.5.2** rollout review implemented. Standard passed all six checks on
  [the T12.5.1 baseline](https://github.com/KaiKorla/declass-css/actions/runs/52789432342).
  Keep dynamic Azure routing pending tag and main evidence on the same default
  environment. Retain Branch main and add only the exact authorized Tag before
  publication. Preserve the existing site until compatible Latest. See the
  [qualification checklist](docs/engineering/releasing.md#remaining-hosted-qualification).
- **T12.6a.1** local portability fix for [Extended on macOS](https://github.com/KaiKorla/declass-css/actions/runs/53268187262/job/164962411342).
  Use C collation for lowercase hexadecimal checks. Distribution comparison
  was skipped. Require a fresh full Extended pass on the corrected SHA.
- **T12.6** hosted qualification incomplete. Qualify Standard, Compatibility,
  Extended, tag environment access, next regular Latest publication, smoke,
  artifact digest, Azure production routing, stale rejection, public checks
  and manual recovery. Maintainer acceptance and T13 gates remain open.

## Later milestones

Add only agreed work items here. Do not interpret an unprioritized idea as
authorization to change public contracts, introduce dependencies or publish.
