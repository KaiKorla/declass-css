+++
title = "Internationalization"
description = "Language, direction, mixed text and optional hyphenation."
template = "page.html"
weight = 80
+++

## Language and direction

Set the document language on `html` and mark language changes with `lang`.
Set `dir` separately. Use `rtl` or `ltr` for known direction and `auto` when
the browser should infer direction from the text. Logical spacing and
alignment follow direction while reading and keyboard order follow the DOM.

Use `bdi` to isolate names or identifiers within surrounding text. Give
known left-to-right values an explicit direction in right-to-left text:

```html
<p lang="ar" dir="rtl">رقم الطلب: <bdi dir="ltr">ABC-123</bdi>.</p>
```

The browser handles bidirectional text, shaping and ruby annotations.
declass-css uses system fonts and supplies no language-specific font files.

```html
<p lang="ja"><ruby>日本語<rp>（</rp><rt>にほんご</rt><rp>）</rp></ruby>を読みます。</p>
```

### Hyphenation

The stylesheet leaves automatic hyphenation to the author. Browsers can use
authored soft hyphens, and emergency wrapping may break a long word without
adding a hyphen. To opt in for prose, scope the rule to paragraphs in an
article. Automatic breaks require language metadata and a browser dictionary.

```css
#essay > p { hyphens: auto; }
#essay > p :is(code, kbd, samp, var, abbr) { hyphens: manual; }
```

## Review the actual language

Check glyph coverage, shaping, mixed-direction text and ruby fallback in your
target browsers. Test lists, controls and tables with the actual content,
including [print](@/print.md) and [assistive technology](@/accessibility.md#assistive-technology).
The documented layout covers horizontal writing in both directions. Vertical
writing remains outside established coverage.
