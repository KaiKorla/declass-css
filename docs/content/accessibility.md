+++
title = "Accessibility"
description = "Framework behavior and accessibility checks for page authors."
template = "page.html"
weight = 90
+++

## Foundation and author responsibility

declass-css keeps native element semantics and supplies visible focus styles,
fluid document layout and reduced-motion rules. Focus outlines have a backing
that uses the local background token. Radios also show the outline on focus
so it remains visible during arrow-key navigation. The stylesheet leaves
forced-color adjustment available to the browser.

Authors provide meaningful headings, labels, alternatives, error messages and
input flows. Review contrast and target size on the rendered page, especially
after changing tokens. The control-size token supplies a minimum for some
controls and navigation links. Check inline links and isolated choice controls
in context. Page-level WCAG conformance requires assessment of the complete
content and interactions.

## Manual validation record

Record what you checked with each browser, operating system, input method and
preference setting. Repeat relevant checks after changing content or styling.

## Keyboard and native controls

- Follow the skip link and Tab through the page in both directions. Check
  that focus stays visible and unobscured.
- Open and close disclosures, dialogs and popovers. Check where focus goes
  when they close.
- Verify labels, error text and recovery from invalid input. Check keyboard
  access to wide tables and scrollable code.

## Zoom, reflow and text spacing

Use browser zoom and larger text. Check that long words, headings, tables and
controls remain readable and operable without page-level horizontal scrolling.
Give content that genuinely needs horizontal space
[its own scrollable region](@/layout-media.md#deliberate-wide-content-containment).

## Platform preferences and painted contrast

Check text, states and focus against their actual backgrounds in light and dark
modes. Test forced colors and reduced motion where available. Browser-owned
animation, such as an indeterminate progress indicator, may behave differently
from author animation.

## Assistive technology

Use a screen reader with your target browsers. Check landmarks, heading order,
labels, table headers, disclosure state and form error announcements.

## Media, layout and international content

Provide appropriate alternatives, captions or transcripts, and meaningful
titles for embedded documents. Test keyboard access to embeds, actual playback,
and text with mixed languages or directions.
