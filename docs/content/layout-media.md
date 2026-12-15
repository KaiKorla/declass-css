+++
title = "Responsive layout and media"
description = "Stacked page Grid, independent region widths, pending layout targets and native media sizing."
template = "page.html"
weight = 60
+++

This page separates the implemented T04.9a–e layout from the remaining v1.0 target.
The [architecture specification](@/development/architecture.md) owns logical layers,
T01/T03/T04 boundaries and unresolved qualification risks. Media guidance below
describes current behavior.

## Document layout and navigation

Body is a full-page CSS Grid. Below `60rem`, main and an optional direct body
aside occupy separate, centered rows inside the common content region. At
`60rem` and above, a visible ordinary `main` immediately followed by an ordinary
`aside` forms a centered pair. Main sits on the physical left and the aside on
the physical right in both LTR and RTL. Text direction and DOM/focus order are
unchanged. A missing or HTML-hidden aside reserves no column. Nested asides stay
in normal flow.

Available page width is the body width minus both gutters. The content region
is capped at `--declass-content-width` (default `75rem`) and at that available
width. With a desktop pair, the grid sets aside the existing
`--declass-space-8` gap (normally `2rem`) and the requested aside width
(default `15rem`). Main takes the remaining width up to
`--declass-main-width` (default `100%`). Unused width from a smaller main cap
is shared between the two outer tracks, centering the whole pair.

In a desktop pair, main and the outer aside both use `--declass-space-8`
as block margins. Their outer top edges align, and both boxes clear the
header and footer by at least that spacing. Stacked or single main keeps
block padding, and a stacked aside keeps its block margins.

Header and footer boxes span to the viewport edges, including any consumer
backgrounds. Their inner widths are independently capped by
`--declass-nav-width` and `--declass-footer-width` (both default `100%`).
Both percentages resolve against the available width after gutters. The fluid
gutter defaults to `clamp(1rem, 3vw, 2rem)` and keeps header, footer and page
content inset. Nav inside a header is normal document content.
The global footer centers its text. Article-local footers keep their inherited
alignment.

### Width configuration limits

Main accepts a nonnegative CSS length or `100%`. With `100%`, main uses the
remaining space beside the aside and gap on desktop, or the full common
region when stacked or alone. Aside accepts a nonnegative CSS length.
Navigation, content and footer accept lengths and percentages. Their
percentages resolve against the available page width after gutters. These
restrictions describe supported token values. CSS does not validate assignments.

The breakpoint uses viewport width. A narrow content cap or oversized aside
can leave little or zero room for main at desktop width. The gap and aside
track are bounded by the common region, but their contents can still overflow
very small tracks. Choose compatible widths and inspect the actual content.
The screen layout assumes one ordinary main and at most one outer aside directly
after it. Extra body elements, including a skip link, get a full row inside the
gutters. Grid item margins do not collapse with each other.

Native `dialog` and `[popover]` elements retain their own positioning and an
independent internal `70ch` maximum. Print returns the landmarks to block flow
in document order and releases the screen-only widths and gutters.

