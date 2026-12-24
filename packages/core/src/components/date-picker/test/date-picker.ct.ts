/*
 * SPDX-FileCopyrightText: 2023 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { expect, Locator, Page } from '@playwright/test';
import { DateTime } from 'luxon';
import {
  calendarDayCell,
  dateChangeDetail,
  expectActiveDescendant,
  formatDateTime,
  recordEvents,
  regressionTest,
} from '@utils/test';

const DatePickerSelector = 'ix-date-picker';
const getDateObj = async (page: Page) => {
  return await page.$$eval(DatePickerSelector, (elements) => {
    return Promise.all(elements.map((elem) => elem.getCurrentDate()));
  });
};

regressionTest('accessibility', async ({ mount, makeAxeBuilder }) => {
  await mount(`<ix-date-picker from="2024/10/10"></ix-date-picker>`);

  const results = await makeAxeBuilder().analyze();
  expect(results.violations).toEqual([]);
});

regressionTest(
  'accessibility with narrow weekday labels',
  async ({ mount, page, makeAxeBuilder }) => {
    await mount(
      `<ix-date-picker from="2024/10/10" locale="ar"></ix-date-picker>`
    );
    await expect(page.locator(DatePickerSelector)).toHaveAttribute('hydrated');

    const results = await makeAxeBuilder().analyze();
    expect(results.violations).toEqual([]);
  }
);

regressionTest('renders', async ({ mount, page }) => {
  await mount(`<ix-date-picker from="2024/10/10"></ix-date-picker>`);
  const datePicker = page.locator(DatePickerSelector);
  await expect(datePicker).toHaveAttribute('hydrated');
  const days = datePicker.locator('[data-calendar-day]');
  await expect(days).toHaveCount(31);
  await expect(days.first()).toHaveCSS('font-size', '14px');
  await expect(days.first()).toHaveCSS('line-height', '16px');
});

regressionTest('translation', async ({ mount, page }) => {
  await mount(
    `<ix-date-picker from="2023/01/01" locale="de"></ix-date-picker>`
  );

  const header = page.getByText('Januar').nth(0);
  await expect(header).toHaveCount(1);
});

regressionTest(
  'defers year options until opened and keeps the selected and allowed years correct',
  async ({ mount, page }) => {
    await mount(
      `<ix-date-picker from="2023/09/05" min-date="2023/01/01" max-date="2025/12/31" single-selection></ix-date-picker>`
    );

    const datePicker = page.locator(DatePickerSelector);
    await expect(datePicker).toHaveAttribute('hydrated');

    const yearSelection = datePicker.getByRole('button', {
      name: 'Select year',
    });
    const yearSelector = datePicker.locator('.year-selector');
    const yearOptions = yearSelector.locator('ix-dropdown-item');

    await expect(yearOptions).toHaveCount(0);

    await yearSelection.click();
    await expect(yearSelection).toHaveAttribute('aria-expanded', 'true');

    const selectedYear = yearSelector.getByRole('menuitem', {
      name: '2023',
    });
    await expect(selectedYear).toBeVisible();
    await expect(selectedYear).toHaveAttribute('checked', '');
    await expect(
      yearSelector.getByRole('menuitem', { name: '2022' })
    ).toHaveClass(/disabled-item/);
    await expect(
      yearSelector.getByRole('menuitem', { name: '2026' })
    ).toHaveClass(/disabled-item/);

    await yearSelector.getByRole('menuitem', { name: '2024' }).click();
    await expect(yearSelection).toHaveAttribute('aria-expanded', 'false');
    await expect(yearSelector.locator('[slot="button-label"]')).toHaveText(
      '2024'
    );

    await yearSelection.click();
    await expect(
      yearSelector.getByRole('menuitem', { name: '2024' })
    ).toHaveAttribute('checked', '');
  }
);

regressionTest(
  'scrolls the selected year into view on first open',
  async ({ mount, page }) => {
    await mount(
      `<ix-date-picker from="2023/09/05" single-selection></ix-date-picker>`
    );

    const datePicker = page.locator(DatePickerSelector);
    await expect(datePicker).toHaveAttribute('hydrated');

    const yearSelection = datePicker.getByRole('button', {
      name: 'Select year',
    });
    const yearSelector = datePicker.locator('.year-selector');
    await yearSelection.click();
    await expect(yearSelection).toHaveAttribute('aria-expanded', 'true');

    await expect(
      yearSelector.getByRole('menuitem', { name: '2023' })
    ).toBeInViewport();
  }
);

regressionTest(
  'supports keyboard navigation and accessible year options',
  async ({ mount, page, makeAxeBuilder }) => {
    await mount(
      `<ix-date-picker from="2023/09/05" single-selection></ix-date-picker>`
    );

    const datePicker = page.locator(DatePickerSelector);
    await expect(datePicker).toHaveAttribute('hydrated');

    const yearSelection = datePicker.getByRole('button', {
      name: 'Select year',
    });
    const yearSelector = datePicker.locator('.year-selector');

    const accessibilityScanResults = await makeAxeBuilder().analyze();
    expect(accessibilityScanResults.violations).toEqual([]);

    await yearSelection.focus();
    await page.keyboard.press('ArrowDown');
    await expect(yearSelection).toHaveAttribute('aria-expanded', 'true');

    const selectedYear = yearSelector.getByRole('menuitem', {
      name: '2023',
    });
    await expect(selectedYear).toBeVisible();
    const selectedYearId = await selectedYear.getAttribute('id');
    if (selectedYearId === null) {
      throw new Error(
        'Year menu items must have an id for keyboard navigation'
      );
    }
    await expectActiveDescendant(yearSelection, selectedYearId);

    await page.keyboard.press('Escape');
    await expect(yearSelection).toHaveAttribute('aria-expanded', 'false');
  }
);

regressionTest.describe('date picker tests single', () => {
  regressionTest.beforeEach(async ({ mount }) => {
    await mount(
      `<ix-date-picker min-date="2024/10/10" from="2024/10/10" single-selection></ix-date-picker>`
    );
  });

  regressionTest('select disabled date with enter', async ({ page }) => {
    const datePicker = page.locator(DatePickerSelector);
    await expect(datePicker).toHaveAttribute('hydrated');

    await page.getByText(/^9$/).focus();
    await page.keyboard.press('Enter');

    const currentDate = datePicker.evaluate(
      (element: HTMLIxDatePickerElement) => element.getCurrentDate()
    );

    await expect(currentDate).resolves.toEqual({
      from: '2024/10/10',
      to: undefined,
      isoFrom: '2024-10-10',
      isoTo: undefined,
    });
  });

  regressionTest('select disabled date with click', async ({ page }) => {
    await page.waitForSelector('ix-date-time-card');

    await page.getByText(/^9$/).click({ force: true });

    expect((await getDateObj(page))[0]).toEqual({
      from: '2024/10/10',
      to: undefined,
      isoFrom: '2024-10-10',
      isoTo: undefined,
    });
  });
});

regressionTest.describe('date picker tests single', () => {
  regressionTest.beforeEach(async ({ mount }) => {
    await mount(
      `<ix-date-picker from="2023/09/05" single-selection></ix-date-picker>`
    );
  });

  regressionTest('date is selected', async ({ page }) => {
    await page.waitForSelector('ix-date-time-card');

    expect((await getDateObj(page))[0]).toEqual({
      from: '2023/09/05',
      to: undefined,
      isoFrom: '2023-09-05',
      isoTo: undefined,
    });
  });

  regressionTest('select different date', async ({ page }) => {
    await page.waitForSelector('ix-date-time-card');
    await page.getByText(/^19$/).click();

    expect((await getDateObj(page))[0]).toEqual({
      from: '2023/09/19',
      to: undefined,
      isoFrom: '2023-09-19',
      isoTo: undefined,
    });
  });

  regressionTest(
    'picking a date emits dateChange and dateSelect',
    async ({ page }) => {
      const datePicker = page.locator(DatePickerSelector);
      const events = await recordEvents(datePicker, [
        'dateChange',
        'dateSelect',
      ]);

      await page.getByText(/^19$/).click();

      const expected = {
        from: '2023/09/19',
        to: undefined,
        isoFrom: '2023-09-19',
        isoTo: undefined,
      };
      expect(await events()).toEqual([
        { type: 'dateChange', detail: expected },
        { type: 'dateSelect', detail: expected },
      ]);
    }
  );

  regressionTest('select different date in next month', async ({ page }) => {
    await page.waitForSelector('ix-date-time-card');

    await page.locator('ix-icon-button').nth(1).click();
    await page.getByText(/^31$/).click();

    expect((await getDateObj(page))[0]).toEqual({
      from: '2023/10/31',
      to: undefined,
      isoFrom: '2023-10-31',
      isoTo: undefined,
    });
  });

  regressionTest(
    'select different date in previous month',
    async ({ page }) => {
      await page.waitForSelector('ix-date-time-card');

      await page.locator('ix-icon-button').nth(0).click();
      await page
        .locator('.calendar-item:not(.week-number)')
        .getByText(/^31$/)
        .nth(0)
        .click();

      expect((await getDateObj(page))[0]).toEqual({
        from: '2023/08/31',
        to: undefined,
        isoFrom: '2023-08-31',
        isoTo: undefined,
      });
    }
  );

  regressionTest(
    'select different date from specific month',
    async ({ page }) => {
      await page.waitForSelector('ix-date-time-card');
      const monthSelection = page.getByRole('button', {
        name: 'Select month',
      });
      const monthSelector = page.locator('.month-selector');

      await expect(monthSelection).toBeVisible();
      await monthSelection.click();

      const itemJanuary = monthSelector.getByRole('menuitem', {
        name: 'January',
      });

      await expect(itemJanuary).toBeVisible();
      await itemJanuary.click();

      const yearSelection = page.getByRole('button', {
        name: 'Select year',
      });
      const yearSelector = page.locator('.year-selector');
      await expect(yearSelection).toBeVisible();
      await yearSelection.click();

      const item2021 = yearSelector.getByRole('menuitem', {
        name: /2021/,
      });

      await expect(item2021).toBeVisible();
      await item2021.click();

      await page.getByText(/^1$/).nth(0).click();

      expect((await getDateObj(page))[0]).toEqual({
        from: '2021/01/01',
        to: undefined,
        isoFrom: '2021-01-01',
        isoTo: undefined,
      });
    }
  );

  regressionTest(
    'select different date fires dateChange event',
    async ({ page }) => {
      await page.waitForSelector('ix-date-time-card');

      const eventPromise = page.evaluate(() => {
        return new Promise((f) => {
          document.addEventListener('dateChange', (data) => f(data));
        });
      });

      await page.getByText(/^19$/).click();

      expect(await eventPromise).toBeTruthy();
    }
  );

  regressionTest(
    'keeps previous date and throws console error when invalid date string is provided',
    async ({ page }) => {
      const datePicker = page.locator('ix-date-picker');

      const currentDateOld = datePicker.evaluate(
        (element: HTMLIxDatePickerElement) => element.getCurrentDate()
      );

      await expect(currentDateOld).resolves.toEqual({
        from: '2023/09/05',
        to: undefined,
        isoFrom: '2023-09-05',
        isoTo: undefined,
      });

      const errors: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error') {
          errors.push(message.text());
        }
      });

      await datePicker.evaluate((element: HTMLElement) => {
        element.setAttribute('from', 'Aug 6, 2014');
      });

      const currentDate = datePicker.evaluate(
        (element: HTMLIxDatePickerElement) => element.getCurrentDate()
      );

      await expect(currentDate).resolves.toEqual({
        from: '2023/09/05',
        to: undefined,
        isoFrom: '2023-09-05',
        isoTo: undefined,
      });

      expect(errors).toContain(
        `the input "Aug 6, 2014" can't be parsed as format yyyy/LL/dd`
      );
    }
  );
});

regressionTest.describe('date picker tests range', () => {
  regressionTest.beforeEach(async ({ mount }) => {
    await mount(
      `<ix-date-picker from="2023/09/05" to="2023/09/10"></ix-date-picker>`
    );
  });

  regressionTest('range is selected', async ({ page }) => {
    await page.waitForSelector('ix-date-time-card');

    expect((await getDateObj(page))[0]).toEqual({
      from: '2023/09/05',
      to: '2023/09/10',
      isoFrom: '2023-09-05',
      isoTo: '2023-09-10',
    });
  });

  regressionTest('select different range', async ({ page }) => {
    await page.waitForSelector('ix-date-time-card');

    await page.getByText(/^12$/).click();
    await page.getByText(/^17$/).click();

    expect((await getDateObj(page))[0]).toEqual({
      from: '2023/09/12',
      to: '2023/09/17',
      isoFrom: '2023-09-12',
      isoTo: '2023-09-17',
    });
  });

  regressionTest.describe('date picker range undefined values test', () => {
    regressionTest(
      'done is disabled without a selection',
      async ({ mount, page }) => {
        await mount(`<ix-date-picker></ix-date-picker>`);

        await page.waitForSelector('ix-date-time-card');

        await expect(page.getByRole('button', { name: 'Done' })).toBeDisabled();
      }
    );
  });

  regressionTest('select range spanning over 2 months', async ({ page }) => {
    await page.waitForSelector('ix-date-time-card');

    await page.getByText(/^28$/).click();
    await page.locator('ix-icon-button').nth(1).click();
    await page.getByText(/^5$/).click();

    expect((await getDateObj(page))[0]).toEqual({
      from: '2023/09/28',
      to: '2023/10/05',
      isoFrom: '2023-09-28',
      isoTo: '2023-10-05',
    });
  });

  regressionTest(
    'select different range fires dateChange and dateRangeChange event',
    async ({ page }) => {
      await page.waitForSelector('ix-date-time-card');

      const dateChangeEventPromise = page.evaluate(() => {
        return new Promise((f) => {
          document.addEventListener('dateChange', (data) => f(data));
        });
      });
      const dateRangeChangeEventPromise = page.evaluate(() => {
        return new Promise((f) => {
          document.addEventListener('dateRangeChange', (data) => f(data));
        });
      });

      await page.getByText(/^12$/).click();
      await page.getByText(/^17$/).click();

      expect(await dateChangeEventPromise).toBeTruthy();
      expect(await dateRangeChangeEventPromise).toBeTruthy();
    }
  );

  regressionTest('done click fires dateSelect event', async ({ page }) => {
    await page.waitForSelector('ix-date-time-card');

    const dateSelectEventPromise = page.evaluate(() => {
      return new Promise((f) => {
        document.addEventListener('dateSelect', (data) => f(data));
      });
    });

    await page.getByText(/^12$/).click();
    await page.getByText(/^17$/).click();
    await page.getByText('Done').click();

    expect(await dateSelectEventPromise).toBeTruthy();
  });

  regressionTest(
    'done is disabled while the range is incomplete or unchanged',
    async ({ page }) => {
      const done = page.getByRole('button', { name: 'Done' });

      await expect(done).toBeDisabled();

      await page.getByText(/^12$/).click();
      await expect(done).toBeDisabled();

      await page.getByText(/^17$/).click();
      await expect(done).toBeEnabled();

      await done.click();
      await expect(done).toBeDisabled();
    }
  );
});

regressionTest.describe('locale support', () => {
  regressionTest(
    'locale-dependent format produces localized from value',
    async ({ mount, page }) => {
      await mount(
        `<ix-date-picker from="05 März 2023" locale="de" format="dd MMMM yyyy" single-selection></ix-date-picker>`
      );
      await page.waitForSelector('ix-date-time-card');

      const datePicker = page.locator(DatePickerSelector);
      const currentDate = datePicker.evaluate(
        (element: HTMLIxDatePickerElement) => element.getCurrentDate()
      );

      const result = await currentDate;
      expect(result.from).toContain('März');
      expect(result.isoFrom).toBe('2023-03-05');
      expect(result.isoTo).toBeUndefined();
    }
  );

  regressionTest(
    'isoFrom remains ISO regardless of locale',
    async ({ mount, page }) => {
      await mount(
        `<ix-date-picker from="2023/09/05" locale="ja" single-selection></ix-date-picker>`
      );
      await page.waitForSelector('ix-date-time-card');

      const datePicker = page.locator(DatePickerSelector);
      const result = await datePicker.evaluate(
        (element: HTMLIxDatePickerElement) => element.getCurrentDate()
      );

      expect(result.isoFrom).toBe('2023-09-05');
      expect(result.isoTo).toBeUndefined();
    }
  );

  regressionTest(
    'numeric-only format produces same output regardless of locale',
    async ({ mount, page }) => {
      await mount(
        `<ix-date-picker from="2023/09/05" locale="ru" single-selection></ix-date-picker>`
      );
      await page.waitForSelector('ix-date-time-card');

      const datePicker = page.locator(DatePickerSelector);
      const result = await datePicker.evaluate(
        (element: HTMLIxDatePickerElement) => element.getCurrentDate()
      );

      expect(result.from).toBe('2023/09/05');
      expect(result.isoFrom).toBe('2023-09-05');
    }
  );
});

regressionTest.describe('runtime locale and format updates', () => {
  regressionTest(
    'locale change re-parses from value that was invalid under the previous locale',
    async ({ mount, page }) => {
      await mount(
        `<ix-date-picker from="05 March 2023" locale="de" format="dd MMMM yyyy" single-selection></ix-date-picker>`
      );
      await page.waitForSelector('ix-date-time-card');

      const datePicker = page.locator(DatePickerSelector);

      // "March" is not a German month name, so nothing is selected yet
      await expect(
        datePicker.evaluate((element: HTMLIxDatePickerElement) =>
          element.getCurrentDate()
        )
      ).resolves.toEqual({
        from: undefined,
        to: undefined,
        isoFrom: undefined,
        isoTo: undefined,
      });

      await datePicker.evaluate((element: HTMLElement) => {
        element.setAttribute('locale', 'en');
      });

      await expect(
        datePicker.evaluate((element: HTMLIxDatePickerElement) =>
          element.getCurrentDate()
        )
      ).resolves.toEqual({
        from: '05 March 2023',
        to: undefined,
        isoFrom: '2023-03-05',
        isoTo: undefined,
      });
    }
  );

  regressionTest(
    'locale change re-parses from and to of a range',
    async ({ mount, page }) => {
      await mount(
        `<ix-date-picker from="05 March 2023" to="10 March 2023" locale="de" format="dd MMMM yyyy"></ix-date-picker>`
      );
      await page.waitForSelector('ix-date-time-card');

      const datePicker = page.locator(DatePickerSelector);

      await expect(
        datePicker.evaluate((element: HTMLIxDatePickerElement) =>
          element.getCurrentDate()
        )
      ).resolves.toEqual({
        from: undefined,
        to: undefined,
        isoFrom: undefined,
        isoTo: undefined,
      });

      await datePicker.evaluate((element: HTMLElement) => {
        element.setAttribute('locale', 'en');
      });

      await expect(
        datePicker.evaluate((element: HTMLIxDatePickerElement) =>
          element.getCurrentDate()
        )
      ).resolves.toEqual({
        from: '05 March 2023',
        to: '10 March 2023',
        isoFrom: '2023-03-05',
        isoTo: '2023-03-10',
      });
    }
  );

  regressionTest(
    'locale change invalidates a from value that no longer parses',
    async ({ mount, page }) => {
      await mount(
        `<ix-date-picker from="05 March 2023" locale="en" format="dd MMMM yyyy" single-selection></ix-date-picker>`
      );
      await page.waitForSelector('ix-date-time-card');

      const datePicker = page.locator(DatePickerSelector);

      await expect(
        datePicker.evaluate((element: HTMLIxDatePickerElement) =>
          element.getCurrentDate()
        )
      ).resolves.toMatchObject({ isoFrom: '2023-03-05' });

      await datePicker.evaluate((element: HTMLElement) => {
        element.setAttribute('locale', 'de');
      });

      await expect(
        datePicker.evaluate((element: HTMLIxDatePickerElement) =>
          element.getCurrentDate()
        )
      ).resolves.toEqual({
        from: undefined,
        to: undefined,
        isoFrom: undefined,
        isoTo: undefined,
      });
    }
  );

  regressionTest(
    'format change re-parses from value immediately',
    async ({ mount, page }) => {
      await mount(
        `<ix-date-picker from="05.09.2023" single-selection></ix-date-picker>`
      );
      await page.waitForSelector('ix-date-time-card');

      const datePicker = page.locator(DatePickerSelector);

      // Does not match the default format yyyy/LL/dd
      await expect(
        datePicker.evaluate((element: HTMLIxDatePickerElement) =>
          element.getCurrentDate()
        )
      ).resolves.toEqual({
        from: undefined,
        to: undefined,
        isoFrom: undefined,
        isoTo: undefined,
      });

      await datePicker.evaluate((element: HTMLElement) => {
        element.setAttribute('format', 'dd.LL.yyyy');
      });

      await expect(
        datePicker.evaluate((element: HTMLIxDatePickerElement) =>
          element.getCurrentDate()
        )
      ).resolves.toEqual({
        from: '05.09.2023',
        to: undefined,
        isoFrom: '2023-09-05',
        isoTo: undefined,
      });
    }
  );

  regressionTest(
    'locale change translates the header without leaving the browsed month',
    async ({ mount, page }) => {
      await mount(
        `<ix-date-picker from="05 September 2023" locale="en" format="dd MMMM yyyy" single-selection></ix-date-picker>`
      );
      await page.waitForSelector('ix-date-time-card');

      const datePicker = page.locator(DatePickerSelector);
      const monthLabel = datePicker.locator(
        '.month-selector [slot="button-label"]'
      );

      await expect(monthLabel).toHaveText('September');

      await page.locator('ix-icon-button').nth(1).click();
      await expect(monthLabel).toHaveText('October');

      await datePicker.evaluate((element: HTMLElement) => {
        element.setAttribute('locale', 'de');
      });

      // Translated, but still on the month the user navigated to
      await expect(monthLabel).toHaveText('Oktober');
    }
  );
});

regressionTest.describe('keyboard navigation', () => {
  regressionTest.beforeEach(async ({ mount, page }) => {
    await mount(`<ix-date-input embedded value="2023/09/05"></ix-date-input>`);
    const dateInputElement = page.locator('ix-date-input');
    await expect(dateInputElement).toHaveAttribute('hydrated');
    await dateInputElement.locator('input').focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('[data-calendar-day="5"]')).toBeFocused();
  });

  regressionTest('Home moves focus to first day of week', async ({ page }) => {
    const dateInputElement = page.locator('ix-date-input');
    await page.keyboard.press('Home');
    await expect(page.locator('[data-calendar-day="4"]')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(dateInputElement).toHaveAttribute('value', '2023/09/04');
  });

  regressionTest('End moves focus to last day of week', async ({ page }) => {
    const dateInputElement = page.locator('ix-date-input');
    await page.keyboard.press('End');
    await expect(page.locator('[data-calendar-day="10"]')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(dateInputElement).toHaveAttribute('value', '2023/09/10');
  });

  regressionTest('PageUp navigates to previous month', async ({ page }) => {
    const dateInputElement = page.locator('ix-date-input');
    await page.keyboard.press('PageUp');
    await page.keyboard.press('Enter');
    await expect(dateInputElement).toHaveAttribute('value', '2023/08/05');
  });

  regressionTest('PageDown navigates to next month', async ({ page }) => {
    const dateInputElement = page.locator('ix-date-input');
    await page.keyboard.press('PageDown');
    await page.keyboard.press('Enter');
    await expect(dateInputElement).toHaveAttribute('value', '2023/10/05');
  });

  regressionTest(
    'Shift+PageUp navigates to previous year',
    async ({ page }) => {
      const dateInputElement = page.locator('ix-date-input');
      await page.keyboard.press('Shift+PageUp');
      await page.keyboard.press('Enter');
      await expect(dateInputElement).toHaveAttribute('value', '2022/09/05');
    }
  );

  regressionTest('Shift+PageDown navigates to next year', async ({ page }) => {
    const dateInputElement = page.locator('ix-date-input');
    await page.keyboard.press('Shift+PageDown');
    await page.keyboard.press('Enter');
    await expect(dateInputElement).toHaveAttribute('value', '2024/09/05');
  });
});

regressionTest.describe('month dropdown min/max range', () => {
  // The menu items are slotted into the dropdown button host, so they are
  // queried from it instead of from the trigger button.
  const openMonthDropdown = async (page: Page) => {
    await page.waitForSelector('ix-date-time-card');
    const monthSelection = page.getByRole('button', { name: 'Select month' });

    await expect(monthSelection).toBeVisible();
    await monthSelection.click();
    await expect(
      page.getByRole('menu', { name: 'Select month' })
    ).toBeVisible();

    return page.locator('.month-selector');
  };

  const expectMonths = async (
    monthSelector: Locator,
    enabled: string[],
    disabled: string[]
  ) => {
    for (const name of enabled) {
      await expect(
        monthSelector.getByRole('menuitem', { name })
      ).not.toHaveClass(/disabled-item/);
    }

    for (const name of disabled) {
      await expect(monthSelector.getByRole('menuitem', { name })).toHaveClass(
        /disabled-item/
      );
    }
  };

  regressionTest(
    'enables the month a single-month range sits in',
    async ({ mount, page }) => {
      await mount(
        `<ix-date-picker from="2026/07/06" min-date="2026/07/05" max-date="2026/07/15" locale="en" single-selection></ix-date-picker>`
      );

      const monthSelector = await openMonthDropdown(page);

      await expectMonths(monthSelector, ['July'], ['June', 'August']);
    }
  );

  regressionTest(
    'enables both months a two-month range spans',
    async ({ mount, page }) => {
      await mount(
        `<ix-date-picker from="2026/07/06" min-date="2026/07/05" max-date="2026/08/15" locale="en" single-selection></ix-date-picker>`
      );

      const monthSelector = await openMonthDropdown(page);

      await expectMonths(
        monthSelector,
        ['July', 'August'],
        ['June', 'September']
      );
    }
  );

  regressionTest(
    'disables every month of a year outside the range',
    async ({ mount, page }) => {
      await mount(
        `<ix-date-picker from="2027/07/06" min-date="2026/07/05" max-date="2026/07/15" locale="en" single-selection></ix-date-picker>`
      );

      const monthSelector = await openMonthDropdown(page);

      await expectMonths(
        monthSelector,
        [],
        ['January', 'June', 'July', 'August', 'December']
      );
    }
  );

  regressionTest(
    'rebuilds the month list when `from` moves to another year after load',
    async ({ mount, page }) => {
      await mount(
        `<ix-date-picker from="2027/07/06" min-date="2026/07/05" max-date="2026/08/15" locale="en" single-selection></ix-date-picker>`
      );
      await page.waitForSelector('ix-date-time-card');

      await page
        .locator(DatePickerSelector)
        .evaluate((element) => element.setAttribute('from', '2026/07/06'));

      const monthSelector = await openMonthDropdown(page);

      await expectMonths(
        monthSelector,
        ['July', 'August'],
        ['June', 'September']
      );
    }
  );

  regressionTest(
    'year boundary - enables the months from the range start to the end of the first year',
    async ({ mount, page }) => {
      await mount(
        `<ix-date-picker from="2026/04/06" min-date="2026/03/31" max-date="2027/01/31" locale="en" single-selection></ix-date-picker>`
      );

      const monthSelector = await openMonthDropdown(page);

      await expectMonths(
        monthSelector,
        ['March', 'April', 'December'],
        ['January', 'February']
      );
    }
  );

  regressionTest(
    'enables the months up to the range end in the second year',
    async ({ mount, page }) => {
      await mount(
        `<ix-date-picker from="2027/01/06" min-date="2026/03/31" max-date="2027/01/31" locale="en" single-selection></ix-date-picker>`
      );

      const monthSelector = await openMonthDropdown(page);

      await expectMonths(
        monthSelector,
        ['January'],
        ['February', 'March', 'December']
      );
    }
  );
});

regressionTest.describe('year dropdown sync', () => {
  regressionTest(
    'marks the new year as selected when `to` moves to another year after load',
    async ({ mount, page }) => {
      await mount(
        `<ix-date-picker from="2026/07/06" to="2026/07/20"></ix-date-picker>`
      );
      await page.waitForSelector('ix-date-time-card');

      await page
        .locator(DatePickerSelector)
        .evaluate((element) => element.setAttribute('to', '2028/03/12'));

      // The menu items are slotted into the dropdown button host
      const yearSelector = page.locator('.year-selector');
      await page.getByRole('button', { name: 'Select year' }).click();

      await expect(
        yearSelector.getByRole('menuitem', { name: '2028', exact: true })
      ).toHaveAttribute('checked', '');
      await expect(
        yearSelector.getByRole('menuitem', { name: '2026', exact: true })
      ).not.toHaveAttribute('checked', '');
    }
  );
});

regressionTest.describe('week start index', () => {
  const getColumnOfFirstDay = async (page: Page) => {
    return await page.$eval(DatePickerSelector, (picker) => {
      const cell = picker.shadowRoot?.querySelector('[data-calendar-day="1"]');
      const row = cell?.closest('[role="row"]');
      if (!cell || !row) {
        return -1;
      }
      return [...row.querySelectorAll('[role="gridcell"]')].indexOf(cell);
    });
  };

  const getColumnHeaders = async (page: Page) => {
    return await page.$eval(DatePickerSelector, (picker) =>
      [
        ...(picker.shadowRoot?.querySelectorAll('[role="columnheader"]') ?? []),
      ].map((header) => header.textContent?.trim() ?? '')
    );
  };

  /** Every day number in the grid, in the order it is rendered. */
  const getRenderedDays = async (page: Page) => {
    return await page.$eval(DatePickerSelector, (picker) =>
      [
        ...(picker.shadowRoot?.querySelectorAll('[data-calendar-day]') ?? []),
      ].map((cell) => Number(cell.getAttribute('data-calendar-day')))
    );
  };

  /** The cell count of each day row, the header row excluded. */
  const getRowWidths = async (page: Page) => {
    return await page.$eval(DatePickerSelector, (picker) =>
      [...(picker.shadowRoot?.querySelectorAll('[role="row"]') ?? [])]
        .map((row) => row.querySelectorAll('[role="gridcell"]').length)
        .filter((width) => width > 0)
    );
  };

  const getWeekNumbers = async (page: Page) => {
    return await page.$eval(DatePickerSelector, (picker) =>
      [...(picker.shadowRoot?.querySelectorAll('.week-number') ?? [])].map(
        (cell) => Number(cell.textContent?.trim())
      )
    );
  };

  regressionTest(
    'places the first day correctly by default',
    async ({ mount, page }) => {
      // 1 April 2026 is a Wednesday, the third column of a Monday-first grid.
      await mount(`<ix-date-picker from="2026/04/01"></ix-date-picker>`);

      await expect(page.locator(DatePickerSelector)).toHaveAttribute(
        'hydrated'
      );
      expect(await getColumnOfFirstDay(page)).toBe(2);
    }
  );

  regressionTest(
    'shifts the first day when the week starts later',
    async ({ mount, page }) => {
      // weekStartIndex 1 makes Tuesday the first column, so Wednesday moves to
      // the second.
      await mount(
        `<ix-date-picker from="2026/04/01" week-start-index="1"></ix-date-picker>`
      );

      await expect(page.locator(DatePickerSelector)).toHaveAttribute(
        'hydrated'
      );
      expect(await getColumnOfFirstDay(page)).toBe(1);
    }
  );

  regressionTest(
    'places a month that starts on a Sunday',
    async ({ mount, page }) => {
      // Sunday is Luxon weekday 7, the value that used to index past the end of
      // the weekday-name array.
      await mount(
        `<ix-date-picker from="2026/03/01" week-start-index="1"></ix-date-picker>`
      );

      await expect(page.locator(DatePickerSelector)).toHaveAttribute(
        'hydrated'
      );
      expect(await getColumnOfFirstDay(page)).toBe(5);
    }
  );

  regressionTest(
    'places the first day in a non-English locale',
    async ({ mount, page }) => {
      await mount(
        `<ix-date-picker from="2026/04/01" week-start-index="1" locale="de"></ix-date-picker>`
      );

      await expect(page.locator(DatePickerSelector)).toHaveAttribute(
        'hydrated'
      );
      expect(await getColumnOfFirstDay(page)).toBe(1);
    }
  );

  regressionTest(
    'lines the day grid up with the column headers',
    async ({ mount, page }) => {
      await mount(
        `<ix-date-picker from="2026/04/01" week-start-index="1" locale="de"></ix-date-picker>`
      );

      await expect(page.locator(DatePickerSelector)).toHaveAttribute(
        'hydrated'
      );

      const headers = await getColumnHeaders(page);
      expect(headers[0]).toBe('Di');

      // 1 April 2026 is a Wednesday, so it must sit under the Wednesday header.
      expect(headers[await getColumnOfFirstDay(page)]).toBe('Mi');
    }
  );

  regressionTest(
    'places the first day for a Sunday-first week',
    async ({ mount, page }) => {
      // weekStartIndex 6 is Sunday, the largest offset the wrap-around has to
      // handle. 1 September 2023 is a Friday, five columns along from Sunday.
      await mount(
        `<ix-date-picker from="2023/09/01" week-start-index="6" single-selection></ix-date-picker>`
      );

      await expect(page.locator(DatePickerSelector)).toHaveAttribute(
        'hydrated'
      );
      expect(await getColumnOfFirstDay(page)).toBe(5);
    }
  );

  regressionTest(
    'rotates the weekday headers when the week start changes at runtime',
    async ({ mount, page }) => {
      // 1 September 2023 is a Friday: column 4 of a Monday-first grid, column 5
      // once the week starts on Sunday. The header under it has to stay the
      // same weekday, which only holds if the names are rebuilt with the grid.
      await mount(`<ix-date-picker from="2023/09/01"></ix-date-picker>`);

      await expect(page.locator(DatePickerSelector)).toHaveAttribute(
        'hydrated'
      );
      expect(await getColumnOfFirstDay(page)).toBe(4);

      const fridayHeader = (await getColumnHeaders(page))[4];

      await page
        .locator(DatePickerSelector)
        .evaluate((element: HTMLElement) =>
          element.setAttribute('week-start-index', '6')
        );

      await expect.poll(async () => await getColumnOfFirstDay(page)).toBe(5);

      const headers = await getColumnHeaders(page);
      expect(headers[5]).toBe(fridayHeader);
    }
  );

  regressionTest(
    'renders the whole month for a Sunday-first week',
    async ({ mount, page }) => {
      // December 2023 opens on a Friday, so a Sunday-first grid needs six rows.
      // Counting rows by ISO week number only found five and dropped every day
      // after the 24th.
      await mount(
        `<ix-date-picker from="2023/12/01" week-start-index="6"></ix-date-picker>`
      );

      await expect(page.locator(DatePickerSelector)).toHaveAttribute(
        'hydrated'
      );

      expect(await getRenderedDays(page)).toEqual(
        Array.from({ length: 31 }, (_, index) => index + 1)
      );
    }
  );

  regressionTest(
    'renders no day past the end of a short month',
    async ({ mount, page }) => {
      // February 2026 has 28 days and opens on a Sunday, the case where the
      // day counter used to run on to a 31st that does not exist.
      await mount(
        `<ix-date-picker from="2026/02/01" week-start-index="6"></ix-date-picker>`
      );

      await expect(page.locator(DatePickerSelector)).toHaveAttribute(
        'hydrated'
      );

      const days = await getRenderedDays(page);
      expect(days).toHaveLength(28);
      expect(Math.max(...days)).toBe(28);
    }
  );

  regressionTest(
    'keeps every row seven columns wide',
    async ({ mount, page }) => {
      // A short final row shifts nothing on screen, but it means the grid and
      // the headers stop agreeing about what column a weekday is.
      await mount(
        `<ix-date-picker from="2023/12/01" week-start-index="6"></ix-date-picker>`
      );

      await expect(page.locator(DatePickerSelector)).toHaveAttribute(
        'hydrated'
      );

      expect(await getRowWidths(page)).toEqual([7, 7, 7, 7, 7, 7]);
    }
  );

  regressionTest(
    'numbers the weeks of a Sunday-first December into the new year',
    async ({ mount, page }) => {
      // The last row of December 2023 runs into January, so it carries week 1.
      // The old counter repeated a number here instead of wrapping.
      await mount(
        `<ix-date-picker from="2023/12/01" week-start-index="6" show-week-numbers></ix-date-picker>`
      );

      await expect(page.locator(DatePickerSelector)).toHaveAttribute(
        'hydrated'
      );

      const weekNumbers = await getWeekNumbers(page);
      expect(weekNumbers).toEqual([48, 49, 50, 51, 52, 1]);
      expect(new Set(weekNumbers).size).toBe(weekNumbers.length);
    }
  );

  regressionTest(
    'lines a Sunday-first grid up with its headers',
    async ({ mount, page }) => {
      await mount(
        `<ix-date-picker from="2023/12/01" week-start-index="6" locale="en"></ix-date-picker>`
      );

      await expect(page.locator(DatePickerSelector)).toHaveAttribute(
        'hydrated'
      );

      const headers = await getColumnHeaders(page);
      expect(headers[0]).toBe('Sun');

      // 1 December 2023 is a Friday, six columns along from Sunday.
      expect(headers[await getColumnOfFirstDay(page)]).toBe('Fri');
    }
  );
});

