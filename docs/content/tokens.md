+++
title = "Design tokens"
description = "Find a token by purpose, then check its value and where it applies."
template = "page.html"
weight = 50

[extra]
review_anchor = "token-reference"
+++

Both stylesheet delivery forms expose the same 53 public tokens. Each entry
lists its v1.0.0 default and the rules that use it. Use a section link above
or search the page for a token name.

## Customization and inheritance

Declare overrides in your [author stylesheet](@/reference/_index.md#loading-and-cascade).
Use a value that the consuming CSS property accepts. A custom property can
hold a value that becomes invalid when the rule uses it.

```css
:root {
  --declass-main-width: 65ch;
  --declass-font-sans: system-ui, sans-serif;
}
```

Set document-wide tokens on `:root`. A regional override affects rules that
read the token in that region. Properties already computed on an ancestor
inherit their computed values. For example, changing a font token on a
section does not recompute the document font on `html`. Set `font-family`
on the section if it needs its own font.

Color mode selects the branch in `light-dark(light, dark)`. Palette boundaries
redeclare the [accent aliases](#accent-primitives-and-dependent-aliases).
[Print styles](@/print.md) override many consuming properties while the token
values remain available.

## Neutral, status, and highlight colors

Use complete CSS colors for these 14 tokens. The default colors follow the
mode independently of the accent palette. Check foreground, surface and
border contrast together after an override.

`--declass-color-bg` <span id="--declass-color-bg"></span>
:   **Default:** `light-dark(oklch(99% 0.003 255), oklch(18% 0.012 255))`

    Document and explicit mode-boundary background. Also backs the focus outline.

`--declass-color-fg` <span id="--declass-color-fg"></span>
:   **Default:** `light-dark(oklch(25% 0.018 255), oklch(93% 0.008 255))`

    Document and mode-boundary text, editable control text, inline code and overlay text. Also used for ordinary header links.

`--declass-color-muted` <span id="--declass-color-muted"></span>
:   **Default:** `light-dark(oklch(45% 0.018 255), oklch(75% 0.015 255))`

    Table and figure captions, placeholders and global footer text.

`--declass-color-surface` <span id="--declass-color-surface"></span>
:   **Default:** `light-dark(oklch(100% 0 0), oklch(23% 0.014 255))`

    Editable controls, overlays, article cards, the counted sidebar and the responsive navigation panel. Also backs the focused header skip link.

`--declass-color-surface-alt` <span id="--declass-color-surface-alt"></span>
:   **Default:** `light-dark(oklch(95% 0.008 255), oklch(27% 0.016 255))`

    Code, readonly fields, table headers and footers, and highlighted header navigation states. Also used behind counted sidebar links.

`--declass-color-border` <span id="--declass-color-border"></span>
:   **Default:** `light-dark(oklch(82% 0.012 255), oklch(43% 0.018 255))`

    General separators and borders, including document landmarks, tables and code blocks.

`--declass-color-border-strong` <span id="--declass-color-border-strong"></span>
:   **Default:** `light-dark(oklch(54% 0.018 255), oklch(65% 0.018 255))`

    Borders for editable controls, keyboard keys and overlays.

`--declass-color-on-accent` <span id="--declass-color-on-accent"></span>
:   **Default:** `light-dark(oklch(99% 0 0), oklch(16% 0.012 255))`

    Text on accent-filled buttons and current-page header links. Check contrast against both the accent and hover colors; palette attributes leave this value inherited.

`--declass-color-success` <span id="--declass-color-success"></span>
:   **Default:** `light-dark(oklch(42% 0.10 155), oklch(80% 0.10 155))`

    Inserted text (`ins`). Also available to author CSS.

`--declass-color-warning` <span id="--declass-color-warning"></span>
:   **Default:** `light-dark(oklch(43% 0.09 75), oklch(83% 0.12 75))`

    Warning color for author CSS. The framework has no default consumer for this token.

`--declass-color-danger` <span id="--declass-color-danger"></span>
:   **Default:** `light-dark(oklch(43% 0.15 25), oklch(80% 0.10 25))`

    Deleted text (`del`) and invalid-control borders. Pair error styling with an explanation.

`--declass-color-info` <span id="--declass-color-info"></span>
:   **Default:** `light-dark(oklch(43% 0.10 235), oklch(80% 0.10 235))`

    Information color for author CSS. The framework has no default consumer for this token.

`--declass-color-mark-bg` <span id="--declass-color-mark-bg"></span>
:   **Default:** `light-dark(oklch(93% 0.09 90), oklch(35% 0.055 90))`

    Highlighted text (`mark`) background.

`--declass-color-mark-fg` <span id="--declass-color-mark-fg"></span>
:   **Default:** `light-dark(oklch(26% 0.025 90), oklch(95% 0.04 90))`

    Highlighted text (`mark`) foreground.


## Accent primitives and dependent aliases

The root defaults to the blue accent palette. Each palette attribute declares
its own hue and chroma:

| Palette | `--declass-accent-hue` | `--declass-accent-chroma` |
| --- | --- | --- |
| `blue` | `255` | `0.14` |
| `green` | `155` | `0.10` |
| `violet` | `300` | `0.14` |
| `orange` | `50` | `0.13` |


`--declass-accent-hue` <span id="--declass-accent-hue"></span>
:   **Default:** `255`

    OKLCH hue as a number. Change it with chroma at the root or a palette boundary.

`--declass-accent-chroma` <span id="--declass-accent-chroma"></span>
:   **Default:** `0.14`

    OKLCH chroma as a nonnegative number. Check gamut and contrast after changes.

`--declass-color-accent` <span id="--declass-color-accent"></span>
:   **Default:** `light-dark(oklch(43% var(--declass-accent-chroma) var(--declass-accent-hue)), oklch(80% var(--declass-accent-chroma) var(--declass-accent-hue)))`

    Links, buttons, current-page header links, quotation borders and native accent color. Accepts a complete CSS color override.

`--declass-color-accent-hover` <span id="--declass-color-accent-hover"></span>
:   **Default:** `light-dark(oklch(36% var(--declass-accent-chroma) var(--declass-accent-hue)), oklch(86% var(--declass-accent-chroma) var(--declass-accent-hue)))`

    Hover and active colors for ordinary links and buttons. Header links have separate state rules. Accepts a complete CSS color override.

`--declass-focus-color` <span id="--declass-focus-color"></span>
:   **Default:** `var(--declass-color-accent)`

    Focus outline color. Check it against adjacent colors and the `--declass-color-bg` backing.


The root and each recognized palette boundary declare the accent, accent-hover
and focus aliases. Their `var()` dependencies resolve where those aliases are
declared. Complete alias overrides on the root inherit through mode-only
regions. A nested palette declares the aliases again. Override them on that
palette boundary if it needs custom values.

Set hue and chroma on the root for a document-wide change, or on an element
with a recognized palette to change that region:

```css
section[data-palette="green"] {
  --declass-accent-hue: 165;
  --declass-accent-chroma: 0.12;
}
```

A hue or chroma override on an ordinary descendant leaves inherited aliases
as they are. Changing the accent alias alone leaves the hover alias as it is.
A single-color override stays the same in both modes. Use `light-dark()` for
a different color in each mode.

## Typography

Use a font stack, a font-size value or a unitless line-height number as
indicated. System fonts vary by platform.

`--declass-font-sans` <span id="--declass-font-sans"></span>
:   **Default:** `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`

    Sans-serif stack used by `--declass-font-body` where that alias is declared.

`--declass-font-mono` <span id="--declass-font-mono"></span>
:   **Default:** `ui-monospace, "SFMono-Regular", Consolas, "Liberation Mono", monospace`

    Font stack for `code`, `kbd`, `pre` and `samp`.

`--declass-font-body` <span id="--declass-font-body"></span>
:   **Default:** `var(--declass-font-sans)`

    Font stack used by `font-family` on `html`. Controls inherit the resulting font.

`--declass-font-size-base` <span id="--declass-font-size-base"></span>
:   **Default:** `clamp(1rem, 0.95rem + 0.25vw, 1.125rem)`

    Font size on `body` and the basis for article card track width. Use a length or a calculation that resolves to a length for both consumers.

`--declass-font-size-sm` <span id="--declass-font-size-sm"></span>
:   **Default:** `0.875em`

    Font size for `small`, table and figure captions, and counted sidebar links.

`--declass-font-size-h1` <span id="--declass-font-size-h1"></span>
:   **Default:** `clamp(2rem, 1.5rem + 2vw, 3rem)`

    Font size for `h1`.

`--declass-font-size-h2` <span id="--declass-font-size-h2"></span>
:   **Default:** `clamp(1.75rem, 1.5rem + 1vw, 2.25rem)`

    Font size for `h2`.

`--declass-font-size-h3` <span id="--declass-font-size-h3"></span>
:   **Default:** `clamp(1.5rem, 1.375rem + 0.5vw, 1.75rem)`

    Font size for `h3`.

`--declass-font-size-h4` <span id="--declass-font-size-h4"></span>
:   **Default:** `1.25rem`

    Font size for `h4`.

`--declass-font-size-h5` <span id="--declass-font-size-h5"></span>
:   **Default:** `1.125rem`

    Font size for `h5`.

`--declass-font-size-h6` <span id="--declass-font-size-h6"></span>
:   **Default:** `1rem`

    Font size for `h6`.

`--declass-line-height-body` <span id="--declass-line-height-body"></span>
:   **Default:** `1.6`

    Unitless line height declared on `html` and inherited through the document.

`--declass-line-height-heading` <span id="--declass-line-height-heading"></span>
:   **Default:** `1.2`

    Unitless line height for headings.

`--declass-line-height-code` <span id="--declass-line-height-code"></span>
:   **Default:** `1.5`

    Unitless line height for `pre`.


## Spacing

Use nonnegative CSS lengths. Each step can affect several elements where the
value inherits. Check wrapping and focus clearance after changing spacing.

`--declass-space-1` <span id="--declass-space-1"></span>
:   **Default:** `0.25rem`

    Small gaps or padding for list items, highlights, choice labels, color inputs and narrow navigation.

`--declass-space-2` <span id="--declass-space-2"></span>
:   **Default:** `0.5rem`

    Label gaps and padding for controls, summaries and navigation links.

`--declass-space-3` <span id="--declass-space-3"></span>
:   **Default:** `0.75rem`

    Label margins, editable-control inline padding, table-cell padding and disclosure spacing.

`--declass-space-4` <span id="--declass-space-4"></span>
:   **Default:** `1rem`

    Paragraph and heading spacing, fieldset and code padding, and spacing inside landmarks.

`--declass-space-6` <span id="--declass-space-6"></span>
:   **Default:** `1.5rem`

    Common spacing for indented lists, forms, figures, tables, code and article cards.

`--declass-space-8` <span id="--declass-space-8"></span>
:   **Default:** `2rem`

    Page-region spacing, the gap between main and the outer aside, heading spacing and header navigation column gaps.

`--declass-space-12` <span id="--declass-space-12"></span>
:   **Default:** `3rem`

    Larger spacing step for author CSS. The framework has no default consumer for this token.

`--declass-space-16` <span id="--declass-space-16"></span>
:   **Default:** `4rem`

    Maximum block and inline size of the linked logo image in responsive navigation, subject to available width.


## Borders, focus geometry, and layout

Use CSS lengths for geometry and the value types specified below for region
widths. Math functions work when they resolve to a supported type. Set
page-wide widths on `:root` or `body`. The gutter also sets clearance for
native overlays.

`--declass-radius-sm` <span id="--declass-radius-sm"></span>
:   **Default:** `0.25rem`

    Corner radius for inline code, editable controls, buttons and header navigation links.

`--declass-radius-md` <span id="--declass-radius-md"></span>
:   **Default:** `0.5rem`

    Corner radius for code blocks, fieldsets, overlays, article cards and the responsive navigation panel.

`--declass-border-width` <span id="--declass-border-width"></span>
:   **Default:** `1px`

    Common border thickness. Also contributes to the focus backing extent.

`--declass-focus-width` <span id="--declass-focus-width"></span>
:   **Default:** `3px`

    Focus outline thickness. Also contributes to the focus backing extent.

`--declass-focus-offset` <span id="--declass-focus-offset"></span>
:   **Default:** `3px`

    Space between the focused element and its outline. Also contributes to the focus backing extent.

`--declass-control-size` <span id="--declass-control-size"></span>
:   **Default:** `2.75rem`

    Minimum block size for applicable controls, wrapping choice labels, navigation links and summaries. Also sets a minimum inline size for header links and the responsive summary.

`--declass-nav-width` <span id="--declass-nav-width"></span>
:   **Default:** `100%`

    Requested inner header width as a nonnegative length or percentage of page width after gutters. The header background spans the page.

`--declass-content-width` <span id="--declass-content-width"></span>
:   **Default:** `75rem`

    Maximum shared region for main and the outer aside as a nonnegative length or percentage of page width after gutters.

`--declass-main-width` <span id="--declass-main-width"></span>
:   **Default:** `100%`

    Requested maximum main width as a nonnegative length or `100%`. At `100%`, main uses the space left by the aside and gap on desktop, or the full content region when stacked or alone.

`--declass-aside-width` <span id="--declass-aside-width"></span>
:   **Default:** `15rem`

    Requested outer aside width as a nonnegative length. Desktop caps it at the shared width minus the gap. A stacked aside is capped by the available content region.

`--declass-footer-width` <span id="--declass-footer-width"></span>
:   **Default:** `100%`

    Requested inner footer width as a nonnegative length or percentage of page width after gutters. The footer background spans the page.

`--declass-gutter` <span id="--declass-gutter"></span>
:   **Default:** `clamp(1rem, 3vw, 2rem)`

    Space beside the body content and chrome, and viewport clearance for overlays. Accepts a nonnegative length or a fluid length expression.


<span id="public-api-and-stability-review"></span>

## Public configuration

All 53 tokens are available to author CSS. The warning color, info color and
space-12 step have no framework consumers. See also the
[theme attributes](@/themes.md#color-mode-and-palette) and the
[loading and cascade reference](@/reference/_index.md#loading-and-cascade).
