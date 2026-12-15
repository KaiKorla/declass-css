+++
title = "Popover keyboard focus qualification"
description = "Targeted Linux keyboard, focus visibility and CSS-free control evidence."
template = "page.html"
weight = 27
+++

The six approved popover PNGs cover their captured viewport. The partial
vertical clipping at the capture anchor, native scroll-container stop and
possible overlap with focused background content require separate review.
The keyboard tests check focus visibility, Close reachability and Escape recovery.

## Targeted matrix and keyboard sequence

`test/browser/popover-focus.spec.ts` uses the existing Playwright configuration,
fixture server, color sampler and report/artifact paths. The existing accessibility
test and all its strict keyboard assertions remain unchanged.

Each Linux engine runs 18 cases: light/dark, three geometries and three fixtures:

| Dimension | Cases |
| --- | --- |
| Geometry | Current candidate anchor at 320 × 900; trigger centered at 320 × 900; short 320 × 225 viewport |
| Fixture | Styled demo; same demo with all stylesheets disabled; minimal native popover without framework CSS |

The CSS-free fixtures match the styled trigger's viewport center for each geometry.
Setup measures the document scroll range and appends ordinary following content
only if the requested origin cannot be reached. The same one-pixel center and
full trigger-visibility assertions remain. No CSS spacer or focus-management
script supplies the outcome. CSS-free light/dark rows record the
emulated preference, not a claim that an unstyled page acquires framework theming.
The Firefox short controls additionally use the explicitly disclosed geometry-only
constraints described below; those controls are independent of framework CSS,
rather than completely free of author layout declarations.

Only the preceding background button is seeded programmatically. The subsequent
sequence uses trusted `page.keyboard` input, with the delivered keys recorded:

1. `Tab` to the trigger; establish the requested integer scroll position, then
   observe its outline, color and component visibility before activation.
2. `Enter`, then validate keyboard entry: the first `Tab` must focus Close or
   the exact open popover ASIDE. The ASIDE is allowed only when it has actual
   scrollable overflow, visible focus and a visible component. One additional
   `Tab` must then reach Close. No other target or third entry Tab is allowed.
   Close must be fully in view with an outline that fits the viewport and its
   scrollport. Every encountered stop is observed, asserted and imaged.
   Native keyboard focus can arrive before the panel scrolls. Keep the immediate
   entry observation for the focus route. Once Close has focus and is fully in
   view, take a fresh `*-close-in-view` observation for the hit samples, outline
   and clipping checks. The test never scrolls Close into view itself.
3. Reverse the path observed on this opening: Close → optional ASIDE → trigger,
   validating each stop before the next `Shift+Tab`. `Escape` must dismiss while
   preserving that trigger focus and revealing it if covered. Reopen using the
   same bounded entry checks, then `Escape`; require trigger restoration from
   inside. Reopen and validate entry again, activate Close with `Enter`, and
   require closure and trigger restoration.
4. Reopen, validate entry once more, then `Tab` to a background interactive
   element. Record its actual identity instead of imposing an identical background
   successor across engines. Require document focus, absence of modal state and
   the popover still open; background-while-open cannot silently remain unverified.
5. `Escape` dismisses any remaining popover. Require the same background element
   to retain focus and become visibly reachable, rather than assuming inside and
   outside dismissal have identical focus-restoration behavior.

Both permitted entry paths use the same assertions in every browser. There is no
browser-wide exception, retry loop, catch-and-continue or hidden navigation step.
Each reopening records its route in `entryRoutes`; all delivered keys must exactly
match `inputs` and be trusted. The complete sequence uses 15 keys on the direct
path or 20 when every opening includes the verified panel stop. Unexpected targets,
lost focus, absent indicators, extra stops, clipping or failed restoration still
fail. The unchanged original desktop regression independently checks its direct,
nonoverflowing path. No skip, expected failure or snapshot update is added.

## Visibility, contrast and causal interpretation

