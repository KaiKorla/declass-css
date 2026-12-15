+++
title = "Accessibility"
description = "Native semantics, visible focus and manual validation of complete user flows."
template = "page.html"
weight = 90
+++

## Foundation and author responsibility

The implemented foundation targets applicable WCAG 2.2 AA requirements without claiming
full conformance. Content, native control painting, and complete user flows still need testing.
Consumers remain responsible for correct HTML, text alternatives, content and custom
theme choices. The following focus/control descriptions cover current styling.

Keyboard focus uses a visible outline with a backing from the local background token.
The backing extends beyond the outline by the border width, retaining a contrasting
keyline when focus crosses a theme boundary without changing layout or focus-token values.
Radios also retain it on `:focus`, since native arrow navigation can omit `:focus-visible`
in WebKit. This also shows the indicator on pointer-focused radios. Labels, disabled
behavior, disclosure markers, and native control appearance remain intact. Links stay
underlined. Print removes transient focus outlines and shadows.

Untouched required fields are not immediately painted as errors. Native `:user-invalid`
and nonempty `aria-invalid` values other than `false` receive an error boundary;
associated text must explain the error. CSS does not announce or clear validation errors.

Controls have generous minimum heights where feasible. WCAG AA minimum target size is
24 CSS pixels with exceptions; the 44-pixel height goal is not a universal target-size
guarantee. Inline links and isolated choice controls need contextual review.

Content width, typography, and gutters are fluid. Wide tables need deliberate overflow
containment and a keyboard-accessible target, as the demo illustrates. A region role or
`tabindex` does not imply scrolling. Overflowing code samples should have an appropriate
accessible name and keyboard focus.

