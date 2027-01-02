# Release preparation and acceptance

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
| `.github/workflows/ci.yml` | Every PR and main push requires Standard. Only obsolete PR runs are cancelled. Compatibility is manual. Signed release calls force Extended on the exact candidate SHA. |
| `.github/workflows/release.yml` | A new signed SemVer tag starts extended CI. Only a successful run can prepare a verified GitHub draft. |
| `.github/workflows/docs.yml` | Publication of immutable stable Latest deploys its own tagged site. A fresh main dispatch retries Latest only. |

**Only a human maintainer publishes the draft in GitHub Releases.** Publication
of an immutable Latest stable release starts delivery from its tag.
The first tag on this path must include the release-driven workflow and tagged build inputs.

The 60 Linux visual references are [approved for redistribution](visual-reference-approval.md).
Publication records release status. Exact-candidate extended validation,
contribution and fixture rights confirmation, native-browser and accessibility
qualification, and explicit human authorization remain required by this policy.
Any manual qualification without reviewed evidence stays open. See the
[integration matrix](integration-qualification.md) and
[licensing inventory](licensing.md).

## Recorded engineering evidence

The qualified source passed the hosted extended aggregate on 11 December 2026,
including cross-platform distribution equality, Zola and documentation smoke,
all five functional browser projects, and 20 visual comparisons per Linux
engine. The Firefox dark audio comparison used its documented
[scoped exception](visual-baselines.md#managed-firefox-audio-track-exception).
The functional results include one guarded Firefox iframe failure, two guarded
managed WebKit reverse-modal failures and four Chromium-only PDF skips. These
are failed capabilities or unverified cases. Native manual checks and a fresh
extended run on the destination's exact commit are separate release gates.

## Required automated acceptance

The release workflow calls **Continuous integration** with the exact tag commit.
For the screenshot comparison change, complete the
[pre-tag hosted qualification](visual-baselines.md#pre-tag-hosted-qualification)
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

Standard and Compatibility emit no release evidence. Compatibility qualifies
native development tooling and byte identity but omits full Linux browser
coverage. Both reduced profiles leave approved visuals **NOT EVALUATED**.
An unavailable required host blocks Extended even if Standard passed on the
same SHA. Investigate the runner evidence, then start a full fresh attempt.
Never combine results across attempts. Retain the aggregate and manifest-bearing
draft identity as review evidence for the candidate.

`test:extended` remains the full local selection. Preserve parity positive
controls, narrowly guarded expected failures and separate report classifications.
Investigate unexpected passes.

Baseline capture is a proposal. Follow [visual baseline qualification](visual-baselines.md)
before accepting screenshots; rerun comparison with updating disabled. CI never
approves/commits baselines, and candidate capture cannot erase a prior failed comparison.

## Prepare and authorize a release

1. Review the exact commit on protected `main` and configure the
   [repository controls](#maintainer-github-setup). A maintainer creates a signed
   annotated tag with `git tag -s` and pushes that single tag. Use
   `vMAJOR.MINOR.PATCH` or a SemVer prerelease such as `v1.0.0-rc.1`. Numeric
   identifiers cannot have leading zeroes. Build metadata is forbidden.
2. **Release** accepts a single new tag push. Git resolves the annotated
   object and event commit, checks ancestry on protected `origin/main` and
   compares the workflows, aggregate gate and `LICENSE`
   against reviewed main. GitHub must report the same remote tag object,
   signed name and direct commit, with a verified valid signature. Both the
   original push actor and rerun initiator must be human admins or maintainers.
   The same checks run again before draft creation and finalization.
3. Review the [extended CI evidence](#required-automated-acceptance). The
   reusable workflow checks out the tag commit, builds twice on each OS, compares
   all four files byte for byte and validates their SHA-256 records. Native job
   dependencies require successful validation and extended CI. The draft job
   checks the exact SHA and attempt URL, downloads that attempt's Ubuntu artifact
   with digest errors blocking, compares the manifest digest with the aggregate
   output and recreates the three checksum rows. It compares the standalone
   `LICENSE` with the file at the recorded main SHA.
4. Only the draft job has `contents: write`. It has no source checkout,
   dependency installation or artifact execution. It checks for existing releases
   and conflicting drafts before using
   [`gh release create --verify-tag --draft`](https://cli.github.com/manual/gh_release_create)
   with the exact commit, prerelease flag and [four attachments](licensing.md).
   The title and notes initially say **INCOMPLETE — DO NOT PUBLISH**. The job
   reads the numeric draft ID, checks the target, inventory, sizes and GitHub
   SHA-256 digests, then compares each download by asset ID with the candidate.
   A draft-only update by numeric ID adds the final title, notes and provenance.
   Review the result by ID. If GitHub displays an `untagged-…` placeholder after
   the update, select the existing signed tag and confirm its target before publication.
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

### What GitHub enforces

Active rulesets govern signed fast-forward updates on main and creation, movement
and deletion of release refs. A verified commit alone cannot identify the signed
tag object. Tag restrictions also apply before the workflow runs, which matters
because a push can select workflow code from the tag. Keep the
[repository controls](#maintainer-github-setup) in force. A rerun can be started by
a different user, so the role check covers both actors.

GitHub CLI handles authentication, API transport and file uploads. The workflow
uses `gh api` for identity, draft and asset records and a numeric-ID update.
It does not follow a project-parsed upload URL or replace attachments. The
[hosted Ubuntu image](https://github.com/actions/runner-images/blob/main/images/ubuntu/Ubuntu2404-Readme.md)
supplies Git, Bash, `gh`, `jq` and core utilities. No project installation is
required in the draft job.

Release immutability protects published assets and their tag. Drafts remain
editable. The repository token permits publication technically, so review every
workflow change and limit write access to trusted maintainers. Automation only
creates and updates drafts. After human publication, confirm **Immutable** and
verify the native release and local attachments with
[`gh release verify` and `gh release verify-asset`](https://docs.github.com/en/code-security/how-tos/secure-your-supply-chain/secure-your-dependencies/verify-release-integrity).
These attestations establish release and asset identity. Preserve preparation
evidence for maintainer review. Publication is the authorization decision.
Documentation no longer replays CI attempts or parses the draft marker.

## Manual publication gates

Record revision, OS/browser/reader builds, actual settings, actions, outcomes and
reviewed evidence. Keep unsupported/unexecuted combinations open with an owner and
follow-up. An acceptance-policy exception requires a human decision; it cannot be
silently introduced by an agent. Full protocols live in the linked sections.

| Gate | Required review |
| --- | --- |
| [Native keyboard and controls](accessibility-qualification.md#keyboard-and-native-controls) | Skip/navigation, radio/choice/popup controls, validation, dialog inertness and both traversal directions, focus return, nonmodal popover dismissal and native code/table scrolling. |
| [Real zoom and text spacing](accessibility-qualification.md#zoom-reflow-and-text-spacing) | Actual 400% browser page zoom/reflow, 200% text-only zoom where supported and text-spacing stress; inspect content, focus and lost functions. |
| [Real preferences and painting](accessibility-qualification.md#platform-preferences-and-painted-contrast) | Actual Windows Contrast themes, reduced motion and painted controls/focus/status contrast. Emulation and sampled token ratios are partial evidence. |
| [Assistive technology](accessibility-qualification.md#assistive-technology) | Actual VoiceOver/Safari and NVDA/Firefox plus Chromium/Edge sessions; speech, reading order, states/errors, overlays and international content. |
| [Media and international content](accessibility-qualification.md#media-layout-and-international-content) | Native playback/controls, iframe focus, alternatives, RTL/shaping/ruby/font and dictionary behavior in target environments. |
| [Native print](print-qualification.md#native-print-pagination) | A4/Letter previews and saved output, all content/end markers, headings, table rows/headers, native states, code/media/RTL and page geometry. |
| License and redistribution | Review the compact CSS headers, complete checksum-covered `LICENSE` attachment and site copy. Confirm the notes require redistribution with the complete `LICENSE`. Review contribution and fixture rights using the [licensing inventory](licensing.md). |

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
| Test code and capture tooling, the 60 newly approved Linux PNGs and their [approval record](visual-reference-approval.md), current fixtures, build and release helpers, package lock, configuration and the three principal workflows | Superseded or unapproved reference images and the original `.git` metadata, Git objects, branches, tags, mirrors and history bundles. Start the new repository from the staged files alone. |
| As separately built release attachments, the two standalone sheets, exact `LICENSE` and `SHA256SUMS` | Historical CI logs and artifacts, Playwright reports, traces, PDFs, diagnostic captures and visual candidates. Keep generated output, tool binaries, dependency caches and local settings out of the source tree. |

Retain internal provenance and evidence privately. A public source snapshot still
requires [rights confirmation for the retained files](licensing.md#asset-inventory-and-rights-decisions).
Review repository and production documentation URLs, examples and links for the selected destination.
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
  [maintainer approval record](visual-reference-approval.md).
  Use the [controlled capture and review procedure](visual-baselines.md#generate-candidates)
  for any future change to the references. Keep capture reports and traces private.
- [ ] Run the [required extended CI gate](#required-automated-acceptance) on the new
  repository's exact candidate commit. Require cross-platform bundle equality,
  functional and documentation tests and strict comparisons against
  human-approved references. Close the [manual gates](#manual-publication-gates).
- [ ] Approve the stable 53-token, theme and loading contracts and choose the
  release tag under the [versioning policy](#versioning-and-eventual-artifacts).
  Bind it to the reviewed commit on protected `main`. Keep the tooling package private.
- [ ] Review the four attachments, source archive, and release notes. Verify the
  compact MIT header in both new bundles and the complete distribution and documentation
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
[Token migration](pre-v1-token-history.md#breaking-namespace-migration)

**Framework capabilities.** Native, classless CSS styles typography, forms,
tables, disclosures and overlays, with scoped light/dark modes and four accent
palettes. The responsive page Grid supports an optional sidebar and semantic
article cards. Narrow headers use a native menu with a compact panel that scrolls
below the masthead. Document-first print preserves article content and metadata
and omits global chrome and semantic navigation.
[Architecture](architecture.md) · [Print behavior](../content/print.md)

Load either standalone stylesheet or the complete nine-file modular tree with
its MIT `LICENSE`. Include the complete accompanying `LICENSE` when redistributing
either stylesheet or the source tree. Browser support for native interactions and pagination
varies. Consult the [compatibility guide](../content/compatibility.md) for documented limits.

## Documentation delivery and redeployment

The [production documentation](https://declass.korla.cloud/) uses the site,
locked dependencies, pinned Zola action, Chromium suite and CSS of the same
stable release. The sole maintainer controls all pushes, tags and human
publication. Review tagged delivery controls before signing. Publish the
immutable stable release as **Latest**. GitHub's
[published event](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#release)
can include previews. The workflow excludes them and requires Latest ID
and tag equality. A stable release published outside Latest cannot deploy.
Switching Latest later needs manual recovery. Main pushes only run CI.

[Native release verification](https://cli.github.com/manual/gh_release_verify)
validates the release attestation. [Asset verification](https://cli.github.com/manual/gh_release_verify-asset)
checks each local file separately. See the [production steps](build-testing.md#production-documentation-validation).
v1.0.0 passes these integrity checks but its smoke tests assume a project path,
its installer uses the retired dynamic resolver and its templates lack release
metadata. It cannot deliver a production root with these controls. Leave the
existing site in place until the next compatible stable release. Recovery
fails closed on that historical checkout. Do not mix in newer main sources.

## Azure Static Web Apps qualification and setup

### Configure the production boundary

Use these settings for the Azure production environment.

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
   verified stable release, immutable same-run artifact, the ref-restricted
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
   open `documentation-production` and choose **Selected branches and tags**.
   Keep **Branch** `main` for recovery. After reviewing the signed tag and
   its workflows, remove any previous **Tag** entry and use **Add deployment
   branch or tag rule → Tag** with the exact next stable name including
   `v`, without `refs/tags/` or wildcards. Save before human publication.
   Confirm exactly those two entries. Keep required reviewers and wait timers
   off. Only the maintainer may create release tags. Keep the separate update
   and deletion prohibition without bypass. Any workflow on an admitted ref
   could request the environment token, so review the entire tagged revision.

   GitHub checks the event ref even when checkout uses another ref.
   [Environment ref matching](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments#deployment-branches-and-tags)
   Administrative bypass allows an exceptional manual override of eligible
   protection gates. With no reviewers, timer or custom approval gate, there
   is no pending approval to bypass. Leave this setting unchanged. It neither
   admits a missing tag nor changes the repository rulesets. The sole
   administrator already controls the environment configuration.
   [GitHub environment settings](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments)
5. Retain the provisioned **Free** Azure Static Web App
   (`Microsoft.Web/staticSites`), its GitHub source on `main` and existing
   deployment-token authorization policy. Retain the existing app token only
   under **Settings → Environments → documentation-production → Environment
   secrets** as `AZURE_STATIC_WEB_APPS_API_TOKEN`. Keep it out of repository and
   organization secrets.
   [Azure token setup](https://learn.microsoft.com/en-us/azure/static-web-apps/deployment-token-management)

| Setting | Scope | Verified or designated value |
| --- | --- | --- |
| `DOCS_BASE_URL` | Repository variable | `https://declass.korla.cloud/`, confirmed as canonical by the maintainer. |

The environment variables `DOCS_SWA_URL` and `DOCS_DEPLOYMENT_BASELINE`
are obsolete. The maintainer can retire them after hosted qualification.
Keep `DOCS_BASE_URL` at repository scope. Verify the environment-scoped token
through its GitHub secret metadata.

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

The configured DeploymentToken policy uses the resource's deployment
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
- The build has read-only contents and attestation access. Deployment reads
  contents to recheck Latest. Neither job can dispatch another run. Checkout does not
  persist credentials. The upload action receives the app token and no
  `repo_token` or OIDC credential. The repository token has no write scopes in
  the Azure job. GitHub can still
  expose ephemeral runner and artifact-service credentials to container
  actions. CSS release
  authority remains with the signed tag, strict extended release CI, the release
  draft job and human publication of immutable GitHub assets.
  [GitHub runner container handler](https://github.com/actions/runner/blob/main/src/Runner.Worker/Handlers/ContainerActionHandler.cs)
- The ref-restricted environment, serialization, artifact digests and freshness
  checks limit which inputs and credentials reach the
  client. Public probes detect an unavailable homepage or stale minified CSS.
  They run after the upload on the same runner. A compromised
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

Inspect Azure's upload records and recover the same Latest release. Content
corrections require a new reviewed stable release. Supply the replacement token only in the environment after review and
require a fresh authorized run. Verify the result from a clean context before
restoring normal delivery.
[Azure token reset procedure](https://learn.microsoft.com/en-us/azure/static-web-apps/deployment-token-management#reset-a-deployment-token)

### Operate and verify delivery

Use **Actions → Documentation delivery → Run workflow** on protected `main`
only for recovery. Supply no inputs. Check the current Latest identity first.
A new run resolves the release again. Never rerun legacy workflows.

Record the tag, release ID, native artifact ID, digest and deployment URL.
[Exact-ID download](https://github.com/actions/download-artifact#usage) fails
on digest mismatch. Latest is checked again after download. A change blocks
upload. The public homepage must return 200 and published minified CSS must
match the verified SHA-256. A failure can follow a completed Azure upload.
Inspect both origins and retry via fresh dispatch even after a failed probe.
A manual change of Latest during upload requires checking the resulting site.
#### Azure routing qualification

[GitHub release events](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#release)
use the tag ref. [Manual dispatch](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#workflow_dispatch)
uses the selected ref, restricted here to main. Checking out the same tag
does not make the Azure inputs identical. Both uploads use the same app token
and pass `github.ref_name` as `production_branch`, respectively the stable
tag name and `main`. GitHub's environment name controls credentials only.

Microsoft documents [branch comparison](https://learn.microsoft.com/en-us/azure/static-web-apps/branch-environments)
and [named previews](https://learn.microsoft.com/en-us/azure/static-web-apps/named-environments).
A production branch is a comparison value. Fixing it to main could classify
a different ref as preview. A named environment requests a preview.
The [pinned interface](https://github.com/Azure/static-web-apps-deploy/blob/4d27395796ac319302594769cfe812bd207490b1/action.yml),
[entrypoint](https://github.com/Azure/static-web-apps-deploy/blob/4d27395796ac319302594769cfe812bd207490b1/entrypoint.sh)
and [image](https://github.com/Azure/static-web-apps-deploy/blob/4d27395796ac319302594769cfe812bd207490b1/Dockerfile)
delegate event interpretation to the mutable StaticSitesClient. Tag normalization
and release-event handling remain unconfirmed. Keep the dynamic value pending
hosted evidence. No resource branch change or preview cleanup is required.

On 2027-01-02 read-only inspection found GitHub source, `main`, DeploymentToken,
Free, previews enabled and only Ready `default` at
`jolly-tree-0d8d47f03.6.azurestaticapps.net`. The custom domain is
`declass.korla.cloud`. GitHub allowed only Branch main, with the environment
secret present and administrative bypass enabled. Record fresh Azure environment
names, default update time and deployment identity before and after each run.
Require a new successful **default** deployment correlated to that run, the
production hostname and tagged content on both origins, without a new preview.
A green upload or unchanged CSS alone cannot prove routing, especially on
recovery. If ambiguous, retain logs and stop acceptance. Inspect the live site
before any authorized recovery. Keep the existing site serving throughout.

Run offline gates with `npm run test:static`. Earlier evidence below describes
historical controls, including retired main pushes and relay checks.

### Hosted qualification evidence

These records describe the earlier T10 workflow. Its rebuild,
sidecars, downgrade guards and dual-origin probes are historical evidence.
See the remaining hosted qualification below for the current boundary.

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
  v1.0.0 on `aceba48`. The Azure token and `DOCS_BOOTSTRAP_COMMIT` were unset.

Read-only Azure inspection had already confirmed the Free resource with no
linked repository, and valid HTTPS on both the custom and native origins. The
unpublished guide and CSS returned 404, and the live verifier rejected them.

### T10.6 cutover evidence

- The initial signed push `b86364d` produced artifact `17145107314` in
  [run 50117315520](https://github.com/KaiKorla/declass-css/actions/runs/50117315520).
  An empty bootstrap SHA failed freshness. Native deployment `8640566656`
  and status `25132289370` retain the failure. Azure upload was skipped.
- Signed recovery push `4848c18` passed freshness using the retained record,
  then uploaded and verified both origins in
  [run 50128923696, job 154571204482](https://github.com/KaiKorla/declass-css/actions/runs/50128923696/job/154571204482).
  Native deployment `8642017283` belongs to that main SHA. Success status
  `25136936561` links directly to the job and the canonical URL.
- Artifact `17149853288` has archive SHA-256
  `9798f9e4fc818bc800606f1c12013701d0f204fa300c4817ab1bd02651338863`.
  Independent verification matched the archive digest, v1.0.0 release
  `485305451`, release workflow attempt and site manifest. The artifact records
  five Chromium smoke passes. All 31 files matched byte-for-byte on the custom
  and native HTTPS origins. The 23 HTML pages with canonical links used the
  custom domain. HTML and CSS had the expected MIME types and the exact
  LICENSE was served as `application/octet-stream`.
- The Getting started route works with either slash form. Unknown routes
  returned HTTP 404 with Azure's default body. Direct `/404.html` returned the
  Zola artifact page. `/provenance.json` and `/SHA256SUMS` returned 404.
  The sampled HTML, CSS and LICENSE responses had
  `Cache-Control: public, must-revalidate, max-age=30`. Cache-busted requests
  matched the artifact and requests with the current ETag returned 304.
- BuildKit resolved Microsoft's `staticappsclient:stable` to
  `sha256:c54976d8ae2afd77b24cb0bef15e7a24fc01ccc0b6ee2e2cfa0691e4a24518fd`
  on the hosted runner. This matches the earlier registry observation. The tag
  remains mutable under the [accepted trust decision](#accepted-deployment-client-trust).

### Second unattended Azure deployment

- The signed cleanup push `f4bcce0` triggered
  [run 50131109370, job 154579186619](https://github.com/KaiKorla/declass-css/actions/runs/50131109370/job/154579186619)
  without a bootstrap input or environment approval. The production artifact
  download, final freshness check, Azure upload and live verification passed.
  Native deployment `8642299689` and success status `25137843412` link the
  exact main commit, job and canonical URL. Preceding deployment `8642017283`
  had succeeded and became inactive after the replacement. Failed deployment
  `8640566656` remains in history.
- Artifact `17151919555` has archive SHA-256
  `d121aac4b339b7998751a15067fbc998c38f8f8a378716720e3be2c7aee8e604`.
  Independent requests matched all 31 files on each Azure origin, including
  the two verified v1.0.0 CSS bundles, their MIME types, and the LICENSE bytes.
  All 23 canonical links used the custom domain. Unknown routes, the release
  manifest and provenance metadata returned 404.
- The architecture, build and testing, and release guides served their new
  bytes on both origins, including with the prior deployment's ETag
  `"09379916"`. The current ETag `"77503151"` returned 304 on sampled routes
  and cache-busted requests matched the artifact. The sampled responses retained
  `Cache-Control: public, must-revalidate, max-age=30`. Both archives contain
  the same paths, so the removal of a formerly published file remains untested.
- The hosted runner resolved Microsoft's deployment client to the same image
  digest as the first upload.

### Retire legacy delivery

The cleanup is on main, `DOCS_BOOTSTRAP_COMMIT` is absent, and the read-only
queue check found no active or queued workflow. The former Pages URL returns
404 and the repository API reports no Pages site. Preserve the native Azure
records, both verified artifacts and the historic Pages evidence.

On 17 December, GitHub reported the private repository as unprotected on
main. The production authorization step still rejected the first attempt of
the [19 December documentation run](https://github.com/KaiKorla/declass-css/actions/runs/50480583963/attempts/1)
for that reason.

Read-only checks on 19 December subsequently confirmed public visibility and
effective main protection. GitHub reports main as protected, with an active
`Main integrity` ruleset requiring signatures and linear history and blocking
force pushes and deletion, with no bypass. The classic branch protection
endpoint has no separate rule. The independent-review ruleset is disabled,
consistent with the documented signed direct-push policy. An active `v*`
tag creation ruleset permits only the maintainer bypass, and a separate active
ruleset blocks updates and deletions with no bypass. Immutable releases are
enabled. [Repository rulesets](https://github.com/KaiKorla/declass-css/rules)

The production environment permits only the `main` branch. GitHub reports
`can_admins_bypass: true`, which differed from the earlier runbook.
Azure Resource Manager reports the Free plan, the expected hostname and custom
domain, and `DeploymentToken` authorization. It reports the source provider as
`GitHub` with the repository and `main` branch attached, where the earlier runbook
specified `Other`. T12.5.2 records the current routing assessment above.

The configured variables and the environment-scoped Azure token metadata are
present. Actions uses selected full-SHA pins, includes the exact Azure action
and has read-only default workflow permissions. The former read-only release verifier
passed for immutable v1.0.0, including the signed tag, original release run
and manifest, and the release matches the configured deployment floor.
The canonical and native Azure origins both returned 200, and their minified
CSS matched the public v1.0.0 checksum. The last native deployment record
still binds to a successful original-attempt job. Token validity, an eligible
post-visibility-change upload and stale-path removal require an authorized
workflow run. [Previous successful deployment](https://github.com/KaiKorla/declass-css/actions/runs/50131109370)

The exact legacy `actions/deploy-pages@368f82528645a54fb793d4d04e342629a3f51346`
entry remains on the selected Actions allowlist. With separate authorization,
remove that entry to prevent old tag revisions or reruns from publishing
Pages. Preserve the full-SHA requirement, active Actions pins, Azure domain,
environment and release tag rules. Recheck the queue and both Azure origins.
If Pages is again listed as published, use **Settings → Pages → Unpublish
site** and verify that the former URL no longer serves the documentation.
Legacy workflow revisions are historical evidence only.
[GitHub Pages unpublishing](https://docs.github.com/en/pages/getting-started-with-github-pages/unpublishing-a-github-pages-site)

### Remaining hosted qualification

T12.6 needs separate maintainer authorization. Keep run links, SHA and attempt.

**Before the next release**

- [ ] Require Standard (6) on the final main revision. Confirm ordinary pushes
  only validate documentation. Dispatch Compatibility (8) and Extended (14)
  on that revision with candidate capture off. Require the aggregate, native
  Linux, Windows and macOS distribution byte equality in both full OS matrices,
  and approved visual comparisons in Extended. No cross-attempt evidence.
- [ ] Confirm protected refs, pinned actions, environment token scope,
  canonical URL and the routing baseline above. Retain local negative fixtures
  for stale publication and changed Latest immediately before upload. Leave
  v1.0.0 and the live site alone. Its tagged production inputs are incompatible.

**Next regular stable release and recovery**

- [ ] Follow [signed release preparation](#prepare-and-authorize-a-release).
  Require a fresh exact-tag Extended pass and verified four-asset draft. Add
  the exact environment tag rule, then obtain human publication as immutable
  stable Latest. Observe one direct published run for its ID and tag.
- [ ] Confirm tagged checkout, site version, four native asset checks, manifest,
  pinned Zola, prebuilt Chromium smoke and exact artifact-ID handoff with fatal
  digest mismatch. Check Latest ID before upload and record Azure default
  routing as above. Require homepage 200 and public minified CSS SHA-256
  matching the release on both origins.
- [ ] With authorization, use fresh input-free main recovery for the same
  Latest. Repeat artifact, default routing and public checks. For an obsolete
  ID use a captured fixture against the actual pre-upload filter and confirm
  rejection before Azure. Keep any natural stale-run evidence separately.
  No historical rerun, forced failure, Latest change or artificial release.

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
3. Allow the reviewed, commit-pinned official Actions. Default repository token
   access should be read-only. Retain the explicit job-scoped write grants for
   release draft preparation only. Require full
   commit SHA pins for the three workflows. Keep private fork pull-request
   execution and token or secret forwarding disabled. Require approval for all
   external contributors' workflow runs when public.
4. Configure the [Azure production boundary](#configure-the-production-boundary)
   and retain native deployment and release evidence. Restrict release
   publication to trusted humans.

Confirm the destination plan and visibility support the required protections.
Keep publication blocked if those controls are unavailable.

Before the first publication, verify the complete hosted matrix and workflow outputs,
the human publication boundary, immutable tag binding, exact artifact names, published checksums
and production documentation delivery. Local lint, temporary tag fixtures and simulated API
responses cover local behavior. Hosted deployment requires a separately
authorized release.
