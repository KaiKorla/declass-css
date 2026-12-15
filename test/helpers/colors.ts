import { expect, type Locator, type Page } from '@playwright/test';

export const palettes = { blue: '255', green: '155', violet: '300', orange: '50' } as const;
export type Palette = keyof typeof palettes;
export type Mode = 'light' | 'dark' | 'auto';

export async function setTheme(page: Page, mode: Mode, palette: Palette, method: 'attributes' | 'radios' = 'attributes') {
  if (method === 'radios') {
    await page.locator('#mode-' + mode).check();
    await page.locator('#palette-' + palette).check();
  }
  await page.evaluate(({ mode, palette, method }) => {
    const preview = document.querySelector<HTMLLinkElement>('link[href="demo.css"]');
    if (preview) preview.disabled = method === 'attributes';
    if (method === 'attributes') {
      document.documentElement.dataset.mode = mode;
      document.documentElement.dataset.palette = palette;
    } else {
      delete document.documentElement.dataset.mode;
      delete document.documentElement.dataset.palette;
    }
  }, { mode, palette, method });
  // Re-enabling a link can attach its stylesheet asynchronously. Wait for the
  // selected theme to apply before a caller introduces a conflicting override.
  await expect(page.locator('html')).toHaveCSS('--declass-accent-hue', palettes[palette]);
  await expect(page.locator('html')).toHaveCSS('color-scheme', mode === 'auto'
    ? 'light dark'
    : new RegExp(`^(?:only ${mode}|${mode} only)$`));
}

// Resolve CSS Color 4 values through the engine's own sRGB canvas conversion.
// Returns observations only; assertions remain in the individual specs.
export async function colors(element: Locator) {
  return element.evaluate((element) => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const context = canvas.getContext('2d', { willReadFrequently: true })!;
    const rgba = (value: string) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = value;
      context.fillRect(0, 0, 1, 1);
      return [...context.getImageData(0, 0, 1, 1).data];
    };
    const luminance = (value: number[]) => value.slice(0, 3).map(v => {
      const x = v / 255;
      return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4;
    }).reduce((sum, value, i) => sum + value * [0.2126, 0.7152, 0.0722][i]!, 0);
    const contrast = (a: number[], b: number[]) => (Math.max(luminance(a), luminance(b)) + .05) /
      (Math.min(luminance(a), luminance(b)) + .05);
    const tokens: Record<string, number[]> = {};
    const probe = document.createElement('span');
    // A reduced-motion rule can give transition-property:all a tiny nonzero
    // duration. Sampling an isolated probe must resolve each token immediately.
    probe.style.setProperty('transition', 'none', 'important');
    (element === document.documentElement ? document.body : element).append(probe);
    for (const name of ['bg', 'fg', 'muted', 'surface', 'surface-alt', 'accent', 'accent-hover',
      'on-accent', 'border-strong', 'success', 'warning', 'danger', 'info', 'mark-fg', 'mark-bg']) {
      probe.style.color = `var(--declass-color-${name})`;
      tokens[name] = rgba(getComputedStyle(probe).color);
    }
    probe.style.color = 'var(--declass-focus-color)';
    tokens.focus = rgba(getComputedStyle(probe).color);
    probe.remove();
    const minimum = (name: string) => Math.min(...['bg', 'surface', 'surface-alt'].map(bg =>
      contrast(tokens[name]!, tokens[bg]!)));
    const ratios: Record<string, number> = Object.fromEntries(
      ['fg', 'muted', 'accent', 'accent-hover', 'success', 'warning', 'danger', 'info', 'focus', 'border-strong']
        .map(name => [name, minimum(name)]));
    ratios.button = contrast(tokens['on-accent']!, tokens.accent!);
    ratios.buttonHover = contrast(tokens['on-accent']!, tokens['accent-hover']!);
    ratios.mark = contrast(tokens['mark-fg']!, tokens['mark-bg']!);
    const style = getComputedStyle(element);
    let surface: Element | null = element;
    while (surface && rgba(getComputedStyle(surface).backgroundColor)[3] === 0) surface = surface.parentElement;
    const foreground = rgba(style.color);
    const background = rgba(surface ? getComputedStyle(surface).backgroundColor : 'white');
    const link = element.querySelector('a');
    return { tokens, ratios, foreground, background, contrast: contrast(foreground, background),
      link: link ? rgba(getComputedStyle(link).color) : null,
      dark: luminance(tokens.bg!) < .05,
      hue: style.getPropertyValue('--declass-accent-hue').trim(), scheme: style.colorScheme };
  });
}
