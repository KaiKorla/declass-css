# Layout qualification

## Manual Safari foundation qualification

**PENDING MANUAL SAFARI VALIDATION.** From the repository root, open
`test/page-layout.html` with Safari's File > Open File. The fixture uses only local
modular CSS and media, with no scripts or presentation hooks. Do not infer native
Safari, real zoom, accessibility or pagination results from static checks.

Use Web Inspector's Styles pane to add temporary `:root` overrides; removing them
or reloading restores defaults. Edit the live DOM only, leaving fixture files intact.

| Check | Expected foundation behavior |
| --- | --- |
| 320px and a desktop viewport wider than 75rem plus gutters | No page-level horizontal overflow. Main and aside stack below 60rem and sit side by side at and above it. Header/footer reach both edges, with content inset by the gutter. |
| Header and footer clearance | The desktop main and aside boxes align at their top edges, one `--declass-space-8` below the header. Both leave at least that much clearance before the footer. On narrow screens, check that the stacked aside keeps its margins. |
| Set nav/footer to 100%, content to 60rem and main to 40rem | The desktop pair is centered as a group. Changing only nav or footer width changes that region’s inner width. |
| Set content to 60%, main to 100% and aside to 12rem | The common region is 60% of the available page width after gutters. On desktop, main fills the space left by the aside and gap. Below 60rem, main fills the region and the aside stacks, capped by the region. |
| Remove the direct body aside in Inspector, then reload | Main is centered and can use the full content region up to its cap. The nested aside stays ordinary main content. |
| Long text, code and image | Text wraps; wide code scrolls within its focusable region; image shrinks proportionally. Check keyboard entry/exit and visible focus. |
| Real zoom and enlarged default text | Check 200%/400% zoom and text enlargement for reflow, reachable controls and unobscured focus. Also set `dir="rtl"` on html: the aside stays on the physical right on desktop and follows main in keyboard order. |
| Dialog and popover | Use native buttons; compare before/after content-width changes (25rem/90rem). Overlay width stays independent, bounded by 70ch and available space. Check close/Escape, focus return, scrolling and narrow-width clearance. |
| Nonmodal dialog | Close the modal first, then add `open` to the dialog in Inspector; compare the same content-width changes and remove `open` afterward. |
| Print preview | With restrictive region widths, verify ordinary full-width document flow, main before aside, global chrome and navigation omitted, meaningful document content retained, and closed overlays still closed. Inspect actual page breaks. |

If Safari lacks native dialog command buttons, record that capability separately;
the maintainer may invoke `document.querySelector('dialog').showModal()` in Web
Inspector solely as a test harness. This does not add JavaScript to the fixture or
establish declarative-command support. Record Safari/macOS versions, settings and
observed failures using the [manual validation record](accessibility-qualification.md#manual-validation-record).

## Article collections

**Manual Safari checks remain pending.** Open `test/article-cards.html` locally
and compare a wide viewport, 320px and real zoom at 200% and 400%. In LTR and RTL,
compare card widths and inline-start alignment in the one-, two- and four-card
lists. At the same desktop viewport, toggle `hidden` on the fixture's outer
aside and check that the column count can change while card widths stay the
same. Check column reflow, full-width 16:9 crops, standalone image proportions,
long text containment, footer alignment within each row and visible keyboard
focus in document order. Confirm that only card items lose their visible markers.
With VoiceOver, check that the collection and its items are announced as a list. In
Print Preview check list order and pagination, including each footer link and
the illustrated and text-only entries.

## Responsive navigation

**Manual Safari checks remain pending.** Open
`test/responsive-navigation.html` locally. Test just below, at and above
`68rem`, at 320px with four icons, and at actual Safari page zoom of 100%, 200%,
250%, 300% and 400% where available. Record the effective CSS viewport and
check which navigation variant it selects. On narrow screens, check that
only the hamburger icon appears, social links stay visible, and the panel stays
compact at wider widths and inside the gutters at narrow widths. Repeat in RTL
and with a wrapped header in a short viewport. Confirm the panel touches the
bottom of the header and scrolls within the remaining height. Tab or use Safari's
link-navigation keys to check order, visible focus and access to the last menu
link. Check hover, current-page
contrast in both variants, and that ordinary content links keep their underlines.
Open and close with
keyboard and touch. Resize with a focused menu link and record where focus
moves. With VoiceOver confirm named landmarks, the summary's expanded state,
and absence of hidden links. In Print Preview verify that global navigation is absent.