Evaluate [keyboard operation](https://www.w3.org/TR/WCAG22/#keyboard),
[absence of a keyboard trap](https://www.w3.org/TR/WCAG22/#no-keyboard-trap),
[focus order](https://www.w3.org/TR/WCAG22/#focus-order),
[visible focus](https://www.w3.org/TR/WCAG22/#focus-visible) and
[focus not obscured, minimum](https://www.w3.org/TR/WCAG22/#focus-not-obscured-minimum).
The last criterion concerns an entirely hidden focused component, not a demand
that every external outline pixel remain exposed. Its user-opened-content note
allows revealing focus without advancing it; record the effect of Escape on the
same focused background element before reaching a conclusion.

All stops require a nonzero, non-hidden outline; native UA `auto` is allowed.
For author-styled states, the test additionally requires a solid outline and
at least 3:1 focus-color contrast against the local neutral token surfaces, supporting
[non-text contrast](https://www.w3.org/TR/WCAG22/#non-text-contrast) review.
This is a CSS-value sample, not proof of every painted adjacent color. Inspect
screenshots for actual focus, contrast, clipping, stacking and overlap. The AAA
[focus appearance](https://www.w3.org/TR/WCAG22/#focus-appearance) and enhanced
non-obscuration criteria are not silently substituted for AA acceptance.

The JSON records component-interior hit samples, expanded outline bounds,
viewport/scroll positions and clipping ancestors. A top-layer popover escapes
ancestor clipping, including when the popover itself is focused; its own scrollport
can still clip a descendant outline. Close-outline clipping is asserted separately
from the documented trigger/background overlap. Hit tests outside the component
cannot establish painted outline visibility.
Geometry and computed styles are supporting observations, not conformance claims.

Classify a framework defect only with reproducible styled evidence and meaningful
CSS-free comparisons. A browser limitation requires reproduction independent of
framework CSS. Different native paint or focus destinations alone justify neither
classification. If results are incomplete or controls do not isolate a cause,
retain INCONCLUSIVE and the unresolved evidence. Do not change CSS, scroll framing
or assertions merely to make the candidates acceptable.

## Execute and retain evidence

After a maintainer reviews and authorizes making the exact test revision available
on GitHub, functional CI runs this matrix and summarizes its results. Uploading
the reports requires a private repository. Verify the full tested SHA.
Review the popover results alongside the separate iframe and modal limitations.
Require a new reviewed capture when the actual rendering inputs change.

In the already provisioned pinned Playwright 1.64.1 Linux environment, the focused
command is:

```sh
npx playwright test test/browser/accessibility.spec.ts test/browser/popover-focus.spec.ts \
  --project=chromium --project=firefox --project=webkit --grep 'popover keyboard'
```

This selects the three original cases and 54 qualification cases. Discovery with
`--list` needs no browser; it is not execution. Do not install browsers on the Mac
or claim a hosted result from an uncommitted local test change.

## Short viewport timing evidence

On hosted Linux WebKit 27.2/r2370, all 120 focused cases passed across light
and dark preferences and the three short-viewport fixtures. All 480 entries
reached Close directly. In one dark styled opening, the immediate observation
recorded Close focused below the viewport with zero of nine samples hitting.
Native scrolling advanced the panel by 99 CSS pixels. The fresh observation
then recorded nine hits and an unclipped outline. This confirms why entry
identity and visible geometry are checked separately. It does not establish
native Safari behavior.

## Focused closure checks

The matrix retains the same 54 qualification cases. The existing manual closure
selector initially runs only 12 rows: the six stylesheet-disabled centered rows,
the two Firefox styled short rows, and their four Firefox short control rows. The existing basic
popover, iframe, modal and visual cases are not selected by this diagnostic run.

Centering records requested scroll, actual trigger center, scrollHeight,
clientHeight and maximum scroll before/after setup. When document-end clamping
would prevent centering, measured native document flow is added after the page
content; neither the requested center nor its <=1px assertion is relaxed.

Each entry records state before and after trusted Tab, then validates the actual
stop, including active element, trigger/close focus and rectangles, open
state, viewport/document and popover scroll, client/scroll sizes and overflow.
Captured focus/blur events include target, related target, trusted flag, current
active element and key count. Active element can transiently be BODY during blur;
the post-Tab observation establishes the settled identity separately. Opening
must retain trigger focus, so unexpected autofocus cannot bypass entry validation.

For the two short control fixtures, a temporary native show/hide before keyboard
recording measures the styled panel. This is setup measurement, not keyboard
evidence. After disabling/removing framework styles, the control uses only
box-sizing, inline-size, max-block-size and overflow constraints, plus meaningful
note paragraphs. The test verifies panel dimensions within 1px, actual overflow
and close initially beyond the internal viewport. These are framework-CSS-free
geometry controls, with native paint retained. No tabindex, autofocus or focus
management is introduced. The inline constraints and measured reference are
attached; do not describe these particular controls as having zero author CSS.

The manual closure selector runs the 12 focused cases independently. Run the
complete 57-case subset afterward. The release gate uses the full extended
profile and requires its own aggregate result.

The exact selectors in an already provisioned Linux environment are:

```sh
# Two centered cases per engine (Chromium and WebKit).
npx playwright test test/browser/popover-focus.spec.ts --project=chromium \
  --grep 'popover keyboard focus qualification (light|dark) trigger-centered stylesheets-disabled '
npx playwright test test/browser/popover-focus.spec.ts --project=webkit \
  --grep 'popover keyboard focus qualification (light|dark) trigger-centered stylesheets-disabled '
# Eight Firefox cases: two centered, two styled short and four short controls.
npx playwright test test/browser/popover-focus.spec.ts --project=firefox \
  --grep 'popover keyboard focus qualification (light|dark) (trigger-centered stylesheets-disabled|short-viewport (styled|stylesheets-disabled|minimal-native)) '
```

Review actual painted focus for each case before classifying a defect or browser
limitation. Retain the observed geometry and CSS-free controls with the decision.

Every qualification case attaches `popover-keyboard-evidence` with source/workflow
identity when supplied by CI, browser/project/platform, actions, trusted key events,
active element, open state, scroll and visibility/contrast observations. All
fixtures attach focused images before opening, at opening, at every entry and
reverse stop, and at background focus. Covered trigger/background states also
retain the corresponding Escape recovery. Existing failure screenshots/traces
remain enabled. A probe flag alone does not establish a painted failure; native
controls do not pretend to share framework outline colors.

Keep diagnostics and traces with the reviewed CI evidence. The
[approval record](@/development/visual-reference-approval.md) lists the separate
approved PNGs.

Review each browser/scheme over every geometry, including controls where relevant,
then record PASS, DEFECT, BROWSER LIMITATION or INCONCLUSIVE with the tested SHA,
run/attempt, keys, screenshots and rationale. Only actual hosted keyboard execution
plus painted-focus review can qualify the two candidates for a later explicit
human decision. Passing this matrix alone does not establish complete accessibility
conformance or native Safari, screen-reader, OS-preference or actual-zoom coverage.
