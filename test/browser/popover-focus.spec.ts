import { expect, test, type Page } from '@playwright/test';
import { colors } from '../helpers/colors';

// Hit tests cover the component interior, never its non-interactive outline.
// Geometry and computed colors support inspection of the attached painted images;
// neither constitutes a WCAG conformance result.
async function focusObservation(page: Page) {
  return page.evaluate(() => {
    const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const popover = document.querySelector<HTMLElement>('#example-popover')!;
    const trigger = document.querySelector<HTMLElement>('#popover-open')!;
    const close = document.querySelector<HTMLElement>('#popover-close')!;
    const rectangle = (r: DOMRect) => ({ left: r.left, top: r.top, right: r.right,
      bottom: r.bottom, width: r.width, height: r.height });
    if (!active) throw new Error('No active element');
    const style = getComputedStyle(active), rect = active.getBoundingClientRect();
    const expansion = Math.max(0, parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset));
    const outline = { left: rect.left - expansion, top: rect.top - expansion,
      right: rect.right + expansion, bottom: rect.bottom + expansion };
    const samples = [0.1, 0.5, 0.9].flatMap(x => [0.1, 0.5, 0.9].map(y => {
      const point = { x: rect.left + rect.width * x, y: rect.top + rect.height * y };
      const inViewport = point.x >= 0 && point.x < innerWidth && point.y >= 0 && point.y < innerHeight;
      const hit = inViewport ? document.elementFromPoint(point.x, point.y) : null;
      return { ...point, inViewport, hitsComponent: !!hit && active.contains(hit),
        hit: hit && { tag: hit.tagName, id: hit.id } };
    }));
    const clips = [];
    for (let parent = active.matches(':popover-open') ? null : active.parentElement; parent; parent = parent.parentElement) {
      const parentStyle = getComputedStyle(parent), box = parent.getBoundingClientRect();
      const clipsX = /^(auto|scroll|hidden|clip)$/.test(parentStyle.overflowX);
      const clipsY = /^(auto|scroll|hidden|clip)$/.test(parentStyle.overflowY);
      const edges = { left: box.left + parent.clientLeft, top: box.top + parent.clientTop,
        right: box.left + parent.clientLeft + parent.clientWidth,
        bottom: box.top + parent.clientTop + parent.clientHeight };
      if (clipsX || clipsY) clips.push({ tag: parent.tagName, id: parent.id,
        overflowX: parentStyle.overflowX, overflowY: parentStyle.overflowY, edges,
        outlineCrossesClip: (clipsX && (outline.left < edges.left || outline.right > edges.right))
          || (clipsY && (outline.top < edges.top || outline.bottom > edges.bottom)) });
      // A top-layer popover escapes clipping by its ancestors, but its own
      // overflow scrollport can still clip a descendant control's outline.
      if (parent.matches(':popover-open')) break;
    }
    return {
      documentFocused: document.hasFocus(), viewport: { width: innerWidth, height: innerHeight },
      darkPreference: matchMedia('(prefers-color-scheme: dark)').matches,
      rootColorScheme: getComputedStyle(document.documentElement).colorScheme,
      scroll: { x: scrollX, y: scrollY }, popoverOpen: popover.matches(':popover-open'),
      popoverRect: rectangle(popover.getBoundingClientRect()),
      popoverScroll: { x: popover.scrollLeft, y: popover.scrollTop },
      popoverClient: { width: popover.clientWidth, height: popover.clientHeight,
        scrollWidth: popover.scrollWidth, scrollHeight: popover.scrollHeight,
        top: popover.getBoundingClientRect().top + popover.clientTop },
      popoverOverflow: getComputedStyle(popover).overflow,
      popoverOverflowY: getComputedStyle(popover).overflowY,
      popoverInlineStyle: popover.getAttribute('style'),
      trigger: { focused: active === trigger, rect: rectangle(trigger.getBoundingClientRect()) },
      close: { focused: active === close, rect: rectangle(close.getBoundingClientRect()) },
      modalCount: document.querySelectorAll(':modal').length,
      active: { tag: active.tagName, id: active.id, text: active.textContent?.trim().slice(0, 80),
        insidePopover: popover.contains(active), focusVisible: active.matches(':focus-visible'),
        interactive: active.matches('button,input,select,textarea,a[href],summary,[tabindex]'),
        rect: rectangle(rect), outline, outlineStyle: style.outlineStyle,
        outlineWidth: style.outlineWidth, outlineOffset: style.outlineOffset,
        outlineColor: style.outlineColor, boxShadow: style.boxShadow,
        outlineWithinViewport: outline.left >= 0 && outline.top >= 0
          && outline.right <= innerWidth && outline.bottom <= innerHeight },
      componentSamples: samples, clips,
      stylesheets: Array.from(document.styleSheets, sheet => ({ href: sheet.href, disabled: sheet.disabled })),
    };
  });
}

