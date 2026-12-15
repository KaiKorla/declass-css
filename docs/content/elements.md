+++
title = "Supported HTML elements"
description = "Practical native document, form, disclosure and overlay examples."
template = "page.html"
weight = 30
+++

## Native coverage

- Documents: `html`, `body`, `main`, landmarks, sections, articles, asides, figures,
  captions, and responsive media.
- Text: headings, paragraphs, links, lists, definition lists, quotations, emphasis,
  abbreviations, edits, highlights, subscripts, superscripts, and native text semantics.
  The fixture includes `dfn`, `q`, `var`, and `bdi`; elements without dedicated rules
  retain their browser defaults.
- Code: `code`, `pre`, `kbd`, and `samp`; preformatted blocks retain whitespace and
  their own horizontal overflow behavior.
- Forms: labels, buttons, common input types, textareas, selects, native choice/range/file
  controls, fieldsets, legends, output, datalist suggestions, grouped options, and multiple
  selection. Rich choice labels retain normal inline text flow. Valid alternative
  label/form associations do not require a framework-specific wrapper convention.
- Data and interaction: native tables/captions, `details`/`summary`, `progress`, `meter`,
  dialogs, and elements with the native `popover` attribute.

Dialog/popover presentation is progressive enhancement. The browser owns hidden/open
state, top-layer placement, dismissal, and modality. Surface styling does not force
hidden elements to display or recreate native behavior. The demo opens its dialog using
native `commandfor` / `command="show-modal"` and closes it with `form method="dialog"`.
Popover buttons use `popovertarget`. Declarative invoker support varies; see the
[browser limitations](@/compatibility.md) for executed interaction checks and browser limits.

Inline `code`, `kbd`, and `samp` pair their neutral surface with a matching foreground,
including inside buttons. Nested keyboard notation and preformatted transcripts inherit
the surrounding code size instead of repeatedly shrinking.

ARIA supplies real accessible names and states. It does not request a card, sidebar,
scrolling container, or other presentation. Navigation lists keep their structure and
markers; tables keep the native table formatting model.

## Label native controls

Use normal label and fieldset relationships; no framework wrapper is required.
Provide a real application endpoint when using a form in your own site.

```html
<form action="/contact" method="post">
  <fieldset>
    <legend>Contact details</legend>
    <label for="email">Email address</label>
    <input id="email" name="email" type="email" autocomplete="email" required>
    <label><input name="updates" type="checkbox"> Send project updates</label>
  </fieldset>
  <button type="submit">Send details</button>
</form>
```

Required fields receive invalid-state styling after user interaction via native
`:user-invalid`; an authored nonempty `aria-invalid` value other than `false` also
receives a boundary. CSS does not provide, clear or announce an error explanation.
Readonly fields use a dashed border and alternate surface; disabled controls retain
native disabled behavior.

## Use native disclosures and measurements

```html
<details>
  <summary>What does the stylesheet include?</summary>
  <p>Typography, native forms, scoped colors and print defaults.</p>
</details>
<label for="download-progress">Download progress</label>
<progress id="download-progress" value="60" max="100">60%</progress>
<p>60% downloaded.</p>
```

Preserve visible essential measurement values, including in print. Native painting
and announcements vary; a static value does not establish live-update behavior.

## Keep tabular structure

```html
<table>
  <caption>Example reading list</caption>
  <thead><tr><th scope="col">Document</th><th scope="col">Status</th></tr></thead>
  <tbody><tr><th scope="row">Introduction</th><td>Ready to read</td></tr></tbody>
</table>
```

Tables retain native formatting and header associations. Deliberately provide an
accessible overflow region for genuinely wide data; a role or `tabindex` does not
create scrolling. See [responsive layout](@/layout-media.md).

## Progressive native overlays

```html
<button commandfor="help-dialog" command="show-modal">Open help</button>
<dialog id="help-dialog" aria-labelledby="help-title">
  <h2 id="help-title">Help</h2>
  <p>The browser owns modal behavior.</p>
  <form method="dialog"><button>Close help</button></form>
</dialog>
<button popovertarget="more-help">More information</button>
<aside id="more-help" popover>
  <p>This popover is nonmodal supplementary information.</p>
  <button popovertarget="more-help" popovertargetaction="hide">Close information</button>
</aside>
```

Declarative dialog invokers have their own browser requirements; styling cannot make
an unsupported command work. A popover does not imply trapped focus or a dialog
announcement. Check [compatibility](@/compatibility.md) and real keyboard behavior.
