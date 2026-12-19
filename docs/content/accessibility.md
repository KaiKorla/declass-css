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
real outlines are preserved. Test actual preferences and assistive technology with your content.

## Manual validation record

Record browser, OS, input method, preferences, zoom and what worked in the
complete flow. Test after changing content or theme settings.

## Keyboard and native controls

Check skip links, focus order and visibility, form labels and errors, and access
to scrollable content. Open and close disclosures, popovers and dialogs using
the keyboard. Check where focus goes when an overlay closes.

## Zoom, reflow and text spacing

Check real browser zoom and larger text. Look for clipped content, unreachable
controls and page-level horizontal scrolling.

## Platform preferences and painted contrast

Check light and dark schemes, forced colors and reduced motion where supported.
Check text, states and focus against their actual backgrounds.

## Assistive technology

Use a screen reader with the browsers and platforms your readers use. Check
navigation, label and error announcements, table headers and disclosure state.

## Media, layout and international content

Check playback, alternatives, captions, embedded frame access, mixed-direction
text and font coverage with actual content.
