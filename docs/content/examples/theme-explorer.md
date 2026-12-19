+++
title = "Theme Explorer"
description = "Compare the four built-in accent palettes in light and dark modes."
template = "page.html"
weight = 0

[extra]
label = "Theme Explorer"
review_anchor = "theme-explorer-page"
+++

The [Themes guide](@/themes.md) describes the framework's theme attributes.
Use the radios here to change the preview. Tab between groups and use the
arrow keys to move within a group. If an arrow stops at the end of a group,
use the opposite arrow to move back.

<section id="theme-explorer" aria-labelledby="explorer-options">
  <h2 id="explorer-options">Preview options</h2>

  <fieldset>
    <legend>Color mode</legend>
    <label><input id="explorer-light" type="radio" name="explorer-mode" checked> Light</label>
    <label><input id="explorer-dark" type="radio" name="explorer-mode"> Dark</label>
  </fieldset>

  <fieldset>
    <legend>Accent palette</legend>
    <label><input id="explorer-blue" type="radio" name="explorer-palette"> Blue</label>
    <label><input id="explorer-green" type="radio" name="explorer-palette"> Green</label>
    <label><input id="explorer-violet" type="radio" name="explorer-palette" checked> Violet</label>
    <label><input id="explorer-orange" type="radio" name="explorer-palette"> Orange</label>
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

## How selection works

Example CSS uses `:has()` and `:checked` to apply the selected mode and the
v1.0.0 hue and chroma values to the preview. The framework derives accent
and focus colors at the preview's palette boundary. The outer page and radio
controls keep the documentation theme. The radio labels wrap above the preview, and a small border and
padding mark its edge. The choices apply to this page only.
