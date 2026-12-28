/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { expect, type Locator, type Page } from '@playwright/test';
import { regressionTest } from '@utils/test';
import type { ChatSource } from '../chat-source-chip.types';

const SOURCES: ChatSource[] = [
  {
    title: 'Pump manual',
    description: 'Chapter 3 – Maintenance',
    url: 'https://example.com/manual',
  },
  { title: 'Operator interview' },
];

const mountChip = async (
  mount: (html: string) => Promise<unknown>,
  page: Page,
  props: { sources?: ChatSource[]; label?: string; inline?: boolean } = {}
) => {
  await mount(`<ix-chat-source-chip></ix-chat-source-chip>`);
  const chip = page.locator('ix-chat-source-chip');
  await expect(chip).toHaveAttribute('hydrated');
  await chip.evaluate(
    (el: HTMLIxChatSourceChipElement, { sources, label, inline }) => {
      el.sources = sources ?? [];
      if (label !== undefined) {
        el.label = label;
      }
      el.inline = !!inline;
    },
    { sources: SOURCES, ...props }
  );
  return chip;
};

const trigger = (chip: Locator) => chip.getByRole('button').first();

regressionTest('renders', async ({ mount, page }) => {
  const chip = await mountChip(mount, page);
  await expect(trigger(chip)).toBeVisible();
});

regressionTest('accessibility', async ({ mount, page, makeAxeBuilder }) => {
  const chip = await mountChip(mount, page);
  await trigger(chip).click();
  await expect(page.getByRole('listitem')).toHaveCount(2);
  await expect(chip).toHaveClass(/open/);

  const results = await makeAxeBuilder().analyze();
  expect(results.violations).toEqual([]);
});

regressionTest(
  'shows the first source title and the number of further sources',
  async ({ mount, page }) => {
    const chip = await mountChip(mount, page);
    await expect(trigger(chip)).toHaveAccessibleName('Pump manual +1');

    await chip.evaluate((el: HTMLIxChatSourceChipElement) => {
      el.sources = [el.sources[0]];
    });
    await expect(trigger(chip)).toHaveAccessibleName('Pump manual');
  }
);

regressionTest(
  'sources without title show their description',
  async ({ mount, page }) => {
    const chip = await mountChip(mount, page, {
      sources: [{ description: 'Operator note' }, { title: '' }],
    });
    await expect(trigger(chip)).toHaveAccessibleName('Source');

    await chip.evaluate((el: HTMLIxChatSourceChipElement) => {
      el.i18nSource = 'Quelle';
    });
    await expect(trigger(chip)).toHaveAccessibleName('Quelle');

    await trigger(chip).click();
    await expect(page.getByRole('listitem')).toHaveCount(1);
    await expect(
      page.getByRole('listitem').locator('.source-title')
    ).toHaveText('Operator note');
  }
);

regressionTest(
  'renders links in the description of sources with description parts',
  async ({ mount, page }) => {
    const chip = await mountChip(mount, page, {
      sources: [
        {
          title: 'manual',
          description: 'See guide and log',
          url: 'https://example.com/ignored',
          descriptionParts: [
            'See ',
            { text: 'guide', url: 'https://example.com/guide' },
            ' and ',
            { text: 'log', url: 'javascript:alert(1)' },
          ],
        } as ChatSource,
      ],
    });
    await chip.evaluate((el: HTMLIxChatSourceChipElement) => {
      el.addEventListener('sourceClick', (event: CustomEvent) => {
        event.preventDefault();
        el.dataset.clicked = JSON.stringify(event.detail);
      });
    });

    await trigger(chip).click();
    const item = page.getByRole('listitem');
    await expect(item.locator('.source-description')).toHaveText(
      'See guide and log'
    );
    await expect(item.getByRole('link')).toHaveCount(1);
    await item.getByRole('link', { name: 'guide' }).click();
    expect(JSON.parse((await chip.getAttribute('data-clicked')) ?? '')).toEqual(
      {
        title: 'manual',
        description: 'See guide and log',
        url: 'https://example.com/guide',
      }
    );
  }
);

regressionTest('shows the label as is', async ({ mount, page }) => {
  const chip = await mountChip(mount, page, { label: 'Sources' });
  await expect(trigger(chip)).toHaveAccessibleName('Sources');
});

regressionTest(
  'truncates the title but keeps the count visible',
  async ({ mount, page }) => {
    const chip = await mountChip(mount, page, {
      sources: [{ title: 'A very long source title '.repeat(5) }, ...SOURCES],
    });
    const title = chip.locator('.title');
    await expect(chip.locator('.count')).toHaveText('+2');
    const box = await title.boundingBox();
    expect(box?.width).toBeLessThanOrEqual(160);
    expect(await title.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(
      true
    );
    await expect(chip.locator('.count')).toBeVisible();
  }
);

regressionTest('renders nothing without sources', async ({ mount, page }) => {
  const chip = await mountChip(mount, page, { sources: [] });
  await expect(chip).toBeHidden();
});

regressionTest(
  'opens a popover listing the sources',
  async ({ mount, page }) => {
    const chip = await mountChip(mount, page);
    const button = trigger(chip);
    await expect(button).toHaveAttribute('aria-expanded', 'false');

    await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(chip).toHaveClass(/open/);

    const link = page.getByRole('link', { name: /Pump manual/ });
    await expect(link).toHaveAttribute('href', 'https://example.com/manual');
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(link).toContainText('Chapter 3 – Maintenance');
    await expect(
      page.getByRole('listitem').filter({ hasText: 'Operator interview' })
    ).toBeVisible();
    await expect(page.getByRole('listitem').getByRole('button')).toHaveCount(0);
  }
);

regressionTest(
  'escape closes the popover and returns focus',
  async ({ mount, page }) => {
    const chip = await mountChip(mount, page);
    const button = trigger(chip);
    await button.click();
    await expect(page.getByRole('listitem')).toHaveCount(2);

    await page.keyboard.press('Escape');
    await expect(page.getByRole('listitem').first()).toBeHidden();
    await expect(button).toBeFocused();
    await expect(chip).not.toHaveClass(/open/);
  }
);

regressionTest('source click can be prevented', async ({ mount, page }) => {
  const chip = await mountChip(mount, page);
  const clicked = await chip.evaluateHandle((el) => {
    const titles: string[] = [];
    el.addEventListener('sourceClick', (event) => {
      titles.push((event as CustomEvent<ChatSource>).detail.title);
      event.preventDefault();
    });
    return titles;
  });

  await trigger(chip).click();
  await page.getByRole('link', { name: /Pump manual/ }).click();

  expect(await clicked.jsonValue()).toEqual(['Pump manual']);
  expect(page.url()).not.toContain('example.com');
  await expect(page.getByRole('listitem').first()).toBeHidden();
});

regressionTest('ignores unsafe source urls', async ({ mount, page }) => {
  const chip = await mountChip(mount, page, {
    sources: [{ title: 'Script', url: 'javascript:alert(1)' }],
  });
  await trigger(chip).click();
  await expect(page.getByRole('link')).toHaveCount(0);
  await expect(page.getByRole('listitem')).toHaveText('Script');
});
