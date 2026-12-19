+++
title = "Themes and scoped theming"
description = "Independent light and dark modes and four accent palettes."
template = "page.html"
weight = 40
+++

## Color mode and palette

Set either attribute on `html` or on an existing semantic region.

| Attribute | Accepted values | Root default | When omitted in a region |
| --- | --- | --- | --- |
| `data-mode` | `auto`, `light`, `dark` | Browser or system preference | Inherits the surrounding mode |
| `data-palette` | `blue`, `green`, `violet`, `orange` | Blue | Inherits the surrounding palette |

An empty or unknown value has no theme effect. An explicit `data-mode="auto"`
follows the browser or system preference even inside a forced light or dark
region. A valid mode sets the region's base foreground, background and native
color scheme. A palette changes accents and their dependent focus color.
A palette-only region retains the surrounding mode and surface.

Try all four accent palettes and both modes in the
[Theme Explorer](@/examples/theme-explorer.md).

## Live scoped example

The outer region sets dark mode and a violet accent palette. The nested region
changes the palette to green and keeps the dark mode, including on its control.

<section id="theme-example" data-mode="dark" data-palette="violet">
  <h3>Violet Dark region</h3>
  <p>Mode and palette belong to this region and its descendants.</p>
  <section id="theme-palette-example" data-palette="green">
    <h4>Green within the dark region</h4>
    <p>The accent changes while the inherited dark mode remains.</p>
    <label for="theme-example-input">A locally themed native control</label>
    <input id="theme-example-input" name="theme-example" value="Scoped Green Dark">
  </section>
</section>

The markup uses the attributes independently:

```html
<section data-mode="dark" data-palette="violet">
  <h2>Trail notes</h2>
  <section data-palette="green">
    <h3>Plants</h3>
    <p>This region keeps dark mode and uses green accents.</p>
  </section>
</section>
```

## Override related values together

Put overrides in your author stylesheet. Use the
[accent token reference](@/tokens.md#accent-primitives-and-dependent-aliases)
for root and palette-boundary examples. Check text, backgrounds, hover states
and focus together in both modes. Print uses
[light native controls](@/print.md#included-print-defaults).