regressionTest.describe('weekday column headers', () => {
  regressionTest(
    'shows abbreviated names labelled with the full name',
    async ({ mount, page }) => {
      await mount(
        `<ix-date-picker from="2023/12/01" locale="en"></ix-date-picker>`
      );

      const monday = page.getByRole('columnheader', { name: 'Monday' });
      await expect(monday).toHaveText('Mon');
    }
  );

  regressionTest(
    'falls back to narrow names when abbreviations are too long',
    async ({ mount, page }) => {
      // Arabic abbreviated weekday names equal the full names.
      await mount(
        `<ix-date-picker from="2023/12/01" locale="ar"></ix-date-picker>`
      );

      const monday = page.getByRole('columnheader', { name: 'الاثنين' });
      await expect(monday).toHaveText('ن');
    }
  );

  // Whether a label fits its column depends on the installed fonts, so the
  // label choice is covered by the weekdayLabelsFrom unit tests and the
  // rendering by the "weekday labels" visual regression test.
  regressionTest(
    'exposes the full weekday name in any locale',
    async ({ mount, page }) => {
      await mount(
        `<ix-date-picker from="2023/12/01" locale="en"></ix-date-picker>`
      );
      const datePicker = page.locator(DatePickerSelector);

      for (const locale of [
        'zh',
        'ja',
        'de',
        'fr',
        'lv',
        'he',
        'ar',
        'el',
        'ta',
        'km',
        'my',
      ]) {
        await datePicker.evaluate(
          (element: HTMLIxDatePickerElement, value) => (element.locale = value),
          locale
        );
        await expect(
          page.getByRole('columnheader').first()
        ).toHaveAccessibleName(
          await page.evaluate(
            (value) =>
              new Intl.DateTimeFormat(value, { weekday: 'long' }).format(
                new Date(2024, 0, 1)
              ),
            locale
          )
        );
      }
    }
  );
});

