+++
title = "Themes and scoped theming"
description = "Independent light and dark modes and four accent palettes."
template = "page.html"
weight = 40
+++

## Color mode and palette

Two optional attributes configure the document root or an existing semantic region:

```html
<html lang="en" data-mode="dark" data-palette="green">
```

| Attribute | Values | Default at the root | When omitted in a region |
| --- | --- | --- | --- |
| `data-mode` | `auto`, `light`, `dark` | Follow the system preference | Inherit the parent's mode |
| `data-palette` | `blue`, `green`, `violet`, `orange` | Blue | Inherit the parent's palette |

A palette-only override retains the inherited mode, foreground, and existing surface;
it changes accent-related colors. A mode-only override retains the inherited palette.
Both can be combined and nested to any depth. Valid mode boundaries establish a base
foreground/background without adding padding or changing layout; semantic descendants
still apply their own text/control styles. Palette-only boundaries remain transparent,
so inherited edit colors and highlight surfaces are preserved. Unknown or empty values
have no theme effect. Removing an attribute restores ordinary inheritance for that dimension.

Automatic mode uses `color-scheme: light dark`; explicit modes use `only light` or
`only dark`. Explicit `auto` follows the browser/system preference independently of a
forced ancestor mode. Semantic `light-dark()` colors and native control schemes follow
the receiving region's mode. Palettes affect accents and derived focus colors; neutral
and status colors remain independent.

```html
<section data-mode="dark" data-palette="violet">
  <h2>Release notes</h2>
  <p>This text inherits Violet Dark.</p>
  <section data-palette="green">
    <h3>Reviewed changes</h3>
    <p>Green retains the inherited dark mode.</p>
    <section data-mode="auto" data-palette="orange">
      <h4>System-preference review</h4>
      <label for="review-title">Review title</label>
      <input id="review-title" value="Documentation review">
    </section>
  </section>
</section>
```

Theme precedence is local:

1. The root supplies defaults or its configured values.
2. Each valid local attribute replaces only its own dimension. Unconfigured children
   inherit the nearest configured ancestor; ancestors and unrelated siblings are unchanged.
3. The demo's later `demo` layer lets its native radio controls override root attributes
   during preview. Those selectors target only the root, so explicit child attributes
   remain independent. Omit `demo.css` in consuming documents.

A palette boundary deliberately recomputes the default accent, hover, and focus aliases.
Complete root overrides of those aliases inherit through ordinary and mode-only regions;
override them on the desired palette boundary to customize its colors. Manually changing
hue/chroma on an arbitrary descendant without a palette attribute does not rebind inherited
aliases. Use a palette boundary with local primitive overrides, or set complete color tokens.

No script or persistence service is involved. CSS-only demo choices are not automatically
persisted between page loads; browser form-state restoration may differ.

## Live scoped example

This semantic section forces Violet Dark. Its nested Green section keeps the dark
mode, changes the accent palette and preserves the parent's inherited surface.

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

## Override related values together

Use [public tokens](@/tokens.md) in author CSS. Color tokens use `light-dark()` and
OKLCH; coordinate foreground, background, hover, border and focus colors, then review
painted contrast in both modes. Alias rebinding is local to palette boundaries.
[Print styling](@/print.md) intentionally chooses light control schemes independently
of the screen palette.
