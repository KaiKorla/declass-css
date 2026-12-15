import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/examples/demo.html');
});

test('the demo has no script, presentation hooks or duplicate IDs @platform', async ({ page }) => {
  await expect(page.locator('script, style, [class], [style]')).toHaveCount(0);
  const problems = await page.locator('*').evaluateAll(elements => {
    const errors: string[] = [];
    const ids = new Set<string>();
    for (const element of elements) {
      for (const attribute of element.attributes) {
        if (attribute.name.startsWith('on') || /^\s*javascript:/i.test(attribute.value)) {
          errors.push(`${element.tagName}[${attribute.name}]`);
        }
      }
      if (element.hasAttribute('id')) {
        const id = element.id;
        if (!id || ids.has(id)) errors.push(`duplicate or empty id: ${id}`);
        ids.add(id);
      }
    }
    return errors;
  });
  expect(problems).toEqual([]);
});

test('demo labels, ARIA ID references and native interaction targets resolve @platform', async ({ page }) => {
  const problems = await page.locator('*').evaluateAll(elements => {
    const labelable = new Set(['BUTTON', 'INPUT', 'METER', 'OUTPUT', 'PROGRESS', 'SELECT', 'TEXTAREA']);
    const idrefs = ['aria-labelledby', 'aria-describedby', 'aria-controls', 'aria-details', 'aria-errormessage', 'headers', 'form', 'for', 'list', 'commandfor', 'popovertarget'];
    const errors: string[] = [];
    for (const element of elements) {
      const references = idrefs.flatMap(attribute =>
        (element.getAttribute(attribute) || '').trim().split(/\s+/).filter(Boolean).map(id => ({ attribute, id })),
      );
      for (const attribute of ['href', 'action']) {
        const value = element.getAttribute(attribute) || '';
        if (value.startsWith('#') && value.length > 1) references.push({ attribute, id: decodeURIComponent(value.slice(1)) });
      }
      for (const { attribute, id } of references) {
        const targets = elements.filter(candidate => candidate.id === id);
        let reason = targets.length === 1 ? '' : 'missing or ambiguous target';
        const target = targets[0];
        if (target) {
          if (element.tagName === 'LABEL' && attribute === 'for' && !labelable.has(target.tagName)) reason = 'label target is not labelable';
          if (attribute === 'list' && target.tagName !== 'DATALIST') reason = 'list target is not datalist';
          if (attribute === 'commandfor' && element.getAttribute('command') === 'show-modal' && target.tagName !== 'DIALOG') reason = 'show-modal target is not dialog';
          if (attribute === 'popovertarget' && !target.hasAttribute('popover')) reason = 'popover target lacks popover attribute';
        }
        if (reason) errors.push(`${element.tagName}[${attribute}="${id}"]: ${reason}`);
      }
    }
    return errors;
  });
  expect(problems).toEqual([]);
});

test('demo stylesheets and media use valid local HTTP resources @platform', async ({ page }) => {
  const stylesheets = await page.locator('link[rel~="stylesheet"]').evaluateAll(links => links.map(link => link.getAttribute('href')));
  expect(stylesheets).toEqual(['../src/semantic.css', 'demo.css']);
  const media = await page.locator('img, source, audio, video, iframe, embed, object, track').evaluateAll(elements => {
    const attributes: Record<string, string[]> = {
      IMG: ['src', 'srcset'], SOURCE: ['src', 'srcset'], AUDIO: ['src'], VIDEO: ['src', 'poster'],
      IFRAME: ['src'], EMBED: ['src'], OBJECT: ['data'], TRACK: ['src'],
    };
    return elements.flatMap(element => (attributes[element.tagName] || []).flatMap(attribute => {
      const value = element.getAttribute(attribute) || '';
      if (!value || value.startsWith('data:')) return [];
      return attribute === 'srcset'
        ? value.split(',').map(part => part.trim().split(/\s+/)[0]!).filter(Boolean)
        : [value];
    }));
  });
  expect(media.length).toBeGreaterThan(0);
  const origin = new URL(page.url()).origin;
  for (const resource of new Set([...stylesheets, ...media])) {
    expect(resource).toBeTruthy();
    const url = new URL(resource!, page.url());
    expect(url.origin).toBe(origin);
    expect(url.pathname).toMatch(/^\/(examples|src)\//);
    const response = await page.request.get(url.href);
    expect(response.ok(), `${url.pathname}: ${response.status()}`).toBe(true);
  }
});
