+++
title = "Browser compatibility"
description = "Modern CSS requirements and retained browser-specific findings."
template = "page.html"
weight = 100
+++

## Browser requirements

The target is modern browsers with cascade layers, custom properties, `:where()`,
`:has()`, OKLCH, `light-dark()` and native color schemes. Native dialog, popover and
declarative invokers have separate capability requirements. There are no legacy-color
fallbacks or polyfills. Tested engine versions are evidence, not minimum-support claims.
Automation does not establish WCAG conformance or complete native-browser behavior.

Review the features your page uses in its target browsers. The build targets
used for CSS transformations do not define minimum browser versions for native
controls, declarative invokers or accessibility.

## Firefox iframe keyboard entry

Managed Firefox testing found keyboard focus could stop at the iframe without
reaching its first link. Test iframe entry and focus visibility in native Firefox.

## Managed WebKit reverse modal traversal

Managed WebKit testing found reverse Tab traversal could leave document focus
while the dialog remained modal. Keyboard access to a popover close link and
horizontal scrolling of focused code also need native review. Test these paths
in the browsers you support, including native Safari if applicable.

## Accepted native differences

- [Print limitations](@/print.md#browser-print-limitations) include unsupported Firefox
  fragmentation hints, Chromium-only automated PDFs and native pagination differences.
- [Theme/token inheritance](@/tokens.md#customization-and-inheritance) is local to its
  declaration and consumption boundaries; a descendant primitive override does not
  automatically recompute an inherited alias.
- Native controls and top-layer UI vary by platform. Fonts, dictionaries, codecs and
  native painting are browser/OS capabilities. CSS does not provide application logic.
- [Known framework boundaries](@/limitations.md) leave application layout, accessible
  content and deliberate wide-content containment to the consuming site.

Use the [accessibility checklist](@/accessibility.md) and
[native print guidance](@/print.md#native-print-pagination) with your own content.