Reduced-motion rules restrict author animation and transitions. Browser-owned animation,
including an indeterminate progress indicator, follows native implementation and still
needs preference testing. Forced-color adjustment remains available; native controls and
real outlines are preserved. Actual preference and assistive-technology results are
covered by the [manual validation protocols](@/accessibility.md#manual-validation-record).

## Approved v1.0 accessibility target

T01.8 applies Accessibility by Default to both the Semantic Foundation and Layout &
Presentation responsibilities described in the [architecture](@/development/architecture.md).
There is no optional or disableable accessibility layer. WCAG 2.2 AA is the
qualification target, not an unconditional compliance guarantee.

Prioritize native HTML semantics and browser behavior. Both responsibilities must
consider color contrast in light/dark and scoped themes, visible keyboard focus,
zoom and responsive reflow, keyboard/touch usability, logical document and focus
order, reduced-motion preferences and forced-colors behavior. Consumer content and
custom themes retain the responsibilities described above.

The implemented layouts and navigation still need native-browser and
assistive-technology qualification for the
[responsive navigation, collections and sidebar order](@/layout-media.md#approved-v1-0-layout-target),
including the open menu in short viewports, resizing with focus inside, long content and real zoom.
Use the protocols below and qualify the
[open architecture risks](@/development/architecture.md#t04-open-questions-and-qualification);
static checks alone do not qualify these interactions.

## Manual validation record

Use actual Chromium/Edge, Firefox and Safari UI as applicable with page JavaScript
disabled. Record revision, OS/browser/reader versions, CSS viewport, hardware scale,
actual zoom, appearance, keyboard-navigation/preferences, actions and outcomes. Keep
PASS, FAIL, INCONCLUSIVE and NOT TESTED separate. Attach screenshots/PDFs and leave
unexecuted combinations open with an owner/follow-up. DOM/computed-style assertions,
emulation, sampled token contrast and historical passes do not replace these sessions.
Obtain authorization before changing a user's OS/browser preferences and restore them.

Serve fixtures with `npm run serve:test`; use `/examples/demo.html`,
`/examples/print.html`, `/test/layout.html` and `/test/international.html` at the
reported local URL. Direct-file loading has bounded historical evidence; full native
keyboard behavior must also be reviewed before claiming support for that path.

## Keyboard and native controls

1. Tab from the start, activate the skip link, then traverse navigation, theme radios,
   named code/table regions, forms, disclosures and overlay invokers; reverse with
   Shift+Tab. Check actual focus, visible/unobscured indicators, overflow edges,
   adjacent theme surfaces and disabled-control skipping.
2. Exercise radio arrows, checkbox Space and labels; check selection, focus and themes.
   Use summary activation, grouped/multiple selects, datalist, date/file controls and
   native popup UI. Submit blank fields/invalid email and record focused field, native
   feedback and associated error text; `aria-invalid` alone proves no announcement.
3. Open the dialog with its real declarative invoker; check name/description, entry,
   inactive background, repeated Tab/Shift+Tab, Escape, form close and opener return.
   Distinguish browser-chrome focus from background escape; record unsupported invokers
   separately from `showModal()` API coverage. On macOS record Keyboard navigation,
   Safari Advanced “Press Tab to highlight each item on a webpage” and Accessibility
   Full Keyboard Access separately. Absent preference keys do not establish UI state.
4. Open the popover with Enter; check nonmodality, reading/focus order, Tab to close,
   explicit close, Escape and outside dismissal. Record actual focus destinations;
   popovers do not promise dialog announcements or trapped focus. The targeted
   [popover focus qualification](@/development/popover-focus-qualification.md)
   compares both schemes, scroll geometries and CSS-free controls on Linux.
5. At 320 CSS pixels and actual 400% zoom, Tab into named overflowing code, scroll
   horizontally both ways with native keys, verify a scroll delta with focus retained
   and no page movement, then Tab out. Repeat for table containment. Keep unresolved
   driver scrolling/modal observations open and repeat in native browser UI.
6. Review rich labels, nested `kbd`, fieldsets, captions, headers, media and open
   overlays for clipping, overlap, lost functions and offscreen controls. A document
   scroll-width pass does not prove every painted focus edge or complete visibility.

## Zoom, reflow and text spacing

Set actual browser UI zoom to 400% and record effective CSS viewport/DPR; a roughly
1280-pixel content area should expose roughly 320 CSS pixels. Repeat both appearances,
keyboard/overlay/code paths and ordinary scrolling. Separately exercise 200% text-only
zoom where supported, 200% root-font stress, and text spacing: line height 1.5,
paragraph spacing 2em, letter spacing .12em, word spacing .16em. Check lost content and
functions as well as page overflow. A partly off-viewport focused control needs actual
visibility/occlusion/reachability review; full rectangle containment alone is insufficient.

Viewport resize, mobile/DPR emulation, root-font changes and CSS `zoom` are distinct
from actual browser page zoom. The retired native adapter's actual pageZoom has no
equivalent general Playwright replacement. Its historical observations do not close
the current manual gate.

## Platform preferences and painted contrast

Activate actual light/dark Windows Contrast themes and confirm
`matchMedia('(forced-colors: active)').matches`. Inspect text/underlines, focus,
boundaries, checked/disabled/invalid controls, statuses, native progress/media and
overlays. Retain meaning through text/semantics; do not disable forced-color adjustment
to preserve branding. macOS increased contrast does not establish forced colors.

Activate actual reduced motion and verify its query; inspect author motion and native
indeterminate progress separately. Browser media emulation remains labeled emulation.
Review painted text, hover/active states, borders, accents, inverse labels, invalid
states and focus against their real adjacent surfaces, including scoped boundaries.
Resolve transparency before contrast calculations; historical sampled ratios do not
prove every native indicator pixel, custom palette or accessibility criterion.

## Assistive technology

Perform actual VoiceOver with Safari and another available macOS browser, and NVDA
with Firefox and Chromium/Edge on Windows. Record real speech in rotor/browse/focus
and form-editing modes; DOM/accessibility-tree inspection cannot replace it.

1. Check title, heading/landmark order, skip destination, lists, table captions/headers
   and named overflow regions.
2. Traverse legends/labels/descriptions and required/readonly/disabled/checked states,
   radio groups, grouped/multiple selects and datalist. Enter sample values.
3. Submit missing/invalid values; record focus, native validation speech, explanations
   and the static error example. Read progress/meter names/values and fixed output;
   static content does not prove live announcements.
4. Open/close details, dialog and popover with actual invokers; check expanded states,
   names, reading order, background exclusion/access, dismissal and focus restoration.
5. Read figures/captions and alternatives for sensible grouping without repetition.
   Read Arabic RTL with nested LTR identifiers and navigate its forms/lists using
   installed voices. Check Japanese ruby base/annotation/fallback speech for duplication.

## Media, layout and international content

Review loaded images/responsive source selection, intrinsic proportions, full image
content, inline flow and figure/caption boundaries. Exercise actual native decoding,
audio/video playback and timed text; box fitting and loaded metadata are insufficient.
Canvas application drawing and every codec remain outside established coverage. Review
iframe child focus/painting/clipping and alternative-text/title quality.

Inspect long wrapped navigation, nested lists and target separation; text before/after
element children, hidden boundaries and custom content widths; RTL list/table/definition
alignment and logical keyboard order. Review Arabic shaping, mixed LTR, `bdi`/`bdo`,
ruby fallback and installed font coverage. Manual hyphenation is the default; optional
`auto` depends on dictionaries, and a line-count change proves no linguistic correctness.
Vertical writing and exhaustive language/bidi sequences remain outside coverage.

## Keep evidence boundaries clear

[Known browser findings](@/compatibility.md) include unresolved iframe focus and a
narrowly qualified managed-WebKit reverse-modal failure. A guarded expected failure
is still a failed capability. Use [native print review](@/print.md#native-print-pagination)
for pagination; media emulation and a valid PDF signature do not prove page content.
Unexecuted combinations remain open in the [release gates](@/development/releasing.md).
