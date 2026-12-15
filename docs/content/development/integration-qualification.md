+++
title = "Integration qualification"
description = "Native browser qualification for framework fixtures and representative consumer pages."
template = "page.html"
weight = 45
+++

Record the framework revision and bundle SHA-256, consumer revision, browser
version/build, OS, input method, viewport and zoom, text size, keyboard
settings and any assistive technology. Record PASS, FAIL or NOT RUN for each
fixture and check. For failure evidence include the expected and actual
behavior and whether it reproduces without the consumer sheet.

## Fixtures

Serve the framework and reference site locally. Check the CSS-only framework
fixtures and the normal reference site with both sheets loaded.

| Area | Framework | Consumer site |
| --- | --- | --- |
| Regions and cards | `test/page-layout.html`, `test/article-cards.html` | Homepage, article list, taxonomy term and taxonomy index |
| Header and focus | `test/responsive-navigation.html`, `examples/demo.html`, `test/manual/modal-focus.html` | Homepage, listing, article and static page |
| Language, forms and media | `test/international.html`, `examples/demo.html` | Multilingual article, form and long prose pages |
| Print and PDF | `examples/print.html`, `examples/demo.html`, `test/article-cards.html`, `test/international.html`, `test/page-layout.html` | Homepage, listing, TOC article and the privacy notice |

Use the [build and testing guide](@/development/build-testing.md) for framework
builds, automated parity and fixtures. Follow the
[accessibility](@/accessibility.md), [language](@/internationalization.md),
[layout](@/layout-media.md) and [print](@/print.md) protocols for each relevant row.

## Native browser matrix

| Required check | Safari | Firefox | Chromium |
| --- | --- | --- | --- |
| Layout and reflow at 320px, around 60rem and 68rem, at wide desktop and at real 200%/400% zoom | macOS Safari and iPhone Safari touch | Native desktop Firefox | Native desktop Chromium or Chrome, plus touch where in scope |
| Keyboard, sticky masthead and mobile disclosure | Tab and Option-Tab per system settings, VoiceOver with Safari, plus touch on iPhone | Tab and Shift+Tab, plus NVDA on Windows | Tab and Shift+Tab, plus NVDA on Windows |
| Focus, controls and media | Native dialog and popover, code scrolling, iframe entry and OS appearance changes | One-Tab iframe entry and reverse-modal traversal, styled and CSS-free controls | Same keyboard controls, visible focus, contrast and OS preference checks |
| International content and native preferences | RTL / mixed direction, German, CJK/ruby, text spacing, reduced motion and system appearance | Same, including Windows contrast settings where available | Same, including Windows forced colors where available |
| Native Print Preview and saved output | Every page of A4 and Letter PDFs | Every page of A4 and Letter PDFs, with paragraph fragmentation checked directly | Every page of native A4 and Letter output and the automated PDF fixtures |

In the region and card checks, confirm no page-level horizontal overflow, the
physical-right desktop aside in LTR and RTL, main-before-aside reading/focus
order, stacking below 60rem, and a single centered main without an aside.
Compare one-, two- and four-card collections in LTR and RTL. At the same
desktop viewport, compare the homepage with the blog and a taxonomy term listing.
The homepage aside may reduce column count while cards keep the same width.
Check inline-start alignment on incomplete rows, images, ordinary lists,
linked footer content and list announcements in assistive technology.
On the consumer site, verify the intended global and article footer alignment. Check that the tag
cloud wraps, long tags stay within the sidebar, and keyboard and
assistive-technology users can reach and identify its links.

In the header checks, cross 68rem in both directions with the mobile menu
open and focus inside each variant. Rebuild the local site from the current
vendored CSS and verify the preview serves those bytes. In native Safari record
the effective viewport at actual page zoom of 100%, 200%, 250%, 300% and 400%
where available. When the menu is visible, check that the panel stays directly
below the sticky masthead, including when it wraps, and that its final link
scrolls into view with visible focus. Keep unavailable zoom levels open.
Check the skip target, long labels, text spacing, current-page state,
social-link order and native summary announcements. Compare the reference
site's fixed scroll offset with the wrapped masthead height.

In print, check removal of global navigation, the tag list and article TOC.
Verify that titles, dates, source links, meaningful asides and figures survive
in document order. Inspect long code, tables, page boundaries, saved form
values, open/closed disclosures and the final markers in the print fixture.
Repeat with backgrounds on and off and keep the settings with the evidence.

## Reported native observations

On 10 December 2026, the maintainer confirmed that the manual Safari zoom,
VoiceOver and A4 print checks worked. Each is a **maintainer-reported pass**
for the check performed. The exact tested bundle, Safari and macOS builds,
zoom levels and viewports, VoiceOver interactions, and A4 pages, settings and
saved output were not supplied. Coverage of the full zoom, assistive-technology
and print protocols remains open, including Letter and every-page PDF review.

The 8 December consumer record separately reports four native Safari keyboard
passes on an earlier candidate. They cover reverse modal
traversal, popover close and focus restoration, horizontal code scrolling and
RTL navigation. Treat these as historical native observations for that
candidate. Firefox and Chromium native qualification, iPhone touch, Windows
NVDA and Contrast themes, and the rest of the matrix remain open.

## Reproduce automated checks

Use the reviewed candidate with Playwright 1.64.1 and the matching runtimes
already provisioned. The corrected navigation test covers all three delivery
forms, zoom-sized CSS viewports, a wrapped sticky masthead, RTL and keyboard
access to the last link. The real Safari zoom protocol remains separate.

```sh
# Linux focus checks before the full functional run
npm run test:functional -- --project=chromium --project=firefox --project=webkit --grep 'responsive landmarks|popover keyboard'
# Linux full functional coverage, including documentation, delivery parity and print media
npm run test:functional -- --project=chromium --project=firefox --project=webkit
# Windows and macOS platform jobs, respectively
npm run test:platform -- --project=edge
npm run test:platform -- --project=webkit-macos
# Full WebKit project on macOS for the four historical controls
npm run test:functional -- --project=webkit --grep 'reverse modal traversal|popover keyboard controls|Tab reaches named code|logical indentation, table order, quotes and navigation follow RTL'
# Strict reference comparisons on the documented Linux runner
npm run test:visual -- --project=chromium --project=firefox --project=webkit
```

See the [release checklist](@/development/releasing.md#recorded-engineering-evidence)
for hosted results and known failed capabilities or skips. For the destination
candidate, dispatch the exact-source extended gate from its reviewed checkout.

```sh
gh workflow run ci.yml --ref REVIEWED_REF -f profile=extended -F baseline_candidates=false
```

## Release status and limits

- Native Firefox and Safari keyboard qualification remains open, including
  iframe entry, reverse modal traversal and the historical managed WebKit keyboard
  findings. [Compatibility evidence](@/compatibility.md)
- The strict extended gate, human-approved visual references, native
  accessibility/print evidence, contribution and fixture rights review, and
  maintainer approval remain release requirements.
  [Release checklist](@/development/releasing.md)
- CSS relies on element structure. It cannot infer whether a card-pattern list
  is intended as a collection or classify bare text beside an aside's nav.
  Keep meaningful supplement text in elements. Unusually tight desktop widths,
  excess navigation content and intrinsic media require testing with real content.
  [Layout limits](@/layout-media.md) · [Print behavior](@/print.md)
- Native disclosure state persists across breakpoints. CSS provides no guarantee
  of focus transfer when a focused variant becomes hidden, or of Escape or
  outside-click dismissal. Closed content and platform-specific print hints
  follow native behavior. Fonts, shaping and hyphenation depend on the platform.
  [Known limitations](@/limitations.md)
