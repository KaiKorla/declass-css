# T13.1 — Documentation content audit

Prepared with material assistance from OpenAI Codex. The audit and proposed
publication boundary are ready for maintainer review.

The public site should explain what declass-css styles, how to load it, which
HTML and customization it supports, what readers need to test and what changed
in a release. The current site places those answers beside milestone history,
test procedures and production operations. Repository links also need review
from the perspective of a reader without access while the repository is private.

## Proposed information architecture

| Entry | Reader task |
| --- | --- |
| Home | Understand declass-css through one real semantic document. Go directly to setup or examples. |
| Get started | Choose a stylesheet, paste a complete page and add author CSS. Present modular loading as an alternate delivery form. |
| Guides | Build documents, use native controls, arrange layout and media, apply themes, author international content and prepare printable pages. |
| Reference | Look up loading and cascade rules, theme attributes, all 53 design tokens and the precise markup patterns that activate layout. |
| Examples | Run a few complete documents and view the matching copyable source. |
| Browser support | Check CSS prerequisites, feature-specific native capabilities, limitations and a practical accessibility checklist. |
| Releases and license | Identify the stylesheet version, get release assets and checksums, read changes and applicable upgrade notes, and retrieve the MIT license. |

Use short primary navigation with current-page state and context-specific related
links. Keep the skip link and native keyboard order. Reserve a table of contents
for pages that benefit from it. Establish readable measures, hierarchy, and
consistent spacing across prose, code and live examples. Use declass-css as the
foundation with minimal site CSS and scriptless core navigation. Semantic
elements, headings and ARIA retain their native purpose.

## Consumer pages

Routes below come from the local generated tree. Proposed splits and merges
need a route and fragment plan before implementation.

| Current route | Finding and proposed disposition |
| --- | --- |
| / | The opening is followed by fixed release status, visual baseline counts, unresolved rights and manual gates. Links lead new readers into architecture and obsolete migrations. Replace that material with a short introduction, a realistic preview, and direct paths to setup, examples and browser support. Keep brief project attribution and license access. |
| /getting-started/ | A hard-coded release URL, maintainer commands and legacy migration interrupt setup. Lead with one local-file workflow, verified standalone downloads and a complete page. Describe tagged modular loading with intact import paths. Use an author override that changes a default, then show expected output and common load failures. |
| /philosophy/ | Calls collections, mobile navigation and the sidebar unimplemented while layout documents them as shipped. The desktop-columns wording also blurs the optional sidebar with arbitrary application columns. Fold the product rationale into Home or About, place cascade rules in Reference and keep contribution policy in the repository. |
| /elements/ | Native coverage is mixed with fixture descriptions. Most examples are fenced snippets, and the form uses an illustrative endpoint. Pair a labeled form and explanatory errors, captioned table and disclosure with rendered examples. Show what authors must supply for declarative dialog support and for access to essential content when an invoker is unsupported. |
| /themes/ | Keep the supported values table and scoped example. State omitted, invalid and explicit nested auto behavior beside the attribute values. Pair source and output, show root and palette-local customization, and put detailed alias resolution in the token reference. Move demo-only radio mechanics to the relevant example. |
| /tokens/ | Remove **Breaking namespace migration**, **Page-width migration (T04.9a)** and the contradictory “pre-1.0 API” wording. Keep all 53 exact names/defaults, accepted value types, inheritance, root consumers, unused public tokens and palette alias behavior. Make groups and individual entries linkable. |
| /layout-media/ | “Approved v1.0 layout target” and T04.9a–e describe shipping features as milestone work. Move Safari/fixture protocols to engineering guidance. Show body region order, the 60rem aside and 68rem navigation boundaries, article collections, counted-link markup and safe wide-content containment. Explain RTL placement and DOM order, hidden/missing aside, precise structural prerequisites and print effects. Give media and embeds a focused guide or subsection. |
| /internationalization/ | Keep language, direction, mixed text, ruby and manual hyphenation guidance. Pair a short RTL example with an isolated LTR value and explain when to use language metadata and isolation. Keep font and dictionary limits. Move fixture runs and evidence expectations into repository protocols. |
| /print/ | “Approved v1.0 print target” and T01.7 mix shipping behavior with specification history. Lead with what print keeps and omits, including meaningful sidebar content, article metadata and closed disclosure state. Add a complete article and short Print Preview checklist. Explain browser-specific fragmentation and native PDF variability. Retain the full pagination protocol in the repository. |
| /accessibility/ | T01.8, “Approved v1.0 accessibility target” and the manual record read as release qualification. Keep visible focus, labels, validation, wide-content keyboard access and preferences as an author checklist. Preserve the bounded WCAG 2.2 AA target and clarify the framework’s behavior versus page conformance. Move fixture commands and exact native/AT matrices into repository guidance. |
| /compatibility/ | CSS requirements compete with Firefox/WebKit pins, expected-failure guards and CI reproductions. Put required CSS features and feature-specific native requirements first. Distinguish compiler targets, managed-engine results and native browser evidence. Summarize known user-facing effects and uncertainty. Move guard mechanics, commands and detailed observations to engineering pages. |
| /limitations/ | Repeats layout, inheritance, accessibility, print and i18n, then mixes T04 risk tracking with release authorization. Merge adoption limits into Browser support and link to the authoritative guides. Retain concrete limits on application layout, wide content, browser-owned behavior and vertical writing coverage. |

