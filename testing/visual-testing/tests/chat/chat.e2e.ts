/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { iconRocket } from '@siemens/ix-icons/icons';
import { expect } from '@playwright/test';
import { focusWithKeyboard, regressionTest } from '@utils/test';

regressionTest.describe('chat', () => {
  regressionTest('overview', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 1000 });
    await page.goto('chat/overview');

    await page.locator('ix-chat-user-message').first().hover();

    await expect(page).toHaveScreenshot({
      animations: 'disabled',
      fullPage: true,
    });
  });

  regressionTest('attachment overflow', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('chat/overflow');

    const promptAttachments = page
      .locator('ix-chat-input')
      .locator('.attachments');

    await expect(promptAttachments).toHaveClass(/has-attachment-scrollbar/);

    await expect(page).toHaveScreenshot({
      animations: 'disabled',
      fullPage: true,
    });
  });

  regressionTest('input interrupt states', async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 400 });
    await page.goto('chat/interrupt');

    await page
      .locator('ix-chat-input[state="interrupting"] ix-spinner')
      .waitFor();

    await expect(page).toHaveScreenshot({
      animations: 'disabled',
      fullPage: true,
    });
  });

  regressionTest('scroll to latest button', async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 500 });
    await page.goto('chat/scroll-to-latest');

    const chat = page.locator('ix-chat');
    await chat.evaluate((element: HTMLIxChatElement) => element.scrollToTop());
    await expect(
      page.getByRole('button', { name: 'Scroll to latest' })
    ).toBeVisible();

    await expect(page).toHaveScreenshot({
      animations: 'disabled',
      fullPage: true,
    });
  });

  regressionTest('markdown in ai message', async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 760 });
    await page.goto('chat/markdown');

    await page.locator('ix-markdown ix-message-bar').waitFor();
    await page.locator('ix-markdown ix-button').waitFor();

    await expect(page).toHaveScreenshot({
      animations: 'disabled',
      fullPage: true,
    });
  });

  regressionTest('activity trace', async ({ page }) => {
    await page.setViewportSize({ width: 680, height: 520 });
    await page.goto('chat/activity-trace');

    await page
      .locator('ix-chat-trace-item[state="running"] ix-spinner')
      .waitFor();
    await page.getByText('Compressor C-12').waitFor();

    await expect(page).toHaveScreenshot({
      animations: 'disabled',
      fullPage: true,
    });
  });

  regressionTest('source chips', async ({ page }) => {
    await page.setViewportSize({ width: 680, height: 420 });
    await page.goto('chat/source-chip');

    const chip = page.locator('ix-chat-source-chip[slot="sources"]');
    await page.locator('ix-markdown ix-chat-source-chip').first().waitFor();
    await chip.getByRole('button').click();
    await expect(chip).toHaveClass(/open/);

    await expect(page).toHaveScreenshot({
      animations: 'disabled',
      fullPage: true,
    });
  });

  regressionTest('welcome screen with suggestions', async ({ page }) => {
    await page.setViewportSize({ width: 920, height: 800 });
    await page.goto('chat/welcome');

    await page.getByRole('button', { name: 'Summarize open alarms' }).waitFor();
    await page.getByRole('button', { name: 'Show more' }).waitFor();

    await expect(page).toHaveScreenshot({
      animations: 'disabled',
      fullPage: true,
    });
  });
});

regressionTest(
  'should show focus outline on chat input',
  async ({ mount, page }) => {
    const container = await mount(
      `<div style="padding: 0.5rem; width: fit-content">
      <ix-chat-input style="width: 30rem"></ix-chat-input>
    </div>`
    );

    await focusWithKeyboard(page, page.locator('ix-chat-input'));

    expect(
      await container.screenshot({ animations: 'disabled' })
    ).toMatchSnapshot();
  }
);

regressionTest(
  'should show focus-visible outline on user message',
  async ({ mount, page }) => {
    const container = await mount(
      `<div style="padding: 0.5rem; width: fit-content">
      <ix-chat-user-message message="Hello"><ix-icon-button slot="actions" variant="tertiary" icon="rocket" aria-label="Rocket"></ix-icon-button></ix-chat-user-message>
    </div>`,
      { icons: { iconRocket } }
    );

    const message = page.locator('ix-chat-user-message');
    // Host only becomes focusable once the actions slot is detected
    await expect(message).toHaveAttribute('tabindex', '0');
    await focusWithKeyboard(page, message);
    await expect(message).toBeFocused();

    expect(
      await container.screenshot({ animations: 'disabled' })
    ).toMatchSnapshot();
  }
);
