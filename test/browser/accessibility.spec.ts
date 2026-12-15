import { expect, test, type Page } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { basename, dirname } from 'node:path';

async function modalFocusState(page: Page) {
  return page.evaluate(() => {
    const dialog = document.querySelector<HTMLDialogElement>('#example-dialog');
    const active = document.activeElement;
    return {
      active: active ? { tag: active.tagName, id: active.id } : null,
      hasFocus: document.hasFocus(),
      modal: dialog?.matches(':modal') ?? false,
      contained: dialog?.contains(active) ?? false,
    };
  });
}

// Execute the same reverse traversal with styling and two CSS-free controls.
// These observations classify managed-engine behavior, not native Safari accessibility.
async function reverseModalTraversal(page: Page) {
  await page.evaluate(() => {
    const state = window as Window & { modalKeyEvents?: { key: string; shift: boolean; trusted: boolean }[] };
    state.modalKeyEvents = [];
    addEventListener('keydown', event => {
      if (event.key === 'Tab') state.modalKeyEvents!.push({ key: event.key, shift: event.shiftKey, trusted: event.isTrusted });
    });
  });
  await page.locator('#dialog-open').focus();
  await page.locator('#example-dialog').evaluate((e: HTMLDialogElement) => e.showModal());
  await expect(page.locator('#dialog-close')).toBeFocused();
  const states = [{ input: 'showModal', ...await modalFocusState(page) }];
  await page.locator('#full-name').evaluate((e: HTMLInputElement) => e.focus());
  await expect(page.locator('#full-name')).not.toBeFocused();
  states.push({ input: 'background focus attempt', ...await modalFocusState(page) });
  await page.locator('#dialog-close').focus();
  await expect(page.locator('#dialog-close')).toBeFocused();
  states.push({ input: 'Shift+Tab start', ...await modalFocusState(page) });
  for (let step = 1; step <= 2; step++) {
    await page.keyboard.press('Shift+Tab');
    states.push({ input: `Shift+Tab ${step}`, ...await modalFocusState(page) });
    await expect(page.locator('#full-name')).not.toBeFocused();
    await expect(page.locator('#example-dialog')).toBeVisible();
  }
  const keyEvents = await page.evaluate(() =>
    (window as Window & { modalKeyEvents?: { key: string; shift: boolean; trusted: boolean }[] }).modalKeyEvents);
  return { states, keyEvents };
}

test('Tab and Shift+Tab follow nested navigation and form DOM order @platform', async ({ page, browserName }, testInfo) => {
  // Cocoa WebKit uses Option-Tab to include links in native keyboard navigation.
  const linkTab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
  testInfo.annotations.push({ type: 'native-link-navigation', description: linkTab });
  await page.goto('/test/layout.html');
  await page.locator('#layout-wrapped').focus();
  await page.keyboard.press(linkTab);
  await expect(page.locator('#layout-nested')).toBeFocused();
  await expect(page.locator('#layout-nested')).toHaveCSS('outline-style', 'solid');
  await expect(page.locator('#layout-nested')).toHaveCSS('outline-width', '3px');
  await page.keyboard.press(`Shift+${linkTab}`);
  await expect(page.locator('#layout-wrapped')).toBeFocused();

  await page.goto('/examples/demo.html');
  await page.locator('#full-name').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#email')).toBeFocused();
  await expect(page.locator('#email')).toBeInViewport();
  await expect(page.locator('#email')).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Shift+Tab');
  await expect(page.locator('#full-name')).toBeFocused();
  await page.locator('#readonly').evaluate(e => { e.closest('details')!.open = true; });
  await page.locator('#readonly').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#invalid')).toBeFocused();
});

test('Space, radio arrows, disclosure Enter and form validation remain native', async ({ page }) => {
  await page.goto('/examples/demo.html');
  await page.locator('#updates').uncheck();
  await page.locator('#updates').focus();
  await page.keyboard.press('Space');
  await expect(page.locator('#updates')).toBeChecked();
  await page.locator('#palette-blue').check();
  await page.locator('#palette-blue').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#palette-green')).toBeChecked();
  await expect(page.locator('#palette-green')).toBeFocused();
  await expect(page.locator('#palette-green')).toHaveCSS('outline-style', 'solid');
  expect(await page.locator('html').evaluate(e => getComputedStyle(e).getPropertyValue('--declass-accent-hue').trim())).toBe('155');
  const details = page.locator('details').first();
  await details.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(details).toHaveAttribute('open', '');
  await page.keyboard.press('Enter');
  await expect(details).not.toHaveAttribute('open', '');
  await page.locator('#forms button[type="submit"]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#full-name')).toBeFocused();
  expect(await page.locator('#full-name').evaluate((e: HTMLInputElement) => ({ valid: e.validity.valid, message: e.validationMessage })))
    .toEqual({ valid: false, message: expect.any(String) });
  expect(await page.locator('#full-name').evaluate((e: HTMLInputElement) => e.validationMessage.length)).toBeGreaterThan(0);
});