// Dates used by the confirmation tests. Picked dates stay in the month of
// `committedFrom`, which the picker shows on load.
const committedFrom = DateTime.fromISO('2024-05-10');
const committedTo = committedFrom.plus({ days: 2 });
const pickedFrom = committedFrom.plus({ days: 10 });
const pickedTo = pickedFrom.plus({ days: 2 });

const dayCell = (page: Page, date: DateTime) =>
  calendarDayCell(page.locator('ix-date-picker'), date);

const mountDatePicker = async (
  mount: (html: string) => Promise<unknown>,
  page: Page,
  attributes: string
) => {
  await mount(`<ix-date-picker ${attributes}></ix-date-picker>`);
  await expect(page.locator('ix-date-picker')).toHaveAttribute('hydrated');
};

regressionTest.describe('require confirmation', () => {
  regressionTest.beforeEach(async ({ mount, page }) => {
    await mountDatePicker(
      mount,
      page,
      `from="${formatDateTime(
        committedFrom
      )}" single-selection require-confirmation`
    );
  });

  regressionTest(
    'picking shows the pending date and emits only dateChange',
    async ({ page }) => {
      const datePicker = page.locator('ix-date-picker');
      const events = await recordEvents(datePicker, [
        'dateChange',
        'dateSelect',
        'dateCancel',
      ]);

      await dayCell(page, pickedFrom).click();

      await expect(dayCell(page, pickedFrom)).toHaveAttribute(
        'aria-selected',
        'true'
      );
      await expect(dayCell(page, committedFrom)).toHaveAttribute(
        'aria-selected',
        'false'
      );
      expect(await events()).toEqual([
        {
          type: 'dateChange',
          detail: expect.objectContaining(dateChangeDetail(pickedFrom)),
        },
      ]);
      expect(
        await datePicker.evaluate((el: HTMLIxDatePickerElement) =>
          el.getCurrentDate()
        )
      ).toMatchObject(dateChangeDetail(committedFrom));
    }
  );

  regressionTest(
    'confirm emits only dateSelect after the pick emitted dateChange',
    async ({ page }) => {
      const datePicker = page.locator('ix-date-picker');
      const events = await recordEvents(datePicker, [
        'dateChange',
        'dateSelect',
        'dateCancel',
      ]);

      await dayCell(page, pickedFrom).click();
      await datePicker.getByTestId('confirm').click();

      const expected = expect.objectContaining(dateChangeDetail(pickedFrom));
      expect(await events()).toEqual([
        { type: 'dateChange', detail: expected },
        { type: 'dateSelect', detail: expected },
      ]);
      expect(
        await datePicker.evaluate((el: HTMLIxDatePickerElement) =>
          el.getCurrentDate()
        )
      ).toMatchObject(dateChangeDetail(pickedFrom));
      await expect(dayCell(page, pickedFrom)).toHaveAttribute(
        'aria-selected',
        'true'
      );
    }
  );

  regressionTest(
    'cancel restores the confirmed date with dateChange and emits dateCancel',
    async ({ page }) => {
      const datePicker = page.locator('ix-date-picker');
      const events = await recordEvents(datePicker, [
        'dateChange',
        'dateSelect',
        'dateCancel',
      ]);

      await dayCell(page, pickedFrom).click();
      await datePicker.getByTestId('cancel').click();

      await expect(dayCell(page, committedFrom)).toHaveAttribute(
        'aria-selected',
        'true'
      );
      await expect(dayCell(page, pickedFrom)).toHaveAttribute(
        'aria-selected',
        'false'
      );
      expect(await events()).toEqual([
        {
          type: 'dateChange',
          detail: expect.objectContaining(dateChangeDetail(pickedFrom)),
        },
        {
          type: 'dateChange',
          detail: expect.objectContaining(dateChangeDetail(committedFrom)),
        },
        { type: 'dateCancel', detail: null },
      ]);
    }
  );

  regressionTest(
    'cancel without a pending date emits only dateCancel',
    async ({ page }) => {
      const datePicker = page.locator('ix-date-picker');
      const events = await recordEvents(datePicker, [
        'dateChange',
        'dateCancel',
      ]);

      // Re-picking the confirmed date leaves nothing pending
      await dayCell(page, pickedFrom).click();
      await dayCell(page, committedFrom).click();
      await datePicker.getByTestId('cancel').click();

      expect((await events()).map((event) => event.type)).toEqual([
        'dateChange',
        'dateChange',
        'dateCancel',
      ]);
    }
  );

  regressionTest(
    'discarding without a pending date keeps the browsed month',
    async ({ page }) => {
      const datePicker = page.locator('ix-date-picker');
      const monthLabel = datePicker.locator(
        '.month-selector [slot="button-label"]'
      );
      await expect(monthLabel).toHaveText('May');

      await datePicker.locator('ix-icon-button').nth(1).click();
      await expect(monthLabel).toHaveText('June');

      await datePicker.evaluate((el: HTMLIxDatePickerElement) =>
        el.discardPendingSelection()
      );

      await expect(monthLabel).toHaveText('June');
    }
  );

  regressionTest(
    'binding from to dateChange keeps the pick pending',
    async ({ page }) => {
      const datePicker = page.locator('ix-date-picker');
      await datePicker.evaluate((el: HTMLIxDatePickerElement) => {
        el.addEventListener('dateChange', (event) => {
          el.from = (event as CustomEvent<{ from?: string }>).detail.from;
        });
      });

      await dayCell(page, pickedFrom).click();
      await expect(datePicker).toHaveJSProperty(
        'from',
        formatDateTime(pickedFrom)
      );
      await expect(datePicker.getByTestId('confirm')).toBeEnabled();

      await datePicker.getByTestId('cancel').click();

      await expect(datePicker).toHaveJSProperty(
        'from',
        formatDateTime(committedFrom)
      );
      await expect(dayCell(page, committedFrom)).toHaveAttribute(
        'aria-selected',
        'true'
      );
    }
  );
});

