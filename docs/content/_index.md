+++
title = "declass-css"
description = "Semantic HTML first. Completely classless. Native CSS."
template = "section.html"
page_template = "page.html"
sort_by = "weight"
+++

## Native CSS for semantic HTML

declass-css gives ordinary documents readable typography, native forms, scoped themes
and print defaults. Write meaningful HTML, link one stylesheet and keep browser-native
behavior. Consumers need no JavaScript runtime, package manager or build step.

[Get started](@/getting-started.md) with a complete HTML example, then explore
[supported elements](@/elements.md) and [themes](@/themes.md).

## Build on the document

- Semantic elements describe content; they do not request cards, grids or sidebars.
- Completely classless styling keeps presentation out of the markup vocabulary.
- [53 public design tokens](@/tokens.md) let author styles customize existing rules.
- [Responsive layout and media](@/layout-media.md), [international text](@/internationalization.md)
  and [print styling](@/print.md) retain browser-native capabilities.
- [Accessibility](@/accessibility.md) depends on authored content and tested user flows.

The production documentation uses the latest verified stable CSS release.
Use the release link in the footer to download that exact version for your own
site. The GitHub release includes both stylesheet variants and a `SHA256SUMS`
manifest for checking your downloads. The footer also links to the MIT license.
Local documentation previews use CSS built from the checkout.

The [architecture guide](@/development/architecture.md) describes the implemented
layout and delivery contracts. Consumers upgrading older source can follow the
[token migration guide](@/tokens.md#breaking-namespace-migration).

## Find your next step

Read the [design philosophy](@/philosophy.md) to understand the framework boundaries.
Check [browser compatibility](@/compatibility.md) and [known limitations](@/limitations.md)
before adopting it for an application. Maintainers can follow the
[developer and contributor guides](@/development/_index.md).

## Project status and governance

**declass-css is a human-directed, AI-assisted open-source project.** Human and
AI-assisted contributions meet the same review standards. Human maintainers own
architecture, security, licensing, code acceptance and releases.

[v1.0.0](https://github.com/KaiKorla/declass-css/releases/tag/v1.0.0) is published.
Git tags are the sole release-version authority. The 60 Linux visual references
have maintainer approval. Native browser and
accessibility checks and contribution/example-asset rights review remain in the
[release gates](@/development/releasing.md). The maintainer has authorized the MIT
License; each standalone CSS build embeds its complete terms and copyright notice.
The footer provides a local license download. See the
[licensing and asset inventory](@/development/licensing.md) for unresolved rights.
