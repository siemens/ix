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

const mountMarkdown = async (
  mount: (html: string) => Promise<unknown>,
  page: Page,
  markdown = ''
) => {
  await mount(`<ix-markdown></ix-markdown>`);
  const element = page.locator('ix-markdown');
  await expect(element).toHaveAttribute('hydrated');
  if (markdown) {
    await update(element, markdown, false);
  }
  return element;
};

const update = (element: Locator, markdown: string, streaming: boolean) =>
  element.evaluate(
    (el: HTMLIxMarkdownElement, [value, isStreaming]) => {
      el.markdown = value as string;
      el.streaming = isStreaming as boolean;
    },
    [markdown, streaming]
  );

regressionTest('accessibility', async ({ mount, page, makeAxeBuilder }) => {
  await mountMarkdown(
    mount,
    page,
    [
      '- [x] Done',
      '- [ ] Open',
      'Above',
      '---',
      'Cited[^1] text.',
      '[^1]: The note.',
    ].join('\n\n')
  );
  await expect(page.locator('ix-markdown ix-checkbox')).toHaveCount(2);
  await expect(page.getByRole('checkbox', { name: 'Done' })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'Open' })).toBeVisible();

  const results = await makeAxeBuilder().analyze();
  expect(results.violations).toEqual([]);
});

regressionTest('renders', async ({ mount, page }) => {
  const markdown = await mountMarkdown(mount, page, '- [x] Done\n\n---');

  await expect(markdown.locator('ix-checkbox')).toHaveCount(1);
  await expect(markdown.locator('ix-divider')).toHaveCount(1);
});

regressionTest(
  'renders task list items as checkboxes',
  async ({ mount, page }) => {
    const markdown = await mountMarkdown(
      mount,
      page,
      '- [x] Done **now**\n- [ ] Open\n- Plain'
    );

    const done = markdown.getByRole('checkbox', { name: 'Done now' });
    const open = markdown.getByRole('checkbox', { name: 'Open' });
    await expect(done).toBeChecked();
    await expect(open).not.toBeChecked();
    await expect(markdown.locator('ix-checkbox')).toHaveCount(2);
    await expect(markdown.locator('li')).toHaveCount(3);
    await expect(markdown.locator('ix-checkbox').first()).not.toHaveAttribute(
      'disabled'
    );
  }
);

regressionTest(
  'task lists have no start indentation, nested task lists keep it',
  async ({ mount, page }) => {
    const markdown = await mountMarkdown(
      mount,
      page,
      '- [ ] Open\n  - [x] Nested\n\n---\n\n- [ ] Task\n- Plain'
    );
    const lists = markdown.locator('ul');
    await expect(lists.nth(0)).toHaveCSS('padding-inline-start', '0px');
    await expect(lists.nth(1)).not.toHaveCSS('padding-inline-start', '0px');
    await expect(lists.nth(2)).not.toHaveCSS('padding-inline-start', '0px');
  }
);

regressionTest(
  'task list checkbox can be toggled',
  async ({ mount, page }) => {
    const markdown = await mountMarkdown(mount, page, '- [ ] Open');
    const checkbox = markdown.getByRole('checkbox', { name: 'Open' });
    await expect(checkbox).not.toBeChecked();
    await checkbox.click();
    await expect(checkbox).toBeChecked();
  }
);

regressionTest(
  'renders thematic breaks as dividers',
  async ({ mount, page }) => {
    const markdown = await mountMarkdown(mount, page, 'One\n\n---\n\nTwo');
    await expect(markdown.locator('ix-divider')).toHaveCount(1);
    await expect(markdown.locator('hr')).toHaveCount(0);
  }
);

const chipSources = (chip: Locator) =>
  chip.evaluate((el: HTMLIxChatSourceChipElement) => el.sources);

regressionTest(
  'renders adjacent footnote references as one source chip',
  async ({ mount, page }) => {
    const markdown = await mountMarkdown(
      mount,
      page,
      'Cited[^a][^b] and again[^a].\n\n[^a]: First note.\n[^b]: Second note.'
    );

    const chips = markdown.locator('ix-chat-source-chip');
    await expect(chips).toHaveCount(2);
    await expect(chips.first()).toHaveAttribute('inline');
    expect(await chipSources(chips.first())).toEqual([
      { title: 'a', description: 'First note.' },
      { title: 'b', description: 'Second note.' },
    ]);
    expect(await chipSources(chips.nth(1))).toEqual([
      { title: 'a', description: 'First note.' },
    ]);
    await expect(chips.first().getByRole('button')).toHaveAccessibleName(
      'a +1'
    );

    await expect(markdown.locator('section, sup')).toHaveCount(0);
    await expect(markdown.locator('p')).toHaveCount(1);
  }
);

