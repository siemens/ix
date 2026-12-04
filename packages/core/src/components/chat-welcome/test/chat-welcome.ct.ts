/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { expect, Page } from '@playwright/test';
import { regressionTest } from '@utils/test';
import type { ChatPromptSuggestion } from '../chat-welcome.types';

const promptSuggestions: ChatPromptSuggestion[] = [
  { label: 'Summarize open alarms' },
  {
    label: 'Plan the next maintenance',
    prompt: 'Plan the next maintenance of line 3',
  },
];

const welcome = `
  <div class="parent">
    <ix-chat-welcome heading="How can I help you today?">
      <p>Ask about alarms, assets or maintenance plans.</p>
      <ix-button slot="suggestions" variant="secondary">Show asset status</ix-button>
    </ix-chat-welcome>
  </div>
`;

async function setPromptSuggestions(
  page: Page,
  suggestions: ChatPromptSuggestion[]
) {
  await page
    .locator('ix-chat-welcome')
    .evaluate(
      (host: HTMLIxChatWelcomeElement, value) =>
        (host.promptSuggestions = value),
      suggestions
    );
}

async function collectSuggestionSelect(page: Page) {
  return page.locator('.parent').evaluateHandle((parent) => {
    const details: ChatPromptSuggestion[] = [];
    parent.addEventListener('suggestionSelect', (event) =>
      details.push((event as CustomEvent<ChatPromptSuggestion>).detail)
    );
    return details;
  });
}

regressionTest('accessibility', async ({ mount, page, makeAxeBuilder }) => {
  await mount(welcome);
  await setPromptSuggestions(page, promptSuggestions);
  await expect(
    page.getByRole('button', { name: 'Summarize open alarms' })
  ).toBeVisible();

  const results = await makeAxeBuilder().include('ix-chat-welcome').analyze();
  expect(results.violations).toEqual([]);
});

regressionTest('renders', async ({ mount, page }) => {
  await mount(welcome);
  await expect(page.locator('ix-chat-welcome')).toHaveAttribute('hydrated');
});

regressionTest(
  'shows the heading, free content and suggestions',
  async ({ mount, page }) => {
    await mount(welcome);
    await setPromptSuggestions(page, promptSuggestions);

    await expect(
      page.getByRole('heading', { name: 'How can I help you today?' })
    ).toBeVisible();
    await expect(
      page.getByText('Ask about alarms, assets or maintenance plans.')
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Summarize open alarms' })
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Plan the next maintenance' })
    ).toBeVisible();
  }
);

regressionTest(
  'renders promptSuggestions before slotted suggestions',
  async ({ mount, page }) => {
    await mount(welcome);
    await setPromptSuggestions(page, promptSuggestions);

    const buttons = page.getByRole('button');
    await expect(buttons).toHaveCount(3);
    await expect(buttons.nth(0)).toHaveAccessibleName('Summarize open alarms');
    await expect(buttons.nth(1)).toHaveAccessibleName(
      'Plan the next maintenance'
    );
    await expect(buttons.nth(2)).toHaveAccessibleName('Show asset status');
  }
);

regressionTest(
  'emits suggestionSelect with the item on click',
  async ({ mount, page }) => {
    await mount(welcome);
    await setPromptSuggestions(page, promptSuggestions);
    const details = await collectSuggestionSelect(page);

    await page
      .getByRole('button', { name: 'Plan the next maintenance' })
      .click();

    expect(await details.jsonValue()).toEqual([promptSuggestions[1]]);
  }
);

regressionTest(
  'emits suggestionSelect with the item on Enter',
  async ({ mount, page }) => {
    await mount(welcome);
    await setPromptSuggestions(page, promptSuggestions);
    const details = await collectSuggestionSelect(page);

    await page.getByRole('button', { name: 'Summarize open alarms' }).focus();
    await page.keyboard.press('Enter');

    expect(await details.jsonValue()).toEqual([promptSuggestions[0]]);
  }
);

regressionTest(
  'does not emit suggestionSelect for slotted buttons',
  async ({ mount, page }) => {
    await mount(welcome);
    const details = await collectSuggestionSelect(page);

    await page.getByRole('button', { name: 'Show asset status' }).click();

    expect(await details.jsonValue()).toEqual([]);
  }
);

regressionTest(
  'hides the suggestions row without promptSuggestions and slotted suggestions',
  async ({ mount, page }) => {
    await mount(`
      <ix-chat-welcome heading="How can I help you today?"></ix-chat-welcome>
    `);
    const row = page.locator('ix-chat-welcome .suggestions');

    await expect(page.locator('ix-chat-welcome')).toHaveAttribute('hydrated');
    await expect(row).toBeHidden();

    await setPromptSuggestions(page, promptSuggestions);
    await expect(row).toBeVisible();

    await setPromptSuggestions(page, []);
    await expect(row).toBeHidden();
  }
);

regressionTest(
  'renders no heading without heading',
  async ({ mount, page }) => {
    await mount(`
    <ix-chat-welcome>
      <p>Ask about alarms.</p>
    </ix-chat-welcome>
  `);

    await expect(page.getByText('Ask about alarms.')).toBeVisible();
    await expect(page.getByRole('heading')).toHaveCount(0);
  }
);
