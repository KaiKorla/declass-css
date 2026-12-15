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

## Approved v1.0 print target

T01.7 is implemented as document-first print and Save as PDF. The body's global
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
containment, and table headers request repetition where supported. The fixture
`examples/print.html` includes a mixed outer aside, article metadata, long
code, media, forty table rows and native controls.

### Native disclosure state

Print reflects native state. A closed disclosure prints its visible summary,
and its closed content remains hidden. Open relevant disclosures before
printing, or keep essential information visible in the document. CSS cannot
reliably reveal closed dialogs or popovers or expand all native controls.
Open overlays retain the existing print rules, and native progress or meter
graphics may be omitted. Include visible text for essential values.

## Browser print limitations

Firefox reports no native `orphans`/`widows` support
([Mozilla bug 137367](https://bugzilla.mozilla.org/show_bug.cgi?id=137367)). Tests attach
each unsupported capability and retain strict supported-print assertions. Computed
fragmentation hints in any engine do not establish actual pagination.

Playwright generates PDFs only in Chromium. A4/Letter generation in Firefox and
WebKit is explicitly skipped; a valid PDF signature does not establish its content.

Historical native WebKit PDFs showed orphan headings, nonrepeated table headers, a
short footer-only page, and form/definition boundaries splitting across pages. Native
progress/meter graphics were absent on reviewed pages, so essential values need
visible text. These observations require current native review; no wrapper, duplicate
header or behavior workaround was added. Open top-layer printing and every
native-control painting case remain unverified. CSS chooses no paper size or margins.

## Native print pagination

Use actual previews and saved output for the fixtures in the
[integration qualification matrix](@/development/integration-qualification.md),
on A4 and Letter in light/dark and
nested themes, backgrounds disabled and ordinary user margins. Record browser, paper,
scale/margins and settings; review every saved page and content geometry.

Check all 40 rows through `PRINT-TABLE-END-040`, repeated headers where supported,
code through `PRINT-CODE-END` with indentation/wrapping, heading keeps, image/caption
bounds and all end markers. Inspect current/disabled form values, open/closed details,
progress/meter and top-layer content. Check gaps, truncation, missing text, cropped
controls, RTL table column order, shaping/ruby and page breaks.
Check that global chrome, TOCs and navigation-only sidebars are absent,
and that the mixed supplement and its reference appear after main. Confirm the
article time, footer and `PRINT-ARTICLE-END`, as well as linked citations and
ordinary article lists. In Safari, use actual Print Preview and Save as PDF on
the consumer homepage, a listing or taxonomy term, an article with a TOC and
a representative static page. Check A4 and Letter with ordinary margins,
including a long article or legal page. Record any clipping, orphan headings
and missing table headers. Native header repetition and keep hints vary even
when computed styles are correct.
Print-media emulation checks styling, not pagination. Review generated Chromium PDF
content and native Firefox/Safari output; the retired native WebKit text/row/geometry
extraction is now manual. Leave these gates open until evidence is reviewed.

## Preserve an honest review record

Follow the [manual validation record](@/accessibility.md#manual-validation-record).
Keep native previews and saved-page review separate from print-media CSS assertions,
source/build parity and historical sampled PDFs. Full acceptance remains a human
[release decision](@/development/releasing.md).
