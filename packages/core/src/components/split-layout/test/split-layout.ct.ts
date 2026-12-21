/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { expect, Locator } from '@playwright/test';
import { regressionTest } from '@utils/test';

const splitLayout = (attributes = '') => `
  <ix-split-layout ${attributes} style="width: 600px; height: 400px">
    <div>Section 1</div>
    <div>Section 2</div>
    <div>Section 3</div>
  </ix-split-layout>
`;

async function getBoundingBox(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) {
    throw new Error('Element has no bounding box');
  }
  return box;
}

async function getSize(locator: Locator, dimension: 'width' | 'height') {
  const box = await getBoundingBox(locator);
  return box[dimension];
}

regressionTest('accessibility', async ({ mount, makeAxeBuilder }) => {
  await mount(splitLayout());

  const results = await makeAxeBuilder().analyze();
  expect(results.violations).toEqual([]);
});

regressionTest('renders', async ({ mount, page }) => {
  await mount(splitLayout());

  const layout = page.locator('ix-split-layout');
  await expect(layout).toHaveAttribute('hydrated');
  await expect(page.getByText('Section 1')).toBeVisible();
  await expect(page.getByText('Section 2')).toBeVisible();
  await expect(page.getByText('Section 3')).toBeVisible();
  await expect(page.getByRole('separator')).toHaveCount(2);
});

regressionTest('distributes sections equally', async ({ mount, page }) => {
  await mount(splitLayout());

  const widths = await Promise.all(
    [1, 2, 3].map((index) =>
      getSize(page.getByText(`Section ${index}`), 'width')
    )
  );

  expect(widths[0]).toBeCloseTo(widths[1], 0);
  expect(widths[1]).toBeCloseTo(widths[2], 0);
});

regressionTest('separator has ARIA attributes', async ({ mount, page }) => {
  await mount(splitLayout());

  const separator = page
    .getByRole('separator', { name: 'Resize section' })
    .first();
  await expect(separator).toHaveAttribute('tabindex', '0');
  await expect(separator).toHaveAttribute('aria-orientation', 'vertical');
  await expect(separator).toHaveAttribute('aria-valuenow', '50');
  await expect(separator).toHaveAttribute('aria-valuemin', '0');
  await expect(separator).toHaveAttribute('aria-valuemax', '100');
  await expect(separator).toHaveAttribute('aria-controls', 'section-0');
});

regressionTest(
  'separator is horizontal in vertical orientation',
  async ({ mount, page }) => {
    await mount(splitLayout('orientation="vertical"'));

    await expect(page.getByRole('separator').first()).toHaveAttribute(
      'aria-orientation',
      'horizontal'
    );
  }
);

regressionTest('uses custom ARIA label', async ({ mount, page }) => {
  await mount(splitLayout('aria-label-splitter="Abschnitt anpassen"'));

  await expect(
    page.getByRole('separator', { name: 'Abschnitt anpassen' })
  ).toHaveCount(2);
});

regressionTest('renders thumb variant by default', async ({ mount, page }) => {
  await mount(splitLayout());

  const layout = page.locator('ix-split-layout');
  await expect(layout).toHaveAttribute('variant', 'thumb');
  await expect(layout.locator('.gutter').first()).toHaveClass(
    /\bgutter-thumb\b/
  );
});

regressionTest('renders line variant', async ({ mount, page }) => {
  await mount(splitLayout('variant="line"'));

  await expect(page.locator('ix-split-layout .gutter').first()).toHaveClass(
    /\bgutter-line\b/
  );
});

regressionTest(
  'resizes horizontal sections with keyboard',
  async ({ mount, page }) => {
    await mount(splitLayout());

    const first = page.getByText('Section 1');
    const second = page.getByText('Section 2');
    const startFirst = await getSize(first, 'width');
    const startSecond = await getSize(second, 'width');

    await page.getByRole('separator').first().focus();
    await page.keyboard.press('ArrowRight');

    await expect
      .poll(() => getSize(first, 'width'))
      .toBeCloseTo(startFirst + 16, 0);
    await expect
      .poll(() => getSize(second, 'width'))
      .toBeCloseTo(startSecond - 16, 0);

    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');

    await expect
      .poll(() => getSize(first, 'width'))
      .toBeCloseTo(startFirst - 16, 0);
  }
);

regressionTest(
  'resizes vertical sections with keyboard',
  async ({ mount, page }) => {
    await mount(splitLayout('orientation="vertical"'));

    const first = page.getByText('Section 1');
    const startHeight = await getSize(first, 'height');

    await page.getByRole('separator').first().focus();
    await page.keyboard.press('ArrowDown');

    await expect
      .poll(() => getSize(first, 'height'))
      .toBeCloseTo(startHeight + 16, 0);

    await page.keyboard.press('ArrowRight');

    await expect
      .poll(() => getSize(first, 'height'))
      .toBeCloseTo(startHeight + 16, 0);
  }
);

regressionTest('resizes sections by dragging', async ({ mount, page }) => {
  await mount(splitLayout());

  const first = page.getByText('Section 1');
  const third = page.getByText('Section 3');
  const startFirst = await getSize(first, 'width');
  const startThird = await getSize(third, 'width');

  const separator = page.getByRole('separator').first();
  const box = await getBoundingBox(separator);
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;

  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 50, y, { steps: 5 });
  await page.mouse.up();

  await expect
    .poll(() => getSize(first, 'width'))
    .toBeCloseTo(startFirst + 50, 0);
  expect(await getSize(third, 'width')).toBeCloseTo(startThird, 0);
  await expect(separator).not.toHaveAttribute('aria-valuenow', '50');
});

regressionTest(
  'keeps a minimum section size while dragging',
  async ({ mount, page }) => {
    await mount(splitLayout());

    const first = page.getByText('Section 1');
    const separator = page.getByRole('separator').first();
    const box = await getBoundingBox(separator);
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;

    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 500, y, { steps: 5 });
    await page.mouse.up();

    await expect.poll(() => getSize(first, 'width')).toBeCloseTo(48, 0);
  }
);

regressionTest(
  'adds a separator when a section is added',
  async ({ mount, page }) => {
    await mount(splitLayout());

    await page.evaluate(() => {
      const section = document.createElement('div');
      section.textContent = 'Section 4';
      document.querySelector('ix-split-layout')!.appendChild(section);
    });

    await expect(page.getByText('Section 4')).toBeVisible();
    await expect(page.getByRole('separator')).toHaveCount(3);
  }
);

regressionTest(
  'removes a separator when a section is removed',
  async ({ mount, page }) => {
    await mount(splitLayout());

    await page.evaluate(() => {
      document.querySelector('ix-split-layout')?.lastElementChild?.remove();
    });

    await expect(page.getByRole('separator')).toHaveCount(1);
  }
);
