# Build, testing and documentation

Consumers use native HTML/CSS without Node.js, JavaScript or a build step. The
development toolchain uses Lightning CSS CLI and Playwright Test with strict
TypeScript. Install locked dependencies with a supported Node.js version (`>=24 <27`);
CI currently selects `24.15.0`. Exact versions live in
[package.json](https://github.com/KaiKorla/declass-css/blob/main/package.json) and [package-lock.json](https://github.com/KaiKorla/declass-css/blob/main/package-lock.json).

## Start with browser-free checks

From the repository root:

```sh
PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm ci
npm run build:check
npm run typecheck
npm run test:list
npm run test:static
sh test/check-css.sh
```

`test:list` discovers tests without executing them. `test:static` needs no browser
or listening socket; DOM integrity checks run in browser projects. Type checking
is separate because Playwright's TypeScript transpilation does not establish it.

`npm run build` uses locked `lightningcss-cli@1.33.0` to create readable
`build/declass.css` and minified `build/declass.min.css`. Generated files are ignored;
do not stage them or maintain a checked-in distribution. Rebuild before serving or
testing standalone output. Never substitute an artifact from a different revision.
Packaging adds the compact MIT header after compilation and copies the full
root `LICENSE` unchanged to `build/LICENSE`. Include that file when redistributing
either sheet. Static tests compare each packaged sheet with the exact header
followed by the corresponding raw compiler bytes.

Build and documentation staging use `sh` and ordinary Unix file utilities.
The independent integrity gate also uses AWK. On Windows, run the npm commands
from Git Bash so its shell and utilities are on PATH. Select its native shell
for Node subprocesses when needed:

```sh
export DECLASS_SH="$(cygpath -m /usr/bin/sh.exe)"
```

The integrity script accepts `--root PATH` for disposable fixtures; quote paths
containing spaces. Preserve source LF bytes and native symlinks on Windows.

## Documentation website

The native Zola project lives entirely under `docs/`: Markdown in `docs/content/`,
Tera templates in `docs/templates/`, static inputs in `docs/static/` and configuration
in `docs/zola.toml`. Keep repository engineering guides in `docs/engineering/`,
outside Zola publication inputs. For local reproduction, install the version
in the [shared Zola installer](../../.github/actions/setup-zola/install.sh)
for your platform alongside the existing Node/npm development tools.
No third-party theme, Sass or frontend JavaScript framework is required.

CI and production documentation use the same installer. It downloads the
official version-specific Linux x86-64 archive over HTTPS, verifies its
SHA-256 before extraction, and checks the executable's exact version before
adding it to PATH. A failed download or mismatch stops the job. For local
builds, obtain the matching platform archive, verify its published integrity
metadata, and confirm `zola --version`. Local scripts use `zola` on PATH.

### Controlled Zola upgrades

1. Review the proposed stable release's changelog, license, and impact on the
   Zola configuration, templates, and generated HTML.
2. Obtain the Linux x86-64 GNU archive digest from the official release asset
   metadata. Download the archive directly and independently compute its
   SHA-256. Record the source and matching digest in the proposed change.
3. Update the version and digest together in the shared installer. Run the
   deterministic checks below, compare root and subpath output, and require
   exact-revision hosted documentation smoke before accepting the upgrade.
   Record the successful run with the change.

The initial pin matches [the successful production documentation job](https://github.com/KaiKorla/declass-css/actions/runs/50114927197/job/154521429243).
Its logged version and digest match the official release asset metadata and
the independently hashed archive.

From the repository root:

```sh
npm run docs:prepare
npm run docs:serve
npm run docs:check
npm run docs:build
```

`docs:prepare` runs the framework build and copies its readable/minified sheets into
ignored `docs/static/assets/`, together with the exact `LICENSE` linked from the site
footer; copying assets manually is unnecessary. `docs:serve`
prepares those assets and runs `zola --root docs serve`; open the URL Zola prints.
After framework CSS changes, rerun preparation so the documentation receives the
current revision's stylesheets. Never copy an older release artifact into this tree.

`docs:build` prepares assets and runs `zola --root docs build`, producing ignored
`docs/public/`. `docs:check` builds, runs Zola's internal-link check with external
requests disabled and checks emitted local links/assets. External destinations
remain unverified by that command. The small documentation smoke suite exercises
the generated site through the existing Playwright browser projects; it complements
the framework's broader regression suites.

Write documentation links as `@/path/to/page.md` so Zola resolves them under the
configured base URL. Link repository source on GitHub or use plain filenames;
`../src/` links in rendered pages would point into the website rather than the source
checkout. Keep examples semantic, classless and scriptless, with descriptive links
and a logical heading hierarchy. Templates supply each page's heading; body content
starts at the next heading level. Keep any genuine documentation-layout CSS separate
from framework source and explain its purpose.

The shared documentation templates use the framework's wrapping primary
navigation and body Grid. An exact route uses `aria-current="page"` and a
child route marks its primary section with `aria-current="location"`. The
shared template assigns the existing flat guide and reference routes to their
sections. On pages with multiple content sections, the table of contents sits
in the framework's outer aside from `60rem`. Below that width a link near
the title jumps to the same contents after the article. The print stylesheet
hides the aside and the site stylesheet hides the jump link in print.

`docs/static/site.css` aligns the page regions, compacts site chrome and
the explorer, and wraps long code listings at narrow widths. Token documentation
uses native definition lists. Published standalone examples load the framework
stylesheet and a dedicated `example-navigation.css`. The publication template
inserts the utility bar before the example's own header. The stylesheet
scopes all rules to that bar, including its print exclusion. The production
stylesheet allowlist and CI artifact inventory include its exact path.
The Examples overview reads the original sources for its copyable listings.
Both publication templates use `document-title.html` to format titles from
page metadata. Published standalone examples retain their original visible
headings and use the example metadata for the browser title.

`docs/static/favicon.svg` is the canonical Semantic Fusion logo. Zola copies
it to the existing favicon route for both the browser icon and the masthead.
The repository README references the same file.

Playwright builds the site before starting its fixture server. CI instead downloads
the documentation artifact built from the same workflow revision and sets
`DECLASS_DOCS_PREBUILT=1`; local runs normally leave that variable unset. Run the small
site suite with `npm run test:docs -- --project=chromium` (or `firefox`/`webkit`).

The default build uses an example URL under `/declass-css/` to exercise subpath
hosting. To preview a root URL after asset preparation:

```sh
zola --root docs build --base-url https://docs.example.org/
```

This changes generated URLs without publishing anything.

## Production documentation validation

The production build assembles a host-independent static site for the
[Azure Static Web Apps deployment](releasing.md#documentation-delivery-and-redeployment).
Local development and framework CI continue to use checkout CSS.

From a trusted checkout at the exact reviewed main commit, install locked
dependencies and provision managed Chromium and Zola. Fetch complete main
and tag history before running. For hosted builds use the existing
digest-verified Zola setup. Provide the repository and a GitHub token with
read access to release and Actions evidence through the job environment.

```sh
DOCS_COMMIT="$(git rev-parse HEAD)" DOCS_BASE_URL=https://docs.example.org/ npm run docs:build:production
```

Use the canonical absolute HTTP(S) base URL. A subpath such as
`https://docs.example.org/manual/` mounts the emitted site under that path.
The build normalizes a missing trailing slash. `DOCS_ARTIFACT_DIR` can select
a fresh output directory and defaults to `build/docs-production`.

The command checks main ancestry, verifies the highest released stable CSS
through GitHub, and independently runs the reproducible distribution build
in an isolated exact-tag checkout. It exports only committed documentation
inputs and supplies only the verified release assets. Zola checks internal
links with external requests disabled. The emitted-site check covers canonical
URLs, local links, anchors, semantic structure and the exact framework asset
inventory and checksums. The existing Chromium docs smoke tests serve the
actual prebuilt output without rebuilding CSS or documentation. All selected
cases must pass without skips or expected failures. Site integrity is checked
again after smoke validation.

The completed artifact contains `site/` (the deployable files),
`provenance.json` (input identities, Zola version, site SHA-256 and smoke
result), and the release `SHA256SUMS`. Keep both evidence files with the
artifact. The build performs no upload. A failed build never promotes the
temporary output to the requested artifact path. Inspect the reported error
and run again with a fresh destination.

## Browser commands

Use compatible Playwright-managed browsers in a provisioned runner or task-local
runtime cache. CI provisions the matching managed revisions for its selected engines.
Local work can reuse an existing compatible cache or explicitly provision matching
managed runtimes without installing system browser applications. Finding Safari,
Firefox or Electron locally does not establish compatibility with configured projects.
A missing required browser is a failed prerequisite, never a passing check.
If compatible managed browsers already live in another cache, set
`PLAYWRIGHT_BROWSERS_PATH` to that cache directory; do not add machine-specific paths
to repository configuration.

```sh
npm run test:functional -- --project=chromium
npm run test:visual -- --project=chromium
npm run test:extended -- --project=chromium
npx playwright test test/browser/forms.spec.ts --project=chromium
npm run test:platform -- --project=edge
npm run test:platform -- --project=webkit-macos
npm run report
```

`chromium`, `firefox` and `webkit` are comprehensive engine projects. `edge` uses
branded Microsoft Edge; `webkit-macos` selects focused macOS platform cases.
Bare `npm test` selects every configured project, including unavailable platform
combinations. Select projects explicitly for local work.

`test:functional` excludes `@visual` approved-reference tests but retains strict
same-run modular/readable/minified parity. `test:visual` selects approved-reference
comparisons. `test:extended` runs both scopes. Discovery counts describe test cases,
not executions or individual assertions.

Playwright builds the standalone sheets, starts the fixture server on
`http://127.0.0.1:4173` and exercises
real HTTP stylesheet loading. For manual review, use `npm run serve:test` and open
`http://127.0.0.1:4173/examples/demo.html`. Stop that server before automated browser
runs, which deliberately start their own instance.

## Coverage and ownership

| Location | Responsibility |
| --- | --- |
| [playwright.config.ts](https://github.com/KaiKorla/declass-css/blob/main/playwright.config.ts), [tsconfig.json](https://github.com/KaiKorla/declass-css/blob/main/tsconfig.json) | Discovery, projects, deterministic rendering, server/reports and independent strict type checking |
| [test/static/](https://github.com/KaiKorla/declass-css/tree/main/test/static/) | Frozen imports/layers and 53 public-token defaults; dependency mutations; build outputs, determinism and generated-artifact policy |
| [test/browser/](https://github.com/KaiKorla/declass-css/tree/main/test/browser/) | DOM integrity; themes and scoped inheritance; typography, layout, navigation, forms, media, international content, keyboard/accessibility, print and distribution/visual comparisons |
| [test/helpers/](https://github.com/KaiKorla/declass-css/tree/main/test/helpers/), [test/server.ts](https://github.com/KaiKorla/declass-css/blob/main/test/server.ts) | Small native-shell/color/report helpers and HTTP fixture serving using Node built-ins |
| [test/layout.html](https://github.com/KaiKorla/declass-css/blob/main/test/layout.html), [test/international.html](https://github.com/KaiKorla/declass-css/blob/main/test/international.html), [examples/](https://github.com/KaiKorla/declass-css/tree/main/examples/) | Semantic fixtures with no linked test scripts |
| [ci.yml](https://github.com/KaiKorla/declass-css/blob/main/.github/workflows/ci.yml) | OS/browser matrices, profiles, artifact preservation and mandatory aggregate results |

Assert semantic relationships, state, containment and token effects rather than
identical native-control geometry across engines. Keep mutation tests and parity
positive controls: equality between delivery paths alone does not prove correctness.
Theme tests cover local boundaries, nested overrides and resolved contrast surfaces;
root-font/text-spacing stress and narrow viewports do not establish actual page zoom.

Legacy Python/Selenium, injected JavaScript, Swift adapters and redundant launchers
were replaced by Playwright/TypeScript. Their implementations and dated migration
evidence remain in Git history. The migration did not replace native page zoom,
PDF text/geometry checks, native browser UI or assistive-technology sessions; these
remain [manual release gates](releasing.md). Current failures and accepted browser
limitations are in [browser compatibility](../content/compatibility.md).

## Build and source integrity

[test/check-css.sh](https://github.com/KaiKorla/declass-css/blob/main/test/check-css.sh) and its AWK implementation retain the
independent frozen-token/default/dependency audit, using
[public-tokens.tsv](https://github.com/KaiKorla/declass-css/blob/main/test/public-tokens.tsv). Playwright separately checks the
source entry and ordered module imports.
Lightning CSS owns parsing, bundling and minification; there is no parallel custom
distribution parser. See [the architecture](architecture.md#standalone-distribution).

`npm run build:check` runs the same build and packaging commands in two clean
temporary directories. It checks for nonempty standalone CSS and prepends
the compact header. It uses `cmp` for both sheets and the copied
`LICENSE`, then emits `build/SHA256SUMS` with `sha256sum` or `shasum -a 256`.
The manifest uses fixed filenames and order across platforms. The tested
distribution is promoted to `build/` after the comparison succeeds.

Require deterministic output for the same locked compiler/source inputs. A compiled
sheet may serialize CSS differently; compare computed tokens, themes, geometry,
focus, layers and print behavior to modular loading rather than demand that source
formatting survive compilation. Keep source/bundle screenshot checks and their
positive controls. New resources/loading syntax require human bundling review.
During build migration, `DECLASS_LEGACY_CSS` may point to a retained, immutable
former bundle outside the repository; parity tests then compare that fourth variant
as well. Do not commit the historical generated artifact.
That reference must implement the same public API and layout contract: pre-T04.9a
bundles intentionally differ from the 53-token body Grid and are not parity baselines
for this change. Preserve retained artifacts and historical evidence unchanged.

Record raw or compressed byte measurements with the exact revision and tool version
when needed. Use `wc -c` for raw byte counts and the build manifest for
integrity verification.

## CI profiles and evidence

The three principal workflows are `ci.yml`, `release.yml` and `docs.yml` under
`.github/workflows/`. **Continuous integration** handles pull requests, pushes to
`main`, manual dispatch and reusable invocation. Pull requests and `main` use the
full `functional` profile. A newer run cancels superseded validation on the same
ref. Manual and reusable runs have separate concurrency groups.

| Scope | Required work |
| --- | --- |
| Static jobs on `ubuntu-24.04`, `windows-2025` and `macos-26` | Type checking, Playwright static/source-integrity checks, two deterministic CSS outputs and checksum/size metadata |
| Cross-platform distribution | Byte equality of both CSS files and metadata from all three OSes, plus checksum verification |
| Documentation | Digest-verified pinned Zola build, local links/assets and same-revision CSS; share that artifact with browser jobs |
| Linux browser engines | Full functional Chromium, Firefox and WebKit coverage by default, including source/readable/minified parity and documentation smoke cases |
| Windows/macOS platform cases | Branded Edge on `windows-2025` and managed WebKit on `macos-26`, selecting focused `@platform` regressions |
| Extended visual gate | Independent strict approved-reference comparisons for all three Linux engines |

Static build, documentation build and browser jobs have a 60-minute execution
limit. Browser installation has a 20-minute step limit. Edge uses one worker.
Artifact aggregation and validation jobs have 15 minutes. Release draft
preparation and Azure deployment have 30 minutes. GitHub-hosted runner queue
delays occur before these execution limits apply. Runner acquisition failures
and installation or job timeouts block validation. Tests retain the 30-second
timeout and zero retries.

A manual run selects `functional` or `extended`. The reusable release call
requires the event's exact commit and always runs extended validation. Each
source checkout verifies its full SHA against the event before running checks.
External Actions use reviewed commit pins. CI has read-only contents access
and checkout credentials are never persisted.

**Required automated validation** requires every selected matrix. A failed,
cancelled, missing or skipped mandatory job blocks the aggregate. Functional
runs report approved comparisons as **NOT EVALUATED**. Extended validation
also requires successful approved-reference comparisons for all three managed Linux engines.
The aggregate emits the validated commit, attempt URL and manifest digest
only on success. The [release workflow](releasing.md) uses that
evidence and the verified distribution to prepare a draft. Human publication
of a stable release triggers documentation reconciliation.

The static publication fixtures execute the workflow's Git, Bash and file
checks in disposable repositories with an offline GitHub CLI stand-in.
The fixture hashes binary input and converts the ` *` mode marker to Ubuntu's
two spaces before the workflow compares the manifest byte for byte. Unexpected
exit codes include stdout and the Bash trace on stderr. The fixtures
cover event and ref binding, changed controls, authorization failures, stale
attempts and distribution substitution. Review changes to the native filters
and runner tools on Ubuntu. A new qualifying tag needs hosted evidence for
the signed push, complete extended matrix, verified draft, all four downloaded
attachments and the [manual gates](releasing.md#manual-publication-gates).
A main push cannot exercise the tag-only draft path.

CI uploads Playwright reports, traces, failure screenshots, diffs and Chromium
PDFs only in private repositories. Public CI retains the result summary and
uploads only the checked distribution files and Zola output needed by other
jobs. The Zola upload uses an explicit allowlist. Keep detailed local evidence
under ignored `test-results/` and `playwright-report/`. Record the revision,
commands, runner and browser versions, selected scope and actual outcomes.
Runner images can change. Use native Safari for the separate manual checks.

The CI summary separates actual passes, narrowly qualified expected browser failures,
unexpected failures/passes, skips, flakes and infrastructure errors. Expected failures
are still failed capabilities; skipped/unsupported cases remain unverified. Case
counts are not assertion totals. Missing reports/browsers and unclassified outcomes
block validation. Investigate an unexpected failure before assigning a framework or
infrastructure cause. Never infer a hosted pass from workflow syntax or a local pass.
Consult the [release checklist](releasing.md) for evidence still required.

## Visual review

Normal runs use `updateSnapshots: 'none'`. Missing references and dimension changes fail.
The [approved screenshot comparison](visual-baselines.md#approved-screenshot-comparison)
uses native Playwright matching, with a scoped [Firefox audio track exception](visual-baselines.md#managed-firefox-audio-track-exception).
Baselines live under `test/baselines/`, separated by test
file, project and OS. The [approval record](visual-reference-approval.md)
documents the 60 approved references and their exact checksums.

A manual **Continuous integration** `extended` dispatch in a private repository
with `baseline_candidates: true` captures candidates into ignored
`test/visual-candidates/`, with separate reports and exact-source/environment metadata.
The existing comparison runs first and retains its result and diagnostics. Capture
never approves references or erases a comparison failure. Follow the
[visual baseline qualification procedure](visual-baselines.md) for the
60-image inventory, deterministic settings, artifact review and intentional updates.
The [release checklist](releasing.md) retains human acceptance and
native/manual validation gates.