test('modal dialog blocks background focus, wraps forward and restores its opener on Escape and submit @platform', async ({ page }, testInfo) => {
  await page.goto('/examples/demo.html');
  const opener = page.locator('#dialog-open');
  const dialog = page.locator('#example-dialog');
  await opener.focus();
  // The API path tests native modality even in engines without declarative button commands.
  await dialog.evaluate((e: HTMLDialogElement) => e.showModal());
  await expect(dialog).toBeVisible();
  await expect(page.locator('#dialog-close')).toBeFocused();
  await page.locator('#full-name').evaluate((e: HTMLInputElement) => e.focus());
  await expect(page.locator('#full-name')).not.toBeFocused();
  const transitions = [{ input: 'background focus attempt', ...await modalFocusState(page) }];
  await page.locator('#dialog-close').focus();
  for (let step = 1; step <= 2; step++) {
    await page.keyboard.press('Tab');
    transitions.push({ input: `Tab ${step}`, ...await modalFocusState(page) });
    await expect(page.locator('#full-name')).not.toBeFocused();
  }
  expect(transitions.at(-1)!.contained, 'Tab modal containment').toBe(true);
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(opener).toBeFocused();
  transitions.push({ input: 'Escape restores opener', ...await modalFocusState(page) });
  await dialog.evaluate((e: HTMLDialogElement) => e.showModal());
  await page.locator('#dialog-close').press('Enter');
  await expect(dialog).not.toBeVisible();
  await expect(opener).toBeFocused();
  transitions.push({ input: 'submit restores opener', ...await modalFocusState(page) });
  await testInfo.attach('modal-lifecycle-transitions', {
    body: JSON.stringify(transitions, null, 2), contentType: 'application/json',
  });
});

test('reverse modal traversal retains focus after two Shift+Tab presses @platform', async ({ page, browserName, browser }, testInfo) => {
  const observations = [];
  for (const fixture of ['demo-styled', 'demo-unstyled', 'minimal-native-dialog']) {
    const target = fixture === 'demo-styled' ? page : await page.context().newPage();
    try {
      if (fixture === 'minimal-native-dialog') {
        await target.setContent('<button id="dialog-open">Open</button><input id="full-name">'
          + '<dialog id="example-dialog"><form method="dialog">'
          + '<button id="dialog-close" autofocus>Close</button></form></dialog>');
      } else {
        await target.goto('/examples/demo.html');
        if (fixture === 'demo-unstyled') {
          await target.evaluate(() => { for (const sheet of document.styleSheets) sheet.disabled = true; });
        }
      }
      const enabledStylesheets = await target.evaluate(() =>
        [...document.styleSheets].filter(sheet => !sheet.disabled).length + document.adoptedStyleSheets.length);
      if (fixture === 'demo-styled') expect(enabledStylesheets, 'styled demo must load framework CSS').toBeGreaterThan(0);
      else expect(enabledStylesheets, `${fixture} must be CSS-free`).toBe(0);
      observations.push({ fixture, enabledStylesheets, ...await reverseModalTraversal(target) });
    } finally {
      if (target !== page) await target.close();
    }
  }
  const diagnostic = testInfo.outputPath('modal-focus-transitions.json');
  await writeFile(diagnostic, JSON.stringify({
    browserName, version: browser.version(), platform: process.platform, observations,
    nativeSafari: 'UNVERIFIED: native keyboard traversal and accessibility release gate remains open',
  }, null, 2));
  await testInfo.attach('modal-focus-transitions', { path: diagnostic, contentType: 'application/json' });

  const knownPort = browserName === 'webkit' && browser.version() === '27.2'
    && ['linux', 'darwin'].includes(process.platform);
  const styled = observations[0];
  // Hard guards run BEFORE test.fail(): a CSS-dependent failure, lost modality,
  // untrusted input or a new focus destination must remain an unexpected failure.
  for (const observation of observations) {
    expect(observation.keyEvents, `${observation.fixture}: real reverse keyboard input`).toEqual([
      { key: 'Tab', shift: true, trusted: true }, { key: 'Tab', shift: true, trusted: true },
    ]);
    expect(observation.states.every(state => state.modal), `${observation.fixture}: native modality`).toBe(true);
    if (knownPort) {
      expect(observation.states, `${observation.fixture}: styled and CSS-free transitions must match`).toEqual(styled.states);
    }
  }
  const terminal = styled.states.at(-1)!;
  if (knownPort && !terminal.contained) {
    expect(styled.states.at(-2), 'known first reverse transition').toEqual({
      input: 'Shift+Tab 1', active: { tag: 'DIALOG', id: 'example-dialog' }, hasFocus: true, modal: true, contained: true,
    });
    expect(terminal, 'only the reproduced document-focus sentinel is expected').toEqual({
      input: 'Shift+Tab 2', active: { tag: 'BODY', id: '' }, hasFocus: false, modal: true, contained: false,
    });
  }
  if (knownPort) {
    testInfo.annotations.push({
      type: 'documented-browser-limitation',
      description: 'Playwright 1.64.1 WebKit 27.2/r2370: reverse modal wrap leaves document focus in styled and both CSS-free controls. See docs/content/compatibility.md#managed-webkit-reverse-modal-traversal. Native Safari remains unverified.',
    });
    // Keep the expectation active if behavior changes: a successful strict assertion
    // becomes an unexpected pass, requiring investigation and removal of this annotation.
    // No awaited browser/diagnostic operations or other assertions follow test.fail().
    test.fail(true, 'CSS-independent managed WebKit reverse-wrap limitation; native Safari keyboard verification remains a release gate.');
  }
  expect(terminal.contained, `Shift+Tab modal containment: ${JSON.stringify(terminal)}`).toBe(true);
});

