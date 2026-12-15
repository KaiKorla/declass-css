+++
title = "Developer and contributor guidance"
description = "Build from source, validate changes and prepare human-reviewed contributions and releases."
template = "section.html"
page_template = "page.html"
sort_by = "weight"
weight = 200
+++

declass-css is a human-directed, AI-assisted open-source project. Human maintainers
own architecture, security, licensing, code acceptance and releases. Contributors
may use AI; they remain responsible for the complete submitted work.

- [Architecture and delivery](@/development/architecture.md) explains the native
  source tree, public cascade contract and standalone builds.
- [Build, testing and documentation](@/development/build-testing.md) provides local
  commands, automated coverage, CI profiles and visual-review rules.
- [Contributor guidance](@/development/contributing.md) covers issues, focused pull
  requests, material AI assistance and rights review.
- [Release preparation and acceptance](@/development/releasing.md) separates recorded
  results from automated and manual evidence still required.
- [Integration qualification](@/development/integration-qualification.md) lists the
  native browser checks for the framework and reference site.
- [Visual reference approval](@/development/visual-reference-approval.md) records
  the 60 approved PNGs and their checksums.
- [Licensing and asset provenance](@/development/licensing.md) describes standalone
  MIT delivery, dependency boundaries and unresolved fixture rights.

The framework and documentation site consume the same repository revision. Git tags
are the sole release-version authority; build tools and documentation configuration
do not create a separate version identity.
