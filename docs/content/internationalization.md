+++
title = "Internationalization"
description = "Language metadata, native direction, shaping, ruby and cautious hyphenation."
template = "page.html"
weight = 80
+++

## Language and direction

Set the document's language on `html` (for example, `lang="de"`) and mark language
changes on the relevant element, including inline phrases. Correct `lang` metadata
helps browsers select pronunciation, font fallback, punctuation and line-breaking
rules. Language and direction are independent: `lang="ar"` does not set RTL direction.

Use native `dir="rtl"`, `dir="ltr"`, or `dir="auto"` for direction. Logical spacing
and start alignment follow that direction without changing DOM or keyboard order.
Isolate a name or identifier with `bdi`; its default automatic direction is useful
when the text's direction is unknown. Explicitly mark known LTR fragments inside RTL
content, such as this order number:

```html
<p lang="ar" dir="rtl">رقم الطلب: <bdi dir="ltr">ABC-123</bdi>.</p>
```

`bdo` with `dir="ltr"` or `dir="rtl"` remains available for deliberate directional
overrides, such as reversed lettering. Ordinary mixed-language text should use native
direction and isolation. The framework leaves Unicode bidirectional processing and
complex-script shaping to the browser. See the [HTML text semantics](https://html.spec.whatwg.org/dev/text-level-semantics.html#the-bdi-element).

Automatic hyphenation is not enabled. The native inherited `hyphens: manual` default
allows authored soft hyphens (`&shy;`); existing emergency wrapping can break an
otherwise overflowing word without adding a hyphen. Headings, navigation, forms and
technical text retain those conservative defaults. If a particular article benefits
from automatic hyphenation, opt in narrowly in your own stylesheet, for example:

```css
#essay > p { hyphens: auto; }
#essay > p :is(code, kbd, samp, var, abbr, input, select, textarea, button) {
  hyphens: manual;
}
```

Here `essay` identifies an authored article; direct paragraphs keep the opt-in away
from its headings, navigation and forms. Exclude any additional technical identifier
markup in your content. Automatic breaks require correct inherited `lang` metadata
and an available browser/OS language dictionary; supported languages and chosen break
points vary. A computed `auto` value alone does not prove dictionary availability.
See [CSS Text's hyphenation requirements](https://www.w3.org/TR/css-text-3/#hyphens-property).

Japanese and Chinese retain native line breaking and mixed CJK/Latin layout. Use
semantic ruby annotations without additional framework CSS:

```html
<p lang="ja"><ruby>日本語<rp>（</rp><rt>にほんご</rt><rp>）</rp></ruby>を読みます。</p>
```

The browser positions `rt`; `rp` supplies parentheses when ruby is unavailable.
System and generic font fallback depend on installed fonts, so glyph coverage,
annotation metrics and script rendering vary by platform. No external fonts,
language-specific font substitutions or writing modes are imposed. Review the actual
languages and fonts in target browsers, including print; see the
[release checklist](@/development/releasing.md) for recorded checks and
[browser compatibility](@/compatibility.md) for remaining coverage limits.

## Review the actual language

Inspect Arabic shaping, mixed LTR/RTL fragments, `bdi`/`bdo`, ruby fallback and
installed font coverage. Review logical alignment in lists, definitions, tables and
forms without changing DOM or keyboard order. Manual hyphenation is the default;
optional automatic hyphenation depends on dictionaries, and a line-count change does
not prove linguistic correctness. Vertical writing and exhaustive language/bidi
sequences remain outside established coverage.

Use the [manual review protocol](@/accessibility.md#media-layout-and-international-content)
and [assistive-technology checks](@/accessibility.md#assistive-technology) with installed
voices and your actual content. Repeat relevant checks in [native print](@/print.md).
