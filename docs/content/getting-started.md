+++
title = "Getting started"
description = "Link one stylesheet, then open a complete HTML page."
template = "page.html"
weight = 10

[extra]
document_title = "Get started"
review_anchor = "getting-started"
+++

## Choose a delivery form

Download `declass.css` or `declass.min.css` from
[GitHub Releases](https://github.com/KaiKorla/declass-css/releases), the source
for release downloads and `SHA256SUMS`. Both files are complete standalone
stylesheets. Choose the readable or minified file and link it once.

1. Save the stylesheet in your project folder.
2. Copy the following into `index.html` in the same folder.
3. Open `index.html` in a browser.

If you chose the minified file, change the stylesheet link to `declass.min.css`.

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Field notes</title>
  <link rel="stylesheet" href="declass.css">
</head>
<body>
  <main>
    <h1>Field notes</h1>
    <p>A short record of plants observed on the river trail.</p>
  </main>
</body>
</html>
```

The page uses the framework's default type, spacing and color mode. If it shows
browser defaults, check that the stylesheet filename and path match the file
you saved.

## Load native modules directly

To use source from a release tag, keep the full nine-file `src/` directory and
link its entry point instead of the standalone stylesheet:

```html
<link rel="stylesheet" href="src/semantic.css">
```

Keep the eight imported files next to `semantic.css` and retain the root
`LICENSE` when redistributing the source. The entry point provides the
[loading and cascade contract](@/reference/_index.md#loading-and-cascade).
Both delivery forms include themes and print styles.

## Customize with author CSS

Load your stylesheet after declass-css:

```html
<link rel="stylesheet" href="declass.css">
<link rel="stylesheet" href="site.css">
```

For example, set the maximum width of `main` in `site.css`:

```css
:root {
  --declass-main-width: 65ch;
}
```

See the [token reference](@/tokens.md) for supported values, defaults and
inheritance rules.

## Plan for real content

Use [native HTML elements](@/elements.md) for structure and interaction.
Review [browser requirements](@/compatibility.md) and use the
[accessibility checklist](@/accessibility.md) with your content.
