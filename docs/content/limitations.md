+++
title = "Known limitations"
description = "The deliberate boundaries of a native classless stylesheet."
template = "page.html"
weight = 110
+++

## A document foundation

The implemented stylesheet supplies readable document defaults rather than an
application layout system. The body Grid uses five independently configurable widths and pairs main with
a physical-right outer aside at desktop widths.
Nested asides stay ordinary content. Card styling follows the documented
article-list structure. Arbitrary columns, sticky toolbars and full-height shells
remain application layout. The direct header-navigation convention is
deliberately small and overridable. Responsive header navigation uses the documented landmark order. Print follows semantic landmarks and native disclosure state. See
[current layout behavior](@/layout-media.md) and [print limits](@/print.md). General-purpose
application layout remains the consuming site's responsibility. T04 feasibility and
accessibility questions remain open in the [architecture](@/development/architecture.md#t04-open-questions-and-qualification).

Wide tables and code need deliberate, accessible overflow containment. A landmark,
ARIA role or `tabindex` is not a scrolling instruction. Extremely long content,
replaced elements and unusual token values require review in the actual layout.

## Native behavior remains native

The stylesheet does not implement persistence, submission services, validation logic,
custom widgets or application focus management. CSS-only demo choices are not
persisted by the framework, although native form-state restoration can vary.
Native dialogs, popovers, disclosures, controls and embedded documents retain their
browser-owned behavior and separate capability requirements.

An iframe document owns its own styles and does not inherit the parent's token
cascade. Media box fitting and loaded metadata do not establish playback,
codec availability, usable native controls or accessible alternatives. Fonts,
language dictionaries and ruby/shaping behavior depend on the platform.

## Token inheritance has boundaries

All [53 tokens](@/tokens.md) are public, including warning, info and space-12
values without current framework consumers. Private grid calculations are outside the public token API.

Inherited aliases resolve at their declaration boundary. Arbitrarily overriding a
primitive on a descendant does not recompute a previously inherited alias. Some
typography is consumed at the document root/body; a descendant token change does not
resize an ancestor or recompute an already inherited font. [Scoped palettes](@/themes.md)
explicitly rebind their documented accent aliases. Print deliberately overrides some
consuming properties independently of screen token values.

## Browser and accessibility evidence is bounded

Modern CSS support is required; there are no legacy-color fallbacks or runtime
polyfills. Compiler targets and passing automated tests are not a complete support
matrix. Keep unresolved [browser findings](@/compatibility.md) visible, including
Firefox iframe keyboard entry and managed-WebKit reverse modal traversal.

Native code scrolling, platform control painting, real zoom, actual OS preferences,
screen-reader speech and every user-flow combination need
[manual accessibility review](@/accessibility.md). DOM assertions, viewport emulation
and sampled contrast ratios cannot establish WCAG conformance.

## Print and international content need review

[Print rules](@/print.md) provide fragmentation hints rather than guaranteed pagination.
Native graphics or closed/top-layer content may be absent; essential values need
visible alternatives. Inspect complete native previews for the chosen browser,
paper and settings.

[International content](@/internationalization.md) uses native language/direction
handling. Automatic hyphenation is optional and dictionary-dependent; vertical writing
and exhaustive language/bidi cases remain outside established coverage.

## Publication remains a human decision

The maintainer has authorized the MIT License, but no release or documentation site
is published by this work. Humans must close the [release gates](@/development/releasing.md),
verify contribution/example-asset rights and notices, and approve publication. Git tags identify the release and
its corresponding documentation; there is no independent documentation version.