regressionTest.describe('month and year dropdowns', () => {
  regressionTest.beforeEach(async ({ mount, page }) => {
    await mount(`<ix-date-picker from="2023/12/01"></ix-date-picker>`);
    await expect(page.locator(DatePickerSelector)).toHaveAttribute('hydrated');
  });

  regressionTest(
    'scrolls the selected month into view when opened',
    async ({ page }) => {
      await page.getByRole('button', { name: 'Select month' }).click();

      await expect(
        page.locator('.month-selector ix-dropdown-item[checked]')
      ).toBeInViewport({ ratio: 1 });
    }
  );

  regressionTest.describe('year keyboard navigation', () => {
    regressionTest.beforeEach(async ({ page }) => {
      await page.getByRole('button', { name: 'Select year' }).focus();
      await page.keyboard.press('Enter');
      // The year items render on first open; wait for the initial focus on the
      // selected year before navigating.
      const selectedYear = page.locator(
        '.year-selector ix-dropdown-item.ix-focused'
      );
      await expect(selectedYear).toHaveAttribute('data-year', '2023');
      await expectActiveDescendant(
        page.getByRole('button', { name: 'Select year' }),
        await selectedYear.getAttribute('id')
      );
    });

    /** Asserts the year exposed as active both visually and to assistive technology. */
    const expectActiveYear = async (page: Page, year: string) => {
      const activeYear = page.locator(
        '.year-selector ix-dropdown-item.ix-focused'
      );
      await expect(activeYear).toHaveText(year);
      await expectActiveDescendant(
        page.getByRole('button', { name: 'Select year' }),
        await activeYear.getAttribute('id')
      );
    };

    regressionTest(
      'ArrowDown on the last year extends the list instead of wrapping',
      async ({ page }) => {
        await page.keyboard.press('End');
        await expectActiveYear(page, '2124');

        await page.keyboard.press('ArrowDown');
        await expectActiveYear(page, '2125');

        await page.keyboard.press('ArrowDown');
        await expectActiveYear(page, '2126');
      }
    );

    regressionTest(
      'ArrowUp on the first year extends the list instead of wrapping',
      async ({ page }) => {
        await page.keyboard.press('Home');
        await expectActiveYear(page, '1922');

        await page.keyboard.press('ArrowUp');
        await expectActiveYear(page, '1921');
      }
    );

    regressionTest(
      'Enter selects the year added by extending the list',
      async ({ page }) => {
        await page.keyboard.press('End');
        await expectActiveYear(page, '2124');

        await page.keyboard.press('ArrowDown');
        await expectActiveYear(page, '2125');

        await page.keyboard.press('Enter');
        await expect(
          page.locator('.year-selector ix-dropdown-item[checked]')
        ).toHaveAttribute('data-year', '2125');
      }
    );

    regressionTest(
      'extends the list in the standalone build without componentOnReady',
      async ({ page }) => {
        // Standalone custom elements (dist-custom-elements) don't provide
        // componentOnReady, unlike the lazy-loaded build these tests run on.
        await page.evaluate(() => {
          const itemPrototype = customElements.get('ix-dropdown-item')
            ?.prototype as Partial<HTMLIxDropdownItemElement> | undefined;
          delete itemPrototype?.componentOnReady;
        });
        expect(
          await page
            .locator('.year-selector ix-dropdown-item')
            .first()
            .evaluate(
              (item: HTMLIxDropdownItemElement) => typeof item.componentOnReady
            )
        ).toBe('undefined');

        await page.keyboard.press('End');
        await expectActiveYear(page, '2124');

        await page.keyboard.press('ArrowDown');
        await expectActiveYear(page, '2125');

        await page.keyboard.press('ArrowDown');
        await expectActiveYear(page, '2126');

        await page.keyboard.press('Enter');
        await expect(
          page.locator('.year-selector ix-dropdown-item[checked]')
        ).toHaveAttribute('data-year', '2126');
      }
    );

    /**
     * Dispatches keydowns back to back in a single task, so every key after the
     * first arrives while the year list extension is still rendering.
     */
    const pressKeysInSameTask = (page: Page, keys: string[]) =>
      page.evaluate((keys) => {
        let target = document.activeElement;
        while (target?.shadowRoot?.activeElement) {
          target = target.shadowRoot.activeElement;
        }
        keys.forEach((key) =>
          target?.dispatchEvent(
            new KeyboardEvent('keydown', {
              key,
              bubbles: true,
              composed: true,
              cancelable: true,
            })
          )
        );
      }, keys);

    regressionTest(
      'discards Enter pressed while the year list is extending',
      async ({ page }) => {
        await page.keyboard.press('End');
        await expectActiveYear(page, '2124');

        await pressKeysInSameTask(page, ['ArrowDown', 'Enter']);

        await expectActiveYear(page, '2125');
        await expect(
          page.locator('.year-selector ix-dropdown-item[checked]')
        ).toHaveAttribute('data-year', '2023');
      }
    );

    regressionTest(
      'discards ArrowUp pressed while the year list is extending',
      async ({ page }) => {
        await page.keyboard.press('End');
        await expectActiveYear(page, '2124');

        await pressKeysInSameTask(page, ['ArrowDown', 'ArrowUp']);

        await expectActiveYear(page, '2125');
      }
    );

    regressionTest(
      'marks the year list busy while it is extending',
      async ({ page }) => {
        const yearList = page.locator('.year-selector ix-dropdown');
        await page.keyboard.press('End');
        await expectActiveYear(page, '2124');

        await yearList.evaluate((dropdown) => {
          const states: (string | null)[] = [];
          (window as unknown as { busyStates: typeof states }).busyStates =
            states;
          new MutationObserver(() =>
            states.push(dropdown.getAttribute('aria-busy'))
          ).observe(dropdown, { attributeFilter: ['aria-busy'] });
        });
        await page.keyboard.press('ArrowDown');

        await expect
          .poll(() =>
            page.evaluate(
              () =>
                (window as unknown as { busyStates: (string | null)[] })
                  .busyStates
            )
          )
          .toEqual(['true', null]);
        await expectActiveYear(page, '2125');
      }
    );
  });
});

