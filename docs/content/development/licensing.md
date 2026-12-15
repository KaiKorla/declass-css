+++
title = "Licensing and asset provenance"
description = "MIT notice delivery, synthetic fixture provenance and remaining review boundaries."
template = "page.html"
weight = 45
+++

The four example media fixtures are synthetic project assets. The inventory
records their creation and the remaining rights reviews for retained contributions.

## License delivery

The canonical root `LICENSE` contains the maintainer-authorized MIT License with
the exact attribution `Copyright (c) 2026 Kai Korla <kai@korla.cloud>`. It is the
only license-text source; no version-specific license or additional holder is added.
Private development-package metadata declares `MIT`, without defining a release
version. Git tags remain the release authority.

MIT requires retention of its copyright and permission notices in redistributed
copies or substantial portions. Each standalone stylesheet therefore carries the
entire unchanged license, including the warranty disclaimer, rather than relying
on the downloader also obtaining a separate file. See the
[MIT terms](https://opensource.org/license/mit).

`npm run build` retains the two pinned Lightning CSS invocations, then runs
`tools/license-css.mts` to prepend a `/*! … */` comment from `LICENSE` and copy the
exact license bytes to `build/LICENSE`. This helper only packages notices; it does
not parse, bundle or transform CSS. The compiled stylesheet bytes following the
banner are unchanged. The full banner is added after minification, so notice
delivery does not depend on a compiler preservation assumption. A real CLI test
also verifies that pinned Lightning CSS 1.33.0 drops an ordinary license comment
and preserves this important-comment form through readable and minified output.
Further downstream processing must retain the notice.

| Release attachment | Contents |
| --- | --- |
| `declass.css` | Full MIT comment, then readable bundled framework CSS; no imports or runtime. |
| `declass.min.css` | The identical full MIT comment, then minified bundled framework CSS; usable independently. |
| `LICENSE` | Exact canonical MIT text and authorized attribution. |
| `SHA256SUMS` | SHA-256 records for both CSS files and `LICENSE`. |

The internal distribution artifact also includes `sizes.json`. Two-build
reproducibility covers all three deliverables. CI compares their bytes across the
three supported runner OSes. Draft creation and published-release
verification check license delivery and checksums; missing or altered notices fail.
Human approval of either CSS file's bytes also binds its complete embedded license.
Existing tag, approval and extended-validation controls remain required.
Publication requires the tagged candidate's license to match the trusted control
checkout's authorized `LICENSE`. A future intentional license-text change must
resolve that equality before publishing an older tag; the pipeline refuses a
mismatch. Published-release verification separately reads the immutable tag's
license, so redeployment does not substitute newer working-tree terms.

Documentation preparation copies both licensed sheets and `LICENSE` into ignored
`docs/static/assets/`; the built site exposes the license through its footer.
The documentation check verifies those bytes against the current build and root
license. Redistribute the modular nine-file `src/` tree with `LICENSE`; individual
source modules do not carry standalone distribution banners. Generated CSS/site
files remain untracked.

## Asset inventory and rights decisions

The source review found no identifiable third-party licensing conflicts.
Confirm retained contribution and fixture rights before publication.

This inventory covers tracked examples, documentation/static inputs and distributable
test fixtures. No external photo, web font, icon pack or third-party documentation
theme was identified. Ordinary external links cite sources and are not copied assets.
The synthetic replacements were created directly for this project on
10 November 2026 with material AI assistance. The SVGs use newly chosen
coordinates and compositions. The audio uses calculated integer samples, and
the HTML prose and sample quotations were newly written. No old artwork, sampled recording, external text, logo, stock
media or model of an existing work was used as replacement material. The fresh source
and reproducible synthesis provide creation evidence; they do not establish rights
to the retired files or constitute human contribution acceptance.

| Asset path | Functional purpose | Source/creation method and evidence | Redistribution status / human confirmation |
| --- | --- | --- | --- |
| `examples/media/landscape.svg` | Intrinsic sizing, inline/list images, poster and international fixture; 960×480, 2:1. | New circle, triangle and bars, authored directly as SVG primitives with title/description. No fonts, external references or copied grid artwork. | New project fixture for distribution with root MIT terms; human review of the submitted source remains required. |
| `examples/media/portrait.svg` | Responsive picture selection and scoped media; 480×640, 3:4. | New diamond, ring and squares, authored directly as SVG primitives with title/description. | New project fixture under the same MIT delivery; human contribution review remains required. |
| `examples/media/tone.wav` | Native audio metadata/controls; mono 16-bit PCM, 8 kHz, 0.25 seconds. | `tools/synthesize-tone.mts` creates a quiet 200 Hz triangle wave with 10 ms fades using Node's standard library and integer arithmetic; no audio input. Static tests reproduce the exact bytes and independently check RIFF metadata/samples. | New synthetic signal distributed with root MIT terms; no external recording or attribution identified. Human source review remains required. |
| `examples/media/document.html` | Same-origin styled iframe and trusted keyboard entry. | New three-paragraph prose. Original structural test contract retained: local stylesheet and one link to the demo, named `Open the full example`. This short functional label is preserved for the strict regression. | New fixture under root MIT terms; no external prose used. Human contribution review remains required. |
| Sample remarks in `examples/demo.html#intl-mixed` and `test/international.html#intl-quote` | Language changes and native RTL quotation styling. | New fictional reviewer remarks about the geometric fixture replace unattributed sayings. IDs, language/direction metadata and quote elements are retained. | New project fixture wording; no external quote/source or attribution claimed. |
| Inline SVG in `examples/print.html`; `docs/static/favicon.svg`; SVG/canvas probes in `test/browser/media.spec.ts` | Print boundaries, site identity and intrinsic media tests. | Source-defined rectangles/lines/labels, a system-rendered letter, blank canvas and viewport probes. Inspection found no imported art or embedded font. | Retained as ordinary project source under intended MIT coverage. Independent historical creator evidence is unavailable; maintainer contribution-rights confirmation remains open. No separate upstream terms identified. |
| Remaining multilingual prose/labels in `examples/demo.html` and `test/international.html`; documentation templates, `site.css`, other semantic/diagnostic fixtures | Language, direction, reflow, controls and documentation. | Source-defined, context-specific test prose and code; no identifiable copied external work found. No external theme or bundled fonts identified. | Retained subject to maintainer contribution-rights confirmation. A bounded inspection cannot prove originality; no verified public-domain or third-party permission claim is made. |
| Responsive-navigation icons and page/card fixtures in `test/` | Inline SVG controls, fixture artwork and sample prose for the layout tests. | The fixture source contains the icon shapes and references the local example art. | Confirm the right to redistribute the exact retained markup, artwork and text. |
| The 60 approved Linux PNGs under `test/baselines/` | Visual regression references. | The images include rendered demo content and native browser controls. | Maintainer-approved for baseline use and redistribution. See the [per-file approval record](@/development/visual-reference-approval.md). |
| Framework CSS, documentation, build tools, workflows and test code | Maintained project source, including AI-assisted contributions. | Review the source manifest and contribution records for copied or adapted material. | Confirm the right to contribute and redistribute each retained contribution under the stated terms. Record any applicable third-party notices and material AI assistance. |

Regenerate the WAV from the repository root with `node tools/synthesize-tone.mts`;
it writes only `examples/media/tone.wav` and is not a consumer runtime or build step.
The existing paths, MIME types, image dimensions, WAV duration/format, preload/no-autoplay
behavior and iframe link/stylesheet contract remain intact. Updated alternative text
describes the new shapes, and the audio description identifies the new frequency.
No browser assertion or expected-failure classification was changed. New image content
changes fixture pixels; any future visual references still require human review.

Keep retired media and the old repository history private. Review the exact
retained paths and bytes and record the reviewer, rights basis and required notice
for each cleared group. Verify the four current media files against their reviewed
synthetic replacements before accepting the
[source snapshot](@/development/releasing.md#clean-publication-path).

## Build and documentation dependencies

All locked npm packages are development-only. The distributed CSS/site contains no
compiler, test runner, type checker, Zola binary, third-party theme or frontend
runtime. Tool licenses remain separate from the project's MIT grant.

| Tool/material | License evidence | Current distribution obligations |
| --- | --- | --- |
| Lightning CSS CLI/platform binaries 1.33.0 | Installed `LICENSE` and lockfile: MPL-2.0. | Build tools excluded; no compiler code found in generated CSS. Mozilla explains that files containing no MPL code need not use MPL in its [FAQ](https://www.mozilla.org/en-US/MPL/2.0/FAQ/). |
| Playwright 1.64.1 | Installed `LICENSE`, `NOTICE`, `ThirdPartyNotices.txt` and bundle sidecars: Apache-2.0 plus component notices. | Tools excluded from CSS/site. Separate reports/viewers need the review below. |
| TypeScript/platform packages 7.0.2 | Installed `LICENSE`, `NOTICE.txt` and lockfile: Apache-2.0 plus upstream notices. | Tool and declarations excluded; retain applicable notices if separately redistributing the tool. |
| `@types/node` 24.19.2, `undici-types` 7.24.6 | Installed licenses and lockfile: MIT. | Development declarations excluded. |
| `detect-libc` 2.1.2 | Installed license and lockfile: Apache-2.0. | Compiler-installation support excluded. |
| Zola (latest stable in Actions) | Previously reviewed 0.23.6 upstream [LICENSE](https://github.com/getzola/zola/blob/v0.23.6/LICENSE): EUPL-1.2. | Check the resolved version’s terms. The binary is excluded and no Zola runtime or theme ships in current static output. Reassess tool redistribution separately. |

No additional dependency notices were identified as necessary for current CSS/site
contents. This is a bounded delivery review, not an exhaustive audit of every
transitive component inside tool binaries. Distributing those tools changes the
scope and requires their licenses/notices and any applicable source obligations.

Playwright reports/traces are a separate distribution: viewer JS/CSS, `codicon.ttf`
and `playwright-logo.svg` are third-party material. Installed package-level notices
exist, but viewer trees and previously inspected report archives lack standalone
LICENSE/NOTICE files. Complete font/logo terms are not established here. Before
separate public report distribution, establish each component's rights and package
the applicable upstream license/notices; do not describe reports as solely MIT
project material. Apache's [redistribution terms](https://www.apache.org/licenses/LICENSE-2.0)
require retention of applicable license and notice material. Existing CI evidence
collection and failure policies are unchanged; publication review must account for
report access when making a repository public.

## Reproduce the checks

Use the locked installed tools and the
[build/testing environment](@/development/build-testing.md):

```sh
npm run build:check
npm run typecheck
npm run test:static
sh test/check-css.sh
npm run docs:check
npx playwright test test/browser/distribution.spec.ts test/browser/docs.spec.ts --project=chromium
npx playwright test test/browser/media.spec.ts test/browser/html-integrity.spec.ts test/browser/international.spec.ts --project=chromium
```

When available, run `actionlint .github/workflows/ci.yml .github/workflows/release.yml .github/workflows/docs.yml`
for workflow-aware lint. YAML syntax parsing alone does not validate GitHub Actions
expressions or establish hosted workflow success.

The static suite checks exact full notice text, rejects partial/altered/repeated
banners, compares compiler output before and after packaging, and parses/minifies
both licensed sheets with the actual CLI. Release tests use simulated APIs and
disposable repositories; they do not publish or prove hosted delivery. Browser
parity and documentation smoke checks require already provisioned matching browsers;
these tasks do not install browsers on the developer's Mac. Run the same relevant parity
checks on hosted engines before accepting a final revision. Local outcomes are
reported separately from hosted CI.
