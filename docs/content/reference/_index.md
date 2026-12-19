+++
title = "Reference"
description = "Look up public configuration and supported HTML structures."
template = "section.html"
+++

## Loading and cascade

Load one standalone stylesheet or link `src/semantic.css` from the intact
modular source tree. See [getting started](@/getting-started.md) for setup.

The framework uses these cascade layers in order:

```css
@layer tokens, themes, base, typography, structure, content, forms, print;
```

Normal unlayered author declarations take precedence over normal framework
declarations. Important declarations reverse layer precedence, which preserves
framework protections such as hidden content and reduced motion.

## Configuration and markup

- [Design tokens](@/tokens.md)
- [Theme attributes](@/themes.md#color-mode-and-palette)
- [Document and navigation structure](@/layout-media.md#document-layout-and-navigation)
- [Supported HTML elements](@/elements.md)
- [Browser compatibility](@/compatibility.md)
- [Known limitations](@/limitations.md)
- [Design philosophy](@/philosophy.md)
