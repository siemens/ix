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

const welcome = `
  <h2 slot="welcome-header">How can I help you today?</h2>
  <div slot="welcome-content">
    <ix-button variant="secondary">Summarize open alarms</ix-button>
  </div>
  <ix-button slot="welcome-action" variant="tertiary">Refresh prompts</ix-button>
`;

const welcomeHeading = { name: 'How can I help you today?' };

regressionTest(
  'accessibility with the welcome screen',
  async ({ mount, page, makeAxeBuilder }) => {
    await mount(`
      <ix-chat style="height: 32rem">
        ${welcome}
        <ix-chat-input slot="prompt"></ix-chat-input>
      </ix-chat>
    `);
    await expect(page.getByRole('heading', welcomeHeading)).toBeVisible();

    const results = await makeAxeBuilder().include('ix-chat').analyze();
    expect(results.violations).toEqual([]);
  }
);

regressionTest('renders', async ({ mount, page }) => {
  await mount(`
    <ix-chat style="height: 32rem">
      ${welcome}
    </ix-chat>
  `);
  await expect(page.locator('ix-chat-welcome')).toHaveAttribute('hydrated');
});

regressionTest(
  'shows the welcome header, content and action slots',
  async ({ mount, page }) => {
    await mount(`
      <ix-chat style="height: 32rem">
        ${welcome}
      </ix-chat>
    `);

    await expect(page.getByRole('heading', welcomeHeading)).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Summarize open alarms' })
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Refresh prompts' })
    ).toBeVisible();
  }
);

regressionTest(
  'does not render the welcome screen without welcome content',
  async ({ mount, page }) => {
    await mount(`
      <ix-chat style="height: 32rem">
        <ix-chat-input slot="prompt"></ix-chat-input>
      </ix-chat>
    `);

    await expect(page.locator('ix-chat-welcome')).toBeHidden();
  }
);

regressionTest(
  'starts a welcome screen taller than the chat at the top',
  async ({ mount, page }) => {
    await mount(`
      <ix-chat style="height: 20rem">
        ${welcome}
        <div slot="welcome-content" style="height: 40rem"></div>
      </ix-chat>
    `);

    await expect(page.getByRole('heading', welcomeHeading)).toBeInViewport();
    await expect(
      page.getByRole('button', { name: 'Scroll to latest' })
    ).toHaveCount(0);
  }
);

regressionTest('hides empty welcome regions', async ({ mount, page }) => {
  await mount(`
      <ix-chat style="height: 32rem">
        <h2 slot="welcome-header">How can I help you today?</h2>
      </ix-chat>
    `);
  const welcomeScreen = page.locator('ix-chat-welcome');

  await expect(page.getByRole('heading', welcomeHeading)).toBeVisible();
  await expect(welcomeScreen.locator('.header')).toBeVisible();
  await expect(welcomeScreen.locator('.body')).toBeHidden();

  await page.locator('ix-chat').evaluate((element) => {
    const action = document.createElement('ix-button');
    action.slot = 'welcome-action';
    action.textContent = 'Refresh prompts';
    element.appendChild(action);
  });

  await expect(
    page.getByRole('button', { name: 'Refresh prompts' })
  ).toBeVisible();
  await expect(welcomeScreen.locator('.action')).toBeVisible();
  await expect(welcomeScreen.locator('.content')).toBeHidden();
});

regressionTest(
  'ignores whitespace and comments in the messages slot',
  async ({ mount, page }) => {
    await mount(`
      <ix-chat style="height: 32rem">
        <!-- framework placeholder -->
        ${welcome}
      </ix-chat>
    `);

    await expect(page.getByRole('heading', welcomeHeading)).toBeVisible();
  }
);

regressionTest(
  'hides the welcome screen when the chat has messages',
  async ({ mount, page }) => {
    await mount(`
      <ix-chat style="height: 32rem">
        ${welcome}
        <ix-chat-user-message message="Summarize open alarms"></ix-chat-user-message>
      </ix-chat>
    `);

    await expect(page.locator('ix-chat-user-message')).toBeVisible();
    await expect(page.getByRole('heading', welcomeHeading)).toBeHidden();
  }
);

regressionTest(
  'hides the welcome screen when a message has an empty slot attribute',
  async ({ mount, page }) => {
    await mount(`
      <ix-chat style="height: 32rem">
        ${welcome}
        <ix-chat-user-message slot="" message="Summarize open alarms"></ix-chat-user-message>
      </ix-chat>
    `);

    await expect(page.locator('ix-chat-user-message')).toBeVisible();
    await expect(page.getByRole('heading', welcomeHeading)).toBeHidden();
  }
);

regressionTest(
  'hides the welcome screen once a message is added and shows it again when all messages are removed',
  async ({ mount, page }) => {
    await mount(`
      <ix-chat style="height: 32rem">
        ${welcome}
      </ix-chat>
    `);
    const chat = page.locator('ix-chat');
    const heading = page.getByRole('heading', welcomeHeading);

    await expect(heading).toBeVisible();

    await chat.evaluate((element) => {
      const message = document.createElement('ix-chat-user-message');
      message.message = 'Summarize open alarms';
      element.appendChild(message);
    });

    await expect(page.locator('ix-chat-user-message')).toBeVisible();
    await expect(heading).toBeHidden();

    await chat.evaluate((element) => {
      element.querySelector('ix-chat-user-message')?.remove();
    });

    await expect(heading).toBeVisible();
  }
);

regressionTest(
  'keeps the welcome screen hidden while messages remain',
  async ({ mount, page }) => {
    await mount(`
      <ix-chat style="height: 32rem">
        ${welcome}
        <ix-chat-user-message message="First"></ix-chat-user-message>
        <ix-chat-ai-message>Second</ix-chat-ai-message>
      </ix-chat>
    `);
    const chat = page.locator('ix-chat');

    await chat.evaluate((element) => {
      element.querySelector('ix-chat-user-message')?.remove();
    });

    await expect(page.locator('ix-chat-ai-message')).toBeVisible();
    await expect(page.getByRole('heading', welcomeHeading)).toBeHidden();
  }
);
