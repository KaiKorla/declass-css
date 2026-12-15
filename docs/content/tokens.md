+++
title = "Design tokens"
description = "All 53 public custom properties, source defaults and inheritance boundaries."
template = "page.html"
weight = 50
+++

The project exposes **53** public custom properties with source defaults
in `src/tokens.css`. The modular and standalone stylesheets expose
the same API; the readable and minified build must retain their behavior. The reference
describes native source defaults; compiler serialization may differ without changing
their CSS meaning. Whitespace in multiline defaults below is collapsed for readability.

Each definition gives the native source default and its intended customization.
Names, values and explanations remain in normal document flow at narrow widths.

## Breaking namespace migration

T03 migrates all 49 public names from `--sf-<suffix>` to `--declass-<suffix>`
for v1.0.0. Suffixes, defaults, dependencies and inheritance are unchanged. Update
consumer custom-property declarations and `var()` references together with the
framework stylesheet. There are no legacy aliases or fallbacks: old-name overrides
no longer customize the framework. The examples below use the implemented namespace.

### Page-width migration (T04.9a)

Following T03, T04.9a intentionally changes `--declass-content-width` from a `70ch`
body/overlay measure to the common content-region maximum, defaulting to `75rem`.
Four new width tokens bring the inventory to 53; all other defaults are preserved.
Native overlays now have an independent internal `70ch` maximum, unaffected by any
page-width token. Consumers that need a narrower reading measure can set
`--declass-main-width: 70ch` separately. Review existing content-width overrides:
they now bound main and the optional outer aside's common region, not the body.
See the [implemented layout contract](@/layout-media.md#document-layout-and-navigation).

## Customization and inheritance

Put overrides in an author stylesheet loaded after the framework. Normal unlayered CSS
overrides normal framework declarations. Use valid CSS values of the type described
below; CSS does not validate token assignments when they are declared. An incompatible
value can invalidate the property that consumes it.

```css
:root {
  --declass-content-width: 75rem;
  --declass-main-width: 70ch;
  --declass-font-sans: system-ui, sans-serif;
  --declass-space-8: 2.5rem;
}

section[data-palette="green"] {
  --declass-accent-hue: 165;
  --declass-accent-chroma: 0.10;
}
```

All tokens are ordinary inherited custom properties. A local override affects only
properties that consume that token on the element or its descendants. It cannot resize
an ancestor, and inherited computed properties such as `font-family` and `line-height`
are not recomputed just because a descendant changes a token. Set the corresponding
CSS property in your own stylesheet when a region needs that behavior. Root overrides
are the default customization path.

`data-mode="auto|light|dark"` selects the receiving region's color scheme. Each
`light-dark(light, dark)` color below follows that scheme. `auto` uses the system/browser
preference, even inside a forced-mode ancestor. `data-palette="blue|green|violet|orange"`
changes only the accent primitives and rebinds three dependent aliases. Other tokens
inherit through palette and mode boundaries without new declarations. Theme selectors
do not reset consumer typography, layout, spacing, or non-accent color tokens.

Print deliberately substitutes black text, transparent surfaces, restrained borders,
and light native controls at the property level. Token values remain available, but
screen color, spacing, heading-size, control-size, and reading-width customization does
not guarantee the same printed result. See [print support](@/print.md).

## Neutral, status, and highlight colors

These 14 tokens accept complete CSS colors. The defaults follow mode independently of
the selected accent palette. Override related foreground/background/border pairs
coherently and verify contrast, including hover, focus, disabled states, and scoped modes.
An ordinary descendant color-token override only affects rules that actually consume it;
it does not by itself apply a new foreground or background to an arbitrary container.

`--declass-color-bg`
:   **Default:** `light-dark(oklch(99% 0.003 255), oklch(18% 0.012 255))`

    Document and explicit mode-boundary background; also the focus indicator backing. Keep compatible with foreground and focus colors.

`--declass-color-fg`
:   **Default:** `light-dark(oklch(25% 0.018 255), oklch(93% 0.008 255))`

    Primary text and control text. Coordinate with base and raised surfaces.

`--declass-color-muted`
:   **Default:** `light-dark(oklch(45% 0.018 255), oklch(75% 0.015 255))`

    Secondary text, captions, placeholders, and document footer text. Maintain readable text contrast.

`--declass-color-surface`
:   **Default:** `light-dark(oklch(100% 0 0), oklch(23% 0.014 255))`

    Editable controls and native overlay surfaces. Pair with foreground and strong borders.

`--declass-color-surface-alt`
:   **Default:** `light-dark(oklch(95% 0.008 255), oklch(27% 0.016 255))`

    Code, readonly fields, and table header/footer surfaces. Keep text readable on this surface.

`--declass-color-border`
:   **Default:** `light-dark(oklch(82% 0.012 255), oklch(43% 0.018 255))`

    General separators and content borders. Tune separately from interactive control boundaries.

`--declass-color-border-strong`
:   **Default:** `light-dark(oklch(54% 0.018 255), oklch(65% 0.018 255))`

    Editable-control, keyboard-key, and overlay borders. Preserve distinguishable control boundaries.

`--declass-color-on-accent`
:   **Default:** `light-dark(oklch(99% 0 0), oklch(16% 0.012 255))`

    Button text on accent and accent-hover fills, and current-page header link text on the accent fill. Recheck both fills when changing a palette. This token is not recomputed by palette changes.

`--declass-color-success`
:   **Default:** `light-dark(oklch(42% 0.10 155), oklch(80% 0.10 155))`

    Inserted text (`ins`) and available success semantics. Do not rely on color alone to convey meaning.

`--declass-color-warning`
:   **Default:** `light-dark(oklch(43% 0.09 75), oklch(83% 0.12 75))`

    Public warning color available to consumer CSS; no current framework rule consumes it. Set explanatory content independently.

`--declass-color-danger`
:   **Default:** `light-dark(oklch(43% 0.15 25), oklch(80% 0.10 25))`

    Deleted text (`del`) and invalid-control borders. Coordinate with surfaces and explanatory error text.

`--declass-color-info`
:   **Default:** `light-dark(oklch(43% 0.10 235), oklch(80% 0.10 235))`

    Public informational color available to consumer CSS; no current framework rule consumes it. It does not create an information component.

`--declass-color-mark-bg`
:   **Default:** `light-dark(oklch(93% 0.09 90), oklch(35% 0.055 90))`

    Highlighted text (`mark`) background. Customize with its foreground.

`--declass-color-mark-fg`
:   **Default:** `light-dark(oklch(26% 0.025 90), oklch(95% 0.04 90))`

    Highlighted text (`mark`) foreground. Customize with its background.


## Accent primitives and dependent aliases

These five public tokens are configuration points, including the three aliases; an alias
is not an internal-only variable. Root defaults are blue. Palette attributes set the
following primitives at their boundary:

| Palette | `--declass-accent-hue` | `--declass-accent-chroma` |
| --- | --- | --- |
| `blue` | `255` | `0.14` |
| `green` | `155` | `0.10` |
| `violet` | `300` | `0.14` |
| `orange` | `50` | `0.13` |


`--declass-accent-hue`
:   **Default:** `255`

    OKLCH hue number. Change with chroma on the root or a palette boundary to alter accents; neutrals and statuses retain their own colors. Palette attributes set their own local value.

`--declass-accent-chroma`
:   **Default:** `0.14`

    OKLCH chroma number. Adjust with hue and check gamut and contrast. Palette attributes set their own local value.

`--declass-color-accent`
:   **Default:** `light-dark(oklch(43% var(--declass-accent-chroma) var(--declass-accent-hue)), oklch(80% var(--declass-accent-chroma) var(--declass-accent-hue)))`

    Links, buttons, quotation borders, and native accent-color. Accepts a complete color override; coordinate with button text and hover color.

`--declass-color-accent-hover`
:   **Default:** `light-dark(oklch(36% var(--declass-accent-chroma) var(--declass-accent-hue)), oklch(86% var(--declass-accent-chroma) var(--declass-accent-hue)))`

    Hover/active links and buttons. Accepts a complete color override and must stay readable against its backgrounds and button text.

`--declass-focus-color`
:   **Default:** `var(--declass-color-accent)`

    Visible keyboard-focus outline. Accepts a complete color override; inspect it against adjacent surfaces and the `--declass-color-bg` backing.


The accent, accent-hover, and focus aliases are declared on the root and every recognized
palette boundary. They resolve their `var()` dependencies at that declaration boundary.
A complete root alias override inherits through ordinary and mode-only descendants.
A descendant palette boundary explicitly declares the default aliases again, so apply
your complete alias override there too when desired. A hue/chroma override on an
arbitrary descendant without a palette attribute does not recompute an inherited alias.

Mode changes select the light/dark branch without changing hue/chroma. An explicit
single-color override remains that same color in either mode; use `light-dark()` when
you want separate colors. Changing only `--declass-color-accent` does not automatically create
a matching hover color. A local focus-color override affects the local focus rule;
a local accent override affects native accent-color where a rule sets that property.

## Typography

These 14 defaults are independent of mode and palette. Use valid font stacks, font-size
values, or unitless line-height numbers as indicated. The chosen system fonts vary by
platform; the framework bundles no font files.

`--declass-font-sans`
:   **Default:** `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`

    Sans-serif stack primitive. Root changes feed `--declass-font-body`; a descendant change alone does not recompute the inherited body alias.

`--declass-font-mono`
:   **Default:** `ui-monospace, "SFMono-Regular", Consolas, "Liberation Mono", monospace`

    Font stack consumed by `code`, `kbd`, `pre`, and `samp`. A regional override applies to those descendants.

`--declass-font-body`
:   **Default:** `var(--declass-font-sans)`

    Body-font alias consumed by `font-family` on `html`; controls inherit the resulting font. Root customization changes document typography. For a region, also set its `font-family`.

`--declass-font-size-base`
:   **Default:** `clamp(1rem, 0.95rem + 0.25vw, 1.125rem)`

    Font size consumed on `body`. Root customization changes the document base; a descendant override alone cannot change the ancestor body's size.

`--declass-font-size-sm`
:   **Default:** `0.875em`

    Relative size for `small`, captions, and figure captions. Keep small text readable; a regional override affects those consumers.

`--declass-font-size-h1`
:   **Default:** `clamp(2rem, 1.5rem + 2vw, 3rem)`

    Level-one heading size. Accepts a valid font-size value, including fluid CSS functions.

`--declass-font-size-h2`
:   **Default:** `clamp(1.75rem, 1.5rem + 1vw, 2.25rem)`

    Level-two heading size. Customize the visual hierarchy without changing semantic heading levels.

`--declass-font-size-h3`
:   **Default:** `clamp(1.5rem, 1.375rem + 0.5vw, 1.75rem)`

    Level-three heading size. A regional override affects matching headings.

`--declass-font-size-h4`
:   **Default:** `1.25rem`

    Level-four heading size. A regional override affects matching headings.

`--declass-font-size-h5`
:   **Default:** `1.125rem`

    Level-five heading size. A regional override affects matching headings.

`--declass-font-size-h6`
:   **Default:** `1rem`

    Level-six heading size. A regional override affects matching headings.

`--declass-line-height-body`
:   **Default:** `1.6`

    Unitless document line height consumed on `html` and inherited. For a local change, also set `line-height` on the region.

`--declass-line-height-heading`
:   **Default:** `1.2`

    Unitless heading line height. A regional override affects matching headings.

`--declass-line-height-code`
:   **Default:** `1.5`

    Unitless `pre` line height. Change with long-code readability in mind.


## Spacing

These eight tokens are mode/palette independent and accept CSS lengths. They inherit
into local consumers, so changing a step can affect several element types. Prefer
nonnegative values and inspect wrapping, zoom, and focus clearance after customization.
Print supplies separate spacing for many of these elements.

`--declass-space-1`
:   **Default:** `0.25rem`

    Tight list, mark, color-input, choice-label, and navigation-row spacing.

`--declass-space-2`
:   **Default:** `0.5rem`

    Small control padding, label gaps, choice spacing, and inline-region spacing.

`--declass-space-3`
:   **Default:** `0.75rem`

    Labels, control inline padding, table cells, and disclosure spacing.

`--declass-space-4`
:   **Default:** `1rem`

    Paragraph/list spacing, standard padding, and smaller landmark spacing.

`--declass-space-6`
:   **Default:** `1.5rem`

    Forms, fieldsets, figures, code/table margins, lists, quotations, and overlay padding.

`--declass-space-8`
:   **Default:** `2rem`

    Main/document-landmark padding, section/article/aside margins, heading spacing, and header-navigation column gaps.

`--declass-space-12`
:   **Default:** `3rem`

    Public larger spacing step available to consumer CSS; no current framework rule consumes it.

`--declass-space-16`
:   **Default:** `4rem`

    Largest spacing step. Also caps the image size of the linked logo in responsive navigation.


## Borders, focus geometry, and layout

These twelve tokens are mode/palette independent. Geometry accepts CSS lengths.
Supported width values are listed per token below. Math functions are supported
when their result is a supported type for the token. Gutter also accepts fluid
lengths. Inheritance is local to the rule consuming
the value: changing a token on a descendant cannot resize an ancestor. Set page-wide
widths on `:root` or `body`. Only gutter, not a page-width token, affects overlay clearance.

`--declass-radius-sm`
:   **Default:** `0.25rem`

    Text-code, editable-control, and button corner radius. Use a nonnegative radius.

`--declass-radius-md`
:   **Default:** `0.5rem`

    Code-block, fieldset, and overlay corner radius. Use a nonnegative radius.

`--declass-border-width`
:   **Default:** `1px`

    Common border thickness and focus-backing extension. Keep boundaries discernible and recheck control sizing.

`--declass-focus-width`
:   **Default:** `3px`

    Keyboard-focus outline width and backing extent. Avoid suppressing the visible indicator.

`--declass-focus-offset`
:   **Default:** `3px`

    Keyboard-focus outline offset and backing extent. Check clipping and neighboring controls when changing it.

`--declass-control-size`
:   **Default:** `2.75rem`

    Minimum block size for applicable controls, navigation links, summaries, and wrapping choice labels. Also sets the minimum inline size of header navigation links and the responsive summary. It does not set every native control's size or guarantee every target's area.

`--declass-nav-width`
:   **Default:** `100%`

    Requested inner header width as a nonnegative length or percentage. Percentages use the available page width after gutters. The header background spans the full page.

`--declass-content-width`
:   **Default:** `75rem`

    Maximum common region for main and the optional outer aside as a nonnegative length or percentage. Percentages use the available page width after gutters. The region is capped by that width and the body remains full width.

`--declass-main-width`
:   **Default:** `100%`

    Maximum requested main width as a nonnegative length or `100%`. With `100%`, main fills the space left by the aside and gap on desktop, or the entire common region when stacked or alone.

`--declass-aside-width`
:   **Default:** `15rem`

    Requested width of a direct body aside as a nonnegative length. The desktop track is capped by the common region minus the gap. On narrow screens the aside is centered and capped by the common region. Nested asides are unaffected.

`--declass-footer-width`
:   **Default:** `100%`

    Requested inner footer width as a nonnegative length or percentage. Percentages use the available page width after gutters. The footer background spans the full page.

`--declass-gutter`
:   **Default:** `clamp(1rem, 3vw, 2rem)`

    Body and chrome content insets and overlay viewport clearance. Keep enough room at narrow widths and high zoom.


## Public API and stability review

All 53 names above are public, including the currently unconsumed warning, info and
space-12 tokens. They remain available for consumer styles. Private desktop layout calculations do not add public tokens.
Demo-only selectors, test probes, individual rule structure, and exact platform-native
control geometry are implementation details rather than additional token APIs.

The public theme attributes and their accepted values are documented in the
[usage guide](@/themes.md). The entry point owns the named layer
order; consuming internal modules individually omits that supported loading contract.

This is a pre-1.0 API. Potential future review areas are the boundary-dependent alias
behavior, typography tokens consumed only at the document root/body, public tokens
without current framework consumers, and print's deliberate property overrides. These
are documented constraints, not changes in this task. Any future change to names,
defaults, alias rebinding, or theme values should receive an explicit compatibility
review and version note. T03 changes only the namespace described above; T04.9a
separately adds four width tokens and changes the content-width meaning/default.
