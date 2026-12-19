+++
title = "Print styling"
description = "Print defaults, native-state limits and review of actual pagination."
template = "page.html"
weight = 70
+++

## Included print defaults

The same entry point includes `src/print.css`. Print restores block flow and
resets screen widths, gutters and region self-alignment so main and the outer
aside can fill the printable width. Printing uses black text, transparent
backgrounds, restrained borders and a light native control scheme independent of
the screen theme. Code stays readable when syntax highlighting supplies inline
colors. Paper size, orientation, margins and background graphics remain user
choices.

<span id="approved-v1-0-print-target"></span>

## What prints

The body's global
header and footer, semantic navigation and recognized skip links are omitted.
This includes social navigation and article TOCs authored as `nav`. Place a
document's title and metadata inside `main` when they belong on paper.
Article-local headers and footers, ordinary links, sources and media remain.
Links stay underlined. Meaningful images should be authored as content, so
clearing decorative backgrounds does not remove them.

Place an outer `aside` after `main` in the document. An outer aside whose only
element children are `nav` is omitted as a unit. Put a tag cloud and its heading
inside that navigation landmark. In a mixed aside, keep non-navigation text in
paragraphs or headings alongside the `nav`. Those elements and content links
remain after main. CSS classifies element structure. It cannot infer whether a
heading outside `nav` describes navigation or detect bare text beside it.
Navigation inside additional wrappers is hidden, but its wrapper may leave space.

A skip link inside the global header is hidden with the header. The stylesheet
also recognizes a first body link, or a link in the first body paragraph, to a
direct `main#main-content`. Use that paragraph solely for the skip link because
print hides the whole paragraph. Keep any document text in its own paragraph.

Article collections print as ordinary lists in DOM order. The screen grid,
card surfaces and preview crops are released. Images and meaningful footer links
remain, including links on text-only entries. Headings, captions and article
metadata receive keep-with-content hints. Long cards, paragraphs, code and
tables can span pages. Code retains indentation while wrapping, images use
containment, and table headers request repetition where supported.

### Native disclosure state

Print reflects native state. A closed disclosure prints its visible summary,
and its closed content remains hidden. Open relevant disclosures before
printing, or keep essential information visible in the document. CSS cannot
reliably reveal closed dialogs or popovers or expand all native controls.
Open overlays retain the existing print rules, and native progress or meter
graphics may be omitted. Include visible text for essential values.

## Browser print limitations

Fragmentation and repeated table headers depend on the browser. Firefox lacks
native support for the orphans and widows hints. Native graphics and overlay
printing vary. Include visible text for essential values.

## Native print pagination

Use Print Preview with the browsers, paper sizes and margins your readers use.
Check for missing text, clipped content, detached headings and unreadable tables
or code. Check saved PDFs as well as print-media styling.
