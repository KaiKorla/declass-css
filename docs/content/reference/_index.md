+++
title = "Reference"
description = "Loading, cascade layers and public configuration."
template = "section.html"
+++

## Loading and cascade

Load one standalone stylesheet or link `src/semantic.css` with its eight
neighboring modules. The entry point sets up the imports and layers. Loading
individual modules omits part of that contract. See
[getting started](@/getting-started.md) for installation and release downloads.

The standalone stylesheets and modular entry point use the same layer order.
For normal declarations, layers later in the list take precedence over earlier
layers:

```css
@layer tokens, themes, base, typography, structure, content, forms, print;
```

Most framework selectors use `:where()` for low specificity. Normal unlayered
author CSS takes precedence over normal declarations in framework layers.
Important declarations reverse layer precedence, and layered important rules
take precedence over unlayered important rules. Use normal author rules for
customization and preserve the framework's hidden-content and reduced-motion
protections.

## Configuration and markup

- [Design tokens](@/tokens.md) for all 53 names, defaults and consumers
- [Theme attributes](@/themes.md#color-mode-and-palette) for modes and accent palettes
- [Page structure and layout](@/layout-media.md#page-structure) for supported document patterns
- [Supported HTML elements](@/elements.md) for native controls and document content
- [Browser compatibility](@/compatibility.md) and [known limitations](@/limitations.md)
