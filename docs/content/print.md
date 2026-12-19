+++
title = "Print styling"
description = "What prints, what stays hidden and how to review pagination."
template = "page.html"
weight = 70
+++

## Included print defaults

Both stylesheet delivery forms include print styles. Print restores block
flow, removes screen-only region widths and gutters, and uses black text,
transparent backgrounds, restrained borders and light native controls.
Paper size, orientation and margins remain browser and user settings.

<span id="approved-v1-0-print-target"></span>

## What prints

Place titles and metadata inside `main` when they belong on paper. Print
keeps article headers and footers, ordinary links and content media. It hides
the global header and footer, `nav` landmarks and recognized skip links.
For a skip link outside the header, use the first body link or a dedicated
first body paragraph linking to `main#main-content`.

An outer aside containing only navigation elements is hidden. In a mixed
aside, put meaningful text in headings or paragraphs alongside `nav`.
Those elements print after `main` when authored in that order. Keep any
heading that only describes navigation inside its `nav`.

Article collections return to list flow and preview images print without the
screen crop. Code wraps while retaining indentation. Table headers and footers
can repeat where the browser supports it.

### Native disclosure state

Closed disclosures print the summary without revealing their contents. Open
relevant disclosures before printing or keep essential information visible in
the document. Native overlays, media, progress and meter graphics may print
differently from their screen state. Include essential values as text.

## Browser print limitations

Page breaks, table repetition and native controls vary. The stylesheet uses
fragmentation hints to keep related content together where supported. The
tested Firefox build did not report support for `orphans` and `widows`. See the
[compatibility guide](@/compatibility.md) for the scope of browser evidence.

## Native print pagination

Review Print Preview and saved PDFs with your target browsers, page sizes and
margins. Check for detached headings, missing rows, clipped controls and
unreadable code. Review both screen themes if your page has themed regions.