An ordinary list directly inside document-header navigation wraps on screen.
Its markers and list semantics are preserved. Tables of contents and ordinary
sidebar navigation stay in document flow. Links keep their focus indicator
and a minimum block size of `--declass-control-size`.
See [tag clouds](#tag-clouds-in-the-outer-sidebar) for counted sidebar lists.
The [responsive header structure](#responsive-navigation) opts into disclosures.
Print omits header navigation and keeps [document content](@/print.md).

```html
<header>
  <a href="/">Website</a>
  <nav aria-label="Main navigation">
    <ul>
      <li><a href="/docs">Documentation</a></li>
    </ul>
  </nav>
</header>
<main>
  <article>
    <h1>A readable document</h1>
    <nav aria-label="Contents">
      <ul>
        <li><a href="#intro">Introduction</a>
          <ul><li><a href="#details">Details</a></li></ul>
        </li>
      </ul>
    </nav>
    <section id="intro"><h2>Introduction</h2><p>Opening text.</p>
      <section id="details"><h3>Details</h3><p>Further reading.</p></section>
    </section>
  </article>
</main>
```

Customize widths and spacing through inherited tokens in your own stylesheet:

```css
:root {
  --declass-nav-width: 100%;
  --declass-content-width: 75rem;
  --declass-main-width: 70ch;
  --declass-aside-width: 15rem;
  --declass-footer-width: 100%;
  --declass-gutter: clamp(1rem, 4vw, 3rem);
  --declass-space-8: 2.5rem;
}
```

Spacing tokens also affect other framework elements. A descendant token override affects
that region's consumers; it cannot resize an ancestor. Set shared widths on `:root`
or `body`. `--declass-content-width` intentionally changed from the old `70ch`
body/overlay measure; see the [migration note](@/tokens.md#page-width-migration-t04-9a).
Ordinary unlayered
selectors can override the defaults, including
`body > header > nav > ul { display: block; }` for vertical header navigation.

HTML semantics alone do not determine arbitrary columns,
sticky headers, full-height applications, toolbar alignment, or whether a header
navigation is intended as a contents list. The current conservative direct-header
convention is overridable; more deeply wrapped site navigation stays vertical. Heading levels never assign layout
roles. Arbitrarily deep lists, oversized replaced content, and extreme consumer token
values still need author review. Logical properties support RTL flow without changing
DOM or keyboard order. See the [release checklist](@/development/releasing.md) for recorded
results and [browser compatibility](@/compatibility.md) for coverage limits.

### Manual Safari foundation qualification

**PENDING MANUAL SAFARI VALIDATION.** From the repository root, open
`test/page-layout.html` with Safari's File > Open File. The fixture uses only local
modular CSS and media, with no scripts or presentation hooks. Do not infer native
Safari, real zoom, accessibility or pagination results from static checks.

Use Web Inspector's Styles pane to add temporary `:root` overrides; removing them
or reloading restores defaults. Edit the live DOM only, leaving fixture files intact.

| Check | Expected foundation behavior |
| --- | --- |
| 320px and a desktop viewport wider than 75rem plus gutters | No page-level horizontal overflow. Main and aside stack below 60rem and sit side by side at and above it. Header/footer reach both edges, with content inset by the gutter. |
| Header and footer clearance | The desktop main and aside boxes align at their top edges, one `--declass-space-8` below the header. Both leave at least that much clearance before the footer. On narrow screens, check that the stacked aside keeps its margins. |
| Set nav/footer to 100%, content to 60rem and main to 40rem | The desktop pair is centered as a group. Changing only nav or footer width changes that region’s inner width. |
| Set content to 60%, main to 100% and aside to 12rem | The common region is 60% of the available page width after gutters. On desktop, main fills the space left by the aside and gap. Below 60rem, main fills the region and the aside stacks, capped by the region. |
| Remove the direct body aside in Inspector, then reload | Main is centered and can use the full content region up to its cap. The nested aside stays ordinary main content. |
| Long text, code and image | Text wraps; wide code scrolls within its focusable region; image shrinks proportionally. Check keyboard entry/exit and visible focus. |
| Real zoom and enlarged default text | Check 200%/400% zoom and text enlargement for reflow, reachable controls and unobscured focus. Also set `dir="rtl"` on html: the aside stays on the physical right on desktop and follows main in keyboard order. |
| Dialog and popover | Use native buttons; compare before/after content-width changes (25rem/90rem). Overlay width stays independent, bounded by 70ch and available space. Check close/Escape, focus return, scrolling and narrow-width clearance. |
| Nonmodal dialog | Close the modal first, then add `open` to the dialog in Inspector; compare the same content-width changes and remove `open` afterward. |
| Print preview | With restrictive region widths, verify ordinary full-width document flow, main before aside, global chrome and navigation omitted, meaningful document content retained, and closed overlays still closed. Inspect actual page breaks. |

If Safari lacks native dialog command buttons, record that capability separately;
the maintainer may invoke `document.querySelector('dialog').showModal()` in Web
Inspector solely as a test harness. This does not add JavaScript to the fixture or
establish declarative-command support. Record Safari/macOS versions, settings and
observed failures using the [manual validation record](@/accessibility.md#manual-validation-record).

## Approved v1.0 layout target

T04.9a implements the stacked foundation and T04.9b adds the desktop pair and
edge-to-edge header/footer boxes. T04.9c adds semantic article cards, and T04.9d
adds responsive header navigation.
The supported page structure is:

```html
<body>
  <!-- Optional skip link -->
  <header>...</header>
  <main>...</main>
  <aside>...</aside> <!-- Optional outer sidebar -->
  <footer>...</footer>
</body>
```

Only `body > aside` represents the optional outer layout column. An `aside` inside
`main` remains supplementary content within the normal content flow. No additional
layout wrapper is required around main and the outer aside. Headings retain their
content hierarchy; semantic elements and accessible names must not be chosen merely
to trigger presentation.

### Tag clouds in the outer sidebar

A navigation-only outer aside can present a compact tag cloud. Use a named
navigation landmark, an ordinary unordered list and a `data` element inside
each link to give the visible post count a machine-readable value.

```html
<aside aria-label="Topics">
  <nav aria-label="Article tags">
    <ul>
      <li><a href="/tags/css/">CSS <data value="12">(12)</data></a></li>
      <li><a href="/tags/html/">HTML <data value="10">(10)</data></a></li>
    </ul>
  </nav>
</aside>
```

On screen, a direct list in the aside's sole navigation landmark wraps when
it contains a link with a direct `data[value]` child. The links keep their
native focus and the list keeps its list semantics. Ordinary sidebar lists
without this counted-link structure keep document flow. A category directory
or another list with identical machine-readable link metadata also matches.
CSS cannot determine the subject of a link from that structure. The
[print rules](@/print.md) omit the navigation-only aside.

### Content and article collections

Two fundamental content layouts are supported: single content (an article,
documentation page, About page, legal notice or similar document) and a content
collection (multiple articles or other listed content). Choose elements for their
meaning. A standalone page can place content directly in `main`; it does not require
an `article` wrapper. A collection does not make every listed item an article.

T04.9c styles `main > ul > li > article` as a screen card collection. Author
each list item with one article as its only content. A list with empty items
or items containing other elements, such as a mix of articles and links,
stays in ordinary flow. Ordered lists, nested lists and standalone articles
also keep their ordinary styles. CSS cannot detect bare text as an element
child. If a list mixes bare-text items and articles, the text items keep
their markers and span the row, while articles still appear as cards.
An identically structured direct-main article list is treated as a collection.

```html
<main>
  <h1>Recent articles</h1>
  <ul>
    <li>
      <article>
        <h2>Exploring a local park</h2>
        <p>A guide to three walking routes.</p>
        <footer><a href="park.html">Read the park guide</a></footer>
      </article>
    </li>
    <li>
      <article>
        <h2>Places to read</h2>
        <p>A short list of quiet spots around town.</p>
        <footer><a href="reading.html">Read the quiet spots guide</a></footer>
      </article>
    </li>
  </ul>
</main>
```

The preferred and maximum card width is 18 times the base font-size token.
Grid uses `auto-fill` to fit as many tracks of that width as the list allows
and keeps unused tracks in sparse collections. A desktop aside and its gap
reduce the space available to main, so lists can fit different numbers of
columns at the same viewport. Each track keeps the preferred width while it
fits. If the list is narrower than one track, a single column shrinks to the
available width.
Tracks and incomplete rows align to inline-start, on the left in LTR and on
the right in RTL. Surplus space stays at inline-end. Gaps, card surfaces,
borders and padding use the existing tokens. Cards in a row share a height,
and article footers sit at the bottom of their cards. Native links and DOM
order are preserved.

An optional image can precede the heading. Authors supply meaningful alternative
text and intrinsic dimensions when known. On screen, a direct card image fills
the card's content width in a 16:9 frame with `object-fit: cover` and the small
radius token. Choose images whose subject can withstand cropping. An omitted
image reserves no space. Card item markers are transparent on screen, with the
native list-style type retained. Other list items keep visible markers. Print
uses ordinary list flow and the general image containment rules.

**Manual Safari checks remain pending.** Open `test/article-cards.html` locally
and compare a wide viewport, 320px and real zoom at 200% and 400%. In LTR and RTL,
compare card widths and inline-start alignment in the one-, two- and four-card
lists. At the same desktop viewport, toggle `hidden` on the fixture's outer
aside and check that the column count can change while card widths stay the
same. Check column reflow, full-width 16:9 crops, standalone image proportions,
long text containment, footer alignment within each row and visible keyboard
focus in document order. Confirm that only card items lose their visible markers.
With VoiceOver, check that the collection and its items are announced as a list. In
Print Preview check list order and pagination, including each footer link and
the illustrated and text-only entries.

### Responsive navigation

T04.9d uses separate named primary and social navigation landmarks. In the
document header, put the optional linked logo first, then the inline primary
list, the optional social list, and the mobile primary disclosure. Only one
primary landmark is rendered at a time. This order keeps keyboard traversal
consistent with the visible controls at both widths. Social links sit at inline
end and remain visible in both layouts.

| Viewport width | Primary | Social |
| --- | --- | --- |
| Above `68rem` | Inline list next to the logo | Inline list at the right in LTR |
| At or below `68rem` | Hamburger at the far right in LTR | Inline list immediately before the hamburger |

```html
<header>
  <a href="#main-content">Skip to main content</a>
  <a href="/"><img src="logo.svg" width="56" height="40" alt="Example home"></a>
  <nav aria-label="Primary">
    <ul><li><a href="/guides/">Guides</a></li></ul>
  </nav>
  <nav aria-label="Social profiles">
    <ul><li><a href="https://example.org/profile">Example profile</a></li></ul>
  </nav>
  <nav aria-label="Primary">
    <details>
      <summary aria-label="Menu">
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" fill="none"/>
        </svg>
      </summary>
      <ul><li><a href="/guides/">Guides</a></li></ul>
    </details>
  </nav>
</header>
<main id="main-content" tabindex="-1">
  <h1>Example</h1>
</main>
```

Generate both primary lists from the same data, including current-page state.
Render social links once. Keep lists flat and supply accessible names for the
hamburger summary and any icon-only links. The marker is hidden on the
hamburger summary, which retains native disclosure behavior and keyboard focus.
The first header link to an actual `main#main-content` appears when focused.

On screen, document-header navigation links use the foreground token and omit underlines.
Hover uses the alternate surface token. The current-page link uses
`aria-current="page"`, the accent and on-accent colors, the small radius and
bold text. Hover leaves that current-page treatment in place. Body links
keep their underlines. Header links and the summary use the control-size
token in both dimensions, which defaults to 44px at a 16px root size.
Keep text contrast at 4.5:1 or higher and check the visible focus outline
when customizing the colors.

The default layout fits three or four social icons at typical mobile widths.
Additional links can wrap, and the trigger stays at inline-end. The open panel
starts directly below the header in both reading directions. It fits its links
up to `24rem`, wraps long labels, and uses the space between the gutters on
narrow screens. For a header at the viewport's top edge, the panel uses the
space left by the rendered header and scrolls internally when the list is taller.
The header stays the positioning container when made sticky. Its rendered height
sets the panel's top offset, and the dynamic viewport height sets the space
available for scrolling. The panel uses this same positioning at every height.
The inactive primary variant uses `display: none`. An open disclosure retains
its state across the breakpoint. Use the summary to close it. Native disclosure
behavior does not guarantee Escape, outside-click dismissal or focus transfer
when a focused variant becomes hidden.

**Manual Safari checks remain pending.** Open
`test/responsive-navigation.html` locally. Test just below, at and above
`68rem`, at 320px with four icons, and at actual Safari page zoom of 100%, 200%,
250%, 300% and 400% where available. Record the effective CSS viewport and
check which navigation variant it selects. On narrow screens, check that
only the hamburger icon appears, social links stay visible, and the panel stays
compact at wider widths and inside the gutters at narrow widths. Repeat in RTL
and with a wrapped header in a short viewport. Confirm the panel touches the
bottom of the header and scrolls within the remaining height. Tab or use Safari's
link-navigation keys to check order, visible focus and access to the last menu
link. Check hover, current-page
contrast in both variants, and that ordinary content links keep their underlines.
Open and close with
keyboard and touch. Resize with a focused menu link and record where focus
moves. With VoiceOver confirm named landmarks, the summary's expanded state,
and absence of hidden links. In Print Preview verify that global navigation is absent.

### Independent region configuration

Header/navigation region width, overall content-region width, main-content width,
outer-sidebar width and footer width must be independently configurable, preferably
through the five approved CSS Custom Properties. No sidebar-position token is exposed.
The overall content region contains `main` and the optional outer `aside`; it is a
layout concept, not a required HTML wrapper.

For example, the header/navigation and footer may each be 100% wide while the content
region is 60%. Actual region widths and background presentation are separate concerns:
a full-width background does not by itself make a region's content box full width.
These percentages illustrate independence; they are not defaults. Layouts must remain
responsive and avoid unnecessary overflow when requested widths or intrinsic content
cannot fit together.

T04.9a established these names and defaults. T04.9b adds desktop allocation
without a new token. See the [width configuration limits](#width-configuration-limits)
for supported values and unusually narrow regions.

### Outer sidebar and order

The optional outer aside can contain supplementary material such as tag
navigation, related content or author information. It appears on the physical
right in the desktop pair, with main first in DOM, stacked and print order.
Its [print treatment](@/print.md#approved-v1-0-print-target) depends
on navigation semantics and content, not on a sidebar type. T04's
[open questions](@/development/architecture.md#t04-open-questions-and-qualification)
include RTL placement, disclosure feasibility and sizing conflicts.

## Deliberate wide-content containment

Keep the native table inside a named region only when the content needs horizontal
scrolling. The region's ID identifies this authored table; its ARIA name provides
context and its `tabindex` makes the scrolling target reachable. Consumer CSS supplies
the actual overflow behavior.

```html
<h2 id="reading-list-title">Reading list</h2>
<div id="reading-list-scroll" role="region"
     aria-labelledby="reading-list-title" tabindex="0">
  <table>
    <caption>Documents and publication details</caption>
    <thead><tr><th scope="col">Document</th><th scope="col">Publication</th></tr></thead>
    <tbody><tr><th scope="row">An example</th><td>Complete publication details</td></tr></tbody>
  </table>
</div>
```

```css
#reading-list-scroll { overflow-x: auto; }
```

Do not add focusable scroll regions to content that has no overflow need. Check
keyboard entry/exit, native horizontal scrolling and visible focus with your actual
table at narrow widths and real zoom.

## Native media and embeds

Images, video, inline SVG, and canvas are bounded by their containing block and use an
automatic block size. They keep their native inline participation; small images are not
expanded to fill a line. The [screen card preview](@/layout-media.md#content-and-article-collections)
is the exception to the general proportional sizing rule. Supply correct intrinsic `width` and `height`
attributes where applicable so the browser can reserve the intended ratio before loading.
The automatic height supports proportional shrinking; use your own scoped CSS when an
explicitly different viewport or deliberate cropping is required.

`picture` and `source` keep native source selection and need no separate framework
layout rule. A `figure` remains an ordinary content grouping: media can wrap naturally,
and its `figcaption` retains the existing spacing, smaller type, and local muted color.
Multiple media items do not implicitly become a grid or a card.
Native auto-layout tables may need author sizing when wide media contributes to
intrinsic column widths; percentage media bounds alone do not define a table layout.

Audio uses native controls with a maximum width. Browser control layouts may collapse
or omit individual controls in very narrow spaces; outer sizing alone does not prove
that every native control is usable. Video keeps native posters, controls, sources, and
`track` behavior. CSS does not supply media content or a custom player.

`iframe`, `embed`, and `object` are width-bounded without resetting authored heights or
assigning a video ratio. Unspecified dimensions retain browser defaults; their content
does not tell the framework which document viewport is appropriate. Use native dimension
attributes or your own scoped CSS for application-specific layouts. Embedded documents
own their CSS, theme configuration, scrolling, and accessibility; parent custom properties
do not automatically style their contents.

The semantic demo in `examples/demo.html` includes local media examples. Authors must
provide suitable alternative text, meaningful iframe titles, transcripts, captions and
subtitles, accessible embedded content, and appropriate loading/autoplay choices. Media
rules add no filters or global SVG fill/stroke overrides; artwork using `currentColor`
still follows inherited text color as authored. Use a sensible SVG `viewBox`, and choose
content that remains readable on its surrounding surface. CSS alone cannot establish
accessible media content.

Print keeps image-like content within width/height limits with containment rather than
cropping. A constrained portrait box may contain unused space while preserving the
rendered image ratio. Document embeds retain their configured viewport height; oversized
embeds may need author print CSS or meaningful fallback content. Video, audio, canvas,
and interactive documents may not reproduce their live state on paper. Inspect print
preview rather than assuming a blank viewport or missing native control is a CSS failure.

## Reserve intrinsic image dimensions

```html
<figure>
  <img src="landscape.svg" width="960" height="480"
       alt="Circle, triangle and bars in the complete landscape image">
  <figcaption>A responsive image retains its intrinsic proportions.</figcaption>
</figure>
```

Supply media files from your own site and choose accurate alternative text for their
purpose. The framework does not fetch or bundle example content for consumers.

## Review actual media and layout

For playback, decoding, iframe focus and native controls, use the
[manual media/layout protocol](@/accessibility.md#media-layout-and-international-content).
Test narrow widths, nested lists and target spacing, hidden boundaries, overflowing
content and custom widths. A document-width assertion alone does not prove that every
focus edge or native control is visible and usable.
