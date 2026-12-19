+++
title = "Design philosophy"
description = "Semantic HTML, native browser behavior and a limited document layout."
template = "page.html"
weight = 20
+++

## Semantic HTML first

Choose elements for what they mean. Headings describe hierarchy, `nav` marks
navigation and `aside` holds supplementary content. Use ARIA for accessible
names and states. declass-css styles these elements without a vocabulary of
framework classes.

## Keep the browser in charge

Forms, disclosures, dialogs and popovers retain their native behavior. The
stylesheet supplies presentation and leaves interaction, validation and
application workflows to the browser and the author. Native appearance and
behavior vary across [browsers and platforms](@/compatibility.md).

## Make customization explicit

Use [design tokens](@/tokens.md) for values such as type, color and spacing.
Use [theme attributes](@/themes.md) to scope color mode or accent palette.
The [loading and cascade reference](@/reference/_index.md#loading-and-cascade)
explains how to apply your own CSS.

## Leave application layout to the author

The [layout guide](@/layout-media.md) covers the centered document region,
optional outer aside, article collections and responsive header navigation.
Supply your own layout for dashboards, fixed toolbars and application shells.
