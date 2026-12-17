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

T10.4 adds the production artifact path to `docs.yml` alongside the existing
Pages jobs. The Azure job has a literal false condition. Configuration alone
cannot enable it. T10.6 requires a separately authorized workflow change
after hosted qualification and maintainer review. Keep the existing Pages jobs
and settings during qualification.

### Configure the production boundary

1. Use the provisioned **Free** Azure Static Web App
   (`Microsoft.Web/staticSites`) with **Other** deployment source. The maintainer
   confirms the deployment authorization policy before cutover. The resource has
   a native HTTPS endpoint and the bound custom domain `declass.korla.cloud`.
   The design uses a static site without Azure Functions, Storage Accounts or
   Azure Front Door.
   [GitHub deployment source requirements](https://docs.github.com/en/actions/how-tos/deploy/deploy-to-third-party-platforms/azure-static-web-app#prerequisites)
2. Protect `main` under the existing repository rules. Create the GitHub
   environment `documentation-production` with selected deployment branches
   restricted to `main` and no deployment tags. Preserve maintainer review
   and use the environment protection controls required for cutover. Allow the
   reviewed, commit-pinned actions under the repository's Actions policy.
   [Environment branch restrictions](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments#deployment-branches-and-tags)
3. Put the dedicated SWA resource's upload token in the
   `documentation-production` **environment secret**
   `AZURE_STATIC_WEB_APPS_API_TOKEN`. Use the resource's **Manage deployment
   token** control to obtain or rotate it. Scope it to the deployment action.
   Keep the token out of repository-wide secrets, verification, release relay,
   build steps and diagnostics.
   [Deployment token management](https://learn.microsoft.com/en-us/azure/static-web-apps/deployment-token-management)

| Setting | Scope | Purpose |
| --- | --- | --- |
| `DOCS_BASE_URL` | GitHub repository variable | Exact HTTPS canonical base passed to Zola. The qualified custom-domain build uses `https://declass.korla.cloud/`. Confirm this value at cutover. The SWA upload gate requires a root URL until subpath routing is qualified. |
| `DOCS_SWA_URL` | `documentation-production` environment variable | Exact native HTTPS root endpoint `https://jolly-tree-0d8d47f03.6.azurestaticapps.net/`. The reported Azure URL must match it. |
| `DOCS_DEPLOYMENT_BASELINE` | `documentation-production` environment variable | Maintainer-reviewed minimum CSS identity in `vMAJOR.MINOR.PATCH/RELEASE_ID` form, established using existing deployment evidence at cutover. Keep it across deployments. |
| `DOCS_BOOTSTRAP_RUN_ID` | `documentation-production` environment variable | Exact native Actions run ID authorized for the first upload when no earlier native Azure deployment record exists. Set it for the designated first run and remove it after bootstrap. |

The read-only build uses the built-in token with `contents: read` and
`actions: read`. Only the isolated relay job receives `actions: write` to
dispatch this same workflow from `main`. The Azure job uses `contents: read`,
`actions: read` and `deployments: read` to recheck inputs. GitHub records the
environment deployment status natively. The SWA action receives the environment
secret and has no PR-comment token or OIDC permission.

### Authentication and client image

GitHub documents the app-specific deployment token for provisioning source
**Other**. Microsoft documents a GitHub identity token option for GitHub-linked
deployments, but its official action example still supplies the SWA deployment
token, which the pinned action marks as required. The reviewed documentation
does not establish an OIDC-only upload for **Other** with this action. T10.4
implements the supported resource token path. The maintainer reviews persistent
token use before enabling production.
[Microsoft authentication configuration](https://learn.microsoft.com/en-us/azure/static-web-apps/build-configuration?tabs=identity#security)
· [Pinned Azure action inputs](https://github.com/Azure/static-web-apps-deploy/blob/4d27395796ac319302594769cfe812bd207490b1/action.yml)

The verified action commit `4d27395796ac319302594769cfe812bd207490b1` uses
`mcr.microsoft.com/appsvc/staticappsclient:stable` in its Dockerfile. Registry
headers and the fetched manifest bytes agreed on
`sha256:c54976d8ae2afd77b24cb0bef15e7a24fc01ccc0b6ee2e2cfa0691e4a24518fd`
during T10.4 review. That is an observation of a mutable tag. The official
action has no input for overriding the base image digest, and the commit pin
does not authenticate future image contents. Review the image actually resolved
by the runner, its available provenance, and acceptance of this residual trust
before enabling the Azure job. Keep the literal hold in place until T10.6.
[Pinned Azure Dockerfile](https://github.com/Azure/static-web-apps-deploy/blob/4d27395796ac319302594769cfe812bd207490b1/Dockerfile)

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
  and provenance digests bind that artifact to the current run. After the
  environment gate, verify the download, site and manifest, recheck protected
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

| Check | Read-only or local result |
| --- | --- |
| Hosted workflow startup | The docs push at `5f2595f` reached Actions but started zero jobs. The annotation rejects the SHA-pinned Azure action under the repository allowlist. The upload hold does not bypass this workflow-wide check, which also blocks legacy Pages jobs when Actions selects the new workflow revision. [Run 50098239643](https://github.com/KaiKorla/declass-css/actions/runs/50098239643) |
| Repository controls | GitHub reported `main` as unprotected and returned no active rules for it. The authenticated API returned 404 for `documentation-production`, listed no repository Actions variables and showed no deployments in that environment. Keep the protected-main check and configure the required controls before hosted qualification. |
| Azure resource and origins | An Azure CLI read showed the Free resource, no linked source repository or branch, and the bound custom domain. Public DNS resolved the custom hostname to the SWA endpoint. Both HTTPS roots returned 200 with certificate verification and no redirect. The guide route, released minified CSS and a nonexistent route returned 404 on both origins. The workflow's live verifier rejected the unpublished site on the guide-route HTTP failure. |
| Exact production inputs | A local production build at `5f2595f` used the custom base URL and verified published v1.0.0 (release ID `485305451`) against successful native release attempt 1 at `aceba48`. The isolated CSS rebuild matched the release manifest. Zola checked 24 pages and 1,078 internal links/assets, and Chromium passed all five smoke cases. The local site digest was `f8eca7f5015cea5b4cd356544f12dde32006cba4e2fc78488ee635907a85a3e8`. [Native release attempt](https://github.com/KaiKorla/declass-css/actions/runs/49876018715/attempts/1) |
| Bootstrap evidence | The latest native Pages deployment record refers to v1.0.0 at `aceba48`. Use `v1.0.0/485305451` as the candidate minimum for maintainer review. Azure has no native production deployment history. |
| Client image | Microsoft Container Registry served the recorded manifest by tag and by its full digest with byte equality. The manifest declares 15 layers and the hashed configuration identifies Linux amd64. The registry referrers list was empty and the standard digest-based signature tag returned 404. This verifies content addressing and availability of the manifest. Publisher attestation, a layer pull and execution were not verified. |

### Enforcing the deploy client digest

| Option | Enforcement and approval implications |
| --- | --- |
| Upstream official action with a digest-pinned base | Preferred if Microsoft publishes a reviewed action commit whose Dockerfile uses a digest. Pin that action commit and its transitive image, and allowlist only the exact action revision. The reviewed current v1 commit has no digest override. [Official action Dockerfile](https://github.com/Azure/static-web-apps-deploy/blob/4d27395796ac319302594769cfe812bd207490b1/Dockerfile) |
| Repository-owned Docker action using the Microsoft client image | Use a Dockerfile with a fixed `FROM mcr.microsoft.com/appsvc/staticappsclient@sha256:…` and a narrowly reviewed wrapper for the official entrypoint and inputs. Docker enforces the selected manifest. The vendor image's default entrypoint is `benv`, so a bare digest substitution for the official action would also need explicit entrypoint and input handling. This preserves GitHub Actions and the Microsoft client. Replacing the official action requires maintainer authorization, licensing review if copying code, and no-token runner qualification of the wrapper, exit status, output contract and input isolation. [GitHub Docker actions](https://docs.github.com/en/actions/reference/workflows-and-actions/metadata-syntax#runs-for-docker-container-actions) · [Docker image digests](https://docs.docker.com/reference/cli/docker/image/pull/#pull-an-image-by-digest-immutable-identifier) · [Official entrypoint](https://github.com/Azure/static-web-apps-deploy/blob/4d27395796ac319302594769cfe812bd207490b1/entrypoint.sh) |
| Microsoft SWA CLI | Microsoft supports uploading prebuilt files with the CLI. This avoids the dependency on the action's image. Pinning the CLI package alone leaves the client binary dynamic. Version 2.0.10 resolves binary metadata remotely even when it has a local cache, with a default stable selector. Qualify an enforced independently reviewed binary checksum and a failure path that cannot run a replacement client before considering this route. Any switch requires approval and a pinned dependency closure. [CLI deployment](https://learn.microsoft.com/en-us/azure/static-web-apps/static-web-apps-cli-deploy) · [v2.0.10 client selection](https://github.com/Azure/static-web-apps-cli/blob/v2.0.10/src/core/deploy-client.ts) |
| Allowlist the current action and keep its mutable base | Restores workflow startup if the maintainer approves the exact action SHA. Registry checks and inspection provide observed evidence without binding the runner's later build to those bytes. This path requires explicit acceptance of mutable-image risk before any secret-bearing upload. |

If enforceable pinning is required and an upstream pin is unavailable, the
repository-owned Docker action is the smallest candidate to review. Keep the
current upload hold while the maintainer decides. A no-token check for any
approved adapter should prove that the correct digest is pulled, a deliberately
wrong digest fails before execution, and the wrapper can be exercised without
calling the upload endpoint.

### Remaining hosted qualification

1. The maintainer must establish effective `main` protection and the required CI
   check, set `DOCS_BASE_URL` for the production build, and approve a deployment
   client path. For the existing action path, add only the exact
   `Azure/static-web-apps-deploy@4d27395796ac319302594769cfe812bd207490b1`
   allowlist entry. Keep the SHA pin requirement. Confirm the production
   environment and restrict its deployment branch to `main`. Keep the token
   scoped there when configured.
2. With the Azure hold still present, inspect a fresh `main` dispatch with both
   inputs empty and a documentation-input push. Require a verified build,
   same-run artifact ID and digest, matching provenance, and both publication
   paths skipped. Compare overlapping no-upload requests to qualify the queue.
   Record negative coverage for forged dispatches, stale revisions, reruns and
   missing evidence. Fixtures cover these paths locally. A real release relay
   requires new stable-publication evidence. Do not publish or rerun a legacy
   deployment to manufacture a qualification event.
3. Before any authorized T10.6 upload, confirm the deploy client and image trust,
   canonical URL, baseline and one-run bootstrap settings. Capture the native
   deployment status and job linkage, verify both published origins and their
   released CSS and LICENSE bytes, then check stale routes and caching. Keep
   partial upload, ambiguous failure recovery and end-to-end deployment behavior
   open until a separately authorized deployment produces that evidence.

## Maintainer GitHub setup

Apply these settings with explicit maintainer authorization.

1. Start the empty destination with the approved snapshot as its root commit on
   `main` and select that branch under **Settings → Branches**. Under **Settings → Rules → Rulesets**
   (or branch protection), protect `main` with reviewed pull requests and the
   **Required automated validation** aggregate check. Enable **Require linear
   history** and **Require signed commits**, block force pushes, and enforce the
   rules for maintainers too. Require reviews for workflows and release helpers.
   Disable merge commits and use signed squash merges with a reviewed
   [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/)
   message. Verify the root and resulting squash commit signatures on GitHub.
   Verify the exact aggregate check name in a reviewed CI run before making it
   required.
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
   environment approval rules. Restrict release publication to trusted humans.
   Retain Actions run evidence for as long as recovery is required.

Confirm the destination plan and visibility support the required protections.
Keep publication blocked if those controls are unavailable.

Before the first publication, verify the complete hosted matrix and workflow outputs,
the human publication boundary, immutable tag binding, exact artifact names, published checksums
and Pages delivery on GitHub. Local lint, temporary tag fixtures and simulated API
responses cover local behavior. Hosted deployment requires a separately
authorized release.
