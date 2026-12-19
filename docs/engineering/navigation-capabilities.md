# Navigation capability assessment

T13.2 assessment of the v1.0.0 tag, prepared with material assistance from
OpenAI Codex. The results describe source behavior and existing test coverage.
Final site navigation design belongs to T13.5.

| Pattern | Framework behavior and existing assertions | Desktop and narrow-screen use |
| --- | --- | --- |
| Horizontal header navigation | A direct list in a direct body-header nav is a wrapping flex row on screen. Ordinary list markers remain. Header links have focus and current-page styling. Header state coverage is in [navigation.spec.ts](../../test/browser/navigation.spec.ts). | Suits a short site-wide menu at both sizes. On narrow screens the row wraps, and long labels can make the header tall. |
| Vertical navigation | Ordinary nav lists outside that header pattern stay in normal flow. The framework styles nav links and preserves native lists. The vertical stacking follows browser list layout. Flow and wrapping have [navigation coverage](../../test/browser/navigation.spec.ts) and [mixed layout coverage](../../test/browser/layout.spec.ts). | Suits guides indexes and local contents. Long lists consume document height and remain in the page's scroll flow. |
| Contextual outer aside | For adjacent direct body main and aside, the framework places the aside physically right from 60rem, including RTL. Below 60rem it follows main in a separate row. DOM order stays main first. A navigation-only aside with the exact counted-link structure has a separate wrapping list rule. [Page-layout tests](../../test/browser/page-layout.spec.ts) cover geometry and the counted-list exception. | Suits related topics on desktop. On mobile it appears after the article, so use it for supplementary links. A nested aside remains in flow. |
| Nested lists | The framework preserves nested list structure and styles nav links. Indentation, marker behavior and sequential focus come from native lists and links. Tests check narrow RTL/LTR containment and [keyboard order](../../test/browser/accessibility.spec.ts). | Suits a shallow contents hierarchy. Deep nesting reduces available width, especially inside a narrow aside. The framework supplies no treeview or submenu behavior. |
| In-flow disclosure | The framework styles details and summary with the native marker intact. The browser owns open state and keyboard activation. [Accessibility tests](../../test/browser/accessibility.spec.ts) exercise Enter, and [docs smoke](../../test/browser/docs.spec.ts) exercises contents with scripts disabled. | Useful for optional local contents at either width. It expands in flow and moves following content down. |
| Responsive header disclosure | A structurally matched header uses separate inline and disclosure lists. Above 68rem only inline primary is visible; at or below 68rem the disclosure is visible. An open panel sits beneath the header and can scroll. [Navigation tests](../../test/browser/navigation.spec.ts) exercise the boundary, keyboard activation, scroll reach, retained open state, RTL and short CSS viewports across modular, readable and minified delivery. | Suits a longer primary menu when two synchronized lists are feasible. Use ordinary in-flow navigation where a panel is unnecessary. |

The selectors come from v1.0.0 `src/structure.css` and `src/content.css`.
Native disclosure supplies no guaranteed Escape or outside-click dismissal. CSS
does not transfer focus when a viewport change hides the focused variant.
Synchronized destinations and current-page state remain author responsibilities.
Sticky placement is an author choice. The navigation tests exercise it with an
author rule. Real page zoom, touch, screen readers and native Safari remain
outside the evidence collected for this task.

## Minimal semantic examples

Use a direct body header for the wrapping horizontal list. Mark the current
link only on its actual destination.

```html
<header>
  <nav aria-label="Primary">
    <ul>
      <li><a aria-current="page" href="/guides/">Guides</a></li>
      <li><a href="/reference/">Reference</a></li>
    </ul>
  </nav>
</header>
```

This local contents list is vertical. The nested list expresses a real section
hierarchy. Link fragments refer to headings in the same document.

```html
<nav aria-label="On this page">
  <ol>
    <li><a href="#setup">Setup</a>
      <ol><li><a href="#theming">Theming</a></li></ol>
    </li>
  </ol>
</nav>
```

Place the supplementary aside immediately after main as direct body children.

```html
<main><h1>Set up a document</h1></main>
<aside>
  <nav aria-label="Related guides">
    <ul><li><a href="/themes/">Themes</a></li></ul>
  </nav>
</aside>
```

Use a native disclosure for optional local contents.

```html
<nav aria-label="On this page">
  <details>
    <summary>On this page</summary>
    <ul><li><a href="#setup">Setup</a></li></ul>
  </details>
</nav>
```

For the responsive header pattern, render both primary lists from the same
destinations. An optional social list goes between the primary variants.

```html
<header>
  <nav aria-label="Primary">
    <ul><li><a href="/guides/">Guides</a></li></ul>
  </nav>
  <nav aria-label="Primary">
    <details>
      <summary>Menu</summary>
      <ul><li><a href="/guides/">Guides</a></li></ul>
    </details>
  </nav>
</header>
```

The site uses the wrapping header and the framework's contextual outer
aside. At narrow widths, a link near the page title jumps to the contents
in its normal document order. See [documentation website testing](build-testing.md#documentation-website).
