+++
title = "Responsive layout and media"
description = "Document regions, article collections, navigation and media sizing."
template = "page.html"
weight = 60
+++

## Document layout and navigation

The body uses a page grid with a centered content region. An ordinary,
visible `main` immediately followed by an ordinary `aside` can form a
two-column layout. A missing or HTML-hidden aside leaves room for main to use
the content region.

A direct list in a direct body-header `nav` wraps across the available
width. It keeps its list semantics and markers. Ordinary contents lists and
sidebar navigation stay in document flow. Use
[responsive header navigation](#responsive-navigation) if you need a
disclosure at narrow widths.

### Width configuration limits

The content region cannot exceed the page width after gutters. At desktop
widths, the gap and outer aside are allocated before main. A small content
cap or a large aside can leave very little room for main. Check the actual
content at your expected widths.

Set page-wide widths on `:root` or `body`. See [layout tokens](@/tokens.md#borders-focus-geometry-and-layout)
for supported values. Dialogs and popovers have a separate `70ch` maximum
and use the gutter for viewport clearance.

<span id="approved-v1-0-layout-target"></span>

## Page structure

Use direct body landmarks in document order. Omit the outer aside when you have
no supplementary content. A nested aside stays in its surrounding content flow.

```html
<body>
  <header><p>Field notes</p></header>
  <main>
    <h1>River trail</h1>
    <p>Observations from the spring walk.</p>
  </main>
  <aside>
    <h2>Further reading</h2>
    <p><a href="plants.html">Plants along the trail</a></p>
  </aside>
  <footer><p>Maintained by the trail group.</p></footer>
</body>
```

### Tag clouds in the outer sidebar

An outer aside whose only element child is a `nav` can display a compact
counted list. Its direct unordered list wraps when it contains a list item with
a direct link containing a direct `data[value]` child. Use `data` for actual
counts. Ordinary lists without this markup stay in flow. A navigation-only
outer aside is omitted in [print](@/print.md#what-prints).

```html
<aside>
  <nav aria-label="Article topics">
    <ul>
      <li><a href="plants.html">Plants <data value="12">(12)</data></a></li>
      <li><a href="trails.html">Trails <data value="10">(10)</data></a></li>
    </ul>
  </nav>
</aside>
```

### Content and article collections

A document can put content directly in `main`. For a collection of articles,
use a direct unordered list in `main` with one `article` per item. On screen,
declass-css presents matching items as cards. Empty items or additional element
children prevent the collection layout. Bare-text items retain their markers
and span the row when mixed with matching article items. Nested and ordered
lists stay in ordinary flow.

```html
<main>
  <h1>Recent articles</h1>
  <ul>
    <li>
      <article>
        <h2>River trail</h2>
        <p>Notes from the spring walk.</p>
        <footer><a href="river.html">Read the river trail notes</a></footer>
      </article>
    </li>
  </ul>
</main>
```

The grid fits tracks up to 18 times the base font-size token, shrinking a
single track if needed. Unused tracks remain reserved, and cards align to
inline-start. An optional direct card image fills a 16:9 frame with
`object-fit: cover`. Choose an image that can be cropped. Cards in a row
share a height and their footers sit at the bottom. Print restores ordinary
list flow and image containment.

### Responsive navigation

In a direct body header, place the inline primary `nav > ul` first among
navigation landmarks. An optional social list goes next. Place the mobile
primary `nav` last, with direct `details` containing a `summary` immediately
followed by a `ul`. An optional linked logo can precede the navigation.

The inline primary list appears above `68rem`. At or below `68rem` it is
hidden and the disclosure appears. The optional social list stays visible.
Keep both primary lists synchronized and mark only the active destination
with `aria-current="page"`.

```html
<header>
  <a href="#main-content">Skip to main content</a>
  <nav aria-label="Primary">
    <ul><li><a href="guides.html">Guides</a></li></ul>
  </nav>
  <nav aria-label="Primary">
    <details>
      <summary>Menu</summary>
      <ul><li><a href="guides.html">Guides</a></li></ul>
    </details>
  </nav>
</header>
<main id="main-content" tabindex="-1">
  <h1>Field notes</h1>
</main>
```

Header links have a distinct current-page style and omit the ordinary link
underline. The recognized first-child skip link becomes visible on focus.
The open disclosure panel sits below the header, wraps long links and can
scroll in a short viewport. Its available height is calculated for a header at
the top of the viewport. The browser retains the open state across widths.
Use the summary to close it. Check focus after resizing, since the hidden
variant does not transfer focus automatically.

### Independent region configuration

Set the inner header, shared content region, main, outer aside and inner
footer widths through the [width tokens](@/tokens.md#borders-focus-geometry-and-layout).
The header and footer backgrounds span the page. Their inner width
percentages use the space after gutters.

### Outer sidebar and order

Below `60rem` main and the outer aside stack in document order. At `60rem`
and above the outer aside sits physically to the right in both LTR and RTL.
Keep main first in the DOM for reading, keyboard and stacked order. Use the
aside for material that remains supplementary when it follows the article.

## Deliberate wide-content containment

Keep wide data in a native table. If it needs horizontal scrolling, wrap it
in a named region with a keyboard focus stop and apply overflow in your
stylesheet.

```html
<h2 id="reading-list-title">Reading list</h2>
<div id="reading-list-scroll" role="region"
     aria-labelledby="reading-list-title" tabindex="0">
  <table>
    <caption>Documents and publication details</caption>
    <thead><tr><th scope="col">Document</th><th scope="col">Publication</th></tr></thead>
    <tbody><tr><th scope="row">Field notes</th><td>Spring edition</td></tr></tbody>
  </table>
</div>
```

```css
#reading-list-scroll { overflow-x: auto; }
```

Use a focusable region where scrolling is needed. Verify keyboard scrolling and
visible focus at narrow widths and real zoom.

## Native media and embeds

Images, video, SVG and canvas can shrink to the containing width. Their block
size is automatic, and small images can stay inline. Native audio, iframes,
embeds and objects are width-bounded and retain their authored heights or
browser defaults. A frame's child document has its own CSS and theme.

The browser selects sources in `picture` and handles audio and video playback,
captions and controls. In print, visual media uses containment, while a live
player or embedded document may not reproduce its screen state.

## Reserve intrinsic image dimensions

Give images accurate `width` and `height` where known so the browser can
reserve space before they load. Write alternative text and captions for the
actual image.

```html
<figure>
  <img src="river.jpg" width="960" height="640"
       alt="A footbridge crossing the river beside the trail">
  <figcaption>The crossing at the east end of the trail.</figcaption>
</figure>
```

## Review actual media and layout

Check playback and control access with your actual media. Check long links,
narrow regions, and keyboard focus with custom widths and
[international content](@/internationalization.md).
