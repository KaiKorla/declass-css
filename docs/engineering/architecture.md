# Architecture and delivery

declass-css is a deliberately simple, opinionated, strictly classless CSS framework,
primarily for blogs and technical documentation. Consumers need no JavaScript,
dependencies, preprocessing or required build step. Valid semantic HTML5 describes
content; elements, heading levels and accessibility attributes are not arbitrary
presentation hooks.

## Architecture status

This specification consolidates the approved T01 target for **v1.0.0**; it does not
implement the entire target or establish release readiness. The implemented stylesheet
includes the T04.9a–e page Grid, article cards, responsive header navigation and document-first print.
The sections on loading, public configuration and standalone distribution below
describe that existing implementation.

| Concern | Implemented behavior | Approved target and owning guidance |
| --- | --- | --- |
| Page regions | Full-page body Grid; five independent width tokens; physical-right desktop aside and stacked narrow layout; nested content stays in flow | [layout](../content/layout-media.md#approved-v1-0-layout-target) |
| Content | Responsive cards for direct-main semantic article lists | T01.2/T01.3: [single content and collections](../content/layout-media.md#content-and-article-collections) |
| Header navigation | Inline social links and a primary disclosure on mobile | T01.4; [navigation](../content/layout-media.md#responsive-navigation) |
| Printing | Global chrome and navigation omitted; main and meaningful outer-aside content retained | T01.7: document-focused output with meaningful sidebar content after main; [print target](../content/print.md#approved-v1-0-print-target) |
| Accessibility | Existing focus, motion, color and native-control protections; qualification remains incomplete | T01.8: WCAG 2.2 AA qualification across both logical layers; [accessibility target](accessibility-qualification.md#approved-v10-accessibility-target) |
| Public tokens | 53 public `--declass-` tokens; T03 namespace migration plus approved T04.9a width API | Four width additions and intentional content-width meaning/default change; see task boundaries below |

## Approved v1.0 logical architecture

The framework has two logical layers:

1. **Semantic Foundation:** native HTML styling, typography, colors, spacing, forms,
   accessibility and printing.
2. **Layout & Presentation:** a limited, predictable set of configurable layouts and
   presentations for blogs and documentation, qualified for accessibility and print.

These are responsibilities, not two new CSS cascade layers, optional accessibility
modules or a decided file split. Target physical module boundaries and distribution
format remain undecided. The existing eight cascade layers and delivery options
remain the implemented contract; any future change needs separate human authorization.

Both logical layers follow HTML First and Class-less Only. No presentation-specific
classes, artificial wrappers or presentation attributes may be required to activate
layout. Styling is progressive and mobile first, with fully supported desktop layouts.
Light/dark modes, accent colors and scoped theming remain part of the framework;
existing theme values and inheritance boundaries remain unchanged by T01.
Accessibility by Default and first-class Print/PDF apply across both responsibilities.
The target is a document framework with bounded layout capabilities, not a
general-purpose application layout system.

A representative consumer site can supply both primary navigation variants
from the same data and use site-specific screen tokens with a sticky masthead.
The same markup conventions apply to blogs, documentation, About pages and
legal notices.

## Task boundaries

**T01 is documentation only.** Existing source, templates, tests, token names/defaults,
theme attributes/values, loading and layer order, compiler/dependency strategy and
release controls are unchanged. Current usage examples elsewhere remain examples
of the implemented stylesheet unless explicitly marked as target behavior.

**T03 implements the approved namespace migration:** each of the existing 49 public
tokens has changed from `--sf-<suffix>` to `--declass-<suffix>`, with behavior,
suffixes, defaults, consumers and alias/palette inheritance preserved. There are no
backward-compatibility aliases; consuming styles must migrate declarations and
references together with the stylesheet. See the [breaking-change guidance](pre-v1-token-history.md#breaking-namespace-migration).
T01 established the architecture without changing source; T03 changes only names.
At the T03 boundary, `--declass-content-width` retained its body/overlay meaning.
The separately approved T04.9a change below supersedes that sizing contract.

**T04.9a implements the approved foundation:** body Grid, four added width tokens,
the existing content-width token changed to a `75rem` common-region maximum,
independently centered regions, an optional stacked outer aside, an internal `70ch`
overlay cap and minimal print flow/sizing restoration. There is no position token,
two-column rule, new module or navigation redesign. Native Safari validation remains
pending; the [manual checklist](layout-qualification.md#manual-safari-foundation-qualification)
does not constitute runtime evidence.

**T04.9b** adds a centered desktop pair at a viewport breakpoint of `60rem`,
physical-right aside placement, and edge-to-edge header/footer boxes. The public
tokens and cascade layers stay the same. See [layout](../content/layout-media.md) for sizing
and manual Safari checks.

**T04.9c** adds screen-only cards to qualifying semantic article lists using the
existing structure layer and tokens. See [article collections](../content/layout-media.md#content-and-article-collections)
for selector boundaries and manual checks.

**T04.9d** adds [responsive navigation](../content/layout-media.md#responsive-navigation)
using two variants of primary navigation and one persistent social list.

**T04.9e** implements [document-first print](../content/print.md) with semantic navigation
filtering, retained article metadata and ordinary page flow. Native pagination
and assistive-technology qualification remain open. Any new public configuration requires the normal human API review. An unresolved feasibility
conflict must be reported with alternatives, not resolved by silently changing a
binding decision, adding markup hooks or requiring JavaScript.

**T04.9f** consolidates the consumer integration and qualifies the offline build.
Use the [integration matrix](integration-qualification.md) to record
native Safari, Firefox and Chromium results before release.

## T04 open questions and qualification

The approved direction is semantically consistent when elements retain their meaning
and layout follows the specified structural contexts. Implementation feasibility and
accessibility are not yet established. High severity denotes a risk to a binding
behavior, content access or accessibility; Medium denotes an unresolved configuration
or presentation decision that still needs qualification. These are design questions,
not newly observed browser defects or changes to release acceptance policy.

| Question or risk | Severity | Suggested T04 qualification |
| --- | --- | --- |
| How can article-card scope exclude unrelated `ul > li > article` lists? Identical semantic trees cannot reveal different author intentions. | High | Compare intended listings, nested/related article lists and ordinary lists. Propose the narrowest meaningful structural context. If intent remains indistinguishable, seek human review of scope or a more conservative presentation; do not invent classes, wrappers or ARIA-value hooks. |
| How can primary and social navigation be distinguished without presentation hooks? | High | Header order is inline primary, optional social, then mobile primary. Qualify optional logos, accessible names and unrelated header links. |
| Can preferred native disclosures provide visible desktop links and collapsed narrower states without contradictory visibility and expanded state? CSS media queries do not toggle the native `open` attribute. | High | Primary has separate inline and disclosure variants. Social stays inline. Confirm visibility, keyboard access and screen-reader announcements when resizing with focus inside either variant. Native open state persists across breakpoints. |
| How does the primary menu behave with many social links or long/localized names? | High | Exercise both states around the breakpoint, absent logos, touch, RTL, text spacing and real zoom. Check overflow, unobscured focus and access to every link without imposing a fixed social-link limit. Dismissal and focus management need explicit qualification. |
| How do main, sidebar and gap fit beside each other? | High | T04.9b allocates the remaining width at a viewport breakpoint. Check unusual widths and intrinsic content using the documented layout limits. |
| Can navigation-only and mixed sidebars print correctly without losing document metadata or sources? | High | Compare navigation-only, mixed and non-navigation asides, tag clouds, contents navigation and linked citations. Inspect empty remnants and page order. Check article headers/footers and pages whose only title/metadata is in global chrome. Use semantic navigation boundaries rather than link counts or label text. |
| What happens to essential content in closed disclosures and other native states during printing? | High | Inspect native print previews and saved PDFs for open/closed states and meaningful fallback content. Report any conflict with document-content preservation; do not promise that CSS can reveal every native hidden state. |
| Does desktop placement preserve meaningful reading and focus sequences in RTL? | High | T04.9b puts the aside on the physical right without a position token. Test sequential/reverse keyboard navigation, skip links and screen-reader landmark order, keeping main-before-aside DOM/stacked/print order. |
| What card columns, transition points, sizing defaults and module boundaries are maintainable across delivery forms? | Medium | Compare representative blog/documentation content, optional images, narrow/desktop regions and print. Propose token/API and packaging decisions separately; retain modular/readable/minified parity and existing loading contracts until an authorized change. |

Native disclosure state is defined by HTML's
[`details`/`summary` model](https://html.spec.whatwg.org/multipage/interactive-elements.html#the-details-element).
The ordering and overflow assessments follow WCAG's
[focus-order](https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html) and
[reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) guidance; these references
do not establish that a proposed layout passes. Follow the existing
[automated and manual protocols](accessibility-qualification.md) and retain unresolved
[browser limitations](../content/compatibility.md) and [human release gates](releasing.md).

## Loading and cascade

The public entry point [semantic.css](https://github.com/KaiKorla/declass-css/blob/main/src/semantic.css) declares and imports eight
modules into this normal cascade order, from lowest to highest precedence:

```css
@layer tokens, themes, base, typography, structure, content, forms, print;
```

| Module | Responsibility |
| --- | --- |
| [tokens.css](https://github.com/KaiKorla/declass-css/blob/main/src/tokens.css) | Public tokens; independent neutral, accent and status colors |
| [themes.css](https://github.com/KaiKorla/declass-css/blob/main/src/themes.css) | Document and scoped color mode/palette configuration |
| [base.css](https://github.com/KaiKorla/declass-css/blob/main/src/base.css) | Sizing, inherited defaults, media bounds, focus, hidden content, reduced motion |
| [typography.css](https://github.com/KaiKorla/declass-css/blob/main/src/typography.css) | Headings, text semantics, links and lists |
| [structure.css](https://github.com/KaiKorla/declass-css/blob/main/src/structure.css) | Stacked and desktop page Grid, region widths, responsive header navigation, article cards, figures and captions |
| [content.css](https://github.com/KaiKorla/declass-css/blob/main/src/content.css) | Code, quotations, tables, disclosures, measurements and overlays |
| [forms.css](https://github.com/KaiKorla/declass-css/blob/main/src/forms.css) | Native controls, labels, fieldsets and states |
| [print.css](https://github.com/KaiKorla/declass-css/blob/main/src/print.css) | Print colors, document flow and pagination hints |

The entry point owns imports and layer wrappers; modules do not import or layer
themselves. Most selectors use `:where()` for low specificity. Normal unlayered author
CSS overrides normal framework declarations without `!important`. Important layer
precedence is reversed: hidden-content and reduced-motion protections use important
rules. Print protects light color schemes and readable highlighted code.
Native CSS nesting is not required.

The optional [demo.css](https://github.com/KaiKorla/declass-css/blob/main/examples/demo.css) has a later `demo` layer for native theme
radio controls and a deliberate table overflow container. Omit it in consuming pages.
The framework does not infer layout or scrolling from ARIA roles or `tabindex`.

## Public configuration

The [token reference](../content/tokens.md) defines all 53 `--declass-` names/defaults, including the currently
unconsumed warning, info and space-12 tokens. Desktop grid calculations use private custom properties outside the public namespace. Theme attributes and alias inheritance are
documented in [themes and scoped theming](../content/themes.md).

Keep token names/defaults, theme values and supported loading/layer order compatible.
Changes require human authorization and a documented compatibility review. Individual
rule structure, demo/test hooks and platform-native control geometry are not public
configuration APIs.

## Standalone distribution

`npm run build` invokes pinned `lightningcss-cli@1.33.0` against
the native entry point. It resolves imports and emits readable `build/declass.css`
and minified `build/declass.min.css`. The intact nine-file `src/` tree remains a
directly usable alternative. Build outputs are ignored, regenerated from source and
never committed. Consumers can copy a standalone stylesheet without installing the
maintainer toolchain.

Packaging prepends a compact copyright, SPDX MIT and license-link comment to
each compiler output and copies `LICENSE` alongside the sheets. Redistribute
either sheet with the complete accompanying `LICENSE`. The
[licensing guide](licensing.md) defines notice delivery and asset rights.

The CLI target list is Chrome 123, Firefox 121 and Safari 17.5, recorded directly in
the package scripts. It controls compiler transformations; it does not establish
complete support or replace native interaction testing. Changing targets requires
review of output behavior and the documented browser requirements.

The compiler owns CSS parsing, bundling and minification. Do not maintain a second
custom bundler/parser or require generated declarations to preserve source formatting
byte for byte. Preserve named layer order, selectors, public token behavior, scoped
themes, important-rule precedence and print behavior through static and browser
checks of both outputs. The compiler may omit a redundant layer-order declaration
while preserving the effective order, so validate behavior as well as authored
source structure. Playwright freezes the imports/layers; the independent Shell/AWK
audit freezes the 53-token defaults and dependency contract. Modern browser requirements still apply;
the build does not establish support for older engines.

Builds must be reproducible from locked dependencies and source. `npm run build:check`
uses two fresh build directories, compares both stylesheets and `LICENSE` with
`cmp`, and writes the ignored `build/SHA256SUMS` manifest. CI compares the three
files and the manifest across Linux, macOS and Windows. Generated
sheets must not embed timestamps, machine paths or an independently maintained
release version.
Only human-authorized Git tags identify release versions; the private npm package
exists for development tooling.

Modular loading has eight imports/nine stylesheet resources; each standalone sheet
has zero imports/one resource. Import discovery, independent module caching,
whole-bundle invalidation, compression and network conditions affect performance.
Byte counts do not establish faster rendering or CSSOM memory use. Ordinary server
gzip/Brotli remains available without checked-in compressed sidecars or a separate
size-reporting tool. The local test server serves uncompressed files.

For developer commands see [build and testing guide](build-testing.md); for supported modern CSS
and native-browser limits see [browser compatibility](../content/compatibility.md).

## T12 Native Tooling First

The maintainer approved a target of zero `.mts` tooling files. Prefer GitHub
controls, GitHub Actions, Git, GitHub CLI, standard shell utilities and tools
that already own the underlying task. Measure simplification across scripts
and workflow YAML. Keep TypeScript for Playwright tests and test infrastructure
where it expresses necessary assertions and behavior.

T12.3a and its packaging correction cover local reproducibility, the compact MIT
notice and asset staging. T12.3b moves release preparation into
[`release.yml`](../../.github/workflows/release.yml). Git binds the event to
the annotated tag, main ancestry and reviewed control files. GitHub verifies
the signature and reports repository roles. The exact-source extended
aggregate authorizes the attempt-specific artifact. GitHub CLI creates a draft
with four named assets. Only a maintainer can authorize publication under the
[release runbook](releasing.md#prepare-and-authorize-a-release).

The write job uses hosted tools without a source checkout. It retains the project
checks for actor eligibility, remote tag identity, cross-platform manifest binding,
attachment readback and the documentation evidence contract. The read-only
published-release verifier still consumes the original job names, tag object,
manifest and attempt marker, including v1.0.0.

T12.3c removed the HTML scanner, historical CSS rebuild and release enumeration.
T12.3d replaces the delivery controller with native Actions jobs, Git, GitHub CLI,
the protected environment and exact-ID artifact download. Together they retire
the custom history, floor and broad live probes in the table below.

### T12.5 — Tooling checkpoint

At `72f5c121`, four typed tools occupied 566 lines and 31,508 bytes.
Three remain (526 lines, 29,792 bytes). Including hooks, shell, AWK,
workflow/action YAML and non-spec TypeScript, 23 files / 2,444 lines /
119,801 bytes became 22 / 2,404 / 118,085. Separately, 29 Playwright
specifications went from 4,851 lines / 284,918 bytes to 4,846 / 284,817.
Counts use tracked source, LF counts and raw bytes, excluding generated output.

The tracked offline WAV has a pinned digest and independent PCM checks.
Its generator had no build or runtime consumer. The zero-`.mts` target still applies.

- `tools/verify-release.mts` checks signed object identity, notification evidence
  and exact-attempt job and manifest binding. GitHub has no aggregate assertion
  for that evidence. The read-only GitHub CLI adapter lives with its only caller.
- `tools/release-policy.mts` checks canonical refs, ancestry, the precise attachment
  schema and independent manifest, including standalone CSS and tagged LICENSE.
- `docs/production.mts` isolates committed site inputs from checkout CSS,
  checks emitted bytes and requires every selected Chromium case to pass once.
  A normal successful Playwright exit can include skipped cases.

[GitHub immutability](https://docs.github.com/en/code-security/concepts/supply-chain-security/immutable-releases)
and [release verification](https://cli.github.com/manual/gh_release_verify)
bind the tag, commit and asset digests. The project still needs to connect
those identities to the signed tag, reviewed main and successful jobs from
[one attempt](https://docs.github.com/en/rest/actions/workflow-jobs#list-jobs-for-a-workflow-run-attempt).
A checksum utility alone accepts inventories outside the four-file contract.
Git archive and Zola own extraction and generation. Playwright reports actual
outcomes. The production gate compares all emitted assets with verified bytes,
checks the complete smoke count and protects the site through artifact handoff.

At T12.3d, against the T12.3c revision, the same scope falls from 25 files, 2,766 lines
and 137,222 bytes to 23 files, 2,413 lines and 118,410 bytes. The documentation
workflow and its typed runtime together shrink from 1,113 to 760 lines.
The extra eight workflow lines cover qualification paths, native authorization,
input freshness and bounded public checks. No shell helper is added.

The maintainer approved retiring independent source-to-CSS reproduction during
documentation builds. Reproducibility remains a release qualification gate.
The repository immutability setting protects future publications. Require
`immutable: true` on each release, including historical v1.0.0. Native digests
and the manifest prove byte identity. They cannot establish who approved those
bytes or reproduce them from source. Signed tag verification, main ancestry,
manual publication and the successful exact extended CI attempt provide the
source and authorization evidence. Editable notes alone cannot authorize assets.

| Approved target | Intentionally retired guarantee |
| --- | --- |
| Select GitHub's designated Latest stable release and verify its identity and artifacts. | Production selects the designated release even when another published stable tag has a higher numeric SemVer. The independent all-release ordering and inventory checks are retired. |
| Use native Zola checks, the existing browser tests and technical integrity controls. Remove `docs/check.mts`. Editorial and semantic conventions belong to maintainer and PR review. | Exhaustive custom checks of generated HTML for conventions, links and fragments are retired. Coverage comes from Zola, the maintained browser cases and review. |
| Remove `tools/docs-deployment.mts`. Use native GitHub workflow authorization, protected refs and environments, job dependencies and exact artifact-ID transfer with digest enforcement. | The additional project-owned replay of authorization and artifact-transfer evidence is retired where the native controls enforce the boundary. |
| Keep native deployment records for visibility. | Previous-deployment success, an increasing stable version or a matching prior release ID, configured deployment floors and previous-deployment reconciliation cease to be deployment prerequisites. |
| After upload, use bounded curl requests to check the public homepage and verify the SHA-256 of published `declass.min.css` against the validated artifact. Surface check failures in the current run. | The wider byte and MIME probe set, including the Azure-native origin, is retired. A failed post-deployment check does not block later attempts. |

Preserve signed release tags, exact-source extended validation, human release
publication, release integrity, least-privilege job permissions and automatic
delivery of validated main documentation with released CSS. Hosted acceptance requires the positive relay, native artifact handoff,
Azure publication and recovery cases below.

### T12.4 — CI profile boundaries

Use the [existing CI workflow](../../.github/workflows/ci.yml) and its stable
**Required automated validation** aggregate. PRs and main pushes require
Standard (six Linux jobs). A maintainer can dispatch Compatibility for all
three distribution hosts and both focused native platform projects (eight
jobs including the aggregate). Extended adds full Linux engine coverage
and all three visual jobs to that portability matrix (fourteen jobs).
Compatibility runs only on manual dispatch. There is no schedule or
path exemption. [Profile matrix and evidence](build-testing.md#ci-profiles-and-evidence).

The split delays routine detection of Windows and Darwin tooling, branded Edge
and macOS WebKit regressions until deliberate qualification. Linux WebKit cannot
qualify the Darwin port. Runner acquisition failures remain blocking wherever
the platform is selected. Production smoke uses verified published CSS and
stays independent of this profile selection.

Native job conditions select the matrices. The aggregate checks the exact
success/skip pattern and commit. Both cross-platform profiles require a valid
digest from the current comparison attempt. Only successful Extended emits
the existing three evidence outputs. Release preparation forces that profile,
rechecks the event commit and attempt URL and consumes the matching Ubuntu
distribution. Historical published-release verification is unchanged.

Compared with T12.3d, CI YAML and the existing POSIX aggregate together grow
from 417 to 448 lines. Shared browser steps keep the two functional matrices
on the same provisioning and reporting path. Standard drops five hosted jobs
per ordinary revision. Compatibility has seven validation jobs plus the
aggregate. Release preparation retains its two outer jobs. Recheck hosted
runner times on the same revision before claiming a measured speedup.

## T10 documentation deployment architecture

A01–A05 describe the Azure Static Web Apps implementation at T12.3d.
GitHub supplies source, release bytes and CI evidence. See the
[delivery runbook](releasing.md#documentation-delivery-and-redeployment).

### Current implementation and gaps

`ci.yml` builds the Zola site with checkout CSS and shares it with the functional
browser jobs. `release.yml` binds a signed tag to its exact commit, calls extended
CI and prepares a verified draft for human publication. These
responsibilities continue.

`docs.yml` accepts eligible main pushes, stable publication relays and fresh
manual recovery on main. The production build takes website inputs from protected
main and CSS and LICENSE from the verified GitHub Latest stable release. Zola
checks content links. Production compares emitted files with the release manifest
and runs browser smoke. The upload uses the validated artifact
after a final input freshness check.

### A01 — Select the stable release

Read [GitHub Latest](https://docs.github.com/en/rest/releases/releases#get-the-latest-release)
with `gh api` at build time and again for freshness. Require an immutable,
published, canonical stable tag. Resolve its exact ID, tag and full target SHA
against the release by tag. Missing, inconsistent or inaccessible evidence
stops delivery. There is no search for another version or local CSS fallback.

The [production command](build-testing.md#production-documentation-validation)
uses GitHub CLI from a trusted checkout. See `test/static/release.spec.ts`
for offline evidence and failure cases.

### A02 — Admit and validate deployment requests

| Trigger | Expected behavior |
| --- | --- |
| Push to protected `main` changing rendered site inputs | Automatically build, validate and deploy after cutover. Include `docs/content/**`, `docs/templates/**`, tracked site assets under `docs/static/**` and `docs/zola.toml`. A mixed push qualifies if it changes any of these inputs. |
| Build and delivery controls alone | Pinned Zola, delivery workflow, verifier, packaging inputs and relevant smoke harness changes qualify a production build. They do not upload to Azure. |
| Unrelated framework CSS, tests, root guides or generated assets alone | No production delivery. Native path filters exclude generated release inputs. |
| New tag, draft, prerelease publication, PR, non-main push, release edit or deletion | No production deployment. The existing tag and release acceptance process continues. |
| Stable release published by a human maintainer | Automatically reconcile current main and current stable releases, then build, validate and deploy after cutover. Validate the notification's own ID, tag ref and commit separately from selection. An older publication can only reconcile to the current Latest designation. |
| Manual recovery | A human admin or maintainer starts a fresh `workflow_dispatch` from `main`. Resolve the current inputs using the same gates. No tag, commit, site artifact or downgrade override. A content recovery uses a reviewed revert on main. |

Use native branch and path filters and check the exact before/after Git diff
before accepting a push. An unavailable or untrusted range blocks deployment.
GitHub bounds the path-filter diff and can run unconditionally when generation
times out or a push exceeds 1,000 commits. If the filter misses an eligible
change, fresh manual recovery reconciles current state. Production validation
is mandatory and dedicated to the static website artifact. It is independent of CI
completion for the documentation SHA. The selected CSS release still needs
its own complete extended-CI provenance. Preserve all branch protection and
release acceptance gates.
See [path filter behavior](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax#git-diff-comparisons).

### A03 — Verify the release and build the production site

1. After acquiring the production lock, resolve the protected main tip to a
   full SHA. Use it for documentation, templates, site-specific assets and
   trusted controls. Record the SHA and freeze the selected release ID/tag.
   Never check out a PR ref or take a source SHA from dispatch inputs.
2. Reuse the read-only release policy and verifier. Check separately that
   automatic publication came from an authorized human and recovery from an
   authorized human on main. Resolve the selected full tag ref and direct
   commit, require main ancestry and confirm the signed annotated tag and
   GitHub verification. Verify the immutable published release, exact
   ID/tag/commit/flags and publication time.
3. Verify the unique notes marker against the exact successful native tag
   workflow run and attempt, tag object, commit, release ID, required extended
   aggregate and native jobs, and draft job's manifest SHA-256. Download the
   four exact attachments by ID. Verify sizes, all four GitHub SHA-256 digests,
   manifest digest, checksums and exact tagged LICENSE. The manifest binds both
   stylesheets byte for byte, including the header used by that tag. Release notes and event data are
   claims until corroborated.
4. Export the exact documentation content, templates, site assets and configuration
   from the trusted main commit. Stage only the verified downloaded stylesheets
   and LICENSE in the framework asset directory. Use the configured production
   base URL at the root or a subpath and run the
   [production documentation checks](build-testing.md#production-documentation-validation).
   Development and framework CI continue to build with checkout CSS.
5. Validate the output inventory and bytes, check that smoke leaves the site
   unchanged, and upload only the static tree. Pass its native artifact ID through
   the build dependency. Download by ID with fatal digest mismatch. Only the
   environment job receives the Azure secret, exclusively in the pinned upload step.

### A04 — Serialize, revalidate and cut over

**Event revisions.** A release event uses the tag revision. A read-only native
job checks the stable name and human maintainer role. A successful job name
binds the tag, release ID and event SHA. A separate checkout-free relay holds
only Actions write permission and dispatches `docs.yml` at main with its run ID.
Neither job builds a site or accesses the production environment.

The main workflow admits fresh main pushes and dispatches. Native manual
dispatch admits writers, so require a human admin or maintainer for recovery.
A supplied run ID instead requires the Actions bot and native same-repository
first-attempt release evidence, matching workflow, authorized publication actors
and successful notification identity. The build verifies the publication against
the selected Latest once when they coincide. A delayed notice for a different
tag must also pass its own release checks. Its bytes never supply the site.
Historical tags without a relay need a fresh main dispatch.
See [event revisions](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#release)
and [manual dispatch access](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow).

**Queue.** All eligible main production runs share one workflow-level, repository
deployment concurrency group, including verification, validation and publication.
Keep `cancel-in-progress: false`. Use `queue: max` to avoid newer pending requests
displacing valid work. In the [hosted overlap test](releasing.md#hosted-qualification-evidence),
two pending requests waited while the active build completed. GitHub's default
retains only one pending run and replaces it on arrival. The extended queue is bounded
and orders by entry into the group, independent of event chronology. No build
or release selection before the lock can authorize deployment. A delayed or
older notification recomputes current inputs. Queue overflow or a lost handoff
requires a fresh authorized dispatch. See
[GitHub Actions concurrency](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency).

**Freshness.** Only a first attempt using the current main workflow and
protected main checkout can build. Before upload re-read protected main. If
it moved, require a forward comparison with fewer than 300 files and no changed
or renamed documentation or validation controls. Reject a truncated comparison.
Re-read GitHub Latest and require the same immutable stable ID, unchanged notes
and verified CSS digest. Immutability binds published bytes and tag. Notes
remain editable. The final comparison avoids a second full download and CI
audit. Selection and upload are separate operations, so later changes can race
the check. Use a fresh dispatch for recovery.

No prior deployment result or version floor authorizes or vetoes the next
request. GitHub can designate a lower verified stable release. Native records
remain useful to operators. Only the public homepage and minified CSS are
checked automatically after upload. Failures are visible on that attempt.

### A05 — Host on Azure Static Web Apps

- Use Azure Static Web Apps (`Microsoft.Web/staticSites`) and prefer the Free plan
  initially. Preserve the three GitHub Actions workflows and use the existing
  `docs.yml` for deployment. The hosting design excludes Azure
  Functions, Storage Accounts and Azure Front Door.
- Deploy only the prebuilt and validated Zola `site/` tree from the exact
  production artifact. Set `skip_app_build: true`, point `app_location` to that
  tree, and leave `output_location` empty. Supply no API source. Keep release evidence in GitHub and exclude control files from the site.
  [Prebuilt deployment configuration](https://learn.microsoft.com/en-us/azure/static-web-apps/build-configuration#skip-building-front-end-app)
- Keep the GitHub production environment restricted to protected `main`.
  Use automated deployment without environment reviewers. T10.6 is a one-time
  migration authorization. In T10.4, evaluate the strongest supported Static Web Apps deployment
  authentication for that environment and plan. Prefer short-lived credentials
  and narrowly scoped permissions. Qualify the selected mechanism before enabling
  production and keep credential access in the deployment job. T10.4 uses the
  app-scoped deployment token supported for deployment source Other. The
  maintainer trusts the official SHA-pinned Microsoft action and accepts the
  mutable client image. The signed cutover established the first success
  record. Azure publication requires the exact validated artifact and the
  environment token. See the [deployment client trust decision](releasing.md#accepted-deployment-client-trust).
- Verify HTTP 200 on the public homepage and the published minified CSS digest.
  Verify routing, stale paths, cache behavior and additional origins separately
  during hosted qualification or incident investigation.
- Keep the production base URL configurable. The maintainer confirmed
  `https://declass.korla.cloud/` as canonical. The native endpoint is recorded in the
  [qualification evidence](releasing.md#hosted-qualification-evidence).
  Qualify production routing before cutover. The SWA upload gate requires an
  HTTPS root URL.

### Acceptance cases

| Area | Positive evidence | Negative evidence |
| --- | --- | --- |
| Selection | GitHub Latest selects a stable publication even if another tag sorts higher. | Missing, draft, mutable, prerelease or invalid Latest blocks delivery without fallback. |
| Triggers and actor | Docs-only and mixed pushes on main request deployment without awaiting framework CI. Authorized stable publication and fresh main recovery reconcile to the same current inputs. | CSS/test/CI-only, PR and non-main pushes, drafts and prereleases cannot deploy. Reject untrusted actor, forged or stale relay evidence, manual overrides and a missed/ambiguous diff as a basis for publication. |
| Release integrity | Known-good release binds verified bytes to exact tag, commit, release ID, run/attempt and manifest. All four GitHub digests match the downloaded bytes. | Bad signature, moved or lightweight tag, wrong ancestry/ID/commit, mutable release, invalid or missing native evidence, wrong manifest, missing/extra/tampered asset, tagged LICENSE mismatch or missing digest blocks deployment. |
| Site validation | Zola builds at the configured root or subpath with valid internal links, exact released assets and strict prebuilt browser smoke. Unreleased checkout CSS can differ without leaking into output. | Zola link error or failed browser navigation, wrong or extra framework asset, smoke failure/skip, stale output or interrupted validation produces no deployable artifact. |
| Concurrency and recovery | Delayed work resolves current inputs. A failed public probe permits a fresh authorized dispatch. | Changed inputs, truncated comparison, wrong artifact, rerun or untrusted ref prevents upload. |
| Hosting and permissions | Azure serves the validated static tree from the main-only environment. | Missing site, digest mismatch or environment denial blocks upload. A failed public check fails the job. Inspect ambiguous uploads independently. |

Qualify selection, path classification and trust failures with deterministic
local fixtures. Review hosted evidence for event revision, relay identity,
queue and environment behavior, stale-input protection and native artifact
binding. Production exercise and cutover require separate human authorization.