test('declarative dialog command opens the scriptless example', async ({ page }, testInfo) => {
  await page.goto('/examples/demo.html');
  const supported = await page.evaluate(() => 'commandForElement' in HTMLButtonElement.prototype);
  testInfo.annotations.push({ type: 'native-command-support', description: String(supported) });
  test.skip(!supported, 'Native declarative button commands unavailable; modal API coverage runs separately and native UI remains a release gate.');
  await page.locator('#dialog-open').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('#dialog-close')).toBeFocused();
});

test('popover keyboard controls preserve nonmodality and return focus', async ({ page }) => {
  await page.goto('/examples/demo.html');
  const popover = page.locator('#example-popover');
  await page.locator('#popover-open').focus();
  await page.keyboard.press('Enter');
  await expect(popover).toBeVisible();
  expect(await page.locator(':modal').count()).toBe(0);
  await page.keyboard.press('Tab');
  await expect(page.locator('#popover-close')).toBeFocused();
  await expect(page.locator('#popover-close')).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Escape');
  await expect(popover).not.toBeVisible();
  await expect(page.locator('#popover-open')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(popover).not.toBeVisible();
  await expect(page.locator('#popover-open')).toBeFocused();
});

test('Tab reaches named code and arrow keys scroll it without moving the page', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/examples/demo.html');
  const code = page.locator('pre').first();
  await page.locator('blockquote a').focus();
  await page.keyboard.press('Tab');
  await expect(code).toBeFocused();
  await expect(code).toHaveAttribute('tabindex', '0');
  await expect(code).toHaveAttribute('aria-labelledby', 'code-caption');
  await expect(code).toHaveCSS('outline-style', 'solid');
  expect(await code.evaluate(e => e.scrollWidth > e.clientWidth)).toBe(true);
  const pageX = await page.evaluate(() => scrollX);
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => code.evaluate(e => e.scrollLeft)).toBeGreaterThan(0);
  await expect(code).toBeFocused();
  expect(await page.evaluate(() => scrollX)).toBe(pageX);
});

