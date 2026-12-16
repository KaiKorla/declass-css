+++
title = "Visual baseline qualification"
description = "Controlled Linux candidates, exact-source provenance and explicit human acceptance."
template = "page.html"
weight = 25
+++

Approved visual references require explicit maintainer acceptance. The
[approval record](@/development/visual-reference-approval.md) identifies the 60
current PNGs. Candidate capture and source/bundle parity cannot grant approval.

## Inventory and baseline matrix

`test/browser/visual.spec.ts` contains 20 viewport screenshot assertions per engine.
Approved paths follow
`test/baselines/browser/visual.spec.ts/{project}-linux/{name}.png`.

| Project on `ubuntu-24.04` | Locked browser version / revision | Overview | Narrow | Total |
| --- | --- | ---: | ---: | ---: |
| `chromium` | 156.0.8078.4 / 1248, including headless shell | 8 | 12 | 20 |
| `firefox` | 157.0 / 1555 | 8 | 12 | 20 |
| `webkit` | 27.2 / 2370 | 8 | 12 | 20 |
| **Required Linux references** | Playwright **1.64.1** | **24** | **36** | **60** |

The lockfile and installed `playwright-core/browsers.json` are authoritative for
tool/browser versions. Windows `edge` and `webkit-macos` select `@platform` cases;
they do not contribute approved visual references. Keep engine and OS directories
separate. A Linux image cannot qualify macOS, Windows or native Safari rendering.

| Filename pattern, each with `light` and `dark` | CSS-pixel dimensions | Review emphasis |
| --- | --- | --- |
| `overview-{blue,green,violet,orange}-{scheme}.png` | 1024 × 900 | Palette, typography, wrapping, landmarks and opening layout |
| `forms-focus-{scheme}.png` | 320 × 900 | Narrow form geometry, labels, native controls and focused input outline |
| `scoped-themes-{scheme}.png` | 320 × 900 | Local theme boundaries, nested input and focus indicator |
| `dialog-{scheme}.png` | 320 × 900 | Modal bounds, backdrop, content and initial close-button focus |
| `popover-{scheme}.png` | 320 × 900 | Open native popover bounds, wrapping and invoker state |
| `media-{scheme}.png` | 320 × 900 | Responsive picture selection, intrinsic ratios and captions |
| `media-controls-{scheme}.png` | 320 × 900 | Locally themed media, native paused audio controls and surrounding content |

