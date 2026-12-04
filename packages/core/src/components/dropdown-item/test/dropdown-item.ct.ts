/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { Page } from '@playwright/test';
import { regressionTest, expect } from '@utils/test';

const mountDropdown = (
  mount: (html: string) => Promise<unknown>,
  navigationMode: 'active-descendant' | 'roving-tabindex' = 'active-descendant'
) =>
  mount(`
  <ix-button id="trigger">Open</ix-button>
  <ix-dropdown role="menu" trigger="trigger" navigation-mode="${navigationMode}">
    <ix-dropdown-item label="Home" href="#home"></ix-dropdown-item>
    <ix-dropdown-item label="Docs" href="#docs" target="_blank" rel="noopener"></ix-dropdown-item>
    <ix-dropdown-item label="Disabled" href="#disabled" disabled></ix-dropdown-item>
    <ix-dropdown-item label="Plain"></ix-dropdown-item>
  </ix-dropdown>`);

const waitForHydration = async (page: Page) => {
  await expect(page.locator('#trigger')).toHaveAttribute('hydrated');
  await expect(page.locator('ix-dropdown')).toHaveAttribute('hydrated');
  await expect(page.locator('ix-dropdown-item').first()).toHaveAttribute(
    'hydrated'
  );
};

/** Counts the clicks and `itemClick` events that reach the given item */
const countActivations = (page: Page, label: string) =>
  page.locator(`ix-dropdown-item[label="${label}"]`).evaluate((item) => {
    const counts = { click: 0, itemClick: 0 };
    (window as unknown as { __counts: typeof counts }).__counts = counts;
    item.addEventListener('click', () => counts.click++);
    item.addEventListener('itemClick', () => counts.itemClick++);
  });

const activations = (page: Page) =>
  page.evaluate(
    () =>
      (window as unknown as { __counts: { click: number; itemClick: number } })
        .__counts
  );

regressionTest(
  'renders a native anchor covering the item',
  async ({ mount, page, makeAxeBuilder }) => {
    await mountDropdown(mount);
    await waitForHydration(page);
    await page.locator('#trigger').click();
    await expect(page.locator('ix-dropdown')).toHaveClass(/show/);

    const home = page.getByRole('menuitem', { name: 'Home' });
    await expect(home).toBeVisible();
    const homeAnchor = home.locator('a.dropdown-item');
    await expect(homeAnchor).toHaveAttribute('href', '#home');

    const docsAnchor = page
      .getByRole('menuitem', { name: 'Docs' })
      .locator('a.dropdown-item');
    await expect(docsAnchor).toHaveAttribute('target', '_blank');
    await expect(docsAnchor).toHaveAttribute('rel', 'noopener');

    // The anchor fills the item, so a click anywhere on the row follows the link
    const itemBox = await home.boundingBox();
    const anchorBox = await homeAnchor.boundingBox();
    if (!itemBox || !anchorBox) {
      throw new Error('The item is not rendered');
    }
    expect(anchorBox.width).toBeCloseTo(itemBox.width, 0);

    const results = await makeAxeBuilder().include('ix-dropdown').analyze();
    expect(results.violations).toEqual([]);
  }
);

regressionTest(
  'does not render an href on a disabled item',
  async ({ mount, page }) => {
    await mountDropdown(mount);
    await waitForHydration(page);
    await page.locator('#trigger').click();

    const anchor = page
      .locator('ix-dropdown-item[label="Disabled"]')
      .locator('a.dropdown-item');
    await expect(anchor).toHaveCount(1);
    await expect(anchor).not.toHaveAttribute('href');
  }
);

regressionTest('renders no anchor without href', async ({ mount, page }) => {
  await mountDropdown(mount);
  await waitForHydration(page);
  await page.locator('#trigger').click();

  const plain = page.getByRole('menuitem', { name: 'Plain' });
  await expect(plain).toBeVisible();
  await expect(plain.locator('a')).toHaveCount(0);
});

regressionTest(
  'follows the link on click and emits itemClick once',
  async ({ mount, page }) => {
    await mountDropdown(mount);
    await waitForHydration(page);
    await countActivations(page, 'Home');
    await page.locator('#trigger').click();

    await page.getByRole('menuitem', { name: 'Home' }).click();

    await expect(page).toHaveURL(/#home$/);
    expect(await activations(page)).toEqual({ click: 1, itemClick: 1 });
  }
);

regressionTest(
  'does not follow the link when the click is canceled',
  async ({ mount, page }) => {
    await mountDropdown(mount);
    await waitForHydration(page);
    const initialUrl = page.url();
    await countActivations(page, 'Home');
    await page.evaluate(() =>
      document.addEventListener('click', (event) => event.preventDefault())
    );
    await page.locator('#trigger').click();

    await page.getByRole('menuitem', { name: 'Home' }).click();

    await expect
      .poll(() => activations(page))
      .toEqual({
        click: 1,
        itemClick: 1,
      });
    expect(page.url()).toBe(initialUrl);
  }
);

regressionTest(
  'follows the link on a programmatic click and emits itemClick once',
  async ({ mount, page }) => {
    await mountDropdown(mount);
    await waitForHydration(page);
    await countActivations(page, 'Home');

    await page
      .locator('ix-dropdown-item[label="Home"]')
      .evaluate((item: HTMLElement) => item.click());

    await expect(page).toHaveURL(/#home$/);
    expect(await activations(page)).toEqual({ click: 1, itemClick: 1 });
  }
);

regressionTest(
  'does not follow the link on a programmatic click of a disabled item',
  async ({ mount, page }) => {
    await mountDropdown(mount);
    await waitForHydration(page);
    const initialUrl = page.url();
    await countActivations(page, 'Disabled');

    await page
      .locator('ix-dropdown-item[label="Disabled"]')
      .evaluate((item: HTMLElement) => item.click());

    await expect
      .poll(() => activations(page))
      .toEqual({
        click: 1,
        itemClick: 0,
      });
    expect(page.url()).toBe(initialUrl);
  }
);

regressionTest(
  'renders no anchor for an option or a submenu trigger',
  async ({ mount, page }) => {
    await mount(`
      <ix-dropdown-item label="Option" item-role="option" href="#option"></ix-dropdown-item>
      <ix-dropdown-item label="Submenu" is-sub-menu href="#submenu"></ix-dropdown-item>`);

    for (const label of ['Option', 'Submenu']) {
      const item = page.locator(`ix-dropdown-item[label="${label}"]`);
      await expect(item).toHaveAttribute('hydrated');
      await expect(item.locator('div.dropdown-item')).toHaveCount(1);
      await expect(item.locator('a')).toHaveCount(0);
    }
  }
);

for (const navigationMode of [
  'active-descendant',
  'roving-tabindex',
] as const) {
  for (const key of ['Enter', ' ']) {
    regressionTest(
      `follows the link on ${key === ' ' ? 'Space' : key} (${navigationMode})`,
      async ({ mount, page }) => {
        await mountDropdown(mount, navigationMode);
        await waitForHydration(page);
        await countActivations(page, 'Home');

        await page.locator('#trigger').focus();
        await page.keyboard.press('ArrowDown');
        const home = page.getByRole('menuitem', { name: 'Home' });
        if (navigationMode === 'roving-tabindex') {
          await expect(home).toBeFocused();
        } else {
          await expect(home).toHaveClass(/ix-focused/);
        }
        await page.keyboard.press(key);

        await expect(page).toHaveURL(/#home$/);
        expect(await activations(page)).toEqual({ click: 1, itemClick: 1 });
      }
    );
  }
}