for (const scheme of ['light', 'dark'] as const) {
  for (const position of ['capture-anchor', 'trigger-centered', 'short-viewport'] as const) {
    for (const fixture of ['styled', 'stylesheets-disabled', 'minimal-native'] as const) {
      test(`popover keyboard focus qualification ${scheme} ${position} ${fixture} @popover-qualification`, async ({ page, browser }, testInfo) => {
        const observations: object[] = [];
        const inputs: string[] = [];
        const entryRoutes: { phase: string; stops: string[] }[] = [];
        const matchOverflowControl = testInfo.project.name === 'firefox'
          && position === 'short-viewport' && fixture !== 'styled';
        let geometry: object | undefined;
        let reference: { width: number; height: number } | null = null;
        await page.setViewportSize({ width: 320, height: position === 'short-viewport' ? 225 : 900 });
        await page.emulateMedia({ media: 'screen', colorScheme: scheme, reducedMotion: 'reduce' });
        try {
          await page.goto('/examples/demo.html');
          await page.evaluate(async () => { await document.fonts.ready; });
          // Derive the visual candidate's trigger position before removing CSS.
          // Controls then match its viewport/trigger center, not its document Y.
          const targetCenter = await page.locator('#popover-open').evaluate((trigger, position) => {
            if (position !== 'capture-anchor') return innerHeight / 2;
            const rect = trigger.getBoundingClientRect();
            const section = document.querySelector('#native-interactions')!.getBoundingClientRect();
            const top = Math.max(0, Math.floor(section.top + scrollY - 16),
              Math.ceil(rect.bottom + scrollY - innerHeight + 16));
            return rect.top + scrollY + rect.height / 2 - top;
          }, position);
          // Measurement only, before recording keyboard interaction. Controls
          // reproduce this scrollport, not the shorter unstyled panel from R09.3.
          reference = matchOverflowControl
            ? await page.locator('#example-popover').evaluate(element => {
              const popover = element as HTMLElement;
              popover.showPopover();
              try {
                const rect = popover.getBoundingClientRect();
                return { width: rect.width, height: rect.height };
              } finally { popover.hidePopover(); }
            }) : null;
          if (fixture === 'stylesheets-disabled') {
            await page.evaluate(() => Array.from(document.styleSheets).forEach(sheet => { sheet.disabled = true; }));
            expect(await page.evaluate(() => Array.from(document.styleSheets).every(sheet => sheet.disabled))).toBe(true);
          } else if (fixture === 'minimal-native') {
            // Meaningful native document flow leaves enough room for every
            // requested scroll origin; no CSS spacer or focus-management script.
            const paragraphs = Array.from({ length: 20 }, (_, i) =>
              `<p>Native document paragraph ${i + 1}. Keyboard navigation remains available before and after this related note.</p>`).join('');
            await page.setContent(`<!doctype html><html lang="en"><meta charset="utf-8"><title>Native popover keyboard control</title>
              <main>${paragraphs}<section><h1>A native related note</h1>
              <button id="dialog-open" type="button">Previous background control</button>
              <p><button id="popover-open" type="button" popovertarget="example-popover">Show a native popover</button></p>
              <aside id="example-popover" popover aria-labelledby="popover-title"><h2 id="popover-title">A related note</h2>
              <p>This native control has no author stylesheet.</p>
              <button id="popover-close" type="button" popovertarget="example-popover" popovertargetaction="hide">Close note</button></aside>
              </section><p><button type="button">Next background control</button></p>${paragraphs}</main></html>`);
            expect(await page.evaluate(() => document.styleSheets.length)).toBe(0);
          }
          if (reference) {
            await page.locator('#example-popover').evaluate((popover, reference) => {
              // Geometry-only author constraints, explicitly recorded below.
              // No framework paint, tabindex, autofocus or focus management.
              Object.assign(popover.style, { boxSizing: 'border-box',
                inlineSize: `${reference.width}px`, maxBlockSize: `${reference.height}px`, overflow: 'auto' });
              for (let i = 0; i < 2; i++) {
                const paragraph = document.createElement('p');
                paragraph.textContent = 'This native scrollable note keeps related information before its close control. Keyboard users can read the complete note, reach its controls, and return to the surrounding document.';
                popover.insertBefore(paragraph, document.querySelector('#popover-close'));
              }
            }, reference);
          }
          await page.evaluate(async () => { await document.fonts.ready; });
          await page.mouse.move(0, 0);
          await page.evaluate(() => {
            const state = window as Window & { popoverQualificationKeys?: object[];
              popoverQualificationFocusEvents?: object[] };
            state.popoverQualificationKeys = [];
            state.popoverQualificationFocusEvents = [];
            const identity = (element: EventTarget | null) => element instanceof Element
              ? { tag: element.tagName, id: element.id } : null;
            for (const type of ['focus', 'blur']) document.addEventListener(type, event => {
              const popover = document.querySelector<HTMLElement>('#example-popover')!;
              state.popoverQualificationFocusEvents!.push({ type, trusted: event.isTrusted,
                keyCount: state.popoverQualificationKeys!.length,
                target: identity(event.target), relatedTarget: identity((event as FocusEvent).relatedTarget),
                active: identity(document.activeElement), scroll: { x: scrollX, y: scrollY },
                popoverOpen: popover.matches(':popover-open'), popoverScrollTop: popover.scrollTop });
            }, true);
            document.addEventListener('keydown', event => {
              if (['Tab', 'Enter', 'Escape'].includes(event.key)) state.popoverQualificationKeys!.push({
                key: event.key, shift: event.shiftKey, trusted: event.isTrusted,
                target: (event.target as Element | null)?.id ?? null,
              });
            }, true);
          });
          const trigger = page.locator('#popover-open'), popover = page.locator('#example-popover');
          const close = page.locator('#popover-close');
          const press = async (key: string) => { inputs.push(key); await page.keyboard.press(key); };
          const observe = async (phase: string, image = false) => {
            const state = await focusObservation(page);
            const contrast = fixture === 'styled' ? (await colors(page.locator(':focus'))).ratios.focus : null;
            const needsPaintReview = !state.componentSamples.some(point => point.hitsComponent)
              || !state.active.outlineWithinViewport || state.clips.some(clip => clip.outlineCrossesClip);
            const observation = { phase, input: inputs.at(-1), ...state,
              computedTokenFocusContrast: contrast, needsPaintReview };
            observations.push(observation);
            expect(state.documentFocused, phase).toBe(true);
            expect(state.modalCount, phase).toBe(0);
            expect(state.active.focusVisible, phase).toBe(true);
            expect(state.active.outlineStyle, phase).not.toBe('none');
            expect(state.active.outlineStyle, phase).not.toBe('hidden');
            expect(parseFloat(state.active.outlineWidth), phase).toBeGreaterThan(0);
            if (fixture === 'styled') {
              expect(state.active.outlineStyle, phase).toBe('solid');
              expect(contrast!, `${phase}: computed focus color against neutral token surfaces`).toBeGreaterThanOrEqual(3);
            }
            if (image || needsPaintReview) {
              const path = testInfo.outputPath(`${phase}.png`);
              await page.screenshot({ path, animations: 'disabled', caret: 'hide', scale: 'css' });
              await testInfo.attach(phase, { path, contentType: 'image/png' });
            }
            return observation;
          };

          const assertPanelStop = async (state: Awaited<ReturnType<typeof focusObservation>>, phase: string) => {
            await expect(popover, phase).toBeFocused();
            await expect(popover, phase).toBeInViewport({ ratio: 1 });
            expect(state.active.tag, phase).toBe('ASIDE');
            expect(state.active.id, phase).toBe('example-popover');
            expect(state.active.insidePopover, phase).toBe(true);
            expect(state.popoverOpen, phase).toBe(true);
            expect(state.popoverOverflowY, phase).toMatch(/^(auto|scroll)$/);
            expect(state.popoverClient.scrollHeight, phase).toBeGreaterThan(state.popoverClient.height);
            expect(state.componentSamples.some(point => point.hitsComponent), phase).toBe(true);
          };
          // Native scroll containers can take a focus stop before Close.
          // Every entry accepts only these two explicit routes, with no retry or
          // browser-name exception: trigger -> close, or trigger -> panel -> close.
          const enterClose = async (phase: string) => {
            const route = { phase, stops: [] as string[] };
            entryRoutes.push(route);
            await expect(popover, phase).toBeVisible();
            const invoked = await observe(`${phase}-opened-trigger`, true);
            expect(invoked.trigger.focused, phase).toBe(true);
            expect(invoked.popoverOpen, phase).toBe(true);
            await expect(trigger, phase).toBeFocused();
            await press('Tab');
            let state = await observe(`${phase}-entry-1`, true);
            route.stops.push(`${state.active.tag}#${state.active.id}`);
            expect(state.popoverOpen, phase).toBe(true);
            const viaPanel = !state.close.focused;
            if (viaPanel) {
              await assertPanelStop(state, phase);
              await press('Tab');
              state = await observe(`${phase}-entry-2`, true);
              route.stops.push(`${state.active.tag}#${state.active.id}`);
            }
            expect(state.close.focused, phase).toBe(true);
            await expect(close, phase).toBeFocused();
            await expect(close, phase).toBeInViewport({ ratio: 1 });
            expect(state.active.insidePopover, phase).toBe(true);
            expect(state.popoverOpen, phase).toBe(true);
            // Native focus can precede scrolling. Keep the immediate stop as
            // evidence and measure hit targets and clipping after full visibility.
            state = await observe(`${phase}-close-in-view`);
            expect(state.close.focused, phase).toBe(true);
            expect(state.active.insidePopover, phase).toBe(true);
            expect(state.popoverOpen, phase).toBe(true);
            expect(state.componentSamples.some(point => point.hitsComponent), phase).toBe(true);
            expect(state.active.outlineWithinViewport, phase).toBe(true);
            expect(state.clips.every(clip => !clip.outlineCrossesClip), `${phase}: close outline fits scrollport`).toBe(true);
            return viaPanel;
          };

          // Only the preceding checkpoint is seeded. Entry, activation, traversal
          // and dismissal use trusted keyboard events, never direct child focus.
          await page.locator('#dialog-open').focus();
          await press('Tab');
          await expect(trigger).toBeFocused();
          geometry = await trigger.evaluate((element, targetCenter) => {
            const scrolling = document.scrollingElement!;
            const measure = () => ({ scrollY, scrollHeight: scrolling.scrollHeight,
              clientHeight: scrolling.clientHeight, maximumScrollY: scrolling.scrollHeight - scrolling.clientHeight,
              triggerCenter: element.getBoundingClientRect().top + element.getBoundingClientRect().height / 2 });
            const before = measure();
            const requestedScrollY = Math.floor(before.triggerCenter + scrollY - targetCenter);
            let addedParagraphs = 0;
            if (requestedScrollY > before.maximumScrollY) {
              const following = document.createElement('section');
              const heading = document.createElement('h2');
              heading.textContent = 'Following document content';
              following.append(heading);
              document.body.append(following);
              while (requestedScrollY > measure().maximumScrollY && addedParagraphs < 20) {
                const paragraph = document.createElement('p');
                paragraph.textContent = 'Related document content follows the note. Native document scrolling keeps the surrounding information available during keyboard navigation.';
                following.append(paragraph);
                addedParagraphs++;
              }
            }
            scrollTo({ left: 0, top: requestedScrollY, behavior: 'instant' });
            return { targetCenter, requestedScrollY, before, after: measure(), addedParagraphs };
          }, targetCenter);
          expect(await trigger.evaluate((element, targetCenter) => Math.abs(
            element.getBoundingClientRect().top + element.getBoundingClientRect().height / 2 - targetCenter), targetCenter)).toBeLessThanOrEqual(1);
          await expect(trigger).toBeInViewport({ ratio: 1 });
          const before = await observe('trigger-before-opening', true);
          expect(before.componentSamples.some(point => point.hitsComponent)).toBe(true);
          await press('Enter');
          await expect(popover).toBeVisible();
          const opened = await observe('opened-trigger', true);
          expect(opened.trigger.focused).toBe(true);
          if (reference) {
            expect(opened.popoverClient.scrollHeight).toBeGreaterThan(opened.popoverClient.height);
            expect(opened.close.rect.top).toBeGreaterThanOrEqual(opened.popoverClient.top + opened.popoverClient.height);
            expect(Math.abs(opened.popoverRect.width - reference.width)).toBeLessThanOrEqual(1);
            expect(Math.abs(opened.popoverRect.height - reference.height)).toBeLessThanOrEqual(1);
          }
          const viaPanel = await enterClose('open');
          await press('Shift+Tab');
          let reversed = await observe('reverse-entry-1', true);
          if (viaPanel) {
            await assertPanelStop(reversed, 'reverse panel');
            await press('Shift+Tab');
            reversed = await observe('reverse-entry-2', true);
          }
          expect(reversed.trigger.focused).toBe(true);
          expect(reversed.popoverOpen).toBe(true);
          await expect(trigger).toBeFocused();
          await press('Escape');
          await expect(popover).not.toBeVisible();
          await expect(trigger).toBeFocused();
          const recovered = await observe('escape-from-trigger',
            reversed.needsPaintReview);
          expect(recovered.componentSamples.some(point => point.hitsComponent)).toBe(true);
          await press('Enter');
          await enterClose('inside-dismissal');
          await press('Escape');
          await expect(popover).not.toBeVisible();
          await expect(trigger).toBeFocused();
          await observe('escape-from-inside');
          await press('Enter');
          await enterClose('explicit-close');
          await press('Enter');
          await expect(popover).not.toBeVisible();
          await expect(trigger).toBeFocused();
          await observe('explicit-close');
          await press('Enter');
          await enterClose('background-exit');
          await press('Tab');
          const background = await page.locator(':focus').elementHandle();
          if (!background) throw new Error('Tab did not reach a background element');
          const outside = await observe('background-focused', true);
          expect(outside.active.insidePopover).toBe(false);
          expect(outside.active.id).not.toBe('popover-open');
          expect(outside.active.interactive).toBe(true);
          expect(outside.popoverOpen).toBe(true);
          testInfo.annotations.push({ type: 'popover-background-state',
            description: 'Background reached while popover remains open.' });
          // User-opened content may overlap background focus. Record it first,
          // then test Escape revealing the SAME component without advancing focus
          // (WCAG 2.4.11 note 2), rather than silently accepting or hiding overlap.
          await press('Escape');
          await expect(popover).not.toBeVisible();
          expect(await background.evaluate(element => document.activeElement === element)).toBe(true);
          const revealed = await observe('escape-from-background',
            outside.needsPaintReview);
          expect(revealed.componentSamples.some(point => point.hitsComponent)).toBe(true);
          const keys = await page.evaluate(() => (window as Window & {
            popoverQualificationKeys?: { key: string; shift: boolean; trusted: boolean }[];
          }).popoverQualificationKeys!);
          expect(keys.every(key => key.trusted)).toBe(true);
          expect(keys.map(key => `${key.shift ? 'Shift+' : ''}${key.key}`)).toEqual(inputs);
        } finally {
          const keys = await page.evaluate(() => (window as Window & {
            popoverQualificationKeys?: object[];
          }).popoverQualificationKeys ?? []).catch(error => [{ diagnosticError: String(error) }]);
          const focusEvents = await page.evaluate(() => (window as Window & {
            popoverQualificationFocusEvents?: object[];
          }).popoverQualificationFocusEvents ?? []).catch(error => [{ diagnosticError: String(error) }]);
          await testInfo.attach('popover-keyboard-evidence', { body: JSON.stringify({
            project: testInfo.project.name, browser: browser.version(), platform: process.platform,
            sourceSha: process.env.DECLASS_SOURCE_SHA ?? null,
            workflowSha: process.env.GITHUB_WORKFLOW_SHA ?? null,
            scheme, position, fixture, inputs, keys, focusEvents,
            geometry, entryRoutes, observations,
            controlGeometry: reference && { reference, inlineConstraints: 'box-sizing:border-box; inline-size/reference; max-block-size/reference; overflow:auto',
              authorPaint: false, frameworkStylesheets: false },
            review: 'Painted focus and clipping require inspection; computed styles and hit-test samples are supporting evidence, not accessibility conformance.',
          }, null, 2), contentType: 'application/json' });
        }
      });
    }
  }
}