regressionTest(
  'centering the selected month does not scroll the surrounding container',
  async ({ mount, page }) => {
    await mount(`
      <div id="panel" style="height: 360px; overflow: auto; transform: translateZ(0)">
        <ix-date-picker from="2023/12/01"></ix-date-picker>
        <div style="height: 1000px"></div>
      </div>
    `);
    await expect(page.locator(DatePickerSelector)).toHaveAttribute('hydrated');
    const panel = page.locator('#panel');

    await page.getByRole('button', { name: 'Select month' }).click();

    const selectedMonth = page.locator(
      '.month-selector ix-dropdown-item[checked]'
    );
    await expect(selectedMonth).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.month-selector ix-dropdown')).toBeVisible();
    expect(await panel.evaluate((element) => element.scrollTop)).toBe(0);
  }
);

regressionTest.describe('require confirmation option', () => {
  regressionTest(
    'range mode emits dateRangeChange for every pick and dateSelect on confirm',
    async ({ mount, page }) => {
      await mountDatePicker(
        mount,
        page,
        `from="${formatDateTime(committedFrom)}" to="${formatDateTime(
          committedTo
        )}" require-confirmation`
      );
      const datePicker = page.locator('ix-date-picker');
      const events = await recordEvents(datePicker, [
        'dateChange',
        'dateRangeChange',
        'dateSelect',
      ]);

      await dayCell(page, pickedFrom).click();
      await dayCell(page, pickedTo).click();
      expect((await events()).map((event) => event.type)).toEqual([
        'dateChange',
        'dateRangeChange',
        'dateChange',
        'dateRangeChange',
      ]);
      expect((await events())[1].detail).toMatchObject({
        from: formatDateTime(pickedFrom),
        to: undefined,
      });

      await datePicker.getByTestId('confirm').click();

      const recorded = await events();
      expect(recorded.map((event) => event.type).slice(4)).toEqual([
        'dateSelect',
      ]);
      expect(recorded[4].detail).toMatchObject(
        dateChangeDetail(pickedFrom, pickedTo)
      );
    }
  );

  regressionTest(
    'renders no cancel button without require confirmation',
    async ({ mount, page }) => {
      await mountDatePicker(
        mount,
        page,
        `from="${formatDateTime(committedFrom)}"`
      );
      const datePicker = page.locator('ix-date-picker');

      await expect(datePicker.getByTestId('cancel')).toHaveCount(0);
      await expect(
        datePicker.getByRole('button', { name: 'Done' })
      ).toBeVisible();
    }
  );
});

