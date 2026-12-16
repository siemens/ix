/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { expect, Locator, Page } from '@playwright/test';
import { regressionTest } from '@utils/test';

const layout = (panes: string, attributes = '') => `
  <ix-split-layout ${attributes} style="width: 600px; height: 400px">
    ${panes}
  </ix-split-layout>
`;

async function getBoundingBox(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) {
    throw new Error('Element has no bounding box');
  }
  return box;
}

async function getWidth(locator: Locator) {
  return (await getBoundingBox(locator)).width;
}

async function drag(page: Page, separator: Locator, deltaX: number) {
  const box = await getBoundingBox(separator);
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;

  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + deltaX, y, { steps: 5 });
  await page.mouse.up();
}

function recordEvents(page: Page, eventName: string) {
  return page.evaluate((name) => {
    const events: unknown[] = [];
    (window as unknown as Record<string, unknown[]>)[`__${name}`] = events;
    document
      .querySelector('ix-split-layout')
      ?.addEventListener(name, (event) =>
        events.push((event as CustomEvent).detail)
      );
  }, eventName);
}

function getEvents(page: Page, eventName: string) {
  return page.evaluate(
    (name) => (window as unknown as Record<string, unknown[]>)[`__${name}`],
    eventName
  );
}

regressionTest('accessibility', async ({ mount, makeAxeBuilder }) => {
  await mount(
    layout(`
      <ix-split-layout-pane size="25%" collapsible>Pane 1</ix-split-layout-pane>
      <ix-split-layout-pane>Pane 2</ix-split-layout-pane>
      <ix-split-layout-pane size="150px" disable-resizing>Pane 3</ix-split-layout-pane>
    `)
  );

  const results = await makeAxeBuilder().analyze();
  expect(results.violations).toEqual([]);
});

regressionTest('renders', async ({ mount, page }) => {
  await mount(
    layout(`
      <ix-split-layout-pane>Pane 1</ix-split-layout-pane>
      <ix-split-layout-pane>Pane 2</ix-split-layout-pane>
    `)
  );

  await expect(page.locator('ix-split-layout-pane').first()).toHaveAttribute(
    'hydrated'
  );
  await expect(page.getByText('Pane 1')).toBeVisible();
  await expect(page.getByText('Pane 2')).toBeVisible();
  await expect(page.getByRole('separator')).toHaveCount(1);
});

regressionTest('applies px, % and rem sizes', async ({ mount, page }) => {
  await page.addStyleTag({ content: 'html { font-size: 16px; }' });
  await mount(
    layout(`
      <ix-split-layout-pane size="120px">Pane 1</ix-split-layout-pane>
      <ix-split-layout-pane size="25%">Pane 2</ix-split-layout-pane>
      <ix-split-layout-pane size="10rem">Pane 3</ix-split-layout-pane>
      <ix-split-layout-pane>Pane 4</ix-split-layout-pane>
    `)
  );

  const panes = page.locator('ix-split-layout-pane');
  await expect.poll(() => getWidth(panes.nth(0))).toBeCloseTo(120, 0);
  await expect.poll(() => getWidth(panes.nth(1))).toBeCloseTo(150, 0);
  await expect.poll(() => getWidth(panes.nth(2))).toBeCloseTo(160, 0);
});

regressionTest(
  'renders plain children next to panes',
  async ({ mount, page }) => {
    await mount(
      layout(`
      <ix-split-layout-pane size="200px">Pane 1</ix-split-layout-pane>
      <div>Plain section</div>
    `)
    );

    await expect(page.getByText('Plain section')).toBeVisible();
    await expect
      .poll(() => getWidth(page.locator('ix-split-layout-pane')))
      .toBeCloseTo(200, 0);
    await expect(page.getByRole('separator')).toHaveCount(1);
  }
);

regressionTest(
  'keeps the last pane flexible when every pane has a size',
  async ({ mount, page }) => {
    const warnings: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'warning') {
        warnings.push(message.text());
      }
    });

    await mount(
      layout(`
        <ix-split-layout-pane size="100px">Pane 1</ix-split-layout-pane>
        <ix-split-layout-pane size="100px">Pane 2</ix-split-layout-pane>
      `)
    );

    await expect
      .poll(() => getWidth(page.locator('ix-split-layout-pane').nth(1)))
      .toBeGreaterThan(400);
    expect(warnings.some((text) => text.includes('ix-split-layout'))).toBe(
      true
    );
  }
);

regressionTest(
  'clamps sizes to min-size and max-size',
  async ({ mount, page }) => {
    await mount(
      layout(`
      <ix-split-layout-pane size="150px" min-size="100px" max-size="200px">Pane 1</ix-split-layout-pane>
      <ix-split-layout-pane>Pane 2</ix-split-layout-pane>
    `)
    );

    const pane = page.locator('ix-split-layout-pane').first();
    const separator = page.getByRole('separator');

    await separator.focus();
    for (let step = 0; step < 5; step++) {
      await page.keyboard.press('ArrowRight');
    }
    await expect.poll(() => getWidth(pane)).toBeCloseTo(200, 0);
    await expect(pane).toHaveAttribute('size', '200px');

    await drag(page, separator, -300);
    await expect.poll(() => getWidth(pane)).toBeCloseTo(100, 0);
    await expect(pane).toHaveAttribute('size', '100px');
  }
);

