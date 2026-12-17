+++
title = "Getting started"
description = "Link one stylesheet and write ordinary semantic HTML."
template = "page.html"
weight = 10
+++

## Choose a delivery form

Copy a reviewed `declass.css` or `declass.min.css` build beside your HTML. The readable
and minified sheets are standalone alternatives; link one of them once per page.
Consumers need no package installation, runtime JavaScript or compilation.

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>A readable document</title>
    <link rel="stylesheet" href="declass.css">
  </head>
  <body>
    <header><h1>A readable document</h1></header>
    <main>
      <article>
        <h2>Start with the content</h2>
        <p>Ordinary elements, styled without classes.</p>
        <label for="name">Your name</label>
        <input id="name" name="name" autocomplete="name">
      </article>
    </main>
    <footer><p>Built with semantic HTML.</p></footer>
  </body>
</html>
```

Download the standalone CSS and LICENSE from the
[stable release](https://github.com/KaiKorla/declass-css/releases/tag/v1.0.0).
Maintainers can also generate both sheets from a checkout with locked
development dependencies.

```sh
npm ci
npm run build
```

Outputs are `build/declass.css` and `build/declass.min.css`; they are ignored generated
assets. Copy the selected file into the consuming site during your own build or
packaging step. See [build and testing](@/development/build-testing.md) for verification.

## Load native modules directly

Alternatively, copy the entire nine-file `src/` directory with the root MIT
`LICENSE` and link its entry point:

```html
<link rel="stylesheet" href="src/semantic.css">
```

Keep the eight neighboring modules and relative paths intact. Include the
[canonical MIT notice](@/development/licensing.md#license-delivery) when
redistributing the modules. Do not load a standalone
sheet and the modular entry point together. Both delivery forms include themes and
print rules; there is no separate print stylesheet to install.

## Customize with author CSS

Load your own stylesheet after the framework and override public tokens:

```html
<link rel="stylesheet" href="declass.css">
<link rel="stylesheet" href="site.css">
```

When upgrading from the former namespace, migrate your overrides and references
with the stylesheet; see the [breaking namespace migration](@/tokens.md#breaking-namespace-migration).

All 53 public `--declass-` tokens and their defaults are documented in
[token reference](@/tokens.md). Override tokens in an author stylesheet after the framework:

```css
:root {
  --declass-content-width: 75rem;
  --declass-main-width: 70ch;
  --declass-radius-md: 0.375rem;
  --declass-accent-hue: 155;
  --declass-accent-chroma: 0.10;
}
```

Colors use `light-dark()` / `oklch()` pairs. Set related colors coherently and
remeasure contrast after customization; alias rebinding and inheritance are local
to documented boundaries. Unlayered normal author CSS overrides normal framework
rules. Do not copy the optional demo theme-control stylesheet into consuming pages.

## Plan for real content

Set the document language, provide labels and alternatives, and keep a logical heading
hierarchy. Use [native elements](@/elements.md), [scoped themes](@/themes.md) and
[layout guidance](@/layout-media.md) as needed. Review [browser requirements](@/compatibility.md)
and [accessibility protocols](@/accessibility.md) with your actual content.
