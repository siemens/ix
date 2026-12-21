/*
 * SPDX-FileCopyrightText: 2023 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { expect, Locator } from '@playwright/test';
import { regressionTest } from '@utils/test';

const createOnPageSelectedListener = (pagination: Locator) =>
  pagination.evaluate(
    (elm: HTMLIxPaginationElement) =>
      new Promise<number>((resolve) => {
        const onPageSelected = (event: Event) => {
          elm.removeEventListener('pageSelected', onPageSelected);
          resolve((event as CustomEvent<number>).detail);
        };

        elm.addEventListener('pageSelected', onPageSelected);
      })
  );

regressionTest('accessibility', async ({ mount, makeAxeBuilder, page }) => {
  await mount(
    '<ix-pagination advanced count="10" hide-item-count></ix-pagination>'
  );
  await expect(page.locator('ix-pagination')).toHaveAttribute('hydrated');

  const results = await makeAxeBuilder().analyze();
  expect(results.violations).toEqual([]);
});

regressionTest('renders', async ({ mount, page }) => {
  await mount(`
    <ix-pagination>
    </ix-pagination>
  `);
  const element = page.locator('ix-pagination');

  await expect(element).toHaveAttribute('hydrated');
  await expect(
    page.getByRole('navigation', { name: 'Pagination' })
  ).toBeVisible();
});

regressionTest('localizes the navigation landmark', async ({ mount, page }) => {
  await mount(
    '<ix-pagination i18n-pagination="Seitennavigation"></ix-pagination>'
  );
  const pagination = page.locator('ix-pagination');

  await expect(
    page.getByRole('navigation', { name: 'Seitennavigation' })
  ).toBeVisible();

  await pagination.evaluate((element: HTMLIxPaginationElement) => {
    element.i18nPagination = 'Blättern';
  });
  await expect(
    page.getByRole('navigation', { name: 'Blättern' })
  ).toBeVisible();
});

regressionTest('uses default jump button labels', async ({ mount, page }) => {
  await mount('<ix-pagination count="10" selected-page="5"></ix-pagination>');
  const pagination = page.locator('ix-pagination');

  await expect(
    pagination.getByRole('button', { name: 'Jump backward to Page 3' })
  ).toBeVisible();
  await expect(
    pagination.getByRole('button', { name: 'Jump forward to Page 9' })
  ).toBeVisible();

  await pagination.evaluate((element: HTMLIxPaginationElement) => {
    element.selectedPage = 9;
  });
  await expect(
    pagination.getByRole('button', { name: 'Jump backward to Page 4' })
  ).toBeVisible();
});

regressionTest('uses custom jump button labels', async ({ mount, page }) => {
  await mount(`
    <ix-pagination
      count="10"
      selected-page="5"
      i18n-page="Sheet"
      aria-label-jump-backward="Earlier pages"
      aria-label-jump-forward="Later pages"
    ></ix-pagination>
  `);
  const pagination = page.locator('ix-pagination');

  await expect(
    pagination.getByRole('button', { name: 'Earlier pages', exact: true })
  ).toBeVisible();
  await expect(
    pagination.getByRole('button', { name: 'Later pages', exact: true })
  ).toBeVisible();
});

regressionTest(
  'uses page translation in default jump labels',
  async ({ mount, page }) => {
    await mount(
      '<ix-pagination count="10" selected-page="5" i18n-page="Sheet"></ix-pagination>'
    );
    const pagination = page.locator('ix-pagination');

    await expect(
      pagination.getByRole('button', { name: 'Jump backward to Sheet 3' })
    ).toBeVisible();
    await expect(
      pagination.getByRole('button', { name: 'Jump forward to Sheet 9' })
    ).toBeVisible();
  }
);

regressionTest('advanced', async ({ mount, page }) => {
  await mount(`
    <ix-pagination advanced>
    </ix-pagination>
  `);
  const element = page.locator('ix-pagination[advanced]');

  await expect(element).toHaveAttribute('hydrated');
});

regressionTest('open show number of page dropdown', async ({ mount, page }) => {
  await mount(`
    <ix-pagination advanced>
    </ix-pagination>
  `);
  const element = page.locator('ix-pagination[advanced]');
  await element.locator('[data-select-dropdown]').click();
  await expect(element).toHaveAttribute('hydrated');

  const dropdown = element.locator('ix-dropdown');

  await expect(dropdown).toBeVisible();
  await expect(dropdown).toHaveClass(/show/);
});

regressionTest(
  'should dispatch items count change',
  async ({ mount, page }) => {
    await mount(`
    <ix-pagination advanced>
    </ix-pagination>
  `);
    const pagination = page.locator('ix-pagination');
    await expect(pagination).toHaveAttribute('hydrated');

    const itemChanged = pagination.evaluate((elm) => {
      return new Promise<number>((resolve) => {
        elm.addEventListener('itemCountChanged', (event) =>
          resolve((event as CustomEvent<number>).detail)
        );
      });
    });

    await pagination.locator('[data-select-dropdown]').click();

    await pagination.locator('ix-dropdown-item').nth(3).click();
    await expect(pagination.locator('ix-dropdown')).not.toHaveClass(/show/);

    expect(await itemChanged).toBe(20);
  }
);

regressionTest(
  'should dispatch typed items count change on Enter',
  async ({ mount, page }) => {
    await mount(`
    <ix-pagination advanced item-count="15">
    </ix-pagination>
  `);
    const pagination = page.locator('ix-pagination');
    await expect(pagination).toHaveAttribute('hydrated');

    const itemCounts = await pagination.evaluateHandle((elm) => {
      const values: number[] = [];
      elm.addEventListener('itemCountChanged', (event) => {
        values.push((event as CustomEvent<number>).detail);
      });
      return values;
    });

    const select = pagination.locator('ix-select');
    const input = select.getByRole('combobox');
    await input.fill('20');
    await input.evaluate((element) => {
      element.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Enter',
          isComposing: true,
          bubbles: true,
          composed: true,
        })
      );
    });
    expect(await itemCounts.evaluate((values) => values)).toEqual([]);
    await input.press('Enter');

    expect(await itemCounts.evaluate((values) => values)).toEqual([20]);
    await expect(select.locator('ix-select-item[value="25"]')).toHaveCount(0);
    await expect(select.locator('ix-select-item[value="40"]')).toHaveCount(1);
    await expect(input).toHaveValue('20');
  }
);

regressionTest(
  'should discard typed items count after pressing Escape',
  async ({ mount, page }) => {
    await mount(
      '<div><ix-pagination advanced count="10" item-count="15"></ix-pagination><button>Next element</button></div>'
    );
    const pagination = page.locator('ix-pagination');
    await expect(pagination).toHaveAttribute('hydrated');

    const itemCounts = await pagination.evaluateHandle((elm) => {
      const values: number[] = [];
      elm.addEventListener('itemCountChanged', (event) => {
        values.push((event as CustomEvent<number>).detail);
      });
      return values;
    });

    const input = pagination.locator('ix-select').getByRole('combobox');
    await input.fill('25');
    await expect(input).toHaveAttribute('aria-expanded', 'true');
    await input.press('Escape');
    await expect(input).toHaveValue('15');
    await input.press('Tab');

    await expect(input).not.toBeFocused();
    await expect(input).toHaveValue('15');
    expect(await itemCounts.evaluate((values) => values)).toEqual([]);
  }
);

regressionTest(
  'should emit and select a typed items count matching the current prop',
  async ({ mount, page }) => {
    await mount('<ix-pagination advanced item-count="15"></ix-pagination>');
    const pagination = page.locator('ix-pagination');
    await expect(pagination).toHaveAttribute('hydrated');

    const itemCounts = await pagination.evaluateHandle((elm) => {
      const values: number[] = [];
      elm.addEventListener('itemCountChanged', (event) => {
        values.push((event as CustomEvent<number>).detail);
      });
      return values;
    });

    const select = pagination.locator('ix-select');
    const input = select.getByRole('combobox');
    await input.fill('15');
    await input.press('Enter');

    expect(await itemCounts.evaluate((values) => values)).toEqual([15]);
    await expect(input).toHaveValue('15');
  }
);

regressionTest(
  'should reject decimal and exponent items-per-page input',
  async ({ mount, page }) => {
    await mount('<ix-pagination advanced item-count="15"></ix-pagination>');
    const pagination = page.locator('ix-pagination');
    await expect(pagination).toHaveAttribute('hydrated');

    const itemCounts = await pagination.evaluateHandle((elm) => {
      const values: number[] = [];
      elm.addEventListener('itemCountChanged', (event) => {
        values.push((event as CustomEvent<number>).detail);
      });
      return values;
    });

    const input = pagination.locator('ix-select').getByRole('combobox');
    for (const invalidValue of ['25.5', '1e2']) {
      await input.fill(invalidValue);
      await input.press('Enter');
    }
    expect(await itemCounts.evaluate((values) => values)).toEqual([]);

    await input.fill('20');
    await input.press('Enter');
    expect(await itemCounts.evaluate((values) => values)).toEqual([20]);
  }
);

regressionTest(
  'should dispatch typed items count change on blur',
  async ({ mount, page }) => {
    await mount(`
    <ix-pagination advanced item-count="15">
    </ix-pagination>
  `);
    const pagination = page.locator('ix-pagination');
    await expect(pagination).toHaveAttribute('hydrated');

    const itemChanged = pagination.evaluate((elm) => {
      return new Promise<number>((resolve) => {
        elm.addEventListener('itemCountChanged', (event) =>
          resolve((event as CustomEvent<number>).detail)
        );
      });
    });

    const input = pagination.locator('ix-select').getByRole('combobox');
    await input.fill('20');
    await input.blur();

    expect(await itemChanged).toBe(20);
  }
);

for (const focusChange of ['Enter', 'Tab', 'click'] as const) {
  regressionTest(
    `should discard unlisted items count on ${focusChange}`,
    async ({ mount, page }) => {
      await mount(
        '<ix-pagination advanced count="10" item-count="15"></ix-pagination>'
      );
      const pagination = page.locator('ix-pagination');
      await expect(pagination).toHaveAttribute('hydrated');

      const itemCounts = await pagination.evaluateHandle((elm) => {
        const values: number[] = [];
        elm.addEventListener('itemCountChanged', (event) => {
          values.push((event as CustomEvent<number>).detail);
        });
        return values;
      });

      const select = pagination.locator('ix-select');
      const input = select.getByRole('combobox');
      await input.fill('40');
      await expect(input).toHaveAttribute('aria-expanded', 'true');
      await input.press('Enter');
      await expect(input).toHaveValue('40');
      await pagination.getByLabel('Page selection input').click();
      await expect(input).toHaveAttribute('aria-expanded', 'false');

      for (const invalidValue of ['25', '25.5', '1e2', '0', 'abc', '', '020']) {
        await input.focus();
        await input.fill(invalidValue);
        await expect(input).toHaveAttribute('aria-expanded', 'true');
        if (focusChange !== 'click') {
          await input.press(focusChange);
        } else {
          await pagination.getByLabel('Page selection input').click();
        }

        if (focusChange !== 'Enter') {
          await expect(input).not.toBeFocused();
          await expect(input).toHaveAttribute('aria-expanded', 'false');
        }
        await expect(input).toHaveValue('40');
        await expect(select.locator('ix-select-item[value="25"]')).toHaveCount(
          0
        );
        await expect(select.locator('ix-select-item')).toHaveCount(5);
        expect(await itemCounts.evaluate((values) => values)).toEqual([40]);
      }
    }
  );
}

regressionTest(
  'should discard stale item count input after an external update',
  async ({ mount, page }) => {
    await mount('<ix-pagination advanced item-count="15"></ix-pagination>');
    const pagination = page.locator('ix-pagination');
    await expect(pagination).toHaveAttribute('hydrated');

    const itemCounts = await pagination.evaluateHandle((elm) => {
      const values: number[] = [];
      elm.addEventListener('itemCountChanged', (event) => {
        values.push((event as CustomEvent<number>).detail);
      });
      return values;
    });

    const input = pagination.locator('ix-select').getByRole('combobox');
    await input.fill('25');
    await pagination.evaluate((elm: HTMLIxPaginationElement) => {
      elm.itemCount = 40;
    });
    await input.blur();
    expect(await itemCounts.evaluate((values) => values)).toEqual([]);

    await input.fill('20');
    await input.press('Enter');
    expect(await itemCounts.evaluate((values) => values)).toEqual([20]);
  }
);

regressionTest(
  'should emit dropdown selections when item count prop is unchanged',
  async ({ mount, page }) => {
    await mount('<ix-pagination advanced item-count="15"></ix-pagination>');
    const pagination = page.locator('ix-pagination');
    await expect(pagination).toHaveAttribute('hydrated');

    const itemCounts = await pagination.evaluateHandle((elm) => {
      const values: number[] = [];
      elm.addEventListener('itemCountChanged', (event) => {
        values.push((event as CustomEvent<number>).detail);
      });
      return values;
    });

    await pagination.locator('[data-select-dropdown]').click();
    await pagination
      .locator('ix-dropdown-item')
      .filter({ hasText: '40' })
      .click();
    await pagination.locator('[data-select-dropdown]').click();
    await pagination
      .locator('ix-dropdown-item')
      .filter({ hasText: '15' })
      .click();

    expect(await itemCounts.evaluate((values) => values)).toEqual([40, 15]);
  }
);

regressionTest(
  'filters the item count options while typing',
  async ({ mount, page }) => {
    await mount(`
    <ix-pagination advanced>
    </ix-pagination>
  `);
    const pagination = page.locator('ix-pagination');
    await expect(pagination).toHaveAttribute('hydrated');

    await pagination.locator('[data-select-dropdown]').click();
    await expect(pagination.locator('ix-dropdown')).toHaveClass(/show/);

    await pagination.locator('ix-select input').fill('4');

    await expect(
      pagination.locator('ix-select-item[value="40"]')
    ).toBeVisible();
    for (const option of ['10', '15', '20', '100']) {
      await expect(
        pagination.locator(`ix-select-item[value="${option}"]`)
      ).toBeHidden();
    }
  }
);

regressionTest('should not change page', async ({ mount, page }) => {
  await mount(`
    <ix-pagination count="10">
    </ix-pagination>
  `);
  const pagination = page.locator('ix-pagination');
  await expect(pagination).toHaveAttribute('hydrated');

  await pagination.evaluate((elm) => {
    elm.addEventListener('pageSelected', (event) => event.preventDefault());
  });

  const buttons = pagination.locator('button');
  await buttons.nth(1).click();

  await expect(buttons.first()).toHaveAttribute('aria-current', 'page');
  await expect(buttons.nth(1)).not.toHaveAttribute('aria-current', 'page');
});

regressionTest('should handle valid page input', async ({ mount, page }) => {
  await mount(`
    <ix-pagination advanced count="10" selected-page="0">
    </ix-pagination>
  `);
  const pagination = page.locator('ix-pagination[advanced]');
  await expect(pagination).toHaveAttribute('hydrated');
  const input = pagination.getByLabel('Page selection input');

  const pageSelected$ = pagination.evaluate(
    (elm) =>
      new Promise<number>((resolve) => {
        elm.addEventListener('pageSelected', (event) =>
          resolve((event as CustomEvent<number>).detail)
        );
      })
  );

  await input.fill('5');
  await input.blur();

  const selectedPage = await pageSelected$;
  expect(selectedPage).toBe(4);
});

regressionTest(
  'should handle invalid page input min',
  async ({ mount, page }) => {
    await mount(`
    <ix-pagination advanced count="10" selected-page="0">
    </ix-pagination>
  `);
    const pagination = page.locator('ix-pagination[advanced]');
    await expect(pagination).toHaveAttribute('hydrated');
    const input = pagination.getByLabel('Page selection input');

    const pageSelected$ = createOnPageSelectedListener(pagination);

    await input.fill('-100');
    await input.blur();

    await expect(input).toHaveValue('1');
    expect(await pageSelected$).toBe(0);
  }
);

regressionTest(
  'should handle invalid page input max',
  async ({ mount, page }) => {
    await mount(`
    <ix-pagination advanced count="10" selected-page="0">
    </ix-pagination>
  `);
    const pagination = page.locator('ix-pagination[advanced]');
    await expect(pagination).toHaveAttribute('hydrated');
    const input = pagination.getByLabel('Page selection input');

    const pageSelected$ = createOnPageSelectedListener(pagination);

    await input.fill('100');
    await input.blur();

    await expect(input).toHaveValue('10');
    expect(await pageSelected$).toBe(9);
  }
);

regressionTest(
  'should use custom itemCountOptions',
  async ({ mount, page }) => {
    await mount(`
    <ix-pagination advanced count="10">
    </ix-pagination>
  `);
    const pagination = page.locator('ix-pagination');
    await expect(pagination).toHaveAttribute('hydrated');

    await pagination.evaluate((elm: HTMLIxPaginationElement) => {
      elm.itemCountOptions = [5, 25, 50, 100];
    });

    await pagination.getByRole('button').nth(-1).click();

    const dropdownItems = pagination.locator('ix-select-item');
    const expectedValues = ['5', '25', '50', '100', '15'];
    await expect(dropdownItems).toHaveCount(expectedValues.length);

    for (let index = 0; index < expectedValues.length; index++) {
      await expect(dropdownItems.nth(index)).toContainText(
        expectedValues[index]
      );
    }
  }
);