regressionTest.describe('confirm button disabled state', () => {
  regressionTest.beforeEach(async ({ mount, page }) => {
    await mountDatePicker(
      mount,
      page,
      `from="${formatDateTime(committedFrom)}" to="${formatDateTime(
        committedTo
      )}" require-confirmation`
    );
  });

  regressionTest('is disabled without a pending range', async ({ page }) => {
    await expect(
      page.locator('ix-date-picker').getByRole('button', { name: 'Confirm' })
    ).toBeDisabled();
  });

  regressionTest(
    'is disabled while the pending range is incomplete',
    async ({ page }) => {
      const confirm = page
        .locator('ix-date-picker')
        .getByRole('button', { name: 'Confirm' });

      await dayCell(page, pickedFrom).click();
      await expect(confirm).toBeDisabled();

      await dayCell(page, pickedTo).click();
      await expect(confirm).toBeEnabled();
    }
  );

  regressionTest(
    'is disabled again after re-selecting the committed range',
    async ({ page }) => {
      const confirm = page
        .locator('ix-date-picker')
        .getByRole('button', { name: 'Confirm' });

      await dayCell(page, pickedFrom).click();
      await dayCell(page, pickedTo).click();
      await expect(confirm).toBeEnabled();

      await dayCell(page, committedFrom).click();
      await dayCell(page, committedTo).click();
      await expect(confirm).toBeDisabled();
    }
  );
});

regressionTest(
  'accessibility with require confirmation',
  async ({ mount, page, makeAxeBuilder }) => {
    await mount(
      `<ix-date-picker require-confirmation from="2024/05/10"></ix-date-picker>`
    );
    await expect(page.locator('ix-date-picker')).toHaveAttribute('hydrated');

    const accessibilityScanResults = await makeAxeBuilder().analyze();
    expect(accessibilityScanResults.violations).toEqual([]);
  }
);