regressionTest(
  'emits sizeChange and keeps percentage units',
  async ({ mount, page }) => {
    await mount(
      layout(`
        <ix-split-layout-pane size="25%">Pane 1</ix-split-layout-pane>
        <ix-split-layout-pane>Pane 2</ix-split-layout-pane>
      `)
    );
    await recordEvents(page, 'sizeChange');

    await page.getByRole('separator').focus();
    await page.keyboard.press('ArrowRight');

    await expect(page.locator('ix-split-layout-pane').first()).toHaveAttribute(
      'size',
      /%$/
    );
    await expect.poll(() => getEvents(page, 'sizeChange')).toHaveLength(2);

    const [first, second] = (await getEvents(page, 'sizeChange')) as string[];
    expect(first).toMatch(/%$/);
    expect(parseFloat(first)).toBeCloseTo((166 / 600) * 100, 0);
    expect(second).toMatch(/px$/);
  }
);

regressionTest(
  'emits sizeChange after dragging flexible panes',
  async ({ mount, page }) => {
    await mount(
      layout(`
        <ix-split-layout-pane>Pane 1</ix-split-layout-pane>
        <ix-split-layout-pane>Pane 2</ix-split-layout-pane>
      `)
    );
    await recordEvents(page, 'sizeChange');

    const pane = page.locator('ix-split-layout-pane').first();
    const start = await getWidth(pane);
    await drag(page, page.getByRole('separator'), 40);

    await expect.poll(() => getWidth(pane)).toBeCloseTo(start + 40, 0);
    await expect.poll(() => getEvents(page, 'sizeChange')).toHaveLength(2);

    const [first] = (await getEvents(page, 'sizeChange')) as string[];
    expect(first).toMatch(/px$/);
    expect(parseFloat(first)).toBeCloseTo(start + 40, 0);
  }
);

regressionTest(
  'disable-resizing prevents resizing',
  async ({ mount, page }) => {
    await mount(
      layout(`
      <ix-split-layout-pane disable-resizing>Pane 1</ix-split-layout-pane>
      <ix-split-layout-pane>Pane 2</ix-split-layout-pane>
    `)
    );

    const pane = page.locator('ix-split-layout-pane').first();
    const separator = page.getByRole('separator');
    const start = await getWidth(pane);

    await expect(separator).not.toHaveAttribute('tabindex');
    await expect(separator).not.toHaveAttribute('aria-valuenow');
    await expect(separator).toHaveClass(/\bnot-resizable\b/);

    await drag(page, separator, 80);
    expect(await getWidth(pane)).toBeCloseTo(start, 0);
  }
);

regressionTest(
  'collapses a pane by double-clicking the separator',
  async ({ mount, page }) => {
    await mount(
      layout(`
        <ix-split-layout-pane collapsible>Pane 1</ix-split-layout-pane>
        <ix-split-layout-pane>Pane 2</ix-split-layout-pane>
      `)
    );
    await recordEvents(page, 'collapsedChange');

    const pane = page.locator('ix-split-layout-pane').first();
    await page.getByRole('separator').dblclick();

    await expect(pane).toHaveAttribute('collapsed');
    await expect(page.getByText('Pane 1')).toBeHidden();
    await expect
      .poll(() => getWidth(page.locator('ix-split-layout-pane').nth(1)))
      .toBeGreaterThan(550);
    await expect.poll(() => getEvents(page, 'collapsedChange')).toEqual([true]);
  }
);

regressionTest(
  'toggles a collapsible pane with Enter',
  async ({ mount, page }) => {
    await mount(
      layout(`
      <ix-split-layout-pane>Pane 1</ix-split-layout-pane>
      <ix-split-layout-pane collapsible disable-resizing>Pane 2</ix-split-layout-pane>
    `)
    );
    await recordEvents(page, 'collapsedChange');

    const separator = page.getByRole('separator', { name: 'Resize section' });
    await expect(separator).toHaveAttribute('tabindex', '0');

    await separator.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByText('Pane 2')).toBeHidden();

    await page.keyboard.press('Enter');
    await expect(page.getByText('Pane 2')).toBeVisible();
    await expect
      .poll(() => getEvents(page, 'collapsedChange'))
      .toEqual([true, false]);
  }
);

regressionTest('collapsed pane disables resizing', async ({ mount, page }) => {
  await mount(
    layout(`
      <ix-split-layout-pane collapsible collapsed>Pane 1</ix-split-layout-pane>
      <ix-split-layout-pane>Pane 2</ix-split-layout-pane>
    `)
  );

  await expect(page.getByText('Pane 1')).toBeHidden();
  await expect(page.getByRole('separator')).toHaveClass(/\bnot-resizable\b/);
});

regressionTest('disable-scrolling hides overflow', async ({ mount, page }) => {
  await mount(
    layout(`
      <ix-split-layout-pane>Pane 1</ix-split-layout-pane>
      <ix-split-layout-pane disable-scrolling>Pane 2</ix-split-layout-pane>
    `)
  );

  const sections = page.locator('ix-split-layout .section');
  await expect(sections.nth(0)).toHaveCSS('overflow', 'auto');
  await expect(sections.nth(1)).toHaveCSS('overflow', 'hidden');
});

regressionTest(
  'updates layout when pane attributes change',
  async ({ mount, page }) => {
    await mount(
      layout(`
        <ix-split-layout-pane>Pane 1</ix-split-layout-pane>
        <ix-split-layout-pane>Pane 2</ix-split-layout-pane>
      `)
    );

    const pane = page.locator('ix-split-layout-pane').first();
    await pane.evaluate((element) => element.setAttribute('size', '100px'));

    await expect.poll(() => getWidth(pane)).toBeCloseTo(100, 0);
  }
);
