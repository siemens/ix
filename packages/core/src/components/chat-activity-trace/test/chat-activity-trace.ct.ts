/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { expect } from '@playwright/test';
import { regressionTest } from '@utils/test';

const items = `
  <ix-chat-trace-item label="Search sources" state="completed"></ix-chat-trace-item>
  <ix-chat-trace-item label="Read page.tsx" state="completed">
    <p>42 lines</p>
  </ix-chat-trace-item>
  <ix-chat-trace-item label="Generate answer" state="running"></ix-chat-trace-item>
`;

regressionTest('renders', async ({ mount, page }) => {
  await mount(`<ix-chat-activity-trace>${items}</ix-chat-activity-trace>`);
  await expect(page.locator('ix-chat-activity-trace')).toHaveAttribute(
    'hydrated'
  );
});

regressionTest(
  'accessibility with label',
  async ({ mount, page, makeAxeBuilder }) => {
    await mount(`
      <ix-chat-activity-trace expanded>
        <span slot="label">Answer generated from 3 sources · 12s</span>
        ${items}
      </ix-chat-activity-trace>
    `);
    await expect(page.locator('ix-chat-activity-trace')).toHaveAttribute(
      'hydrated'
    );

    const results = await makeAxeBuilder()
      .include('ix-chat-activity-trace')
      .analyze();
    expect(results.violations).toEqual([]);
  }
);

regressionTest(
  'renders Trace items flat as a list without label',
  async ({ mount, page }) => {
    await mount(`<ix-chat-activity-trace>${items}</ix-chat-activity-trace>`);

    await expect(page.getByRole('list')).toBeVisible();
    await expect(page.getByRole('listitem')).toHaveCount(3);
    await expect(page.getByRole('button', { expanded: false })).toHaveCount(1);
    await expect(
      page.getByRole('button', { name: /Read page\.tsx/ })
    ).toBeVisible();
  }
);

regressionTest(
  'shows a label toggle that controls the Trace items',
  async ({ mount, page }) => {
    await mount(`
      <ix-chat-activity-trace label="Answer generated from 3 sources">
        ${items}
      </ix-chat-activity-trace>
    `);
    const events = await page
      .locator('ix-chat-activity-trace')
      .evaluateHandle((host) => {
        const details: boolean[] = [];
        host.addEventListener('expandedChange', (event) =>
          details.push((event as CustomEvent<boolean>).detail)
        );
        return details;
      });

    const label = page.getByRole('button', {
      name: 'Answer generated from 3 sources',
    });
    await expect(label).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByRole('listitem')).toHaveCount(0);

    await label.focus();
    await page.keyboard.press('Enter');
    await expect(label).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('listitem')).toHaveCount(3);

    await page.keyboard.press('Space');
    await expect(label).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByRole('listitem')).toHaveCount(0);

    expect(await events.evaluate((value) => value)).toEqual([true, false]);
  }
);

regressionTest(
  'does not bubble expandedChange of a Trace item to the trace',
  async ({ mount, page }) => {
    await mount(
      `<ix-chat-activity-trace label="Done" expanded>${items}</ix-chat-activity-trace>`
    );
    const events = await page
      .locator('ix-chat-activity-trace')
      .evaluateHandle((host) => {
        const targets: string[] = [];
        host.addEventListener('expandedChange', (event) =>
          targets.push((event.target as HTMLElement).tagName.toLowerCase())
        );
        return targets;
      });

    await page.getByRole('button', { name: /Read page\.tsx/ }).click();

    await expect(
      page.getByRole('button', { name: /Read page\.tsx/ })
    ).toHaveAttribute('aria-expanded', 'true');
    expect(await events.evaluate((value) => value)).toEqual([]);
    await expect(page.getByRole('button', { name: 'Done' })).toHaveAttribute(
      'aria-expanded',
      'true'
    );
  }
);

regressionTest(
  'keeps Trace item identity and focus when the label appears',
  async ({ mount, page }) => {
    await mount(`<ix-chat-activity-trace>${items}</ix-chat-activity-trace>`);

    const itemToggle = page.getByRole('button', { name: /Read page\.tsx/ });
    await itemToggle.focus();
    await page
      .locator('ix-chat-trace-item')
      .nth(1)
      .evaluate((element) => {
        (element as HTMLElement & { __marker?: boolean }).__marker = true;
      });

    await page
      .locator('ix-chat-activity-trace')
      .evaluate((element: HTMLIxChatActivityTraceElement) => {
        element.expanded = true;
        element.label = 'Answer generated from 3 sources';
      });

    await expect(
      page.getByRole('button', { name: 'Answer generated from 3 sources' })
    ).toBeVisible();
    await expect(itemToggle).toBeFocused();
    expect(
      await page
        .locator('ix-chat-trace-item')
        .nth(1)
        .evaluate(
          (element) =>
            (element as HTMLElement & { __marker?: boolean }).__marker
        )
    ).toBe(true);
  }
);

regressionTest(
  'moves focus to the label toggle when a focused Trace item is hidden',
  async ({ mount, page }) => {
    await mount(`<ix-chat-activity-trace>${items}</ix-chat-activity-trace>`);

    await page.getByRole('button', { name: /Read page\.tsx/ }).focus();

    await page
      .locator('ix-chat-activity-trace')
      .evaluate((element: HTMLIxChatActivityTraceElement) => {
        element.label = 'Answer generated from 3 sources';
      });

    const label = page.getByRole('button', {
      name: 'Answer generated from 3 sources',
    });
    await expect(label).toHaveAttribute('aria-expanded', 'false');
    await expect(label).toBeFocused();
  }
);

