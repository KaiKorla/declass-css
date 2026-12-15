+++
title = "Architecture and delivery"
description = "Implemented contracts, approved v1.0 architecture and deferred layout qualification."
template = "page.html"
weight = 10
+++

declass-css is a deliberately simple, opinionated, strictly classless CSS framework,
primarily for blogs and technical documentation. Consumers need no JavaScript,
dependencies, preprocessing or required build step. Valid semantic HTML5 describes
content; elements, heading levels and accessibility attributes are not arbitrary
presentation hooks.

## Architecture status

This specification consolidates the approved T01 target for **v1.0.0**; it does not
implement the entire target or establish release readiness. The implemented stylesheet
includes the T04.9a–e page Grid, article cards, responsive header navigation and document-first print.
The sections on loading, public configuration and standalone distribution below
describe that existing implementation.

| Concern | Implemented behavior | Approved target and owning guidance |
| --- | --- | --- |
| Page regions | Full-page body Grid; five independent width tokens; physical-right desktop aside and stacked narrow layout; nested content stays in flow | [layout](@/layout-media.md#approved-v1-0-layout-target) |
| Content | Responsive cards for direct-main semantic article lists | T01.2/T01.3: [single content and collections](@/layout-media.md#content-and-article-collections) |
| Header navigation | Inline social links and a primary disclosure on mobile | T01.4; [navigation](@/layout-media.md#responsive-navigation) |
| Printing | Global chrome and navigation omitted; main and meaningful outer-aside content retained | T01.7: document-focused output with meaningful sidebar content after main; [print target](@/print.md#approved-v1-0-print-target) |
| Accessibility | Existing focus, motion, color and native-control protections; qualification remains incomplete | T01.8: WCAG 2.2 AA qualification across both logical layers; [accessibility target](@/accessibility.md#approved-v1-0-accessibility-target) |
| Public tokens | 53 public `--declass-` tokens; T03 namespace migration plus approved T04.9a width API | Four width additions and intentional content-width meaning/default change; see task boundaries below |

## Approved v1.0 logical architecture

The framework has two logical layers:

1. **Semantic Foundation:** native HTML styling, typography, colors, spacing, forms,
   accessibility and printing.
2. **Layout & Presentation:** a limited, predictable set of configurable layouts and
   presentations for blogs and documentation, qualified for accessibility and print.

These are responsibilities, not two new CSS cascade layers, optional accessibility
modules or a decided file split. Target physical module boundaries and distribution
format remain undecided. The existing eight cascade layers and delivery options
remain the implemented contract; any future change needs separate human authorization.

Both logical layers follow HTML First and Class-less Only. No presentation-specific
classes, artificial wrappers or presentation attributes may be required to activate
layout. Styling is progressive and mobile first, with fully supported desktop layouts.
Light/dark modes, accent colors and scoped theming remain part of the framework;
existing theme values and inheritance boundaries remain unchanged by T01.
Accessibility by Default and first-class Print/PDF apply across both responsibilities.
The target is a document framework with bounded layout capabilities, not a
general-purpose application layout system.

A representative consumer site can supply both primary navigation variants
from the same data and use site-specific screen tokens with a sticky masthead.
The same markup conventions apply to blogs, documentation, About pages and
legal notices.

## Task boundaries

**T01 is documentation only.** Existing source, templates, tests, token names/defaults,
theme attributes/values, loading and layer order, compiler/dependency strategy and
release controls are unchanged. Current usage examples elsewhere remain examples
of the implemented stylesheet unless explicitly marked as target behavior.

**T03 implements the approved namespace migration:** each of the existing 49 public
tokens has changed from `--sf-<suffix>` to `--declass-<suffix>`, with behavior,
suffixes, defaults, consumers and alias/palette inheritance preserved. There are no
backward-compatibility aliases; consuming styles must migrate declarations and
references together with the stylesheet. See the [breaking-change guidance](@/tokens.md#breaking-namespace-migration).
T01 established the architecture without changing source; T03 changes only names.
At the T03 boundary, `--declass-content-width` retained its body/overlay meaning.
The separately approved T04.9a change below supersedes that sizing contract.

**T04.9a implements the approved foundation:** body Grid, four added width tokens,
the existing content-width token changed to a `75rem` common-region maximum,
independently centered regions, an optional stacked outer aside, an internal `70ch`
overlay cap and minimal print flow/sizing restoration. There is no position token,
two-column rule, new module or navigation redesign. Native Safari validation remains
pending; the [manual checklist](@/layout-media.md#manual-safari-foundation-qualification)
does not constitute runtime evidence.

**T04.9b** adds a centered desktop pair at a viewport breakpoint of `60rem`,
physical-right aside placement, and edge-to-edge header/footer boxes. The public
tokens and cascade layers stay the same. See [layout](@/layout-media.md) for sizing
and manual Safari checks.

**T04.9c** adds screen-only cards to qualifying semantic article lists using the
existing structure layer and tokens. See [article collections](@/layout-media.md#content-and-article-collections)
for selector boundaries and manual checks.

**T04.9d** adds [responsive navigation](@/layout-media.md#responsive-navigation)
using two variants of primary navigation and one persistent social list.

**T04.9e** implements [document-first print](@/print.md) with semantic navigation
filtering, retained article metadata and ordinary page flow. Native pagination
and assistive-technology qualification remain open. Any new public configuration requires the normal human API review. An unresolved feasibility
conflict must be reported with alternatives, not resolved by silently changing a
binding decision, adding markup hooks or requiring JavaScript.

**T04.9f** consolidates the consumer integration and qualifies the offline build.
Use the [integration matrix](@/development/integration-qualification.md) to record
native Safari, Firefox and Chromium results before release.

## T04 open questions and qualification

The approved direction is semantically consistent when elements retain their meaning
and layout follows the specified structural contexts. Implementation feasibility and
accessibility are not yet established. High severity denotes a risk to a binding
behavior, content access or accessibility; Medium denotes an unresolved configuration
or presentation decision that still needs qualification. These are design questions,
not newly observed browser defects or changes to release acceptance policy.

| Question or risk | Severity | Suggested T04 qualification |
| --- | --- | --- |
| How can article-card scope exclude unrelated `ul > li > article` lists? Identical semantic trees cannot reveal different author intentions. | High | Compare intended listings, nested/related article lists and ordinary lists. Propose the narrowest meaningful structural context. If intent remains indistinguishable, seek human review of scope or a more conservative presentation; do not invent classes, wrappers or ARIA-value hooks. |
| How can primary and social navigation be distinguished without presentation hooks? | High | Header order is inline primary, optional social, then mobile primary. Qualify optional logos, accessible names and unrelated header links. |
| Can preferred native disclosures provide visible desktop links and collapsed narrower states without contradictory visibility and expanded state? CSS media queries do not toggle the native `open` attribute. | High | Primary has separate inline and disclosure variants. Social stays inline. Confirm visibility, keyboard access and screen-reader announcements when resizing with focus inside either variant. Native open state persists across breakpoints. |
| How does the primary menu behave with many social links or long/localized names? | High | Exercise both states around the breakpoint, absent logos, touch, RTL, text spacing and real zoom. Check overflow, unobscured focus and access to every link without imposing a fixed social-link limit. Dismissal and focus management need explicit qualification. |
| How do main, sidebar and gap fit beside each other? | High | T04.9b allocates the remaining width at a viewport breakpoint. Check unusual widths and intrinsic content using the documented layout limits. |
| Can navigation-only and mixed sidebars print correctly without losing document metadata or sources? | High | Compare navigation-only, mixed and non-navigation asides, tag clouds, contents navigation and linked citations. Inspect empty remnants and page order. Check article headers/footers and pages whose only title/metadata is in global chrome. Use semantic navigation boundaries rather than link counts or label text. |
| What happens to essential content in closed disclosures and other native states during printing? | High | Inspect native print previews and saved PDFs for open/closed states and meaningful fallback content. Report any conflict with document-content preservation; do not promise that CSS can reveal every native hidden state. |
| Does desktop placement preserve meaningful reading and focus sequences in RTL? | High | T04.9b puts the aside on the physical right without a position token. Test sequential/reverse keyboard navigation, skip links and screen-reader landmark order, keeping main-before-aside DOM/stacked/print order. |
| What card columns, transition points, sizing defaults and module boundaries are maintainable across delivery forms? | Medium | Compare representative blog/documentation content, optional images, narrow/desktop regions and print. Propose token/API and packaging decisions separately; retain modular/readable/minified parity and existing loading contracts until an authorized change. |

Native disclosure state is defined by HTML's
[`details`/`summary` model](https://html.spec.whatwg.org/multipage/interactive-elements.html#the-details-element).
The ordering and overflow assessments follow WCAG's
[focus-order](https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html) and
[reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) guidance; these references
do not establish that a proposed layout passes. Follow the existing
[automated and manual protocols](@/accessibility.md) and retain unresolved
[browser limitations](@/compatibility.md) and [human release gates](@/development/releasing.md).

## Loading and cascade

The public entry point [semantic.css](https://github.com/KaiKorla/declass-css/blob/main/src/semantic.css) declares and imports eight
modules into this normal cascade order, from lowest to highest precedence:

```css
@layer tokens, themes, base, typography, structure, content, forms, print;
```

| Module | Responsibility |
| --- | --- |
| [tokens.css](https://github.com/KaiKorla/declass-css/blob/main/src/tokens.css) | Public tokens; independent neutral, accent and status colors |
| [themes.css](https://github.com/KaiKorla/declass-css/blob/main/src/themes.css) | Document and scoped color mode/palette configuration |
| [base.css](https://github.com/KaiKorla/declass-css/blob/main/src/base.css) | Sizing, inherited defaults, media bounds, focus, hidden content, reduced motion |
| [typography.css](https://github.com/KaiKorla/declass-css/blob/main/src/typography.css) | Headings, text semantics, links and lists |
| [structure.css](https://github.com/KaiKorla/declass-css/blob/main/src/structure.css) | Stacked and desktop page Grid, region widths, responsive header navigation, article cards, figures and captions |
| [content.css](https://github.com/KaiKorla/declass-css/blob/main/src/content.css) | Code, quotations, tables, disclosures, measurements and overlays |
| [forms.css](https://github.com/KaiKorla/declass-css/blob/main/src/forms.css) | Native controls, labels, fieldsets and states |
| [print.css](https://github.com/KaiKorla/declass-css/blob/main/src/print.css) | Print colors, document flow and pagination hints |

The entry point owns imports and layer wrappers; modules do not import or layer
themselves. Most selectors use `:where()` for low specificity. Normal unlayered author
CSS overrides normal framework declarations without `!important`. Important layer
precedence is reversed: hidden-content and reduced-motion protections use important
rules. Print protects light color schemes and readable highlighted code.
Native CSS nesting is not required.

The optional [demo.css](https://github.com/KaiKorla/declass-css/blob/main/examples/demo.css) has a later `demo` layer for native theme
radio controls and a deliberate table overflow container. Omit it in consuming pages.
The framework does not infer layout or scrolling from ARIA roles or `tabindex`.

## Public configuration

The [token reference](@/tokens.md) defines all 53 `--declass-` names/defaults, including the currently
unconsumed warning, info and space-12 tokens. Desktop grid calculations use private custom properties outside the public namespace. Theme attributes and alias inheritance are
documented in [themes and scoped theming](@/themes.md).

Keep token names/defaults, theme values and supported loading/layer order compatible.
Changes require human authorization and a documented compatibility review. Individual
rule structure, demo/test hooks and platform-native control geometry are not public
configuration APIs.

## Standalone distribution

`npm run build` invokes pinned `lightningcss-cli@1.33.0` against
the native entry point. It resolves imports and emits readable `build/declass.css`
and minified `build/declass.min.css`. The intact nine-file `src/` tree remains a
directly usable alternative. Build outputs are ignored, regenerated from source and
never committed. Consumers can copy a standalone stylesheet without installing the
maintainer toolchain.

Each standalone sheet embeds the complete canonical MIT License as an important
comment. A notice-only packaging step follows the compiler and copies `LICENSE`
alongside the sheets; it does not transform CSS. The
[licensing guide](@/development/licensing.md) defines notice delivery and asset rights.

The CLI target list is Chrome 123, Firefox 121 and Safari 17.5, recorded directly in
the package scripts. It controls compiler transformations; it does not establish
complete support or replace native interaction testing. Changing targets requires
review of output behavior and the documented browser requirements.

The compiler owns CSS parsing, bundling and minification. Do not maintain a second
custom bundler/parser or require generated declarations to preserve source formatting
byte for byte. Preserve named layer order, selectors, public token behavior, scoped
themes, important-rule precedence and print behavior through static and browser
checks of both outputs. The compiler may omit a redundant layer-order declaration
while preserving the effective order, so validate behavior as well as authored
source structure. Playwright freezes the imports/layers; the independent Shell/AWK
audit freezes the 53-token defaults and dependency contract. Modern browser requirements still apply;
the build does not establish support for older engines.

Builds must be reproducible from locked dependencies and source. `npm run build:check`
compares both outputs and `LICENSE` across two builds and writes ignored checksums/raw-byte records
alongside them. CI also compares both files across supported platforms. Generated
sheets must not embed timestamps, machine paths or an independently maintained
release version.
Only human-authorized Git tags identify release versions; the private npm package
exists for development tooling.

Modular loading has eight imports/nine stylesheet resources; each standalone sheet
has zero imports/one resource. Import discovery, independent module caching,
whole-bundle invalidation, compression and network conditions affect performance.
Byte counts do not establish faster rendering or CSSOM memory use. Ordinary server
gzip/Brotli remains available without checked-in compressed sidecars or a separate
size-reporting tool. The local test server serves uncompressed files.

For developer commands see [build and testing guide](@/development/build-testing.md); for supported modern CSS
and native-browser limits see [browser compatibility](@/compatibility.md).
