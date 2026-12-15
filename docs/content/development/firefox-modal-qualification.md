+++
title = "Native Firefox modal focus qualification"
description = "Standalone reproduction and native-browser evidence requirements for reverse modal traversal."
template = "page.html"
weight = 35
+++

## Managed-browser findings

The project pins Playwright 1.64.1. Isolated comparisons on newer managed Firefox
releases pass iframe entry and fail the strict reverse-modal assertion. Native
Firefox 159 remains unverified. The
[compatibility guide](@/compatibility.md#managed-firefox-upgrade-comparisons)
describes the observed transitions.

## Standalone reproduction

Open `test/manual/modal-focus.html` directly as a local file. It needs no framework,
automation library, network request or build step. For consistent HTTP URLs, run:

```sh
npm run serve:test
```

Then use the same byte-identical file and these four variants in each browser:

| URL on `http://127.0.0.1:4173` | Purpose |
| --- | --- |
| `/test/manual/modal-focus.html?mode=multi&styles=off` | Close first, editable input and two other controls; zero authored CSS |
| `/test/manual/modal-focus.html?mode=single&styles=off` | Legacy close-only boundary control; zero authored CSS |
| `/test/manual/modal-focus.html?mode=multi&styles=on` | Multi-control run with diagnostic focus indicator |
| `/test/manual/modal-focus.html?mode=single&styles=on` | Close-only run with diagnostic focus indicator |

The default is multi-control mode. The close button is first and uses native
`autofocus`. Only the explicitly labeled background probe calls `focus()`; it runs
separately from keyboard navigation and never restores focus. No script intercepts
Tab, implements wrapping or repairs a focus destination. Disabling diagnostic CSS
must produce `enabledStylesheets: 0`; user-agent styling remains native.

## Manual comparison protocol

Use an already available Firefox 159 machine or a separately provisioned Linux
environment. Do not install another browser on the developer's Mac for this task.

1. Verify stock Firefox identity independently: record About/`about:support`, version,
   build ID, executable path and official archive/checksum provenance. A Firefox 159
   user-agent string does not distinguish Mozilla's build from Playwright's patched
   r1572. Use a fresh profile and record OS, display, keyboard preferences, automation
   interface and assistive technology, if any.
2. Load a fresh variant. Enter a run label. Preserve the initial event log. Use genuine
   Tab navigation to **Open native modal**, then Enter. Record native initial focus
   and its visible indicator; do not focus a dialog control programmatically.
3. Press Shift+Tab six times, one at a time, then Tab ten times. Observe every visible
   target, including browser UI. Repeat from a fresh document with ten forward presses
   followed by six reverse presses. Do not click or reactivate content between keys.
4. Record any BODY sentinel and the subsequent recovery, rather than stopping there.
   Keys delivered to browser UI may be absent from the document log. Keep browser
   chrome visible; avoid opening developer tools during the sequence because that
   changes focus. Supplement JSON with notes or a recording of the actual UI target.
   Any extra recovery key after the fixed sequence must be labeled as an extra step,
   rather than silently replacing part of the original sequence.
5. In a separate repeat, reach every rendered dialog control in both directions.
   In multi mode, edit the input and activate **Record dialog action**; single mode
   has only the close button. Check that background controls cannot be reached or
   operated by keyboard or pointer while the dialog stays modal.
6. After the keyboard run, activate **Attempt background focus** in multi mode. Its
   explicitly programmatic before/after records must remain separate from trusted
   keyboard evidence. It attempts each named background control without repairing focus.
7. Close with Escape. In another repeat, close with the native close button. Record
   whether the opener regains focus and the background becomes usable again. Add
   notes, then export JSON using **Download JSON** or **Copy JSON**. A manual-copy
   fallback is available if clipboard access is unavailable under `file:`.
8. Repeat the exact file, variant and sequence with managed Firefox 159/r1572 and
   Chromium; optionally add managed WebKit. Keep separate native, managed, manual and
   automated records. A BiDi/headless run does not close native UI or reader coverage.

Launch the managed leg through an already provisioned, isolated Playwright 1.65.0
environment, not by opening its binary alone. For a headed manual comparison:

```sh
npx playwright --version
npx playwright open --browser=firefox 'http://127.0.0.1:4173/test/manual/modal-focus.html?mode=multi&styles=off'
```

Verify that the first command reports 1.65.0. Repeat with `--browser=chromium` for
the control. The comparison host needs the matching browsers already provisioned.

The JSON retains active element, document focus, dialog open/modal/containment state,
control visibility and focus indicators, trusted key events, focus/blur events and
manual notes. The visible log is abbreviated; exports retain the full recording.
Keydown observations precede native default navigation, so read the complete trace.

## Isolated Linux automation route

Mozilla's [159.0 archive](https://archive.mozilla.org/pub/firefox/releases/159.0/linux-x86_64/en-US/)
is distinct from the Playwright browser. On a separately authorized disposable Linux
host, retain the archive URL, published checksum and publisher-signature verification,
`firefox --version`, `application.ini`, `platform.ini` and actual binary hashes.
Keep the fresh profile outside the extracted distribution. Do not modify browser
patches or substitute a managed executable for the native leg.

Firefox supports [direct WebDriver BiDi](https://developer.mozilla.org/en-US/docs/Web/WebDriver/How_to/Create_BiDi_connection):
launch the stock binary with `--remote-debugging-port=0`, obtain its loopback port,
connect to `/session` and establish a session. Node 24+ provides a WebSocket client,
so a temporary adapter needs neither Selenium nor a new project framework. Standard
`input.performActions` supplies keyboard input; use `script.evaluate` for diagnostic
reads rather than implementing focus navigation. The fixture exposes data-only
`window.R072.snapshot()`, `.mark()`, `.export()` and `.records` methods.

Record automation and display settings for each leg. Keep headed observations
of browser UI and assistive technology separate from BiDi recordings.

## Review boundary

Keep the existing reverse-modal assertion. A proposed classification needs the
exact runtime and platform, trusted sequence, matching CSS-free controls,
background inertness, recovery and explicit maintainer approval. The
[iframe guard](@/compatibility.md#firefox-iframe-keyboard-entry) applies only to
the pinned managed iframe failure. Native Firefox accessibility and other
manual release gates remain open.

The fixture and diagnostic preparation received material AI assistance. Static review
does not establish browser execution, accessibility conformance or release acceptance.
