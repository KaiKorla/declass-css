+++
title = "Release preparation and acceptance"
description = "Automated evidence, manual review and human publication decisions."
template = "page.html"
weight = 40
+++

Git tags are the sole authority for release versions; no version file or private
development-package version establishes a release. GitHub lists
[v1.0.0](https://github.com/KaiKorla/declass-css/releases/tag/v1.0.0) as published
and immutable at `aceba48`.
The maintainer has authorized the MIT License in LICENSE. Human maintainers own acceptance and must
authorize publication separately. Agents must not independently publish releases.

## Workflow responsibilities

The repository has three principal workflows:

| Workflow | Responsibility |
| --- | --- |
| `.github/workflows/ci.yml` | Pull requests and pushes to `main` run functional validation. Newer runs on the same ref cancel superseded checks. Release calls always add the strict visual matrix. |
| `.github/workflows/release.yml` | A new signed SemVer tag starts extended CI. Only a successful run can prepare a verified GitHub draft. |
| `.github/workflows/docs.yml` | Human publication starts Pages delivery automatically. A maintainer can recover delivery by selecting an already published tag. |

**Only a human maintainer publishes the draft in GitHub Releases.** Publication
also authorizes delivery of that tag's documentation, including for prereleases.
The first supported tag must already contain these workflows and helpers.

The 60 Linux visual references are [approved for redistribution](@/development/visual-reference-approval.md).
Publication records release status. Exact-candidate extended validation,
contribution and fixture rights confirmation, native-browser and accessibility
qualification, and explicit human authorization remain required by this policy.
Any manual qualification without reviewed evidence stays open. See the
[integration matrix](@/development/integration-qualification.md) and
[licensing inventory](@/development/licensing.md).

## Recorded engineering evidence

The qualified source passed the hosted extended aggregate on 11 December 2026,
including cross-platform distribution equality, Zola and documentation smoke,
all five functional browser projects, and 20 visual comparisons per Linux
engine. The Firefox dark audio comparison used its documented
[scoped exception](@/development/visual-baselines.md#managed-firefox-audio-track-exception).
The functional results include one guarded Firefox iframe failure, two guarded
managed WebKit reverse-modal failures and four Chromium-only PDF skips. These
are failed capabilities or unverified cases. Native manual checks and a fresh
extended run on the destination's exact commit are separate release gates.

## Required automated acceptance

The release workflow calls **Continuous integration** with the exact tag commit.
For the screenshot comparison change, complete the
[pre-tag hosted qualification](@/development/visual-baselines.md#pre-tag-hosted-qualification)
on the reviewed candidate commit. The tag run must independently pass.

Require every build/static/native OS job, readable and minified
outputs from all three platforms and cross-platform byte equality, the functional
matrix, the independent Linux approved-visual matrix and the aggregate validation
gate. A mandatory skipped, missing, failed or cancelled
job cannot satisfy acceptance. Never add `continue-on-error` to bypass these controls.

Build and check the documentation from that same revision with `npm run docs:check`.
Require the dedicated documentation smoke checks in the intended browser projects,
including project-prefix asset/link resolution, scriptless operation, theme behavior,
narrow navigation, visible keyboard focus and print styling. These checks complement
the framework's native/manual gates; they do not close them.

Functional CI leaves approved visuals **NOT EVALUATED**. `test:extended` remains
the full local selection. Preserve parity positive controls, narrowly guarded
expected failures and separate report classifications. Investigate unexpected passes.

Baseline capture is a proposal. Follow [visual baseline qualification](@/development/visual-baselines.md)
before accepting screenshots; rerun comparison with updating disabled. CI never
approves/commits baselines, and candidate capture cannot erase a prior failed comparison.

## Prepare and authorize a release

1. Review the exact commit on protected `main` and configure the
   [repository controls](#maintainer-github-setup). A maintainer creates a signed
   annotated tag with `git tag -s` and pushes that single tag. Use
   `vMAJOR.MINOR.PATCH` or a SemVer prerelease such as `v1.0.0-rc.1`. Numeric
   identifiers cannot have leading zeroes. Build metadata is forbidden.
2. **Release** checks creation, the event SHA, full tag ref and object, direct
   commit target, ancestry on `origin/main`, and GitHub's verified, valid tag
   signature. The signed name must match the ref. Tagged workflows, aggregate gate script
   and license must match the trusted main checkout. The push and rerun actors must be
   human repository admins or maintainers. The workflow never creates or moves tags.
3. Review the [extended CI evidence](#required-automated-acceptance). Each OS
   builds twice. CI compares the three distributions, sizes and checksum manifests
   byte for byte and checks every hash. The aggregate returns the commit,
   workflow attempt URL and SHA-256 of the verified manifest. The draft job takes
   the Ubuntu distribution from that attempt, checks all three values, verifies
   both embedded MIT notices and compares the license with trusted main.
4. Only the draft job has `contents: write`. It runs the pinned main controls
   without installing dependencies or executing the downloaded artifact. It
   refuses existing drafts and releases for the tag. After rechecking the tag it
   marks both the draft title and notes **INCOMPLETE — DO NOT PUBLISH**,
   uploads the [four attachments](@/development/licensing.md),
   checks GitHub's sizes and digests, downloads each by ID and compares the bytes.
   Only after checking the complete inventory and tag again does it add the final
   title, notes, checksums and workflow provenance. It leaves the release in draft.
   GitHub can display an `untagged-…` identifier after this update. Review the
   draft by numeric release ID and select the existing signed tag before publication.
5. Require a completed successful **Release** run. Close and record every
   [manual gate](#manual-publication-gates). Review the signed source, exact
   attachments, draft notes and prerelease flag. Download the four attachments
   into a clean directory and run `shasum -a 256 -c SHA256SUMS`. Compare
   `shasum -a 256 SHA256SUMS` to the digest in the successful draft job name.
   Add the [consumer notes](#draft-release-notes) as appropriate and preserve
   the generated provenance comment. A human maintainer can then select
   **Publish release** in GitHub. Never publish from a failed or incomplete run.

A failed validation produces no draft. GitHub requires a draft before accepting
uploads, so an upload or finalization failure can leave an incomplete draft.
GitHub write access still allows manual edits or publication. Treat any draft
from an unsuccessful attempt as blocked, even after an ambiguous API timeout.
Inspect it and resolve it manually before rerunning **all jobs** for the same
push. Automation never deletes or replaces a draft. Partial reruns can lack
the full set of checks and artifacts for one attempt.

## Manual publication gates

Record revision, OS/browser/reader builds, actual settings, actions, outcomes and
reviewed evidence. Keep unsupported/unexecuted combinations open with an owner and
follow-up. An acceptance-policy exception requires a human decision; it cannot be
silently introduced by an agent. Full protocols live in the linked sections.

| Gate | Required review |
| --- | --- |
| [Native keyboard and controls](@/accessibility.md#keyboard-and-native-controls) | Skip/navigation, radio/choice/popup controls, validation, dialog inertness and both traversal directions, focus return, nonmodal popover dismissal and native code/table scrolling. |
| [Real zoom and text spacing](@/accessibility.md#zoom-reflow-and-text-spacing) | Actual 400% browser page zoom/reflow, 200% text-only zoom where supported and text-spacing stress; inspect content, focus and lost functions. |
| [Real preferences and painting](@/accessibility.md#platform-preferences-and-painted-contrast) | Actual Windows Contrast themes, reduced motion and painted controls/focus/status contrast. Emulation and sampled token ratios are partial evidence. |
| [Assistive technology](@/accessibility.md#assistive-technology) | Actual VoiceOver/Safari and NVDA/Firefox plus Chromium/Edge sessions; speech, reading order, states/errors, overlays and international content. |
| [Media and international content](@/accessibility.md#media-layout-and-international-content) | Native playback/controls, iframe focus, alternatives, RTL/shaping/ruby/font and dictionary behavior in target environments. |
| [Native print](@/print.md#native-print-pagination) | A4/Letter previews and saved output, all content/end markers, headings, table rows/headers, native states, code/media/RTL and page geometry. |
| License and redistribution | MIT is authorized. Review the full embedded license in both CSS files and the checksum-covered LICENSE attachment/site copy. Confirm contribution and fixture rights and applicable notices using the [licensing inventory](@/development/licensing.md). |

Managed WebKit is not native Safari UI. DOM snapshots do not establish real speech;
print-media styles/PDF signatures do not establish pagination; viewport/DPR changes
do not establish actual zoom. Green automation does not close any manual gate.

## Versioning and eventual artifacts

Use the human-authorized Git tag as the sole release version and associate artifacts
and release notes with its exact revision. Keep the tooling package private; its
metadata is not release identity. Do not add a generated timestamp/version banner
or another manually synchronized version source. Use semantic versioning: below
1.0, document breaking API changes in a minor version and reserve
patches for compatible fixes. Public API/token changes require prior human authorization.

Before accepting v1.0.0, maintainers must explicitly settle the stable public API
and versioning commitment, including token names/defaults, theme attributes and
inheritance, loading/layer behavior and documented HTML/browser compatibility.
The existing below-1.0 policy does not by itself establish that commitment.
Prerelease naming does not waive licensing, strict automated checks,
human-approved references or manual acceptance requirements.

An eventual minimal release contains the reviewed `declass.css` and
`declass.min.css` built from the intended tag, the exact `LICENSE` and `SHA256SUMS`
attachments, the intact nine-file `src/`
alternative, README, usage/architecture/token documentation and the
authorized license/notices. A source release retains tools, tests, fixtures, examples,
configuration/lockfile and development guides for reproduction. Generated CSS lives
only in ignored `build/` and reviewed build/release artifacts; it is never committed.
No compressed `.gz` or `.br` sidecar policy is introduced.

Exclude dependency directories, ignored reports/traces/screenshots/PDFs, candidates,
caches and temporary runtimes. Use newly generated, human-approved baselines as
versioned development assets in the clean repository.
Retain material release evidence before Actions artifacts expire. Close each gate
against the final revision, review actual artifact contents and obtain separate human
publication authorization.

## Clean publication path

Publish a reviewed snapshot of the current source in a separate, empty repository.
Keep the original repository and its history private. Use a file manifest to
assemble the snapshot in an empty staging directory. Review tracked current
files and explicitly include accepted new source, documentation and fixtures.
Record per-file SHA-256 values, permissions and the internal source revision.
Verify the staged inventory against the manifest and verify the eventual public
root tree against the same manifest.

| Include after review | Exclude from the snapshot and publication attachments |
| --- | --- |
| All nine `src/` CSS files, root `LICENSE`, README and contributor guidance, Zola source, and current examples | Retired example media. Verify the four current `examples/media/` paths against the reviewed synthetic replacements. |
| Test code and capture tooling, the 60 newly approved Linux PNGs and their [approval record](@/development/visual-reference-approval.md), current fixtures, build and release helpers, package lock, configuration and the three principal workflows | Superseded or unapproved reference images and the original `.git` metadata, Git objects, branches, tags, mirrors and history bundles. Start the new repository from the staged files alone. |
| As separately built release attachments, the two standalone sheets, exact `LICENSE` and `SHA256SUMS` | Historical CI logs and artifacts, Playwright reports, traces, PDFs, diagnostic captures and visual candidates. Keep generated output, tool binaries, dependency caches and local settings out of the source tree. |

Retain internal provenance and evidence privately. A public source snapshot still
requires [rights confirmation for the retained files](@/development/licensing.md#asset-inventory-and-rights-decisions).
Review repository and Pages URLs, examples and links for the selected destination.
Keep historical references that are needed to explain prior findings and review
any that point to private records before making them public.

### Clean publication checklist

- [ ] Approve the snapshot manifest, retained-asset rights, notices and contribution
  review. Confirm that the snapshot contains only the approved references and
  excludes retired assets, prior Git history, reports and traces. Keep the canonical MIT license
  with the accepted tree.
- [ ] Configure the destination with the existing
  [repository settings and approval controls](#maintainer-github-setup).
  Keep initial qualification private. Review retained Actions logs and artifacts
  before any visibility change. Commit and review the private-only evidence
  upload guards before enabling public CI.
- [ ] Keep all 60 visual cases. Verify the PNGs against the
  [maintainer approval record](@/development/visual-reference-approval.md).
  Use the [controlled capture and review procedure](@/development/visual-baselines.md#generate-candidates)
  for any future change to the references. Keep capture reports and traces private.
- [ ] Run the [required extended CI gate](#required-automated-acceptance) on the new
  repository's exact candidate commit. Require cross-platform bundle equality,
  functional and documentation tests and strict comparisons against
  human-approved references. Close the [manual gates](#manual-publication-gates).
- [ ] Approve the stable 53-token, theme and loading contracts and choose the
  release tag under the [versioning policy](#versioning-and-eventual-artifacts).
  Bind it to the reviewed commit on protected `main`. Keep the tooling package private.
- [ ] Review the four attachments, source archive, and release notes. Verify the
  canonical MIT notice in both bundles and the neighboring and documentation
  copies of `LICENSE`. Match their bytes to `SHA256SUMS` and retain the generated
  tag, commit and workflow-attempt provenance with the notes.
- [ ] Obtain explicit human authorization for publication and documentation
  delivery. Follow the [release controls](#prepare-and-authorize-a-release).

## Draft release notes

Use this consumer-facing text with the workflow-generated tag, commit,
validation and checksum details after maintainer review.

**Upgrade from the 49-token source.** Rename every `--sf-<suffix>` declaration
and `var()` reference to `--declass-<suffix>` when switching stylesheets. The
migration supplies no aliases for the old names.

**Page widths.** `--declass-content-width` now caps the shared main and sidebar
region at `75rem` by default. It previously capped the body and overlays at
`70ch`. Four new tokens bring the public total to 53. Navigation, main and footer
widths each default to `100%` through `--declass-nav-width`,
`--declass-main-width` and `--declass-footer-width`. The outer sidebar defaults
to `15rem` through `--declass-aside-width`. Dialogs and popovers retain an
independent `70ch` cap. To keep a narrower reading measure, set
`--declass-main-width` in your author stylesheet.
[Token migration](@/tokens.md#breaking-namespace-migration)

**Framework capabilities.** Native, classless CSS styles typography, forms,
tables, disclosures and overlays, with scoped light/dark modes and four accent
palettes. The responsive page Grid supports an optional sidebar and semantic
article cards. Narrow headers use a native menu with a compact panel that scrolls
below the masthead. Document-first print preserves article content and metadata
and omits global chrome and semantic navigation.
[Architecture](@/development/architecture.md) · [Print behavior](@/print.md)

Load either standalone stylesheet or the complete nine-file modular tree with
its MIT `LICENSE`. Browser support for native interactions and pagination
varies. Consult the [compatibility guide](@/compatibility.md) for documented limits.

## Documentation delivery and redeployment

This section describes the active workflow. The
[T10 target](@/development/architecture.md#t10-documentation-deployment-architecture)
keeps the existing CSS release authorization and checks. After authorized
cutover, the Azure-hosted site will build from protected main with the
highest verified stable release assets. Recovery will use a fresh main
dispatch without a tag input.

**Documentation delivery** starts on the `release.published` event. For recovery,
dispatch it from `main` with only the published tag. Both paths use the same
read-only verifier from protected `main`. They require human maintainer actors,
a signed tag in main history, an immutable published release, matching prerelease
state, publication time and full target SHA. Automatic delivery additionally
matches the event's release ID, tag ref and commit. Recovery can intentionally
restore an older published site.

Release text is editable. The verifier checks its unique provenance marker
against the release ID, tag object and commit and queries the named native
Actions run and attempt. It requires the successful tag push workflow, exact
title and SHA, tag verification, extended aggregate, static and WebKit jobs on
`macos-26` and the draft job identifying the same tag object and manifest digest. Missing run evidence, older releases
without this proof and incomplete or mutable releases block delivery.

The verifier fetches the four assets by ID and checks their sizes, the manifest
digest, CSS checksums, embedded notices and exact tagged license. A separate
read-only job rebuilds the published commit with [verified Zola](@/development/build-testing.md#documentation-website),
checks links and assets under the configured Pages URL and compares the rebuilt
files with the published checksums before uploading the site. Only the dependent
`github-pages` deployment job receives `pages: write` and `id-token: write`.
Pages configuration uses `enablement: false`. On recovery the native deployment
SHA identifies the main workflow run. Use the job summary for the site source.

The native Zola project consumes the same revision's generated CSS. Local
`npm run docs:build` produces ignored `docs/public/`; publication uploads the prepared
site without committing HTML or CSS. The configured project URL is
`https://kaikorla.github.io/declass-css/`. Verify `/declass-css/` links/assets before
publication; a future custom domain can override Zola's base URL. No separate docs
version source is introduced.

## Azure Static Web Apps qualification and setup

The documentation workflow builds a production artifact and keeps the existing
Pages jobs. The first T10.6 cutover push reached the Azure job and failed before
upload. Restore the hard-disabled Azure condition pending separately authorized
[recovery](#recovery-during-cutover). The hold leaves production artifact
validation available.

### Configure the production boundary

Use these settings for the Azure production environment. During recovery keep
the token and bootstrap SHA unset until a new cutover is authorized.

1. In GitHub **Settings → Rules → Rulesets**, create an active branch ruleset
   targeting `main`. Leave the bypass list empty. Enable **Require signed
   commits**, **Require linear history**, **Block force pushes** and
   **Restrict deletions**. Keep **Restrict updates** and **Require a pull
   request before merging** off so the maintainer can push verified signed
   fast-forward commits directly. Limit repository write access to trusted
   maintainers. Review workflow and release-control changes before pushing.
   [GitHub branch rules](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)
2. Under this direct-push policy, keep **Require status checks to pass** off
   for updates to `main`. The current CI check is triggered by arrival of
   the commit on `main`, so making that check a pre-update requirement
   would block a fresh direct push. Keep the **Required automated validation**
   CI aggregate running after every push and review failures on their exact
   commit. Azure upload still requires the dedicated production docs build,
   verified stable release, immutable same-run artifact, the main-only
   environment and final freshness checks. CSS publication still requires its exact-tag
   extended CI and human acceptance. A mandatory pre-push check would need an
   independently validated exact-SHA candidate flow and a separate policy
   decision.
   [GitHub required status checks](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches#require-status-checks-before-merging)
3. In **Settings → Actions → General → Actions permissions**, retain the
   selected-actions policy, every existing exact entry and the full-length SHA
   requirement. Add this single entry:

   ```text
   Azure/static-web-apps-deploy@4d27395796ac319302594769cfe812bd207490b1
   ```

   Keep the default workflow token read-only and use only explicit job-scoped
   exceptions already in the workflows. Check that the selected-actions list
   includes no broader Microsoft or Azure selector.
   [GitHub Actions allowlist settings](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository#allowing-select-actions-and-reusable-workflows-to-run)
4. In **Settings → Secrets and variables → Actions → Variables**, add
   `DOCS_BASE_URL` at repository scope. In **Settings → Environments**,
   create `documentation-production`. Choose **Selected branches and tags**
   and add a single **Branch** rule for `main`, with no tag rules. Keep
   **Required reviewers** off and disable administrative bypass. The branch
   rule and the workflow checks gate use of the environment-scoped token.
   Eligible pushes and relayed stable publications run unattended.
   [GitHub environment settings](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments)
5. Use the provisioned **Free** Azure Static Web App
   (`Microsoft.Web/staticSites`) with **Other** deployment source and the app
   deployment-token authorization policy. When separately authorized for
   cutover, use the app's **Overview → Manage deployment token** control and
   add the value only under **Settings → Environments →
   documentation-production → Environment secrets**. Name it
   `AZURE_STATIC_WEB_APPS_API_TOKEN`. Keep it out of repository and
   organization secrets. The Azure job can remain token-free during T10.5.
   [Azure token setup](https://learn.microsoft.com/en-us/azure/static-web-apps/deployment-token-management)

| Setting | Scope | Verified or designated value |
| --- | --- | --- |
| `DOCS_BASE_URL` | Repository variable | `https://declass.korla.cloud/`, confirmed as canonical by the maintainer. |
| `DOCS_SWA_URL` | `documentation-production` environment variable | `https://jolly-tree-0d8d47f03.6.azurestaticapps.net/`, the Azure-reported native endpoint. |
| `DOCS_DEPLOYMENT_BASELINE` | `documentation-production` environment variable | `v1.0.0/485305451`, verified against the successful native Pages deployment and immutable release at `aceba48`. Keep this minimum across deployments. |
| `DOCS_BOOTSTRAP_COMMIT` | Temporary `documentation-production` environment variable | Leave unset during T10.5. Before the authorized T10.6 push, set it to the full SHA of the signed cutover commit. This names the first eligible push and its site artifact. Remove it after the first verified upload. |

Set each variable only at its listed scope. Keep the bootstrap variable and
deployment token unset until the maintainer authorizes cutover.

### Bootstrap the first automated deployment

1. After T10.6 authorization, sign the reviewed cutover diff as a single commit.
   The landing-page change under `docs/content/` makes its push eligible.
   Confirm the verified stable release floor and the empty Azure deployment
   history before setting cutover variables.
2. Set `DOCS_BOOTSTRAP_COMMIT` to that exact signed commit before pushing.
   Complete the main-only environment configuration and set its app-scoped
   token. Push the commit as a fast-forward to protected `main` and let the
   workflow build, validate and publish automatically.
3. For the first upload, the only GitHub production deployment record must be
   the current in-progress job. The triggering event must be the cutover push,
   and its SHA and validated docs SHA must both match `DOCS_BOOTSTRAP_COMMIT`.
   The selected release still has to meet the configured floor. Stable-release
   relays, a manual dispatch or a newer revision cannot take the bootstrap path.
4. After the first verified upload, retain the native successful deployment
   record and remove `DOCS_BOOTSTRAP_COMMIT` as one-time cleanup. Subsequent
   deployments use the preceding successful record even before that cleanup.
   If the first attempt fails, is overtaken or yields
   ambiguous evidence, reconcile Azure and GitHub state before resuming.
   The workflow blocks on an unknown prior outcome.

T10.6 authorizes the migration once. GitHub Environment reviewers play no part
in subsequent deployments.
[GitHub configuration variable timing](https://docs.github.com/en/actions/reference/workflows-and-actions/contexts#vars-context)

### Accepted deployment client trust

The maintainer trusts Microsoft as the deployment client publisher. Retain the
official `Azure/static-web-apps-deploy` action at verified commit
`4d27395796ac319302594769cfe812bd207490b1`. Its Dockerfile uses
`mcr.microsoft.com/appsvc/staticappsclient:stable`. The commit pins the wrapper
and action interface. Microsoft can update the client under the tag and the
action provides no digest override. The maintainer accepts that residual risk.
Keep the official action and review any proposed action SHA or publisher change
before allowlisting it. This decision grants no publication authority.
[Pinned Azure action](https://github.com/Azure/static-web-apps-deploy/blob/4d27395796ac319302594769cfe812bd207490b1/action.yml)
· [Pinned Dockerfile](https://github.com/Azure/static-web-apps-deploy/blob/4d27395796ac319302594769cfe812bd207490b1/Dockerfile)

For deployment source **Other**, the supported path uses the resource's deployment
token. The official action requires that input, and Microsoft's GitHub identity
example also supplies it. There is no verified OIDC-only upload path for this
setup.
[Microsoft deployment authorization](https://learn.microsoft.com/en-us/azure/static-web-apps/build-configuration?tabs=identity#security)

- A compromised client could read or exfiltrate the app deployment token and
  upload substituted site content. That could affect both public origins,
  including the CSS copies and links served by the documentation site. It could
  also change the deployment job's workspace and interfere with verification.
  With the configured credentials, the expected Azure blast radius is this
  Static Web App. The app token gives no authority over DNS or the GitHub
  release repository. Keep the job isolated from other Azure credentials.
- `production-build` uses `contents: read` and `actions: read`. Only the
  fixed release relay has `actions: write` to dispatch the same workflow on
  main. `deploy-azure` uses `contents: read`, `actions: read` and
  `deployments: read` for artifact and freshness checks. Checkout does not
  persist credentials. The upload action receives the app token and no
  `repo_token` or OIDC credential. The repository token has no write scopes in
  the Azure job. GitHub can still
  expose ephemeral runner and artifact-service credentials to container
  actions. Legacy Pages permissions remain in their separate job. CSS release
  authority remains with the signed tag, strict extended release CI, the release
  draft job and human publication of immutable GitHub assets.
  [GitHub runner container handler](https://github.com/actions/runner/blob/main/src/Runner.Worker/Handlers/ContainerActionHandler.cs)
- The main-only environment, serialization, artifact digests and freshness
  checks limit which inputs and credentials reach the
  client. Public byte and MIME probes detect ordinary upload, routing and cache
  failures. Those probes execute after the client in the same job. A malicious
  client could tamper with the expected files, verifier or runner outputs, or
  serve correct bytes during probes and publish different content later. Verify
  suspected incidents out of band from a clean system against separately
  retrieved known-good artifact evidence.
- The observed Microsoft Container Registry manifest digest is
  `sha256:c54976d8ae2afd77b24cb0bef15e7a24fc01ccc0b6ee2e2cfa0691e4a24518fd`.
  Verify the manifest and configuration without a token and record the
  runner-resolved digest when qualifying the client. A digest observation is
  evidence for that point in time. Keep routine review of upstream action and
  client changes, and use the exact allowlist entry for any separately approved
  revision. Reconsider the trust decision on a publisher, registry, client
  location, authentication or permission change, a security advisory,
  unexplained image change or anomaly, credential exposure, or evidence that
  verification can no longer bound the impact.

### Token revocation and deployment recovery

On suspected client compromise, suspend Azure uploads and preserve the run and
deployment evidence. In Azure **Overview → Manage deployment token → Reset
token**, invalidate the exposed app token. Remove its GitHub environment secret
while investigating. Removing the GitHub secret alone leaves the old Azure
token usable. Confirm the GitHub release assets, signed tags and workflows
independently, and compare both site origins with the retained trusted artifact.

Determine whether Azure accepted an upload before authorizing a fresh run.
Resolve any ambiguous native deployment status with the maintainer. Rebuild
or retrieve a known-good validated artifact that meets the stable CSS floor,
and use a reviewed documentation revert on `main` if content recovery is
needed. Supply the replacement token only in the environment after review and
require a fresh authorized run. Verify the result from a clean context before
restoring normal delivery.
[Azure token reset procedure](https://learn.microsoft.com/en-us/azure/static-web-apps/deployment-token-management#reset-a-deployment-token)

### Operate and verify delivery

- Eligible main pushes use the native path filter and the exact push diff. Stable
  publication creates a read-only notification tied to the verified release and
  dispatches this same workflow from main. The receiver checks the GitHub bot,
  native release run, actors, immutable metadata and successful notification job.
  Legacy tag-based Pages recovery uses the optional `tag` field. For the Azure
  production path, dispatch from `main` with both inputs empty. Start a fresh run
  after a stale or failed attempt. Old tags may carry the legacy workflow only.
- After serialization, the production build captures the main SHA and publishes
  the T10.3 artifact named `documentation-<run-id>-<attempt>`. The upload
  and provenance digests bind that artifact to the current run. Before uploading,
  verify the download, site and manifest, recheck protected
  main and the selected stable release, and compare with the previous native
  deployment bound to the successful job and artifact identity. Missing or
  ambiguous previous evidence blocks upload. Use hosted qualification to
  confirm that the deployment status's native job link is present before relying
  on it.
- SWA receives only `site/` with `skip_app_build: true`, an empty output
  location, and no API. After upload, require the Azure response to identify the
  configured native endpoint. Probe the public home and Getting started pages,
  both standalone CSS files, site CSS and release LICENSE. The job retries
  read-only probes for propagation and fails if HTTP status, applicable MIME
  type or expected bytes differ. Review stale files, error routing, caching and
  recovery in T10.5 before cutover.
- An upload failure or a failed public probe can leave Azure's actual state
  uncertain. Inspect native run and deployment evidence and the live endpoints
  before any retry. The workflow does not replay the upload or mark the run
  successful on an ambiguous result. Reconcile the previous native status
  under maintainer review before a fresh deployment can pass the history check.

Run the fixture tests with
`npm exec -- playwright test test/static/docs-deployment.spec.ts test/static/workflows.spec.ts --project=static`.

### Hosted qualification evidence

The T10.5 dispatches used signed commit `b825131` on protected `main`. The
subsequent push used signed commit `55f08ef`. Every run below skipped both
the Azure and legacy Pages deployment jobs.

| Run | Observed outcome |
| --- | --- |
| [50113388358](https://github.com/KaiKorla/declass-css/actions/runs/50113388358) | Empty-input dispatch passed the production build on GitHub-hosted Ubuntu. Build ran from 17:24:56 to 17:26:11 UTC. Artifact ID `17143458596`. |
| [50113392525](https://github.com/KaiKorla/declass-css/actions/runs/50113392525) | Overlapping empty-input dispatch remained pending while the first build ran, then passed from 17:26:15 to 17:27:19 UTC. Artifact ID `17142558465`. |
| [50113514677](https://github.com/KaiKorla/declass-css/actions/runs/50113514677) | A human dispatch with a real historical release run ID remained pending behind both builds. It started at 17:27:22 UTC and failed at authorization because the sender was not the GitHub Actions relay. No artifact was uploaded. |
| [50114927197](https://github.com/KaiKorla/declass-css/actions/runs/50114927197) | The rendered documentation push at `55f08ef` passed on protected `main` and produced artifact `17144647869`. Independent verification matched its archive digest, v1.0.0 release provenance, canonical URL and five Chromium smoke passes. |

- GitHub accepted all three runs in the production queue and did not replace
  either pending request or interrupt the running build. This covers the tested
  overlap. Queue capacity and overflow behavior were not exercised.
- Both production jobs verified published v1.0.0 (release ID `485305451`),
  its signed tag commit `aceba48` and the
  [successful native release attempt](https://github.com/KaiKorla/declass-css/actions/runs/49876018715/attempts/1).
  The isolated tagged rebuild matched the release manifest. Each artifact records
  `https://declass.korla.cloud/` as canonical and Zola 0.23.6. Each run checked
  24 pages and 1,085 internal links and assets, and passed all five Chromium
  smoke tests without skips.
- Both archives were downloaded by artifact ID. Their ZIP SHA-256 digests
  matched GitHub's metadata for their exact runs. A separate local verification
  checked both extracted trees, the stable release identity and manifest, and
  the canonical URL. Both had the same site SHA-256
  `444acaefac6a7aba50392014b646b8244d96d2074f351cf142942dd38ee9cdc1`.
- The earlier [docs-input push](https://github.com/KaiKorla/declass-css/actions/runs/50110844025)
  reached production authorization and stopped while `main` was unprotected.
  The previous [startup failure](https://github.com/KaiKorla/declass-css/actions/runs/50098239643)
  was an Actions allowlist rejection. Both configuration blockers were corrected
  before the passing manual runs. Local fixtures cover qualifying and excluded
  pushes, forged or stale inputs, and the expected native relay records.
- GitHub returned no `documentation-production` deployment records after the
  qualification runs. The latest Pages deployment remained `8625657082` at
  v1.0.0 on `aceba48`. The Azure token and `DOCS_BOOTSTRAP_COMMIT` are unset.

Read-only Azure inspection had already confirmed the Free resource with no
linked repository, and valid HTTPS on both the custom and native origins. The
unpublished guide and CSS returned 404, and the live verifier rejected them.

### Controls remaining to qualify

The positive stable publication-to-main bot handoff still needs actual event
evidence. The hosted rejection test qualifies only the relay's human
impersonation check. Do not publish a release
or rerun a legacy deployment to manufacture evidence.

The hard-disabled job could not exercise the production environment at runtime,
the post-environment freshness gate, deployment-time archive download, token
authentication, or live verification of published bytes. The local and hosted
build evidence remains distinct from those checks. The first authorized Azure
run must also confirm the bootstrap status and job linkage. A later successful
run is needed to demonstrate the transition to the preceding successful
deployment record. Qualify error routing, stale files, caching and recovery
with actual endpoint evidence before closing those cases.

The Microsoft Container Registry manifest and Linux amd64 configuration were
verified previously without a deployment token. The manifest remained
available by digest and all 15 layer descriptors were reachable. The current
hosted runs skipped the Azure container, so its runner-resolved digest and
runtime behavior remain unverified. Keep the maintainer's accepted
[deployment client trust decision](#accepted-deployment-client-trust) in force
and record the resolved image when the authorized job prepares it.

### T10.6 cutover checklist

1. Obtain explicit authorization to publish. Confirm protected `main`, the exact
   Actions allowlist pin, the main-only `documentation-production` environment,
   the canonical URL and the v1.0.0 deployment floor `v1.0.0/485305451`.
   Confirm that the Azure environment has no deployment history and the current
   [legacy Pages deployment](https://github.com/KaiKorla/declass-css/deployments/activity_log?environments_filter=github-pages)
   is available. The reviewed diff activates only the Azure job, with legacy
   workflows and settings retained.
2. Follow the [bootstrap procedure](#bootstrap-the-first-automated-deployment).
   Sign the exact reviewed diff and get its full SHA with
   `git rev-parse HEAD`. Before pushing, set `DOCS_BOOTSTRAP_COMMIT` to that SHA
   under **Settings → Environments → documentation-production → Environment
   variables**. Set `AZURE_STATIC_WEB_APPS_API_TOKEN` only in that environment's
   secrets. Keep `DOCS_BASE_URL=https://declass.korla.cloud/`,
   `DOCS_SWA_URL=https://jolly-tree-0d8d47f03.6.azurestaticapps.net/` and the
   verified baseline unchanged.
3. Keep the cutover window clear of competing main updates, documentation recovery
   dispatches and stable publications. Push the exact signed cutover commit to
   protected `main` once. The native push starts the first deployment. Verify
   the run revalidates its own artifact, records its native in-progress status,
   uploads only `site/` and verifies the live endpoints. Observe the resolved
   client image and confirm the success status links to that native run and job.
4. Independently download the exact run's artifact by ID and compare the bytes
   with both HTTPS origins. Check the home page and guide, unknown-route
   behavior, both stylesheet hashes and MIME types, and the LICENSE bytes.
   Check the canonical URL, caching and stale-file behavior. Keep the legacy
   Pages site and workflow enabled during this verification.
5. After verified success, retain the native deployment record and remove
   `DOCS_BOOTSTRAP_COMMIT`. Confirm a later qualifying run uses the previous
   success for its floor. Observe the release relay on the next independently
   authorized stable publication. Retiring legacy Pages remains a separate
   maintainer decision.

### Recovery during cutover

The signed push at `b86364d` produced validated artifact `17145107314` in
[run 50117315520](https://github.com/KaiKorla/declass-css/actions/runs/50117315520).
The [Azure job](https://github.com/KaiKorla/declass-css/actions/runs/50117315520/job/154531065524)
saw an empty `DOCS_BOOTSTRAP_COMMIT` and failed freshness after verifying the
artifact. GitHub recorded the upload and live verification steps as skipped.
Native deployment `8640566656` has a terminal failure status linked to that job.
Azure reports `WaitingForDeployment`. Both Azure origins still serve the same
default landing page and return 404 for the guide, both release stylesheets
and LICENSE. Pages remains available.

1. Review and sign the hold change, then fast-forward protected `main` when
   authorized. Leave the token and bootstrap SHA unset. Until the hold is
   published, avoid documentation pushes, stable publications and documentation
   dispatches. Those events can create more failed environment records under
   the active workflow revision.
2. Retain the failed native deployment, status, run, job and artifact evidence.
   The existing guard requires either an empty prior history or a previous
   verified success. Setting the missing variable alone cannot recover this
   attempt. Reruns and dispatches cannot bootstrap. Preserve the environment
   and its history.
3. Before lifting the hold, review a one-time recovery check for this exact
   failed deployment. It would require exactly the current in-progress record
   and deployment `8640566656`, linked to the known first-attempt main push and
   job for `b86364d`. Check the completed job's failure at freshness and skipped
   upload and live verification steps through the native API. Missing evidence,
   an additional record, or any mismatch must block recovery. Continue to require
   a new designated signed push, a newly verified artifact, the release floor
   and all final freshness checks. A later deployment must use the previous
   verified success under the normal guard.
4. After the recovery check is approved and tested, prepare a single signed
   recovery commit that removes the hold and changes rendered documentation.
   Follow the [cutover checklist](#t10-6-cutover-checklist) with the new full SHA.
   Before pushing, verify the saved value using an authenticated read:

   ```sh
   gh api repos/KaiKorla/declass-css/environments/documentation-production/variables/DOCS_BOOTSTRAP_COMMIT --jq .value
   git rev-parse HEAD
   gh api repos/KaiKorla/declass-css/environments/documentation-production/secrets/AZURE_STATIC_WEB_APPS_API_TOKEN --jq .name
   ```

   The first two outputs must match exactly. The last must name the
   environment secret. Push that exact commit once and independently verify
   both Azure origins before removing the temporary bootstrap variable. Keep
   Pages available through verification.

If there is evidence that Azure may have accepted an upload, use the
[token revocation and deployment recovery procedure](#token-revocation-and-deployment-recovery)
as applicable. Compare both origins with the exact artifact and reconcile the
native deployment record before authorizing another attempt. Any restored site
must meet the verified release floor.

## Maintainer GitHub setup

Apply these settings with explicit maintainer authorization.

1. Start the empty destination with the approved snapshot as its root commit on
   `main` and select that branch under **Settings → Branches**. Under **Settings → Rules → Rulesets**
   (or branch protection), follow the
   [approved direct-push settings](#configure-the-production-boundary) for
   `main`. Enforce signed commits and linear history for maintainers and review
   workflow and release-control changes. Keep the CI aggregate **Required
   automated validation** after each push and verify the exact-tag extended
   aggregate before publication. Verify commit signatures on GitHub and use
   [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/).
2. Restrict creation of release tags to trusted maintainers. Prevent updates
   and deletion and enable immutable releases **before** publication. Require
   signing keys whose tag signatures GitHub can verify. Review the signer and
   source before pushing. GitHub verification checks the signature, while tag
   rules control who can trigger the workflow. Tag events can select workflow
   code from the tag itself, so in-workflow checks cannot replace repository
   protections.
3. Allow the reviewed, commit-pinned official Actions. Default repository token access
   should be read-only; retain write permissions only in the specific release/Pages
   jobs. Require full commit SHA pins and allow the precise `uses` references
   from the three workflows. Include the [pinned uploader used by the Pages action](https://github.com/actions/upload-pages-artifact/blob/fc324d3547104276b827a68afc52ff2a11cc49c9/action.yml#L83).
   Keep private fork pull-request execution and token or secret forwarding
   disabled. Require approval for all external contributors' workflow runs
   when public.
4. Under **Settings → Pages → Build and deployment**, select **GitHub Actions**.
   Allow protected release tags and the recovery branch `main` in the
   `github-pages` environment. Review the configured URL and applicable
   environment branch and tag restrictions. Restrict release publication to trusted humans.
   Retain Actions run evidence for as long as recovery is required.

Confirm the destination plan and visibility support the required protections.
Keep publication blocked if those controls are unavailable.

Before the first publication, verify the complete hosted matrix and workflow outputs,
the human publication boundary, immutable tag binding, exact artifact names, published checksums
and Pages delivery on GitHub. Local lint, temporary tag fixtures and simulated API
responses cover local behavior. Hosted deployment requires a separately
authorized release.
