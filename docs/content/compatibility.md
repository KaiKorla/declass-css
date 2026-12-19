+++
title = "Browser compatibility"
description = "Required browser features, tested behavior and known limitations."
template = "page.html"
weight = 100
+++

## Browser requirements

Use a browser with support for CSS custom properties, cascade layers,
`:where()`, `:has()`, logical properties, OKLCH colors and
`light-dark()`. declass-css uses native color schemes and provides no
legacy color fallback or polyfill.

Check interactive features separately from styling. Native dialog and popover
support and declarative button commands are separate capabilities. A browser
can support `dialog.showModal()` without supporting a button with
`command="show-modal"`. The responsive navigation panel uses dynamic viewport
units. Native invalid-field styling uses `:user-invalid` where available.

## Verified behavior

The v1.0.0 automated checks covered Chromium, Firefox and WebKit through
Playwright on Linux, with additional checks in Edge on Windows and managed
WebKit on macOS. Coverage includes stylesheet delivery, layout and themes, and
selected native control, keyboard and print-media behavior. Compiler targets
and tested browser versions do not define minimum supported browser versions.

Run the interactions your page relies on in the actual browsers and platforms
you support. Native Safari keyboard behavior, real zoom, assistive technology
and native print pagination are outside that automated evidence.

## Firefox iframe keyboard entry

In the tested managed Firefox build, Tab could focus an iframe without reaching
its first link. Check keyboard entry and focus visibility in embedded documents
in your target browsers.

## Managed WebKit reverse modal traversal

In the tested managed WebKit builds, reverse Tab traversal could leave document
focus while the dialog remained modal. Check both keyboard directions, closure
and focus return in the browsers you support. Managed WebKit also showed gaps
in reaching a popover close control and scrolling focused code by keyboard.
These observations do not establish native Safari behavior.

<span id="accepted-native-differences"></span>

## Native behavior that varies

Control painting, media playback, fonts and hyphenation dictionaries depend on
the browser and operating system. [Print pagination](@/print.md#native-print-pagination)
also varies. Test actual content with the [accessibility checklist](@/accessibility.md).
