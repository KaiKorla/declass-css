+++
title = "Supported HTML elements"
description = "Document elements, native controls, tables and overlays."
template = "page.html"
weight = 30
+++

## Native coverage

| Content | What declass-css styles |
| --- | --- |
| Documents | Headings, paragraphs, links, lists, descriptions, quotations, text annotations, figures and captions |
| Code | `code`, `kbd`, `samp` and scrollable `pre` blocks that retain whitespace on screen |
| Forms | Labels, fieldsets, legends, buttons, common inputs, selects, textareas and output |
| Data | Tables with native formatting and header associations, `progress` and `meter` |
| Interaction | `details` and `summary`, native `dialog`, and elements with `popover` |

Elements without dedicated styling use their browser defaults and ordinary
inheritance. See the [layout guide](@/layout-media.md) for landmarks and media.

## Label native controls

Associate every control with a label. Use a fieldset and legend for related
choices. This form expects a real `/contact` endpoint when used on your site.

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

The stylesheet marks inputs, selects and textareas that match native
`:user-invalid` or have a nonempty `aria-invalid` value other than `false`.
Provide associated text for custom errors and clear the state when corrected.
Readonly inputs and textareas use a dashed border and alternate surface.
Disabled controls retain native disabled behavior.

## Use native disclosures and measurements

Use `summary` as the first child of `details`. The browser handles activation
and open state. Show essential measurement values as text alongside native
indicators, including for print.

```html
<details>
  <summary>Download status</summary>
  <label for="download-progress">Download progress</label>
  <progress id="download-progress" value="60" max="100">60%</progress>
  <p>60% downloaded.</p>
</details>
```

## Keep tabular structure

Use a caption to identify the table and header cells to convey row and column
relationships.

```html
<table>
  <caption>Reading list</caption>
  <thead>
    <tr><th scope="col">Document</th><th scope="col">Status</th></tr>
  </thead>
  <tbody>
    <tr><th scope="row">Introduction</th><td>Ready to read</td></tr>
  </tbody>
</table>
```

If a table needs to scroll, see
[wide-content containment](@/layout-media.md#deliberate-wide-content-containment).

## Progressive native overlays

The browser owns opening, dismissal and focus behavior. A modal dialog and a
nonmodal popover have different interaction models. Keep essential information
reachable if an invoker is unsupported.

```html
<button type="button" commandfor="help-dialog" command="show-modal">Open help</button>
<dialog id="help-dialog" aria-labelledby="help-title">
  <h2 id="help-title">Help</h2>
  <p>Enter the email address where you want to receive replies.</p>
  <form method="dialog"><button>Close help</button></form>
</dialog>

<button type="button" popovertarget="extra-help">More information</button>
<div id="extra-help" popover>
  <p>You can change your email address later.</p>
  <button type="button" popovertarget="extra-help" popovertargetaction="hide">Close information</button>
</div>
```

Check [compatibility](@/compatibility.md) and test opening, moving focus,
closing and returning to the document in your target browsers.