regressionTest(
  'connects Trace items with a decorative line except after the last item',
  async ({ mount, page }) => {
    await mount(`<ix-chat-activity-trace>${items}</ix-chat-activity-trace>`);
    await expect(page.getByRole('listitem')).toHaveCount(3);

    const connectors = await page
      .locator('ix-chat-trace-item')
      .evaluateAll((elements) =>
        elements.map(
          (element) => getComputedStyle(element, '::after').content !== 'none'
        )
      );
    expect(connectors).toEqual([true, true, false]);

    await expect(page.getByRole('list')).toMatchAriaSnapshot(`
      - list:
        - listitem: Search sources, completed
        - listitem:
          - button "Read page.tsx, completed"
        - listitem: Generate answer, running
    `);
  }
);

regressionTest(
  'uses the label slot instead of the label property',
  async ({ mount, page }) => {
    await mount(`
      <ix-chat-activity-trace label="Fallback">${items}</ix-chat-activity-trace>
    `);
    await expect(page.getByRole('button', { name: 'Fallback' })).toBeVisible();

    await page
      .locator('ix-chat-activity-trace')
      .evaluate((element: HTMLIxChatActivityTraceElement) => {
        element.label = undefined;
        const label = document.createElement('span');
        label.slot = 'label';
        label.innerHTML = '<strong>2 files updated</strong> · 12 seconds';
        element.prepend(label);
      });

    const toggle = page.getByRole('button', {
      name: '2 files updated · 12 seconds',
    });
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByRole('listitem')).toHaveCount(0);

    await toggle.click();
    await expect(page.getByRole('listitem')).toHaveCount(3);

    await page
      .locator('[slot="label"]')
      .evaluate((element) => element.remove());
    await expect(toggle).toBeHidden();
    await expect(page.getByRole('listitem')).toHaveCount(3);
  }
);

regressionTest(
  'supports nested Trace items',
  async ({ mount, page, makeAxeBuilder }) => {
    await mount(`
      <ix-chat-activity-trace>
        <ix-chat-trace-item label="Explore files" expanded>
          <ix-chat-activity-trace>
            <ix-chat-trace-item label="Read globals.css"></ix-chat-trace-item>
            <ix-chat-trace-item label="Read page.tsx"></ix-chat-trace-item>
          </ix-chat-activity-trace>
        </ix-chat-trace-item>
        <ix-chat-trace-item label="Generate answer"></ix-chat-trace-item>
      </ix-chat-activity-trace>
    `);

    await expect(page.getByRole('list')).toHaveCount(2);
    await expect(page.getByRole('listitem')).toHaveCount(4);
    await expect(
      page.getByRole('button', { name: /Explore files/ })
    ).toHaveAttribute('aria-expanded', 'true');

    const connectors = await page
      .locator('ix-chat-trace-item')
      .evaluateAll((elements) =>
        elements.map(
          (element) => getComputedStyle(element, '::after').content !== 'none'
        )
      );
    expect(connectors).toEqual([true, true, false, false]);

    const results = await makeAxeBuilder()
      .include('ix-chat-activity-trace')
      .analyze();
    expect(results.violations).toEqual([]);
  }
);

regressionTest(
  'sizes the label row, the item rows and the gap between them',
  async ({ mount, page }) => {
    await mount(
      `<ix-chat-activity-trace label="Done" expanded>${items}</ix-chat-activity-trace>`
    );
    const labelToggle = page.getByRole('button', { name: 'Done' });
    const firstItem = page.getByRole('listitem').first();
    const firstRow = firstItem.locator('.summary');
    const secondItem = page.getByRole('listitem').nth(1);

    await expect(firstItem).toHaveAttribute('hydrated');
    const [labelBox, firstItemBox, firstRowBox, secondItemBox] =
      await Promise.all(
        [labelToggle, firstItem, firstRow, secondItem].map(
          async (locator) =>
            (await locator.boundingBox()) ?? { y: 0, height: 0 }
        )
      );

    expect(labelBox.height).toBe(36);
    expect(firstRowBox.height).toBe(32);
    expect(firstItemBox.y - (labelBox.y + labelBox.height)).toBe(4);
    expect(secondItemBox.y - firstItemBox.y).toBe(48);
  }
);

regressionTest(
  'hides the connector line of its own Trace items only',
  async ({ mount, page }) => {
    await mount(`
      <ix-chat-activity-trace hide-connector-line>
        <ix-chat-trace-item label="Input" expanded>
          <ix-chat-activity-trace>
            <ix-chat-trace-item label="Nested 1"></ix-chat-trace-item>
            <ix-chat-trace-item label="Nested 2"></ix-chat-trace-item>
          </ix-chat-activity-trace>
        </ix-chat-trace-item>
        <ix-chat-trace-item label="Output"></ix-chat-trace-item>
      </ix-chat-activity-trace>
    `);
    const connectorDisplay = (label: string) =>
      page
        .locator(`ix-chat-trace-item[label="${label}"]`)
        .evaluate((element) => getComputedStyle(element, '::after').display);

    await expect(page.locator('ix-chat-trace-item').first()).toHaveAttribute(
      'hydrated'
    );
    expect(await connectorDisplay('Input')).toBe('none');
    expect(await connectorDisplay('Nested 1')).toBe('block');
  }
);
