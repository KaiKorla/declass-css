# declass-css

Semantic HTML first. Completely classless. Native CSS.

A small stylesheet foundation for ordinary documents and native controls. Write
meaningful HTML and get readable typography, forms, themes and print defaults
without a framework-specific markup vocabulary.

declass-css is developed primarily with AI-assisted coding using OpenAI Codex under human maintainer direction and review.
AI-assisted contributions are welcome. Human maintainers retain responsibility
for architecture, security, licensing, code acceptance and releases.

## Principles

- Semantic elements describe content and keep their native behavior.
- No classes, JavaScript runtime, consumer dependencies or required build step.
- Native CSS, readable rules and minimal complexity.
- Public tokens provide customization without presentation hooks in HTML.
- Accessibility needs testing with real content, browsers and assistive technology.

## Use it

Copy `declass.css` or `declass.min.css` from a reviewed build beside your HTML and link it:

```html
<!doctype html>
<html lang="en">
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>A readable document</title>
  <link rel="stylesheet" href="declass.css">
  <main>
    <h1>Hello, semantic HTML</h1>
    <p>Ordinary elements, styled without classes.</p>
    <label for="name">Your name</label>
    <input id="name" name="name" autocomplete="name">
  </main>
</html>
```

Maintainers create both standalone sheets with `npm ci` and `npm run build`; they
appear in ignored `build/`. See the [development guide](docs/content/development/build-testing.md).
Consumers using these sheets need no Node.js, package manager or build step.

For modular loading directly from source, copy the entire [src/](src/) directory
with the root [MIT LICENSE](LICENSE) and link `src/semantic.css`. Keep its eight
neighboring modules intact and retain the LICENSE when redistributing. Choose one delivery
option per page; both include themes and print rules. No package installation is
required by consumers.

Explore the [semantic demo](examples/demo.html) and [print fixture](examples/print.html).
The demo uses modular loading and optional CSS-only theme controls.

## Features

- Fluid typography and spacing; body Grid with independent region widths and an optional desktop sidebar.
- Native forms, tables, code, disclosures, progress/meter and overlay styling.
- Automatic, light and dark modes with four independently scoped accent palettes.
- [53 public design tokens](docs/content/tokens.md) with documented defaults and inheritance.
- Visible keyboard focus, reduced-motion rules and preserved forced-color adjustment.
- Print styles that keep document flow and native element state.

The framework targets modern CSS engines. Native controls, declarative invokers,
printing and accessibility vary by browser/platform; see
[compatibility and manual validation](docs/content/compatibility.md). No WCAG conformance
claim is made. Application layouts and accessible content remain the author's work.

## Development status

[v1.0.0](https://github.com/KaiKorla/declass-css/releases/tag/v1.0.0) is published.
Git tags are the sole authority for a released version.

The 60 Linux visual references have maintainer approval. Release acceptance still
requires exact-candidate extended CI, native-browser and accessibility checks,
contribution and fixture rights review, and explicit maintainer authorization.
See the [release checklist](docs/content/development/releasing.md).

Pull requests and pushes to `main` run functional CI. Signed release tags trigger
extended validation and prepare a GitHub draft. A human maintainer publishes
the release, which starts verified Pages delivery. See the
[release lifecycle and GitHub setup](docs/content/development/releasing.md#workflow-responsibilities).
The [T10 deployment design](docs/content/development/architecture.md#t10-documentation-deployment-architecture)
is pending maintainer review and implementation.

## Documentation

- [Documentation landing page](docs/content/_index.md)
- [Usage and customization](docs/content/getting-started.md)
- [Themes and scoped theming](docs/content/themes.md)
- [Public design tokens](docs/content/tokens.md)
- [Architecture and delivery](docs/content/development/architecture.md)
- [Development, tests and CI](docs/content/development/build-testing.md)
- [Browser limitations and manual protocols](docs/content/compatibility.md)
- [Release gates and artifact policy](docs/content/development/releasing.md)
- [Visual reference approval](docs/content/development/visual-reference-approval.md)

The native Zola project lives in `docs/` and uses this checkout's generated CSS.
Run `npm run docs:serve` for local documentation, `npm run docs:check` to validate it
and `npm run docs:build` for ignored static output. The site is prepared for the
GitHub Pages project path `/declass-css/`; publication requires human authorization.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for issues, pull requests, tests and human
review. Using AI is optional; disclose material assistance and take responsibility
for submitted work. Contributions meet the same standards regardless of authorship.
AI coding agents must follow [AGENTS.md](AGENTS.md).

Maintainer tooling uses pinned Lightning CSS, Playwright Test, strict TypeScript and
an independent source-integrity check. Consumers use CSS alone. Start with the
[development guide](docs/content/development/build-testing.md).

## License

Licensed under the [MIT License](LICENSE), authorized by the maintainer with
copyright attribution to Kai Korla for 2026. Retain the copyright and permission
notice when redistributing copies or substantial portions of the software.
Both standalone CSS builds embed the complete unchanged license. Release attachments
also include `LICENSE`; the documentation site provides a local copy.
The [licensing and asset inventory](docs/content/development/licensing.md) records
dependency boundaries, newly created synthetic media, retained-source review and
historical asset/report caveats. Human contribution review and publication authorization
remain required.