These are viewport captures, not full-document coverage. The overview does not
inspect every section below the fold. There is no historical print screenshot in
this inventory. Existing `distribution.spec.ts` separately compares modular,
readable and minified screen/print pixels at 320/light and 768/dark. Its four
temporary source references per engine are same-run parity controls, deleted after
use and excluded from Git; they do not increase the 60 approved-reference count.
Retain [print tests and native print review](@/print.md#native-print-pagination),
including pagination and Chromium-only PDF limitations.

## Rendering contract

Use the existing Playwright projects. The approved visual suite uses native
Playwright screenshot assertions with one [Firefox audio track exception](#managed-firefox-audio-track-exception).

- Locked Playwright 1.64.1 and its matching browser revisions, installed with
  `npm ci` and `npx playwright install --with-deps` only on GitHub-hosted runners.
- Named Ubuntu 24.04 runner image; record `ImageOS`, `ImageVersion`, OS details and
  font inventory because the runner label and system packages can change.
- Device scale factor 1, CSS-pixel screenshot scale, viewport-only PNGs, `en-US`
  locale, UTC timezone, screen media and explicit light/dark system color scheme.
- Reduced motion, disabled screenshot animations, hidden carets, fixed pointer
  origin and no automatic test retries.
- Local fixture resources, completed font loading in the page and embedded
  document, decoded images and loaded audio metadata. Audio is paused at time zero.
- Explicit integer scroll anchors for narrow scenes and the page origin for
  overviews; focused inputs remain visible with selection collapsed to the start.
  Overlay readiness and modal/input focus
  assertions complete before capture. If the first native capture differs from the
  reference, Playwright checks consecutive captures for stability before comparing
  again with the reference.

The framework intentionally uses system fonts. Do not replace its font tokens or
mask native controls to force agreement. Compare font inventories and image
versions when diagnosing a difference. An environmental change needs review, even
when it consistently produces the same pixels. No arbitrary sleep or increased
tolerance qualifies a baseline.

## Approved screenshot comparison

`toHaveScreenshot()` uses a per-pixel color threshold of `0.1` and
`maxDiffPixels: 0` for the approved visual suite. Missing references, changed
dimensions and any pixel Playwright counts as different fail the comparison.
Distribution parity retains its own zero-threshold checks.

The previous policy allowed up to five pixels with a one-level RGB deviation.
An offline reconstruction of that bound passed the native threshold with zero
counted pixels. A ratio of `0.0001` would also pass it, while allowing 28 counted
pixels in a narrow capture or 92 in an overview. In the offline comparison, that
ratio accepted a 5 × 5 high-contrast change in a narrow capture. Keep the zero-pixel
budget pending hosted qualification.

## Managed Firefox audio track exception

An unmasked hosted comparison failed only the Firefox dark audio snapshot.
Follow-up captures of both the styled scene and standalone audio control recorded
two native progress-track colors while the player was paused at zero and the
0.25-second clip was fully buffered. All 17 styled mismatches were confined to
the same 53 × 5 rectangle.

A later unmasked light comparison reported 186 differing pixels in Playwright.
A direct RGBA comparison found 206 changed pixels, all inside the same track.
The static Firefox audio test reconstructs the light capture from the approved
reference and verifies its archived decoded image hash. Playwright still counted
186 differing pixels at threshold `0.1`, above the 28-pixel budget at ratio
`0.0001`. The test also checks that a one-level alpha change immediately outside
the track fails the scoped comparator.

Only `media-controls-dark.png` and `media-controls-light.png` in the Linux
`firefox` project using local Playwright-managed Firefox 157.0/r1555 exclude
inclusive coordinates `x=64–116, y=729–733`. Each comparison requires a
320 × 900 viewport and exact player bounds of `x=16, y=711, width=288, height=40`.
The comparator checks every pixel outside the rectangle exactly. The job log
records the count, coordinates and signed RGBA deltas of any differences inside
the track. Failures retain the original PNGs for review. The exception applies
only to managed Firefox with the specified revision and geometry. Reassess it
when the affected revision is retired. To remove it on that revision, reproduce
passing unmasked comparisons against both approved PNGs in fresh hosted contexts
and repeat the standalone native control.
Unexpected geometry or a difference outside the rectangle fails the comparison.

## Pre-tag hosted qualification

After maintainer review, use the existing **Continuous integration** workflow on
the exact proposed release commit. Dispatch the `extended` profile twice on
GitHub-hosted runners, with `baseline_candidates=false` and fresh jobs for each
run. Both must pass the aggregate and all 60 approved comparisons, with 20 per
Linux engine. Record the source SHA,
run/attempt URLs, runner image versions, browser revisions, and any Firefox track
annotations. Use existing private-only diagnostic artifacts where available.

Use one separate, reviewed extended dispatch on a temporary diagnostic ref with
`baseline_candidates=false` for mutation checks.
Inject each override independently before the screenshot in the named scene on
the three hosted Linux browser projects, starting each case with a clean page.
Keep the existing read-only permissions, snapshot updating disabled and existing
report visibility. Use the same approved PNG and comparison parameters as the
clean runs.

| Change | Temporary CSS override | Approved scene |
| --- | --- | --- |
| Color | `#themes-heading { color: #a00050; }` | Blue light overview |
| Layout | `#full-name { inline-size: calc(100% - 4px); }` | Light forms focus |
| Spacing | `#full-name { margin-block-start: 2px; }` | Light forms focus |
| Focus outline | `#full-name:focus { outline: none; }` | Light forms focus |

The diagnostic visual jobs should fail. Require a native screenshot mismatch in
each targeted case. Inspect the reported diff or case log to distinguish the
intended assertion from setup or runner failures. Keep the diagnostic ref out of the release candidate.
Allow at most three hosted runs for this qualification round and stop on a failed
clean run, an escaped mutation, or any run exceeding two hours including queue
time. Investigate before requesting another round. Only the two clean runs count
as exact-commit evidence. The tag-triggered extended validation remains required.

## Generate candidates

First have the maintainer review the intended source and workflow revision in
a private repository. Dispatch the existing **Continuous integration** workflow on
that reviewed ref with `profile=extended` and `baseline_candidates=true`:

```sh
gh workflow run ci.yml --ref REVIEWED_REF \
  -f profile=extended -f baseline_candidates=true
```

Run this from a clone of the intended repository. Replace `REVIEWED_REF` and verify the resulting run's full commit SHA.
The workflow checks out and checks that exact SHA. It has read-only repository
permissions, no persisted checkout credentials and no automatic commit, pull request,
acceptance or release operation. Pull requests and ordinary CI do not update images.
Reusable release validation cannot request capture: the manual dispatch condition
is mandatory. Run only reviewed repository code with these ordinary CI permissions;
do not introduce `pull_request_target`, secrets or privileged untrusted execution.

Each Linux visual job first compares against approved references with updating
disabled, uploads its diagnostics, then optionally runs the same tests with native
snapshot updating redirected to an isolated ignored directory:

```sh
DECLASS_VISUAL_CANDIDATES=1 npx playwright test \
  --project=chromium --grep @visual --update-snapshots=all
```

This is the workflow's capture command; the other two jobs select their own engine.
It must never be used without the candidate environment variable to propose an
update. Do not install additional browsers on a developer's Mac for qualification.
Capture does not overwrite `test/baselines/` or comparison reports. The provenance
helper checks the dispatch environment, exact source commit, inventory and PNG
dimensions; capture failures or incomplete inventories remain failures.

Download these artifacts from the run before the 14-day retention period expires:

| Artifact | Evidence |
| --- | --- |
| `baseline-candidates-ubuntu-24.04-{project}` | `snapshots/browser/visual.spec.ts/{project}-linux/`, candidate reports/traces and provenance manifest |
| `visual-ubuntu-24.04-{project}` | Original comparison report and available diagnostic images |
| `browser-ubuntu-24.04-{project}` | Functional results, source/bundle screen/print parity, documentation smoke and browser limitation classifications |

The manifest records exact source/workflow commits, run/attempt URL, Playwright
version, browser revision/runtime, runner image, fonts and PNG SHA-256 checksums.
Keep it with the images. A complete capture is still **HUMAN REVIEW REQUIRED**.
Missing references make the comparison jobs and extended aggregate fail even if
every candidate was generated successfully. This is the expected initial gate
behavior, not a successful approved-reference comparison.

## Review every candidate

1. Verify the run's full source SHA and attempt, locked tool/browser versions,
   image/font environment, successful capture and exact 20-file inventory per
   engine. Verify the PNG checksums. Preserve partial artifacts and diagnose failed
   captures; do not approve an incomplete set.
2. Open every image at its native dimensions. Use the filename table to check each
   light/dark scene for clipping, overflow, typography, wrapping, theme colors,
   responsive geometry, native forms, focus indicators and overlays. Check meaningful
   content against the semantic demo. Consistent defects are still defects.
3. Compare engines side by side. Record each difference as an actual defect,
   environmental artifact, justified engine difference or unresolved finding, with
   image name, evidence and rationale. Repeat capture on the same reviewed revision
   when stability or environmental provenance is uncertain; retain both artifacts.
4. Inspect the same revision's functional screen/print source/bundle parity and
   print representations. Run the documented native/manual checks separately;
   emulated print pixels do not verify native pagination, and screenshots do not
   establish keyboard accessibility or screen-reader behavior.
5. Record reviewer identity, source SHA, run/attempt/artifact identity, filenames,
   findings and explicit acceptance or rejection in the human review. If direct
   review is unavailable, retain candidates and state **HUMAN REVIEW REQUIRED**.

AI inspection may identify candidates for rejection or further investigation; it
does not constitute maintainer acceptance. Material AI assistance must be disclosed.
Keep per-run evidence with Actions or the human review, rather than accumulating
historical run logs in active documentation.

## Accept or intentionally update references

Prepare a per-file approval inventory before copying anything. Every row needs
engine/OS, scenario and scheme, dimensions, original artifact path, proposed target,
source/workflow SHA, run/attempt/artifact identity, PNG SHA-256, review findings,
reviewer identity and explicit decision. Keep generated inventories, contact sheets
and reports in the ignored candidate workspace. A suggested target is not approval.

The transfer preserves the entire filename and engine/OS directory:

```text
snapshots/browser/visual.spec.ts/{project}-linux/{name}.png
    → test/baselines/browser/visual.spec.ts/{project}-linux/{name}.png
```

Expect exactly 20 unique targets per Linux engine, 60 total, using the inventory
above. Reverify source checksums immediately before any authorized copy, reject
missing/extra files or existing conflicting targets, and verify copied bytes against
the same hashes afterward. Transfer only the individually accepted PNGs; do not
run snapshot updating against the approved directory to perform the transfer.

For popover scenes, review the
[separate keyboard and viewport limits](@/development/popover-focus-qualification.md),
including the native scroll-container stop, user-opened overlap and partial
viewport clipping. Check the 12 focused closure cases and the complete 57-case
popover subset on the reviewed revision. Screenshots cannot qualify keyboard use
or accessibility on their own.

Only after explicit maintainer acceptance of the named images may a contributor
copy those PNGs from the accepted artifact's `snapshots/` tree into the matching
`test/baselines/` paths. Keep provenance and review decisions attached to the proposed
change. Do not copy reports, traces, diffs or manifests into the approved directory.
Approved PNGs are deliberately trackable; candidates and generated evidence stay
ignored. Staging, committing and pushing require separate user authorization.
Review source/test changes separately from the later PNG additions. Authorization
to publish regression changes does not authorize accepting or copying images.

Run ordinary comparisons on the accepted revision/environment with updating disabled:

```sh
npm run test:visual -- --project=chromium
npm run test:visual -- --project=firefox
npm run test:visual -- --project=webkit
```

Use hosted Linux with the pinned browsers and recorded image/fonts for these
comparisons. A changed runner image may change pixels; investigate such differences
without increasing tolerances or replacing accepted references automatically.
Require all 60 comparisons to pass under the rules above. Missing references
block the gate.

For later intentional updates, use the same manual capture, review and acceptance
procedure. Retain old approved images and comparison diffs for review; never run a
blanket update against approved paths merely to clear CI. Functional tests remain
independently executable via `npm run test:functional`. Release validation still
requires the strict extended matrix and every
[human release gate](@/development/releasing.md#manual-publication-gates), including the
separate Firefox iframe/modal qualifications and managed-WebKit limitations.
