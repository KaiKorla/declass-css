import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { basename, dirname } from 'node:path';
import { decodeSnapshot } from '../helpers/snapshot.js';
import { compareChromiumOverlayPixels, usesChromiumOverlayException } from '../helpers/chromium-overlay-snapshot.js';
import {
  assertFirefoxAudioGeometry, compareFirefoxAudioPixels, usesFirefoxAudioException,
} from '../helpers/firefox-audio-snapshot.js';

async function readyForCapture(page: Page) {
  await expect(page.frameLocator('#media-iframe').locator('body')).toBeVisible();
  for (const frame of page.frames()) {
    await frame.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(Array.from(document.images, async image => {
        await image.decode();
        if (!image.complete || image.naturalWidth === 0) throw new Error(`Image not ready: ${image.currentSrc}`);
      }));
    });
  }
  const audio = page.locator('#media-audio');
  await expect.poll(() => audio.evaluate((element: HTMLAudioElement) => element.readyState)).toBeGreaterThanOrEqual(1);
  await audio.evaluate((element: HTMLAudioElement) => {
    element.pause();
    if (element.currentTime !== 0) element.currentTime = 0;
  });
  await expect(audio).toHaveJSProperty('paused', true);
  await expect(audio).toHaveJSProperty('currentTime', 0);
  await expect(audio).toHaveJSProperty('seeking', false);
}

async function scrollToScene(page: Page, selector: string, focusSelector?: string) {
  await page.locator(selector).evaluate((anchor, focusSelector) => {
    let top = Math.max(0, Math.floor(anchor.getBoundingClientRect().top + scrollY - 16));
    // Keep the entire focused control and its outline in the narrow viewport.
    const focused = focusSelector ? document.querySelector(focusSelector) : null;
    if (focused) {
      const bottom = focused.getBoundingClientRect().bottom + scrollY;
      top = Math.max(top, Math.ceil(bottom - innerHeight + 16));
    }
    scrollTo({ left: 0, top, behavior: 'instant' });
  }, focusSelector);
}

for (const scheme of ['light', 'dark'] as const) {
  for (const palette of ['blue', 'green', 'violet', 'orange']) {
    test(`approved overview ${palette} ${scheme} @visual`, async ({ page }) => {
      await page.setViewportSize({ width: 1024, height: 900 });
      await page.emulateMedia({ media: 'screen', colorScheme: scheme, reducedMotion: 'reduce' });
      await page.goto('/examples/demo.html');
      await readyForCapture(page);
      await page.locator(`#palette-${palette}`).check();
      await page.locator('#mode-auto').check();
      await page.evaluate(() => {
        (document.activeElement as HTMLElement | null)?.blur();
        scrollTo({ left: 0, top: 0, behavior: 'instant' });
      });
      await page.mouse.move(0, 0);
      await expect(page).toHaveScreenshot(`overview-${palette}-${scheme}.png`, { fullPage: false, animations: 'disabled', caret: 'hide', scale: 'css' });
    });
  }
  for (const scene of ['forms-focus', 'scoped-themes', 'dialog', 'popover', 'media', 'media-controls']) {
    test(`approved narrow ${scene} ${scheme} @visual`, async ({
      page, browser, browserName, channel, connectOptions, launchOptions,
    }, testInfo) => {
      await page.setViewportSize({ width: 320, height: 900 });
      await page.emulateMedia({ media: 'screen', colorScheme: scheme, reducedMotion: 'reduce' });
      await page.goto('/examples/demo.html');
      await readyForCapture(page);
      if (scene === 'forms-focus') {
        await page.locator('#full-name').focus();
        await page.locator('#full-name').evaluate((input: HTMLInputElement) => input.setSelectionRange(0, 0));
        await scrollToScene(page, '#forms', '#full-name');
        await expect(page.locator('#full-name')).toBeFocused();
      } else if (scene === 'scoped-themes') {
        await page.locator('#scope-nested-input').focus();
        await page.locator('#scope-nested-input').evaluate((input: HTMLInputElement) => input.setSelectionRange(0, 0));
        await scrollToScene(page, '#scope-palette', '#scope-nested-input');
        await expect(page.locator('#scope-nested-input')).toBeFocused();
      } else if (scene === 'dialog') {
        await page.locator('#dialog-open').focus();
        await scrollToScene(page, '#native-interactions', '#dialog-open');
        await page.locator('#example-dialog').evaluate((e: HTMLDialogElement) => e.showModal());
        await expect(page.locator('#dialog-close')).toBeFocused();
      } else if (scene === 'popover') {
        await page.locator('#popover-open').focus();
        await scrollToScene(page, '#native-interactions', '#popover-open');
        await page.keyboard.press('Enter');
        await expect(page.locator('#example-popover')).toBeVisible();
      } else {
        await scrollToScene(page, scene === 'media' ? '#media' : '#media-dark');
      }
      await page.mouse.move(0, 0);
      const snapshot = `${scene}-${scheme}.png`;
      const options = { fullPage: false, animations: 'disabled', caret: 'hide', scale: 'css' } as const;
      const runtime = {
        snapshot, project: testInfo.project.name, browser: browserName, platform: process.platform,
        version: browser.version(),
        revisionDirectory: basename(dirname(dirname(browser.browserType().executablePath()))),
        managed: !channel && !connectOptions && !launchOptions.executablePath,
        capturingCandidates: process.env.DECLASS_VISUAL_CANDIDATES === '1',
      };
      if (usesChromiumOverlayException(runtime)) {
        const reference = await readFile(testInfo.snapshotPath(snapshot, { kind: 'screenshot' }));
        const screenshot = await page.screenshot(options);
        let confirmation: Buffer | undefined;
        try {
          const actual = decodeSnapshot(screenshot);
          const changed = compareChromiumOverlayPixels(decodeSnapshot(reference), actual);
          if (changed) {
            // Only a stable, bounded difference can pass. Never retry a failed comparison.
            confirmation = await page.screenshot(options);
            expect(compareChromiumOverlayPixels(actual, decodeSnapshot(confirmation)),
              'Chromium overlay pixels must be stable').toBe(0);
            testInfo.annotations.push({ type: 'chromium-overlay', description: `${snapshot}: ${changed} changed pixel(s)` });
          }
        } catch (error) {
          await testInfo.attach('approved overlay screenshot', { body: reference, contentType: 'image/png' });
          await testInfo.attach('actual overlay screenshot', { body: screenshot, contentType: 'image/png' });
          if (confirmation) await testInfo.attach('overlay confirmation', { body: confirmation, contentType: 'image/png' });
          throw error;
        }
        return;
      }
      if (!usesFirefoxAudioException(runtime)) {
        await expect(page).toHaveScreenshot(snapshot, options);
        return;
      }

      const geometry = await page.locator('#media-audio').evaluate(audio => {
        const { x, y, width, height } = audio.getBoundingClientRect();
        return { viewport: { width: innerWidth, height: innerHeight }, audio: { x, y, width, height } };
      });
      assertFirefoxAudioGeometry(geometry);
      const reference = await readFile(testInfo.snapshotPath(snapshot, { kind: 'screenshot' }));
      const screenshot = await page.screenshot(options);
      try {
        compareFirefoxAudioPixels(decodeSnapshot(reference), decodeSnapshot(screenshot), geometry);
      } catch (error) {
        await testInfo.attach('approved audio screenshot', { body: reference, contentType: 'image/png' });
        await testInfo.attach('actual audio screenshot', { body: screenshot, contentType: 'image/png' });
        throw error;
      }
    });
  }
}
