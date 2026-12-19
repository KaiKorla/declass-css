# Browser qualification

## Browser requirements

The target is modern browsers with cascade layers, custom properties, `:where()`,
`:has()`, OKLCH, `light-dark()` and native color schemes. Native dialog, popover and
declarative invokers have separate capability requirements. There are no legacy-color
fallbacks or polyfills. Tested engine versions are evidence, not minimum-support claims.
Automation does not establish WCAG conformance or complete native-browser behavior.

Use [development commands](build-testing.md) to reproduce automated checks and the
[release checklist](releasing.md) for current evidence and publication gates.
The Lightning CSS build targets Chrome 123, Firefox 121 and Safari 17.5 for compiler
transformations. That target list does not establish complete native-control,
declarative-invoker or accessibility support on those versions. See
[build architecture](architecture.md) and review your target browsers.

## Firefox iframe keyboard entry

Playwright remains pinned to 1.64.1. On Linux, its managed Firefox 157.0/r1555
moves focus from the parent link to `IFRAME#media-iframe` on the first trusted
Tab. Both documents report focus, but the child leaves `BODY` active and its
link has no focus outline.

Hosted controls reproduced the transition with the framework disabled, with all
stylesheets disabled in both documents, and in a minimal CSS-free same-origin
frame. The [expected-failure guard](build-testing.md#ci-profiles-and-evidence)
covers only the strict child-link focus assertion in the Linux `firefox` project
using the local managed 157.0/r1555 executable. Before applying the guard, the
test verifies frame readiness, starting focus, one trusted Tab, matching focus
states in the styled and both CSS-free fixtures, and the inactive child link.
Changed focus behavior, errors in the controls, other assertion failures and
unexpected passes block review. Outline and parent-focus assertions remain on
the normal path.

Run the focused checks on the GitHub-hosted Linux runner:

```sh
npx playwright test test/browser/accessibility.spec.ts --project=firefox --grep 'Tab enters the local frame|reverse modal traversal'
```

Review the `iframe-keyboard-focus` attachment, including the CSS-free observations.
Remove the exception after a strict pass is confirmed in the styled fixture and
both controls. Before changing the pin, also require a strict reverse-modal
pass on the proposed managed Firefox build. Qualify iframe navigation and focus
visibility separately in native Firefox.

Darwin WebKit uses Option-Tab for this link-entry case. The hosted macOS platform
selection excludes the case.

### Managed Firefox upgrade comparisons

Isolated hosted comparisons with Playwright 1.65.0 / Firefox 159.0/r1572
and 1.66.0 / Firefox 162.0/r1586 pass the iframe assertion and its CSS-free
controls, but fail reverse modal traversal with and without CSS. From the close
button, the first Shift+Tab reaches the focused dialog. The second reaches
BODY with document focus while the dialog remains modal and rejects background
focus. The older pinned Firefox retains the dialog after both presses. See the
[native Firefox comparison procedure](firefox-modal-qualification.md)
for the remaining keyboard qualification.

The [HTML sequential-focus algorithm](https://html.spec.whatwg.org/multipage/interaction.html#sequential-focus-navigation)
describes entering the child document's first suitable focusable area, subject
to platform navigation preferences. Related upstream reports concern a DOM
`focus()` call. Equivalence to the trusted-Tab result remains unresolved.
[Playwright issue 43506](https://github.com/microsoft/playwright/issues/43506) ·
[Playwright PR 43720](https://github.com/microsoft/playwright/pull/43720)

## Managed WebKit reverse modal traversal

Hosted Linux and macOS managed WebKit 27.2/r2370 behave identically in the styled
demo, the demo with all stylesheets disabled and a minimal CSS-free dialog. From its close
button, the first Shift+Tab selects DIALOG with document focus; the second selects BODY
without document focus. The dialog remains modal and rejects background focus. The
precise browser/Playwright/OS mechanism is unresolved; this is CSS-independent evidence
for the managed ports, not native Safari accessibility verification.

```sh
npx playwright test test/browser/accessibility.spec.ts --project=webkit --grep 'reverse modal traversal'
```

Only the exact Linux/macOS WebKit 27.2 case can receive the guarded `test.fail()`.
Loaded/disabled stylesheet states, trusted inputs, matching CSS-free transitions and
background inertness must pass before the unchanged containment assertion. New escapes,
CSS-dependent differences, setup failures and unexpected passes block for review.
Entry focus, forward containment, Escape, form close and opener restoration remain
independent mandatory assertions. An expected failure is a failed capability.

Historical embedded/macOS probes also found inconclusive code ArrowRight scrolling
despite focused overflow, and popover ordinary-Tab link entry differing from Option-Tab.
Unstyled controls did not establish a CSS cause. Full native keyboard and scrolling
review remains necessary; programmatic scroll reachability cannot close that gap.

An earlier full Darwin functional run reproduced three unexpected managed-WebKit failures: Tab did not focus the popover
close button; ArrowRight left the focused code block's horizontal scroll at zero;
and Tab did not focus the second RTL navigation link. The RTL geometry assertions
before that focus assertion passed. All three reproduced with one worker in an
isolated run. They remain strict failures requiring investigation; neither a CSS
regression nor native Safari behavior has been established. The hosted macOS
platform subset excludes these cases and cannot close them.

## Accepted native differences

- [Print limitations](../content/print.md#browser-print-limitations) include unsupported Firefox
  fragmentation hints, Chromium-only automated PDFs and native pagination differences.
- [Theme/token inheritance](../content/tokens.md#customization-and-inheritance) is local to its
  declaration and consumption boundaries; a descendant primitive override does not
  automatically recompute an inherited alias.
- Native controls and top-layer UI vary by platform. Fonts, dictionaries, codecs and
  native painting are browser/OS capabilities. CSS does not provide application logic.
- [Known framework boundaries](../content/limitations.md) leave application layout, accessible
  content and deliberate wide-content containment to the consuming site.

Use the full [accessibility/manual protocols](accessibility-qualification.md) and
[native print protocol](print-qualification.md#native-print-pagination); automation alone cannot
close those requirements.

## Theme Explorer radio-group boundary

On 19 December 2026, the [hosted functional run](https://github.com/KaiKorla/declass-css/actions/runs/50480583995/attempts/3)
failed the Theme Explorer in managed WebKit 27.2/r2370 on
[macOS](https://github.com/KaiKorla/declass-css/actions/runs/50480583995/job/155766818175)
and [Linux](https://github.com/KaiKorla/declass-css/actions/runs/50480583995/job/155766818179).
Both traces show that Down selected Dark and then selected Orange from Violet.
The next Down left Blue unchecked. Both final screenshots show Orange still
checked with a visible focus outline. Chromium, Firefox and Edge passed
their hosted jobs for that revision.

The palette controls are native radios in one named group with wrapping
labels and a fieldset legend. Mode has a separate group. The example CSS
reads checked state for the preview. WebKit's native key handler searches in
the arrow direction and stops at the group boundary. An embedded macOS
WebKit control reproduced the behavior with trusted key events in the
styled Explorer and again with both stylesheets removed. Orange kept focus
and selection at the boundary. Reversing direction selected and focused
Violet, Green and Blue. The result isolates native traversal from the
Explorer styles and the Playwright input driver in the local control.
[WebKit radio implementation](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/html/RadioInputType.cpp)

The revised smoke case selects Orange with Down and then Violet, Green and
Blue with Up. Every step still requires checked state and the expected
preview color, and now also checks focus. The same test path runs in every
browser. The example guidance explains how to reverse direction at a group
boundary.

Local validation on arm64 macOS passed `npm run docs:check`, the root and
subpath output checks, type checking, the Shell/AWK source audit and all 225
static tests. The focused local Playwright case could not launch because
the pinned WebKit executable was absent. The correction awaits exact-revision
managed WebKit CI. Native Safari UI behavior remains unverified.
