+++
title = "Design philosophy"
description = "Semantic documents, native browser behavior and bounded document layouts."
template = "page.html"
weight = 20
+++

## Semantic HTML first

Choose HTML elements for the content and behavior they mean. Headings describe a
hierarchy; sections group a topic; an aside contains complementary content. They do
not inherently assign columns, cards, sticky positioning or visual size. ARIA names
and states serve accessibility, rather than selecting a presentation.

The framework styles ordinary documents and native controls with a small, readable
set of native CSS rules. Consumers do not need framework classes, a component runtime,
a JavaScript dependency or a required build step.

## Keep the browser in charge

Native forms retain their appearance, labels, keyboard behavior and validation.
Disclosures, dialogs and popovers keep their browser-owned visibility and interaction.
The stylesheet does not recreate them as custom widgets or supply application logic.

Logical properties follow document direction. Native color schemes, print media and
reduced-motion preferences supply behavior where the browser supports it. Platform
variation remains visible and needs testing; the framework does not claim to replace
native user-interface behavior or establish accessibility conformance by itself.

## Make customization explicit

Low-specificity `:where()` selectors and named cascade layers make ordinary author CSS
useful. Unlayered normal author declarations override normal framework declarations.
Important-layer precedence is reversed, so preserve intentional hidden-content and
motion protections. See the [public reference](@/reference/_index.md#loading-and-cascade).

The [53 public tokens](@/tokens.md) customize existing rules. Their names, defaults,
alias boundaries and inheritance are part of the public interface. Use
[theme attributes](@/themes.md) for documented mode/palette boundaries.

## Leave application layout to the author

The implemented default is a full-page body Grid with a centered content region,
independent region widths, with stacked regions on narrow screens and an optional desktop aside.
Direct document header navigation has a conservative wrapping-list convention.
The [layout guide](@/layout-media.md) covers the supported article collections,
responsive navigation and optional outer aside.

General-purpose application layout, arbitrary columns and fixed toolbars remain
the responsibility of the consuming site.
