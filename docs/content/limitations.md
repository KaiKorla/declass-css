+++
title = "Known limitations"
description = "What declass-css leaves to the browser and page author."
template = "page.html"
weight = 110
+++

## A document foundation

The framework provides [document layout patterns](@/layout-media.md), including
an optional outer aside. Supply your own application shells, arbitrary column
layouts, sticky toolbars and behavior for custom widgets. For wide tables,
provide [a scrollable region](@/layout-media.md#deliberate-wide-content-containment)
where the data requires it.

## Native behavior remains native

Your application owns submission, persistence, error messages and any custom
focus management. Browsers own native controls, dialogs and popovers. An
embedded document has its own stylesheet and accessibility requirements.

## Token inheritance has boundaries

Set tokens where the consuming rules apply. See
[customization and inheritance](@/tokens.md#customization-and-inheritance)
for root-only properties and palette alias behavior.

## Browser and accessibility evidence is bounded

Check [browser compatibility](@/compatibility.md) for tested behavior and
known gaps. Conformance depends on your content, customization and complete
user flows. Use the [accessibility checklist](@/accessibility.md) when testing.

## Print and international content need review

Review [print output](@/print.md) in the target browsers. Font coverage,
shaping and optional hyphenation depend on the platform. The
[internationalization guide](@/internationalization.md) covers horizontal
left-to-right and right-to-left documents.
