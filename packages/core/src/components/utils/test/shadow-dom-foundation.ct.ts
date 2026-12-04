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

regressionTest.describe('Shadow DOM foundation styles', () => {
  regressionTest(
    'applies z-index, safe-area, and scrollbar styles inside an isolated Shadow DOM',
    async ({ mount, page }) => {
      await mount('<div id="host"></div>');

      // Simulate a non-iX host shell: remove global iX stylesheets and theme attributes
      await page.evaluate(async () => {
        document
          .querySelectorAll('link[href*="siemens-ix"]')
          .forEach((link) => link.remove());
        document.documentElement.removeAttribute('data-ix-theme');
        document.documentElement.removeAttribute('data-ix-color-schema');
        document.body.removeAttribute('data-ix-theme');
        document.body.removeAttribute('data-ix-color-schema');

        const host = document.querySelector('#host')!;
        const shadowRoot = host.attachShadow({ mode: 'open' });

        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = '/www/build/siemens-ix.css';
        const loaded = new Promise<void>((resolve, reject) => {
          link.onload = () => resolve();
          link.onerror = () =>
            reject(new Error('Failed to load siemens-ix.css'));
        });
        shadowRoot.appendChild(link);
        await loaded;

        const wrapper = document.createElement('div');
        wrapper.id = 'theme-root';
        wrapper.setAttribute('data-ix-theme', 'community');
        wrapper.setAttribute('data-ix-color-schema', 'light');
        wrapper.innerHTML = `
          <ix-select value="1">
            <ix-select-item value="1" label="Item 1"></ix-select-item>
            <ix-select-item value="2" label="Item 2"></ix-select-item>
          </ix-select>
          <div
            id="sibling-overlay"
            style="position: relative; z-index: 1; height: 200px;"
          >
            Sibling content
          </div>
        `;
        shadowRoot.appendChild(wrapper);
      });

      const host = page.locator('#host');
      const themeRoot = host.locator('#theme-root');
      const select = host.locator('ix-select');
      const sibling = host.locator('#sibling-overlay');

      await expect(select).toHaveAttribute('hydrated', '');

      const tokens = await themeRoot.evaluate((el) => {
        const style = getComputedStyle(el);
        return {
          safeAreaTop: style
            .getPropertyValue('--ix-safe-area-inset-top')
            .trim(),
          safeAreaRight: style
            .getPropertyValue('--ix-safe-area-inset-right')
            .trim(),
          safeAreaBottom: style
            .getPropertyValue('--ix-safe-area-inset-bottom')
            .trim(),
          safeAreaLeft: style
            .getPropertyValue('--ix-safe-area-inset-left')
            .trim(),
          zSticky: style.getPropertyValue('--theme-z-index-sticky').trim(),
          zFixed: style.getPropertyValue('--theme-z-index-fixed').trim(),
          zModalBackdrop: style
            .getPropertyValue('--theme-z-index-modal-backdrop')
            .trim(),
          zModal: style.getPropertyValue('--theme-z-index-modal').trim(),
          zDropdown: style.getPropertyValue('--theme-z-index-dropdown').trim(),
          zTooltip: style.getPropertyValue('--theme-z-index-tooltip').trim(),
          zToast: style.getPropertyValue('--theme-z-index-toast').trim(),
        };
      });

      expect(tokens).toEqual({
        safeAreaTop: '0px',
        safeAreaRight: '0px',
        safeAreaBottom: '0px',
        safeAreaLeft: '0px',
        zSticky: '1020',
        zFixed: '1030',
        zModalBackdrop: '1040',
        zModal: '1050',
        zDropdown: '1060',
        zTooltip: '1070',
        zToast: '1080',
      });

      // Scrollbar rules apply inside Shadow DOM via :host and respect .disable-scrollbar on host
      const scrollbarBefore = await sibling.evaluate((el) =>
        getComputedStyle(el).getPropertyValue('--ix-scrollbar-border').trim()
      );
      expect(scrollbarBefore).not.toBe('');

      await host.evaluate((el) => el.classList.add('disable-scrollbar'));
      const scrollbarDisabled = await sibling.evaluate((el) =>
        getComputedStyle(el).getPropertyValue('--ix-scrollbar-border').trim()
      );
      expect(scrollbarDisabled).toBe('');

      // Open ix-select and confirm its internal dropdown gets z-index 1060 above z-index: 1 sibling
      await select.locator('[data-select-dropdown]').click();
      const dropdown = select.locator('ix-dropdown');
      await expect(dropdown).toBeVisible();
      await expect(dropdown).toHaveCSS('z-index', '1060');

      const option2 = select.getByRole('option', { name: 'Item 2' });
      await expect(option2).toBeVisible();
      await option2.click();
      await expect(select).toHaveJSProperty('value', '2');
    }
  );

  regressionTest(
    'applies smooth scroll-behavior to :host when reset stylesheet is loaded in Shadow DOM',
    async ({ mount, page }) => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await mount('<div id="reset-host"></div>');

      await page.evaluate(async () => {
        const host = document.querySelector('#reset-host')!;
        const shadowRoot = host.attachShadow({ mode: 'open' });

        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = '/dist/siemens-ix/siemens-ix-reset.css';
        const loaded = new Promise<void>((resolve, reject) => {
          link.onload = () => resolve();
          link.onerror = () =>
            reject(new Error('Failed to load siemens-ix-reset.css'));
        });
        shadowRoot.appendChild(link);
        await loaded;
      });

      await expect(page.locator('#reset-host')).toHaveCSS(
        'scroll-behavior',
        'smooth'
      );
    }
  );

  regressionTest(
    'preserves light DOM :root fallbacks, :root overrides, nested theme containers, and body.disable-scrollbar',
    async ({ mount, page }) => {
      await mount(`
        <div style="font-size: 20px;">
          <div
            id="nested-theme"
            data-ix-theme="community"
            data-ix-color-schema="dark"
          >
            <div id="nested-child">Nested themed content</div>
          </div>
        </div>
      `);

      // 1. Elements directly under body inherit :root tokens even when data-ix-theme is only on an inner wrapper
      await page.evaluate(() => {
        document.documentElement.removeAttribute('data-ix-theme');
        document.documentElement.removeAttribute('data-ix-color-schema');
        document.body.removeAttribute('data-ix-theme');
        document.body.removeAttribute('data-ix-color-schema');
      });

      const bodyToastZIndex = await page.evaluate(() =>
        getComputedStyle(document.body)
          .getPropertyValue('--theme-z-index-toast')
          .trim()
      );
      expect(bodyToastZIndex).toBe('1080');

      // 2. :root overrides are not shadowed when data-ix-theme is on body
      await page.evaluate(() => {
        document.body.setAttribute('data-ix-theme', 'community');
        document.body.setAttribute('data-ix-color-schema', 'light');
        const style = document.createElement('style');
        style.textContent = ':root { --ix-safe-area-inset-top: 24px; }';
        document.head.appendChild(style);
      });

      const bodySafeAreaTop = await page.evaluate(() =>
        getComputedStyle(document.body)
          .getPropertyValue('--ix-safe-area-inset-top')
          .trim()
      );
      expect(bodySafeAreaTop).toBe('24px');

      // 3. Nested [data-ix-theme] in light DOM does not get body background or 14px typography reset
      const nestedTheme = page.locator('#nested-theme');
      await expect(nestedTheme).toHaveCSS(
        'background-color',
        'rgba(0, 0, 0, 0)'
      );
      await expect(nestedTheme).toHaveCSS('font-size', '20px');

      // 4. body.disable-scrollbar disables scrollbars across nested [data-ix-theme] subtrees too
      const nestedChild = page.locator('#nested-child');
      const scrollbarEnabled = await nestedChild.evaluate((el) =>
        getComputedStyle(el).getPropertyValue('--ix-scrollbar-border').trim()
      );
      expect(scrollbarEnabled).not.toBe('');

      await page.evaluate(() =>
        document.body.classList.add('disable-scrollbar')
      );
      const scrollbarDisabled = await nestedChild.evaluate((el) =>
        getComputedStyle(el).getPropertyValue('--ix-scrollbar-border').trim()
      );
      expect(scrollbarDisabled).toBe('');
    }
  );
});