async function iframeEntry(page: Page, linkTab: string, fixture: 'styled' | 'unstyled' | 'minimal') {
  if (fixture === 'minimal') {
    await page.route('**/test/iframe-focus-parent.html', route => route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><a id="media-focus-link" href="#">Before</a>'
        + '<iframe id="media-iframe" src="iframe-focus-child.html" title="Local frame"></iframe>',
    }));
    await page.route('**/test/iframe-focus-child.html', route => route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><a href="#">Inside frame</a>',
    }));
  }
  await page.goto(fixture === 'minimal' ? '/test/iframe-focus-parent.html' : '/examples/demo.html');
  const before = page.locator('#media-focus-link');
  const frameLink = page.frameLocator('#media-iframe').getByRole('link', {
    name: fixture === 'minimal' ? 'Inside frame' : 'Open the full example',
  });
  await expect(frameLink).toBeVisible();
  const enabledStylesheets = await page.evaluate(disable => {
    const frame = document.querySelector<HTMLIFrameElement>('#media-iframe')!.contentDocument!;
    const events: { document: string; key: string; trusted: boolean }[] = [];
    Object.assign(window, { frameKeyEvents: events });
    return ([['parent', document], ['frame', frame]] as const).map(([name, doc]) => {
      if (disable) for (const sheet of doc.styleSheets) sheet.disabled = true;
      doc.addEventListener('keydown', event => {
        events.push({ document: name, key: event.key, trusted: event.isTrusted });
      });
      return [...doc.styleSheets].filter(sheet => !sheet.disabled).length + doc.adoptedStyleSheets.length;
    });
  }, fixture === 'unstyled');
  if (fixture === 'styled') {
    for (const count of enabledStylesheets) expect(count, 'both documents must load stylesheets').toBeGreaterThan(0);
  } else {
    expect(enabledStylesheets, `${fixture}: both documents must be CSS-free`).toEqual([0, 0]);
  }
  await before.focus();
  await expect(before).toBeFocused();
  await page.keyboard.press(linkTab);
  const focus = await page.evaluate(() => {
    const frame = document.querySelector<HTMLIFrameElement>('#media-iframe')!.contentDocument!;
    const link = frame.querySelector('a')!;
    return {
      parent: { hasFocus: document.hasFocus(), tag: document.activeElement?.tagName, id: document.activeElement?.id },
      child: { hasFocus: frame.hasFocus(), tag: frame.activeElement?.tagName, id: frame.activeElement?.id,
        linkFocused: frame.activeElement === link, focusVisible: link.matches(':focus-visible') },
      outlineStyle: frame.defaultView!.getComputedStyle(link).outlineStyle,
      keyEvents: (window as Window & { frameKeyEvents?: unknown[] }).frameKeyEvents,
    };
  });
  return { fixture, enabledStylesheets, focus, frameLink };
}

test('Tab enters the local frame and preserves a visible native focus outline', async ({
  page, browser, browserName, channel, connectOptions, launchOptions,
}, testInfo) => {
  const linkTab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
  testInfo.annotations.push({ type: 'native-link-navigation', description: linkTab });
  const revisionDirectory = basename(dirname(dirname(browser.browserType().executablePath())));
  const affected = browserName === 'firefox' && testInfo.project.name === 'firefox'
    && process.platform === 'linux' && browser.version() === '157.0' && revisionDirectory === 'firefox-1555'
    && !channel && !connectOptions && !launchOptions.executablePath;

  const observations = [];
  if (affected) {
    for (const fixture of ['unstyled', 'minimal'] as const) {
      const { frameLink: _, ...observation } = await iframeEntry(page, linkTab, fixture);
      observations.push(observation);
    }
  }
  const { frameLink, ...styled } = await iframeEntry(page, linkTab, 'styled');
  observations.push(styled);
  await testInfo.attach('iframe-keyboard-focus', {
    body: JSON.stringify({ browser: browser.version(), revisionDirectory, platform: process.platform, observations }, null, 2),
    contentType: 'application/json',
  });

  if (affected) {
    const knownChild = { hasFocus: true, tag: 'BODY', id: '', linkFocused: false, focusVisible: false };
    for (const { fixture, focus } of observations) {
      expect(focus.keyEvents, `${fixture}: one trusted Tab from the parent`).toEqual([
        { document: 'parent', key: 'Tab', trusted: true },
      ]);
      expect(focus.parent, `${fixture}: parent focus reaches the iframe`).toEqual({
        hasFocus: true, tag: 'IFRAME', id: 'media-iframe',
      });
      expect(focus.child, `${fixture}: styled and CSS-free child focus must match`).toEqual(styled.focus.child);
    }
    if (!styled.focus.child.linkFocused) {
      expect(styled.focus.child, 'only the reproduced child BODY focus state is expected').toEqual(knownChild);
      expect(styled.focus.outlineStyle, 'the unfocused child link has no outline').toBe('none');
      testInfo.annotations.push({
        type: 'documented-browser-limitation',
        description: 'Managed Firefox 157.0/r1555 on Linux: first Tab stops on the iframe BODY in styled and both CSS-free fixtures. Native Firefox remains unverified.',
      });
      // Only the unchanged child-link focus assertion can yield the known failure.
      test.fail(true, 'CSS-independent managed Firefox first-Tab iframe focus limitation.');
      return expect(frameLink).toBeFocused();
    }
  }
  await expect(frameLink).toBeFocused();
  await expect(frameLink).toHaveCSS('outline-style', 'solid');
  await expect(frameLink).toHaveCSS('outline-width', '3px');
  expect(await page.evaluate(() => document.activeElement?.id)).toBe('media-iframe');
  // A fixed pinned engine must be reviewed before its expectation is removed.
  if (affected) test.fail(true, 'Review and remove the guarded Firefox limitation after a strict pass.');
});