### Public API and release information

Add a consumer-facing loading and cascade reference. Explain both standalone
alternatives, the intact modular source tree, the eight named layers in order,
normal unlayered author precedence and important-layer precedence for existing
protections. Identify supported tokens, theme attributes and markup structures.
Keep demo selectors and private layout calculations out of the public interface.
Use consistent terms across guides, including **standalone stylesheet**,
**modular entry point**, **color mode**, **accent palette**, **outer aside** and
**browser support**.

Use the verified tag for public version and asset labels. Production
documentation is built from reviewed main with CSS from a verified stable tag.
Local previews use checkout CSS. Prefer the site-local verified stylesheets and
LICENSE for setup while repository access is restricted. A public checksum link
needs an approved public source. The manifest currently sits alongside the
deployment artifact's site directory. Review download, source and release links
for readers without repository access.

Public release notes should describe affected versions, user-visible changes,
required actions and known limitations. Remove the namespace migration narrative
from evergreen setup, layout and token pages. If the maintainer confirms there
are readers upgrading from a distributed pre-v1 build, retain a short,
version-scoped upgrade note with before/after declarations and var() references,
the absence of legacy aliases, and the current width guidance. Otherwise retain
the namespace and width-change chronology in repository history. Keep IDs such
as T03/T04 and approval chronology out of public release notes.

## Development pages

Retain active engineering guidance outside Zola's publication inputs. Use Git
history and Actions for historical evidence, with links where it still matters
to a decision. A future contribution link can point to the canonical repository
policy when readers can access it.

| Current route | Repository material and public disposition |
| --- | --- |
| /development/ | Replace the rendered hub with a repository engineering index. Selected links duplicate the generated child list. The “same repository revision” claim conflicts with release-pinned production CSS. |
| /development/architecture/ | Keep design rationale, T01/T03/T04 boundaries, unresolved qualification and T10 A01–A05 trust and deployment policy. Extract the current consumer contract for loading, cascade and markup. Reconcile pre-cutover descriptions with accepted delivery evidence during the move. |
| /development/build-testing/ | Keep build commands, CI profiles, Zola preview/production verification, parity checks and visual review. Link from repository onboarding. |
| /development/contributing/ | Consolidate with root CONTRIBUTING.md. Preserve disclosure, rights, signed commits and private reporting guidance. Keep a short contribution pointer on the site. |
| /development/releasing/ | Keep exact-candidate gates, signed tag binding, maintainer acceptance, rights/snapshot review, Azure and GitHub setup, recovery, retirement and qualification records. Extract consumer release notes, asset names and checksum guidance. Preserve in-progress maintainer edits and open T10 work. |
| /development/licensing/ | Keep fixture provenance, dependency and notice checks, unresolved rights and publication decisions. Give readers the canonical MIT license and a brief accurate notice-retention explanation. |
| /development/integration-qualification/ | Keep reference-consumer and fixture matrices, commands, historical observations and pending native results. Summarize established consumer effects or limitations in Browser support. |
| /development/firefox-modal-qualification/ | Keep the managed/native comparison, standalone experiment, trusted-input procedure and review criteria. Carry forward consumer-facing iframe/modal observations with their tested scope. |
| /development/popover-focus-qualification/ | Keep focus geometry, short-viewport controls, guards, evidence and pending closure steps. Extract concise author guidance on close controls, nonmodal behavior and real keyboard checks. |
| /development/visual-baselines/ | Keep the environment, thresholds, narrowly guarded exceptions, candidate workflow and human acceptance. |
| /development/visual-reference-approval/ | Retain approved screenshots' checksum and scope records. Link from repository visual procedures. An approval covers the captured viewport and environment. |

## Templates, examples and generated output

