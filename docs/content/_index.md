+++
title = "Style HTML. Not classes."
description = "declass-css gives semantic HTML readable type, native controls, responsive document layouts and print styles. Link one stylesheet and write HTML."
template = "section.html"
page_template = "page.html"
sort_by = "weight"

[extra]
review_anchor = "introduction"
+++

<span id="native-css-for-semantic-html"></span>

[**Get started**](@/getting-started.md) · [Explore examples](@/examples/_index.md)

## HTML in use

Try the native disclosure below, open the
[complete trail article](@/examples/article.md), or compare palettes and modes
in the [Theme Explorer](@/examples/theme-explorer.md).

<section aria-labelledby="trail-showcase">
  <h3 id="trail-showcase">Willow Loop trail notes</h3>
  <p>Two of three trail sections have been checked after the rain.</p>
  <label for="trail-check">Trail sections checked</label>
  <progress id="trail-check" max="3" value="2">2 of 3</progress>
  <details>
    <summary>Conditions at the footbridge</summary>
    <p>The upper gravel path is dry. The clay beyond the bridge is still soft.</p>
  </details>
</section>

## Build on the document

- **Semantic markup.** Headings, landmarks and native controls keep their meaning.
- **One stylesheet.** Use it without framework classes, JavaScript or a build step.
- **Adjustable defaults.** Set [design tokens](@/tokens.md) and [theme attributes](@/themes.md) in your own document.

<span id="guides"></span>

## Find your next step

[Read the guides](@/guides/_index.md) for authoring and testing a document.
Use the [reference](@/reference/_index.md) to look up loading and customization,
or check [browser compatibility](@/compatibility.md) before choosing a feature.