regressionTest(
  'parses footnote definitions into sources',
  async ({ mount, page }) => {
    const markdown = await mountMarkdown(
      mount,
      page,
      [
        'Text[^Manual][^1].',
        '[^Manual]: Official *manual* from [ix](https://example.com/manual)\n    and [log](https://example.com/log)',
        '[^1]: Operator interview',
      ].join('\n\n')
    );

    const chip = markdown.locator('ix-chat-source-chip');
    expect(await chipSources(chip)).toEqual([
      {
        title: 'Manual',
        description: 'Official manual from ix and log',
        descriptionParts: [
          'Official manual from ',
          { text: 'ix', url: 'https://example.com/manual' },
          ' and ',
          { text: 'log', url: 'https://example.com/log' },
        ],
      },
      { description: 'Operator interview' },
    ]);
    await expect(chip.getByRole('button')).toHaveAccessibleName('Manual +1');

    await chip.getByRole('button').click();
    const item = page.getByRole('listitem').first();
    await expect(item.getByRole('link')).toHaveCount(2);
    await expect(item.getByRole('link', { name: 'log' })).toHaveAttribute(
      'href',
      'https://example.com/log'
    );
  }
);

regressionTest(
  'numeric footnotes fall back to the source label',
  async ({ mount, page }) => {
    const markdown = await mountMarkdown(mount, page);
    await markdown.evaluate((el: HTMLIxMarkdownElement) => {
      el.i18nSource = 'Quelle';
      el.markdown = 'Text[^1][^2].\n\n[^1]: First.\n[^2]: Second.';
    });

    await expect(
      markdown.locator('ix-chat-source-chip').getByRole('button')
    ).toHaveAccessibleName('Quelle +1');
  }
);

regressionTest(
  'provided sources replace footnote definitions',
  async ({ mount, page }) => {
    const markdown = await mountMarkdown(mount, page);
    await markdown.evaluate((el: HTMLIxMarkdownElement) => {
      el.sources = [
        { id: 'MANUAL', title: 'Pump manual', url: 'https://example.com' },
        { id: 'log', title: 'Maintenance log' },
      ];
      el.markdown =
        'Text[^manual][^log] and [^other].\n\n[^manual]: Replaced.\n[^other]: Kept.';
    });

    const chips = markdown.locator('ix-chat-source-chip');
    await expect(chips).toHaveCount(2);
    expect(await chipSources(chips.first())).toEqual([
      { title: 'Pump manual', url: 'https://example.com' },
      { title: 'Maintenance log' },
    ]);
    expect(await chipSources(chips.nth(1))).toEqual([
      { title: 'other', description: 'Kept.' },
    ]);
    await expect
      .poll(() => markdown.locator('p').evaluate((el) => el.textContent))
      .toBe('Text and .');
  }
);

regressionTest(
  'provided sources resolve references without definition while streaming',
  async ({ mount, page }) => {
    const markdown = await mountMarkdown(mount, page);
    await markdown.evaluate((el: HTMLIxMarkdownElement) => {
      el.sources = [{ id: 'log', title: 'Maintenance log' }];
      el.streaming = true;
      el.markdown = 'Cited[^log][^x] text.';
    });

    const chip = markdown.locator('ix-chat-source-chip');
    await expect(chip).toHaveCount(1);
    expect(await chipSources(chip)).toEqual([{ title: 'Maintenance log' }]);
    await expect
      .poll(() => markdown.locator('p').evaluate((el) => el.textContent))
      .toBe('Cited text.');

    await update(markdown, 'Cited[^log][^x] text.', false);
    await expect
      .poll(() => markdown.locator('p').evaluate((el) => el.textContent))
      .toBe('Cited[^x] text.');
    await expect(chip).toHaveCount(1);
  }
);

regressionTest(
  'footnote references without definition keep their source text',
  async ({ mount, page }) => {
    const markdown = await mountMarkdown(mount, page, 'Missing[^x].');

    await expect(markdown.locator('ix-chat-source-chip')).toHaveCount(0);
    await expect(markdown.locator('p')).toHaveText('Missing[^x].');
  }
);

regressionTest(
  'footnote definitions resolve settled references while streaming',
  async ({ mount, page }) => {
    const markdown = await mountMarkdown(mount, page);
    const chip = markdown.locator('ix-chat-source-chip');

    await update(markdown, 'Cited[^1] text.\n\nMore text.', true);
    await expect(markdown.locator('p').first()).toHaveText('Cited text.');
    await expect(chip).toHaveCount(0);

    await update(
      markdown,
      'Cited[^1] text.\n\nMore text.\n\n[^1]: Late note.\n\nEven more',
      true
    );
    await expect(chip).toHaveCount(1);
    expect(await chipSources(chip)).toEqual([{ description: 'Late note.' }]);

    await update(
      markdown,
      'Cited[^1] text.\n\nMore text.\n\n[^1]: Late note.\n\nEven more.',
      false
    );
    await expect(chip).toHaveCount(1);
    await expect
      .poll(() =>
        markdown
          .locator('p')
          .evaluateAll((els) => els.map((el) => el.textContent))
      )
      .toEqual(['Cited text.', 'More text.', 'Even more.']);
  }
);

regressionTest(
  'decodes named character references',
  async ({ mount, page }) => {
    const markdown = await mountMarkdown(
      mount,
      page,
      'Tom &amp; Jerry &copy; 2026 &notit; &bogus;'
    );

    await expect(markdown.getByRole('paragraph')).toHaveText(
      'Tom & Jerry © 2026 &notit; &bogus;'
    );
  }
);