| Surface | Audit and proposed improvement |
| --- | --- |
| base.html | Primary navigation links to a home-page fragment and gives engineering equal prominence with setup. The Browse disclosure repeats links, lacks consistent current-page state on home and development, and follows the skip target inside main. Consolidate navigation, make the skip destination land at the article boundary, and keep source or contribution access secondary. Footer currently points to licensing inventory and the release runbook. Link to the public license and version context instead. |
| section.html | Generic “In this section” and the reused guides anchor serve both home and development. Curated Home and task indexes should describe what readers can do. Generate listing metadata from one source so hand-written lists and generated lists stay aligned. Preserve meaningful old fragments where pages remain public. |
| page.html | Collapsed contents list appears whenever headings exist, and two levels are rendered. Nested development pages also list all siblings. Show contents where useful, include deeper headings when they are meaningful, and use focused related links. Keep one H1, descriptive page titles and canonical links. |
| 404.html | Shared navigation is useful; add a concise path back to real setup and reference destinations. Define where retired internal URLs should resolve and verify the host's actual 404 behavior during authorized delivery checks. |
| site.css and favicon.svg | The stylesheet only adds code wrapping, a meaningful site-specific difference from framework preformatted defaults. Review wrapping, horizontal scrolling, copyability and focus with long examples. Review favicon legibility along with landing page, navigation and reference typography. |
| examples/ and test fixtures | The repository demo and print fixture are development assets outside the emitted site tree. Create a small published example set, such as a documentation article with navigation and an aside, and a form or print-friendly article. Use realistic text, explicit static form behavior, local rights-reviewed assets and matching source. Keep probes, test-only controls and broad fixture matrices in the repository. |
| sitemap.xml and robots.txt | Generated sitemap lists the development routes, and robots advertises it with crawling allowed. Removing navigation links alone leaves pages accessible and indexable. Verify retired routes are absent from output and sitemap. Review old public paths and caches after authorized replacement; leave internal runbooks out of public redirect destinations. |
| CSS, LICENSE and version metadata | The preview emits both CSS bundles and LICENSE from the checkout. By inspection, production injects verified release bytes and supplies release.json to render the footer tag. The site upload points at the site subtree, while provenance.json and SHA256SUMS are artifact siblings. Preserve that boundary and review public asset links and labels against the validated release source. |
| .nojekyll, configuration and metadata | The local output copies the legacy marker and production removes it. Leave its retirement with T10 review. Preserve configurable base URL, canonical metadata, subpath-safe assets/links and local runtime resources. Feeds and search indexing are disabled. Recheck the sitemap, robots, canonical links and public file inventory after any route or template change. |

## Implementation order and decisions for review

1. **T13.2 — Publication boundary and routes.** Approve destinations for
   repository guides, public routes and retained anchors. Update references from
   README, CONTRIBUTING, AGENTS, BACKLOG and relevant tests when moving guides.
   Inventory the emitted tree, so removal from navigation also removes publication. Preserve useful public
   URLs where practical. Map public fragments such as the layout and print links
   before renaming their headings. Remove links into retired runbooks from all
   public templates and guides, and replace their Zola links with appropriate
   relative repository links when moving the engineering material.
2. **T13.3 — Public content.** Establish canonical ownership of each contract,
   rewrite consumer guides and settle the version/download presentation and any
   audience for historical upgrade notes.
3. **T13.4 — Examples.** Review complete HTML, copy/paste setup, asset rights and
   native behavior. Check locally at both root and subpath.
4. **T13.5 — Usability and design.** Review Home, a setup guide, the token
   reference and a live example before implementing styles. Check keyboard,
   responsive and short viewports, real zoom, screen readers, light/dark and print.
   Update documentation smoke assertions to reflect any approved markup change
   while retaining equivalent behavioral checks.
5. **T13.6 — Readiness.** Review content, links, output inventory and browser
   evidence with the maintainer. Record the remaining T10 stable release relay,
   removal of a previously published path, protection and Pages retirement as
   open. Local route-removal checks can prepare evidence. Hosted qualification
   requires separate authorization under the existing controls.

## Audit verification

Reviewed 23 content pages, four templates and the generated 404, sitemap, robots
file and asset inventory. Read the production build and upload paths to identify
production-only behavior. The audit uses local output and source inspection.

- On arm64 macOS 27.3 with Node 26.15.1, Zola 0.23.6 and Playwright 1.64.1,
  npm run docs:check passed. It validated 24 HTML pages and 1,087 local
  links/assets, with the two CSS bundles and LICENSE matching the checkout.
- Compared the generated HTML route inventory with this report using Python.
  All 23 content routes matched, the 404 was present, and all four template
  filenames were accounted for. Git whitespace validation passed.
- npm run test:docs -- --project=chromium initially hit a sandbox loopback bind
  restriction. On retry the server started, but all five cases failed at browser
  launch because the pinned Chromium headless shell was absent.
- External link reachability, current live output, verified production artifact
  bytes and native browser, assistive technology, zoom and print behavior remain
  unverified by this audit.
