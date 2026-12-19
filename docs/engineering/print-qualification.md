# Print qualification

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

Use actual previews and saved output for [the print fixture](../../examples/print.html)
and the other cases in the [integration qualification matrix](integration-qualification.md),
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

Follow the [manual validation record](accessibility-qualification.md#manual-validation-record).
Keep native previews and saved-page review separate from print-media CSS assertions,
source/build parity and historical sampled PDFs. Full acceptance remains a human
[release decision](releasing.md).