test('overlays retain reachable close controls in a 320 by 225 CSS viewport @platform', async ({ page }, testInfo) => {
  testInfo.annotations.push({ type: 'manual-release-gate', description: 'This tests narrow and short viewport reflow; actual 400% browser zoom still needs native validation.' });
  await page.setViewportSize({ width: 320, height: 225 });
  await page.goto('/examples/demo.html');
  for (const selector of ['#example-dialog', '#example-popover']) {
    const overlay = page.locator(selector);
    await overlay.evaluate(e => e instanceof HTMLDialogElement ? e.showModal() : (e as HTMLElement).showPopover());
    expect(await overlay.evaluate(e => { const r = e.getBoundingClientRect(); return r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1 && e.scrollWidth <= e.clientWidth + 1; })).toBe(true);
    const close = overlay.locator('button');
    await close.focus();
    await expect(close).toBeInViewport({ ratio: 1 });
    await close.press('Enter');
    await expect(overlay).not.toBeVisible();
  }
});

for (const width of [320, 768, 1280]) {
  test(`reflow, 200% root text and WCAG text spacing fit a ${width}px viewport`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/examples/demo.html');
    await page.locator('details').evaluateAll(elements => elements.forEach(e => { (e as HTMLDetailsElement).open = true; }));
    for (const stress of ['', 'html { font-size: 200%; }', '* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important; } p { margin-block-end: 2em !important; }']) {
      const style = await page.addStyleTag({ content: stress || '/* normal text */' });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      const clipped = await page.locator('h1,h2,h3,h4,h5,h6,p,label,legend,summary,button,figcaption').evaluateAll(elements => elements
        .filter(e => e.getClientRects().length > 0).filter(e => {
          const s = getComputedStyle(e);
          return (['hidden', 'clip'].includes(s.overflowX) && e.scrollWidth > e.clientWidth + 1)
            || (['hidden', 'clip'].includes(s.overflowY) && e.scrollHeight > e.clientHeight + 1);
        }).map(e => e.id || e.tagName));
      expect(clipped, stress || 'normal text').toEqual([]);
      await style.evaluate(e => e.parentNode!.removeChild(e));
    }
  });
}

test('reduced motion suppresses consumer animation and smooth scrolling @platform', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/examples/demo.html');
  await page.addStyleTag({ content: '@keyframes test-motion { to { opacity: .5; } } h1 { animation: test-motion 8s infinite; transition: color 8s; scroll-behavior: smooth; }' });
  expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
  expect(await page.locator('h1').evaluate(e => parseFloat(getComputedStyle(e).animationDuration))).toBeLessThanOrEqual(0.00001);
  await expect(page.locator('h1')).toHaveCSS('animation-iteration-count', '1');
  expect(await page.locator('h1').evaluate(e => parseFloat(getComputedStyle(e).transitionDuration))).toBeLessThanOrEqual(0.00001);
  await expect(page.locator('h1')).toHaveCSS('scroll-behavior', 'auto');
});

test('forced colors emulation retains visible keyboard focus and native controls @platform', async ({ page }, testInfo) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('/examples/demo.html');
  const active = await page.evaluate(() => matchMedia('(forced-colors: active)').matches);
  testInfo.annotations.push({ type: 'forced-colors-support', description: String(active) });
  expect(active).toBe(true);
  await page.locator('#full-name').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#email')).toHaveCSS('outline-style', 'solid');
  await expect(page.locator('#email')).toHaveCSS('outline-width', '3px');
  await expect(page.locator('#updates')).not.toHaveCSS('appearance', 'none');
  await expect(page.locator('#topic')).not.toHaveCSS('appearance', 'none');
  await page.locator('#updates').focus();
  await page.keyboard.press('Space');
  await expect(page.locator('#updates')).not.toBeChecked();
});
