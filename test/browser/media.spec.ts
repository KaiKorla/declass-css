import { expect, test } from '@playwright/test';
import { colors } from '../helpers/colors';

for (const width of [320, 1280]) {
  test(`images, picture sources, descriptions and native media load at ${width}px`, {
    tag: width === 320 ? ['@platform'] : [],
  }, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/examples/demo.html');
    await expect.poll(() => page.locator('#media img').evaluateAll(images => images.every(image =>
      (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
    const images = await page.locator('#media img').evaluateAll(elements => elements.map(element => {
      const image = element as HTMLImageElement, box = image.getBoundingClientRect();
      let parent = image.parentElement!;
      while (['inline', 'contents'].includes(getComputedStyle(parent).display)) parent = parent.parentElement!;
      const style = getComputedStyle(parent);
      return { id: image.id, width: box.width, ratio: box.width / box.height,
        naturalRatio: image.naturalWidth / image.naturalHeight,
        available: parent.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) };
    }));
    expect(images.length).toBeGreaterThanOrEqual(5);
    for (const image of images) {
      expect(image.width, image.id).toBeGreaterThan(0);
      expect(image.width, image.id).toBeLessThanOrEqual(image.available + 1);
      expect(Math.abs(image.ratio - image.naturalRatio), image.id).toBeLessThan(.015);
    }
    await expect(page.locator('#media-image')).toHaveAttribute('width', '960');
    await expect(page.locator('#media-image')).toHaveAttribute('height', '480');
    await expect(page.locator('#media-dark-image')).toHaveAttribute('width', '240');
    await expect(page.locator('#media-dark-image')).toHaveAttribute('height', '320');
    await expect(page.locator('#media-inline-icon')).toHaveCSS('display', 'inline');
    const icon = await page.locator('#media-inline-icon').boundingBox();
    expect(icon!.width).toBeCloseTo(24, 0);
    expect(icon!.height).toBeCloseTo(12, 0);
    await expect(page.locator('#media-inline-icon')).toHaveAttribute('alt', '');
    const picture = await page.locator('#media-picture-image').evaluate((image: HTMLImageElement) => {
      const source = [...image.parentElement!.querySelectorAll('source')].find(source => !source.media || matchMedia(source.media).matches);
      return { actual: image.currentSrc,
        expected: new URL(source ? source.srcset.split(',')[0]!.trim().split(/\s+/)[0]! : image.getAttribute('src')!, document.baseURI).href };
    });
    expect(picture.actual).toBe(picture.expected);
    for (const id of ['media-caption', 'media-picture-caption', 'media-dark-caption']) {
      const caption = page.locator(`#${id}`);
      await expect(caption).toBeVisible();
      expect(await caption.evaluate(element => element.parentElement!.tagName === 'FIGURE' && element.parentElement!.lastElementChild === element)).toBe(true);
      expect((await colors(caption)).contrast).toBeGreaterThanOrEqual(4.5);
    }
    await page.locator('#media-dark-image').evaluate(image => {
      image.removeAttribute('width'); image.removeAttribute('height');
    });
    const intrinsic = await page.locator('#media-dark-image').evaluate((image: HTMLImageElement) => {
      const parent = image.parentElement!, style = getComputedStyle(parent), box = image.getBoundingClientRect();
      return { width: box.width, expected: Math.min(image.naturalWidth,
        parent.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)), ratio: box.width / box.height };
    });
    expect(intrinsic.width).toBeCloseTo(intrinsic.expected, 0);
    expect(intrinsic.ratio).toBeCloseTo(.75, 2);
    const audio = page.locator('#media-audio');
    await expect(audio).toHaveJSProperty('controls', true);
    await expect(audio).toHaveJSProperty('autoplay', false);
    await expect(audio).toHaveAccessibleName('Short local tone');
    await expect.poll(() => audio.evaluate((element: HTMLAudioElement) => element.readyState)).toBeGreaterThanOrEqual(1);
    expect(await audio.evaluate((element: HTMLAudioElement) => element.duration)).toBeCloseTo(.25, 2);
    const audioBox = await audio.boundingBox();
    expect(audioBox!.width).toBeLessThanOrEqual(await audio.evaluate(element => element.parentElement!.clientWidth) + 1);
    expect(audioBox!.height).toBeGreaterThan(0);
    await expect(page.locator('#media-audio-description')).toBeVisible();
    await expect(page.frameLocator('#media-iframe').locator('body')).toBeVisible();
    const frame = page.locator('#media-iframe');
    await expect(frame).toHaveAttribute('title', 'A local embedded document');
    expect((await frame.boundingBox())!.height).toBeCloseTo(220, 0);
    expect((await frame.boundingBox())!.width).toBeLessThanOrEqual(await frame.evaluate(element => element.parentElement!.clientWidth) + 1);
    expect(await page.frameLocator('#media-iframe').locator('link[rel="stylesheet"]').evaluate((link: HTMLLinkElement) => link.sheet!.cssRules.length)).toBeGreaterThan(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  });
}

test('narrow containers preserve image ratios, inline flow and intrinsic canvas/SVG/video dimensions', async ({ page }) => {
  await page.goto('/examples/demo.html');
  await page.locator('main').evaluate(main => main.insertAdjacentHTML('beforeend', `<section id="media-probes" style="inline-size:min(180px,100%)">
    <figure><img src="media/landscape.svg" width="960" height="480" alt="Figure"></figure>
    <article><img src="media/landscape.svg" width="960" height="480" alt="Article"></article>
    <ul><li><img src="media/landscape.svg" width="960" height="480" alt="List"></li></ul>
    <p id="inline-probe">Before <img src="media/landscape.svg" width="24" height="12" alt=""> after.</p>
    <table><tbody><tr><td>Inline <img src="media/landscape.svg" width="24" height="12" alt=""></td><td>Cell</td></tr></tbody></table>
    <canvas width="400" height="200"></canvas><svg xmlns="http://www.w3.org/2000/svg" width="400" height="200" viewBox="0 0 400 200"><rect width="400" height="200" fill="#1965b0"/></svg>
    <video controls preload="none" width="960" height="480" poster="media/landscape.svg"><track kind="captions" srclang="en" label="Caption fixture"></video>
    <section data-mode="light" data-palette="green"><img src="media/landscape.svg" width="960" height="480" alt="Light scope"><p>A local description.</p></section>
    <section data-mode="dark" data-palette="orange"><img src="media/landscape.svg" width="960" height="480" alt="Dark scope"><p>A local description.</p></section>
    </section>`));
  await expect.poll(() => page.locator('#media-probes img').evaluateAll(images => images.every(image => (image as HTMLImageElement).complete))).toBe(true);
  const geometry = await page.locator('#media-probes').evaluate(root => {
    const media = [...root.querySelectorAll('img,canvas,svg,video')].map(element => {
      let parent = element.parentElement!;
      while (['inline', 'contents'].includes(getComputedStyle(parent).display)) parent = parent.parentElement!;
      const style = getComputedStyle(parent), box = element.getBoundingClientRect();
      return { tag: element.tagName, width: box.width, ratio: box.width / box.height,
        available: parent.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight),
        filter: getComputedStyle(element).filter };
    });
    const paragraph = root.querySelector('#inline-probe')!;
    return { media, inlineHeight: paragraph.getBoundingClientRect().height,
      lineHeight: parseFloat(getComputedStyle(paragraph).lineHeight),
      tableWidth: root.querySelector('table')!.getBoundingClientRect().width, available: root.clientWidth };
  });
  for (const media of geometry.media) {
    expect(media.width, media.tag).toBeGreaterThan(0);
    expect(media.width, media.tag).toBeLessThanOrEqual(media.available + 1);
    expect(media.ratio, media.tag).toBeCloseTo(2, 2);
    expect(media.filter).toBe('none');
  }
  expect(geometry.inlineHeight).toBeLessThanOrEqual(geometry.lineHeight + 1);
  expect(geometry.tableWidth).toBeLessThanOrEqual(geometry.available + 1);
  await expect(page.locator('#media-probes video')).toHaveJSProperty('controls', true);
  await expect(page.locator('#media-probes track')).toHaveAttribute('kind', 'captions');
  for (const mode of ['light', 'dark']) {
    const scope = page.locator(`#media-probes [data-mode="${mode}"]`);
    expect((await colors(scope.locator('p'))).contrast).toBeGreaterThanOrEqual(4.5);
    expect((await colors(scope)).scheme).toContain(mode);
  }
});

test('SVG viewports and document embed heights match unstyled native controls', async ({ page }) => {
  await page.goto('/examples/demo.html');
  const samples = await page.locator('main').evaluate(main => {
    const scratch = document.createElement('section'); scratch.style.inlineSize = '180px'; main.append(scratch);
    const controls: { tag: string; width: number; expectedWidth: number; height: number; expectedHeight: number }[] = [];
    for (const tag of ['iframe', 'object', 'embed']) {
      for (const authored of [false, true]) {
        const actual = document.createElement(tag);
        if (authored) { actual.setAttribute('width', '640'); actual.setAttribute('height', '220'); }
        const host = document.createElement('div'), native = actual.cloneNode(true) as HTMLElement;
        scratch.append(actual, host);
        native.style.boxSizing = getComputedStyle(actual).boxSizing;
        host.attachShadow({ mode: 'open' }).append(native);
        const box = actual.getBoundingClientRect(), baseline = native.getBoundingClientRect();
        controls.push({ tag, width: box.width, expectedWidth: Math.min(baseline.width, scratch.clientWidth), height: box.height, expectedHeight: baseline.height });
        actual.remove(); host.remove();
      }
    }
    const wide = document.createElement('div'); main.append(wide);
    for (const viewBox of [null, '0 0 240 160']) {
      const actual = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      actual.setAttribute('width', '240'); actual.setAttribute('height', '80');
      if (viewBox) actual.setAttribute('viewBox', viewBox);
      const native = actual.cloneNode(true) as SVGSVGElement, host = document.createElement('div');
      wide.append(actual, host); native.style.boxSizing = getComputedStyle(actual).boxSizing;
      host.attachShadow({ mode: 'open' }).append(native);
      const box = actual.getBoundingClientRect(), baseline = native.getBoundingClientRect();
      controls.push({ tag: `svg ${viewBox}`, width: box.width, expectedWidth: baseline.width, height: box.height, expectedHeight: baseline.height });
    }
    scratch.remove(); wide.remove();
    return controls;
  });
  expect(samples).toHaveLength(8);
  for (const sample of samples) {
    expect(Math.abs(sample.width - sample.expectedWidth), `${sample.tag} width`).toBeLessThan(1);
    expect(Math.abs(sample.height - sample.expectedHeight), `${sample.tag} height`).toBeLessThan(1);
  }
});
