+++
title = "Theme Explorer"
description = "Compare the four built-in accent palettes in light and dark modes."
template = "page.html"
weight = 0

[extra]
label = "Theme Explorer"
review_anchor = "theme-explorer-page"
+++

Tab between radio groups and use the arrow keys to select an option.

<section id="theme-explorer" aria-labelledby="explorer-options">
  <h2 id="explorer-options">Preview options</h2>

  <fieldset>
    <legend>Color mode</legend>
    <label><input id="explorer-light" type="radio" name="explorer-mode" checked> Light</label>
    <label><input id="explorer-dark" type="radio" name="explorer-mode"> Dark</label>
  </fieldset>

  <fieldset>
    <legend>Accent palette</legend>
    <label><input id="explorer-blue" type="radio" name="explorer-palette"> <span data-palette="blue">Blue</span></label>
    <label><input id="explorer-green" type="radio" name="explorer-palette"> <span data-palette="green">Green</span></label>
    <label><input id="explorer-violet" type="radio" name="explorer-palette" checked> <span data-palette="violet">Violet</span></label>
    <label><input id="explorer-orange" type="radio" name="explorer-palette"> <span data-palette="orange">Orange</span></label>
  </fieldset>

  <section id="theme-preview" aria-labelledby="explorer-preview" data-mode="light" data-palette="violet">
    <h3 id="explorer-preview">Trail survey preview</h3>
    <p><a href="#explorer-options">Back to preview options</a></p>
    <form autocomplete="off">
      <label for="explorer-note">Survey note</label>
      <input id="explorer-note" type="text" value="Footbridge clear">
      <label><input type="checkbox" checked> Upper path checked</label>
      <button type="reset">Reset practice fields</button>
    </form>
    <label for="explorer-progress">Survey progress</label>
    <progress id="explorer-progress" value="2" max="3">2 of 3</progress>
    <p>Two of three trail sections checked.</p>
  </section>
</section>

<span id="how-selection-works"></span>

## Use a theme in your HTML

Set the attributes on `html` for the whole page or on an existing region to
theme it independently. This example gives just the trail notes a dark mode
and green accents.

```html
<section data-mode="dark" data-palette="green">
  <h2>Trail notes</h2>
  <p>The upper gravel path is dry.</p>
</section>
```

In the explorer, CSS applies the selected mode and palette only to the
preview. See the [Themes guide](@/themes.md) for inheritance and customization.
