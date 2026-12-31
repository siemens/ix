/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { Locator, Page, expect } from '@playwright/test';
import { DateTime } from 'luxon';
import {
  analyzeWithOpenPicker,
  calendarDayCell,
  createDropdownPickerAccessor,
  DEFAULT_DATETIME_FORMAT,
  formatDateTime,
  expectFormValue,
  mountHydrated,
  PENDING_SELECTION_DISMISSALS,
  preventFormSubmission,
  recordEvents,
  regressionTest,
  tabUntilFocused,
  timePickerHourCell,
  waitForRender,
} from '@utils/test';

interface DateTimeInputElementWithEventFlag extends HTMLIxDatetimeInputElement {
  _changeEventFired?: boolean;
}

const createAccessor = async (dateTimeInput: Locator) => {
  const accessor = {
    openByCalendar: async () => {
      // Calendar button is aria-hidden, so we select the first icon button
      const trigger = dateTimeInput.locator('ix-icon-button').first();
      await trigger.click();
      const dropdown = dateTimeInput.locator('> ix-dropdown');
      await expect(dropdown).toBeVisible();
      await expect(dropdown).toHaveClass(/show/);
    },
    selectDay: async (day: number) => {
      // Day cells have aria-label like "15 May" (month index: day)
      // Use getByLabel to find by aria-label (day cells are divs, not buttons)
      const dayCell = dateTimeInput.getByRole('gridcell', {
        name: new RegExp(String.raw`^${day}\s.+$`),
      });
      await dayCell.click();
    },
    selectTime: async (hour: number, minute: number, second?: number) => {
      // Time buttons have aria-label like "hr: 14", "min: 30", "sec: 45"
      // getByRole pierces shadow DOM automatically
      await dateTimeInput.getByRole('option', { name: `hr: ${hour}` }).click();
      await dateTimeInput
        .getByRole('option', { name: `min: ${minute}` })
        .click();
      if (second !== undefined) {
        await dateTimeInput
          .getByRole('option', { name: `sec: ${second}` })
          .click();
      }
    },
    confirm: async () => {
      // Done button has text from i18nDone (default: "Done")
      const confirmButton = dateTimeInput.getByRole('button', {
        name: 'Done',
      });
      await confirmButton.click();
    },
    expectCalendarToBeVisible: async () => {
      const dropdown = dateTimeInput.locator('> ix-dropdown');
      await expect(dropdown).toBeVisible();
      await expect(dropdown).toHaveClass(/show/);
    },
    expectToHaveErrorMessage: async (message: string) => {
      const input = dateTimeInput.getByRole('textbox');
      const errorMessageId = await input.evaluate((el) =>
        el.getAttribute('aria-errormessage')
      );

      expect(errorMessageId).toMatch(/ix-component-ix-field-wrapper-.*/g);
      await expect(dateTimeInput.locator(`#${errorMessageId}`)).toHaveText(
        message
      );
    },
  };
  return accessor;
};

/** `expectedDateFormat` is the date-only mask on `ix-datetime-picker` (`dateFormat`); `expectedTimeFormat` is `timeFormat`. */
const expectNestedDatetimePickerFormats = async (
  dateTimeInput: Locator,
  expectedDateFormat: string,
  expectedTimeFormat: string
) => {
  const picker = dateTimeInput.locator('ix-datetime-picker');
  const props = await picker.evaluate(
    (el: HTMLElement & { dateFormat?: string; timeFormat?: string }) => ({
      dateFormat: el.dateFormat,
      timeFormat: el.timeFormat,
    })
  );
  expect(props.dateFormat).toBe(expectedDateFormat);
  expect(props.timeFormat).toBe(expectedTimeFormat);
};

regressionTest('accessibility', async ({ mount, makeAxeBuilder }) => {
  await mount(`
    <ix-datetime-input value="2026/02/08 00:00:00"></ix-datetime-input>
  `);

  const accessibilityScanResults = await makeAxeBuilder().analyze();
  expect(accessibilityScanResults.violations).toEqual([]);
});

regressionTest('renders', async ({ mount, page }) => {
  await mount(
    `<ix-datetime-input value="2024/05/05 09:10:11"></ix-datetime-input>`
  );
  const dateTimeInputElement = page.locator('ix-datetime-input');
  await expect(dateTimeInputElement).toHaveAttribute('hydrated');
});

regressionTest('displays initial value correctly', async ({ mount, page }) => {
  await mount(
    `<ix-datetime-input value="2024/05/05 09:10:11"></ix-datetime-input>`
  );
  const dateTimeInput = page.locator('ix-datetime-input');
  const input = dateTimeInput.getByRole('textbox');
  await expect(input).toHaveValue('2024/05/05 09:10:11');
});

regressionTest('handles empty initial state', async ({ mount, page }) => {
  await mount(
    `<ix-datetime-input placeholder="Select date and time"></ix-datetime-input>`
  );
  const dateTimeInput = page.locator('ix-datetime-input');
  const input = dateTimeInput.getByRole('textbox');
  await expect(input).toHaveValue('');
  await expect(input).toHaveAttribute('placeholder', 'Select date and time');
});

regressionTest(
  'select date and time by open calendar trigger',
  async ({ mount, page }) => {
    await mount(
      `<ix-datetime-input value="2024/05/05 09:10:11"></ix-datetime-input>`
    );
    const dateTimeInputElement = page.locator('ix-datetime-input');
    await expect(dateTimeInputElement).toHaveAttribute('hydrated');

    const dateTimeInput = await createAccessor(dateTimeInputElement);
    await dateTimeInput.openByCalendar();

    await dateTimeInput.selectDay(15);
    await dateTimeInput.selectTime(14, 30, 45);
    await dateTimeInput.confirm();

    await expect(dateTimeInputElement).toHaveAttribute(
      'value',
      '2024/05/15 14:30:45'
    );
    await expect(
      dateTimeInputElement.getByRole('button', { name: 'Done' })
    ).not.toBeVisible();
  }
);

regressionTest('calendar button toggles picker', async ({ mount, page }) => {
  await mount(
    `<ix-datetime-input value="2024/05/05 09:10:11"></ix-datetime-input>`
  );

  const dateTimeInputElement = page.locator('ix-datetime-input');
  // Calendar button is aria-hidden, so we use CSS selector
  const calendarButton = dateTimeInputElement.locator('ix-icon-button').first();

  await calendarButton.click();
  await expect(
    dateTimeInputElement.getByRole('button', { name: 'Done' })
  ).toBeVisible();

  await calendarButton.click();
  await expect(
    dateTimeInputElement.getByRole('button', { name: 'Done' })
  ).not.toBeVisible();
});

regressionTest(
  'calendar button hidden when readonly',
  async ({ mount, page }) => {
    await mount(
      `<ix-datetime-input value="2024/05/05 09:10:11" readonly></ix-datetime-input>`
    );

    const dateTimeInputElement = page.locator('ix-datetime-input');
    const calendarButton = dateTimeInputElement
      .locator('ix-icon-button')
      .first();
    await expect(calendarButton).toHaveClass(/calendar-hidden/);
  }
);

regressionTest(
  'calendar button disabled when disabled',
  async ({ mount, page }) => {
    await mount(
      `<ix-datetime-input value="2024/05/05 09:10:11" disabled></ix-datetime-input>`
    );

    const dateTimeInputElement = page.locator('ix-datetime-input');
    const input = dateTimeInputElement.getByRole('textbox');
    const calendarButton = dateTimeInputElement
      .locator('ix-icon-button')
      .first();

    await expect(input).toBeDisabled();
    await expect(calendarButton).toHaveClass(/calendar-hidden/);
  }
);

regressionTest('select date and time by input', async ({ mount, page }) => {
  await mount(
    `<ix-datetime-input value="2024/05/05 09:10:11"></ix-datetime-input>`
  );
  const dateTimeInputElement = page.locator('ix-datetime-input');
  await expect(dateTimeInputElement).toHaveAttribute('hydrated');

  const input = dateTimeInputElement.getByRole('textbox');
  await input.fill('2025/10/10 14:30:45');
  await expect(dateTimeInputElement).toHaveAttribute(
    'value',
    '2025/10/10 14:30:45'
  );

  await input.focus();
  await page.keyboard.press('ArrowDown');

  await expect(
    dateTimeInputElement.getByRole('button', { name: 'Done' })
  ).toBeVisible();

  // Use getByLabel to find by aria-label (day cells are divs, not buttons)
  const selectedDay = dateTimeInputElement.getByLabel(/^10\s.+$/);
  await expect(selectedDay).toHaveClass(/selected/);

  const selectedHour = dateTimeInputElement.getByRole('option', {
    name: 'hr: 14',
  });
  await expect(selectedHour).toHaveClass(/selected/);
});

regressionTest(
  'valid input keeps dropdown open (no auto-close)',
  async ({ mount, page }) => {
    await mount(
      `<ix-datetime-input value="2024/05/05 09:10:11"></ix-datetime-input>`
    );

    const dateTimeInputElement = page.locator('ix-datetime-input');
    const input = dateTimeInputElement.getByRole('textbox');
    // Calendar button is aria-hidden, so we use CSS selector
    const calendarButton = dateTimeInputElement
      .locator('ix-icon-button')
      .first();

    await calendarButton.click();
    await expect(
      dateTimeInputElement.getByRole('button', { name: 'Done' })
    ).toBeVisible();

    await input.fill('2025/10/10 14:30:45');
    await expect(
      dateTimeInputElement.getByRole('button', { name: 'Done' })
    ).toBeVisible();
    await expect(dateTimeInputElement).toHaveAttribute(
      'value',
      '2025/10/10 14:30:45'
    );
  }
);

regressionTest('invalid input shows error', async ({ mount, page }) => {
  await mount(
    `<ix-datetime-input value="2024/05/05 09:10:11"></ix-datetime-input>`
  );

  const dateTimeInput = page.locator('ix-datetime-input');
  const dateTimeAccessor = await createAccessor(dateTimeInput);
  const input = dateTimeInput.getByRole('textbox');
  await input.fill('invalid-datetime');

  await expect(input).toHaveClass(/is-invalid/);
  await dateTimeAccessor.expectToHaveErrorMessage('Date time is not valid');
});

regressionTest(
  'novalidate form leaves parse error feedback to the consumer',
  async ({ mount, page }) => {
    await mount(
      `<form novalidate><ix-datetime-input info-text="Info text"></ix-datetime-input></form>`
    );
    const host = page.locator('ix-datetime-input');
    const input = host.locator('input').first();
    const fieldWrapperText = (text: string) =>
      host
        .locator('ix-field-wrapper')
        .locator('ix-typography')
        .filter({ hasText: text });

    await host.evaluate((el: HTMLElement) => {
      el.addEventListener('validityStateChange', (event: Event) => {
        const { detail } = event as CustomEvent<Partial<ValidityState>>;
        if (detail?.patternMismatch || detail?.typeMismatch) {
          el.dataset.parseErrorEmitted = 'true';
        }
      });
    });

    await input.fill('abc');
    await input.blur();

    // The parse error is still reported so consumers can validate themselves
    await expect(host).toHaveAttribute('data-parse-error-emitted', 'true');

    await host.evaluate((el) => el.classList.add('ix-info'));
    await expect(fieldWrapperText('Info text')).toBeVisible();
    await expect(fieldWrapperText('Date time is not valid')).toBeHidden();

    // Without `invalid-text` the built-in message is the fallback
    await host.evaluate((el) => el.classList.replace('ix-info', 'ix-invalid'));
    await expect(fieldWrapperText('Date time is not valid')).toBeVisible();

    // An empty `invalid-text` opts out of the fallback
    await host.evaluate((el) => el.setAttribute('invalid-text', ''));
    await expect(fieldWrapperText('Date time is not valid')).toBeHidden();

    await host.evaluate((el) =>
      el.setAttribute('invalid-text', 'Consumer error')
    );
    await expect(fieldWrapperText('Consumer error')).toBeVisible();
  }
);

regressionTest(
  'keeps consumer invalid state when a parse error is resolved',
  async ({ mount, page }) => {
    // `novalidate` keeps built-in validation from restoring the state on its own
    await mount(
      `<form novalidate><ix-datetime-input class="ix-invalid" invalid-text="Consumer error"></ix-datetime-input></form>`
    );
    const host = page.locator('ix-datetime-input');
    const input = host.locator('input').first();
    const consumerError = host
      .locator('ix-field-wrapper')
      .locator('ix-typography')
      .filter({ hasText: 'Consumer error' });

    await input.fill('abc');
    await input.blur();
    await expect(consumerError).toBeVisible();

    await host.evaluate((el: HTMLElement) => {
      el.addEventListener('validityStateChange', (event: Event) => {
        if (!(event as CustomEvent).detail.typeMismatch) {
          el.dataset.resolved = 'true';
        }
      });
    });
    await input.fill('2024/05/05 09:10:11');
    await input.blur();
    await expect(host).toHaveAttribute('data-resolved', 'true');
    await waitForRender(page);

    await expect(consumerError).toBeVisible();
  }
);

regressionTest('select date and time by focus', async ({ mount, page }) => {
  await mount(
    `<ix-datetime-input value="2024/05/05 09:10:11"></ix-datetime-input>`
  );
  const dateTimeInputElement = page.locator('ix-datetime-input');
  await expect(dateTimeInputElement).toHaveAttribute('hydrated');

  const dateTimeInput = await createAccessor(dateTimeInputElement);
  const input = dateTimeInputElement.getByRole('textbox');
  await input.focus();

  await page.keyboard.press('ArrowDown');
  await dateTimeInput.expectCalendarToBeVisible();

  await dateTimeInput.selectDay(20);
  await dateTimeInput.selectTime(15, 45, 30);
  await dateTimeInput.confirm();

  await expect(dateTimeInputElement).toHaveAttribute(
    'value',
    '2024/05/20 15:45:30'
  );
  await expect(
    dateTimeInputElement.getByRole('button', { name: 'Done' })
  ).not.toBeVisible();
});

regressionTest('select date and time from picker', async ({ mount, page }) => {
  await mount(
    `<ix-datetime-input value="2024/05/05 09:10:11"></ix-datetime-input>`
  );

  const dateTimeInputElement = page.locator('ix-datetime-input');

  const dateTimeAccessor = await createAccessor(dateTimeInputElement);
  await dateTimeAccessor.openByCalendar();

  await dateTimeAccessor.selectDay(15);
  await dateTimeAccessor.selectTime(14, 30, 45);
  await dateTimeAccessor.confirm();

  const dateTimeInput = page.locator('ix-datetime-input');
  await expect(dateTimeInput).toHaveAttribute('value', '2024/05/15 14:30:45');

  await expect(
    dateTimeInput.getByRole('button', { name: 'Done' })
  ).not.toBeVisible();
});

regressionTest.describe('displayFormat', () => {
  regressionTest(
    'displays the value in displayFormat without changing it',
    async ({ mount, page }) => {
      await mount(
        `<ix-datetime-input value="2099/03/04 09:10:11" display-format="yy/LL/dd HH:mm"></ix-datetime-input>`
      );
      const dateTimeInput = page.locator('ix-datetime-input');

      await expect(dateTimeInput.getByRole('textbox')).toHaveValue(
        '99/03/04 09:10'
      );
      await expect(dateTimeInput).toHaveAttribute(
        'value',
        '2099/03/04 09:10:11'
      );
    }
  );

  regressionTest(
    'keeps the century when a date is selected in the picker',
    async ({ mount, page }) => {
      await mount(
        `<ix-datetime-input value="2099/05/05 09:10:11" display-format="yy/LL/dd HH:mm"></ix-datetime-input>`
      );
      const dateTimeInput = page.locator('ix-datetime-input');
      const accessor = await createAccessor(dateTimeInput);

      await accessor.openByCalendar();
      await accessor.selectDay(15);
      await accessor.selectTime(14, 30, 45);
      await accessor.confirm();

      await expect(dateTimeInput).toHaveAttribute(
        'value',
        '2099/05/15 14:30:45'
      );
      await expect(dateTimeInput.getByRole('textbox')).toHaveValue(
        '99/05/15 14:30'
      );
    }
  );

  regressionTest('converts typed text into format', async ({ mount, page }) => {
    await mount(
      `<ix-datetime-input value="2024/05/05 09:10:11" display-format="dd.LL.yyyy HH:mm:ss"></ix-datetime-input>`
    );
    const dateTimeInput = page.locator('ix-datetime-input');
    const input = dateTimeInput.getByRole('textbox');

    await input.fill('15.05.2024 14:30:45');

    await expect(dateTimeInput).toHaveAttribute('value', '2024/05/15 14:30:45');
    await expect(input).toHaveValue('15.05.2024 14:30:45');
  });

  regressionTest(
    'keeps units missing in displayFormat when typing',
    async ({ mount, page }) => {
      await mount(
        `<ix-datetime-input value="2099/03/04 09:10:11" display-format="yy/LL/dd HH:mm"></ix-datetime-input>`
      );
      const dateTimeInput = page.locator('ix-datetime-input');
      const input = dateTimeInput.getByRole('textbox');

      await expect(dateTimeInput).toHaveAttribute('hydrated');
      await input.fill('99/03/04 09:1');
      await input.fill('99/03/04 09:15');

      await expect(dateTimeInput).toHaveAttribute(
        'value',
        '2099/03/04 09:15:11'
      );
      await expect(input).toHaveValue('99/03/04 09:15');
    }
  );

  regressionTest(
    'keeps invalid typed text as value',
    async ({ mount, page }) => {
      await mount(
        `<ix-datetime-input value="2024/05/05 09:10:11" display-format="dd.LL.yyyy HH:mm:ss"></ix-datetime-input>`
      );
      const dateTimeInput = page.locator('ix-datetime-input');
      const dateTimeAccessor = await createAccessor(dateTimeInput);
      const input = dateTimeInput.getByRole('textbox');

      await input.fill('15.05.');

      await expect(dateTimeInput).toHaveAttribute('value', '15.05.');
      await expect(input).toHaveValue('15.05.');
      await expect(input).toHaveClass(/is-invalid/);
      await dateTimeAccessor.expectToHaveErrorMessage('Date time is not valid');
    }
  );

  regressionTest(
    'rejects typed text which does not match displayFormat',
    async ({ mount, page }) => {
      await mount(
        `<ix-datetime-input value="2099/03/04 09:10:11" display-format="yy/LL/dd HH:mm"></ix-datetime-input>`
      );
      const dateTimeInput = page.locator('ix-datetime-input');
      const dateTimeAccessor = await createAccessor(dateTimeInput);
      const input = dateTimeInput.getByRole('textbox');

      await input.fill('2099/03/04 09:15:11');

      await expect(input).toHaveClass(/is-invalid/);
      await dateTimeAccessor.expectToHaveErrorMessage('Date time is not valid');
    }
  );

  regressionTest(
    'revalidates rejected text when displayFormat changes',
    async ({ mount, page }) => {
      await mount(
        `<ix-datetime-input value="2099/03/04 09:10:11" display-format="yy/LL/dd HH:mm"></ix-datetime-input>`
      );
      const dateTimeInput = page.locator('ix-datetime-input');
      const input = dateTimeInput.getByRole('textbox');

      await input.fill('2099/03/04 09:15:11');
      await expect(input).toHaveClass(/is-invalid/);

      await dateTimeInput.evaluate((el: HTMLIxDatetimeInputElement) => {
        el.displayFormat = 'dd.LL.yyyy HH:mm:ss';
      });

      await expect(input).toHaveValue('04.03.2099 09:15:11');
      await expect(input).not.toHaveClass(/is-invalid/);
    }
  );

  regressionTest(
    'shows typed text in displayFormat on blur',
    async ({ mount, page }) => {
      await mount(
        `<ix-datetime-input value="2099/03/04 09:10:11" display-format="d.L.yy H:mm"></ix-datetime-input>`
      );
      const dateTimeInput = page.locator('ix-datetime-input');
      const input = dateTimeInput.getByRole('textbox');

      await expect(dateTimeInput).toHaveAttribute('hydrated');
      await input.fill('03.04.99 09:05');

      await expect(dateTimeInput).toHaveAttribute(
        'value',
        '2099/04/03 09:05:11'
      );
      await expect(input).toHaveValue('03.04.99 09:05');

      await input.blur();

      await expect(input).toHaveValue('3.4.99 9:05');
      await expect(dateTimeInput).toHaveAttribute(
        'value',
        '2099/04/03 09:05:11'
      );
    }
  );

  regressionTest(
    'keeps invalid typed text on blur',
    async ({ mount, page }) => {
      await mount(
        `<ix-datetime-input value="2099/03/04 09:10:11" display-format="d.L.yy H:mm"></ix-datetime-input>`
      );
      const dateTimeInput = page.locator('ix-datetime-input');
      const input = dateTimeInput.getByRole('textbox');

      await expect(dateTimeInput).toHaveAttribute('hydrated');
      await input.fill('3.4.999 9:05');
      await input.blur();

      await expect(input).toHaveValue('3.4.999 9:05');
      await expect(input).toHaveClass(/is-invalid/);
    }
  );

  regressionTest(
    'updates the text when displayFormat changes',
    async ({ mount, page }) => {
      await mount(
        `<ix-datetime-input value="2099/03/04 09:10:11" display-format="yy/LL/dd HH:mm"></ix-datetime-input>`
      );
      const dateTimeInput = page.locator('ix-datetime-input');
      const input = dateTimeInput.getByRole('textbox');

      await expect(input).toHaveValue('99/03/04 09:10');
      await dateTimeInput.evaluate((el: HTMLIxDatetimeInputElement) => {
        el.displayFormat = 'dd.LL.yyyy HH:mm:ss';
      });

      await expect(input).toHaveValue('04.03.2099 09:10:11');
      await expect(dateTimeInput).toHaveAttribute(
        'value',
        '2099/03/04 09:10:11'
      );
    }
  );

  regressionTest(
    'does not emit valueChange when displayFormat changes',
    async ({ mount, page }) => {
      await mount(
        `<ix-datetime-input value="2099/03/04 09:10:11" display-format="yy/LL/dd HH:mm"></ix-datetime-input>`
      );
      const dateTimeInput = page.locator('ix-datetime-input');
      const input = dateTimeInput.getByRole('textbox');

      await expect(dateTimeInput).toHaveAttribute('hydrated');
      await dateTimeInput.evaluate((el: HTMLIxDatetimeInputElement) => {
        el.addEventListener('valueChange', () => {
          el.dataset.valueChangeCount = `${Number(el.dataset.valueChangeCount ?? 0) + 1}`;
        });
        el.displayFormat = 'dd.LL.yyyy HH:mm:ss';
      });

      await expect(input).toHaveValue('04.03.2099 09:10:11');
      await expect(dateTimeInput).not.toHaveAttribute(
        'data-value-change-count'
      );
    }
  );
});

regressionTest(
  'validates the value when format changes',
  async ({ mount, page }) => {
    await mount(
      `<ix-datetime-input value="2024/05/05 09:10:11"></ix-datetime-input>`
    );
    const dateTimeInput = page.locator('ix-datetime-input');
    const input = dateTimeInput.getByRole('textbox');

    await expect(dateTimeInput).toHaveAttribute('hydrated');
    await expect(input).not.toHaveClass(/is-invalid/);

    await dateTimeInput.evaluate((el: HTMLIxDatetimeInputElement) => {
      el.format = 'dd.LL.yyyy HH:mm:ss';
    });

    await expect(input).toHaveClass(/is-invalid/);
  }
);

regressionTest(
  'does not leak picker events to the host',
  async ({ mount, page }) => {
    await mount(
      `<ix-datetime-input value="2024/05/05 09:10:11" require-confirmation></ix-datetime-input>`
    );

    const dateTimeInput = page.locator('ix-datetime-input');
    const dateTimeAccessor = await createAccessor(dateTimeInput);
    const events = await recordEvents(dateTimeInput, [
      'dateChange',
      'timeChange',
      'dateSelect',
      'dateCancel',
      'ixChange',
    ]);

    await dateTimeAccessor.openByCalendar();
    await dateTimeAccessor.selectDay(15);
    await dateTimeInput.getByTestId('cancel').click();
    await expect(dateTimeInput.getByTestId('cancel')).not.toBeVisible();

    await dateTimeAccessor.openByCalendar();
    await dateTimeAccessor.selectDay(15);
    await dateTimeAccessor.selectTime(14, 30, 45);
    await dateTimeInput.getByRole('button', { name: 'Confirm' }).click();

    await expect
      .poll(events)
      .toEqual([{ type: 'ixChange', detail: '2024/05/15 14:30:45' }]);
  }
);

regressionTest(
  'emits ixChange on blur when value changed',
  async ({ mount, page }) => {
    await mount(
      `<ix-datetime-input format="yyyy/LL/dd HH:mm:ss" value="2024/05/05 09:10:11"></ix-datetime-input>`
    );

    const dateTimeInput = page.locator('ix-datetime-input');
    const input = dateTimeInput.getByRole('textbox');

    const ixChangePromise = dateTimeInput.evaluate((el) => {
      return new Promise<string | undefined>((resolve) => {
        el.addEventListener(
          'ixChange',
          ((e: CustomEvent) => resolve(e.detail)) as EventListener,
          { once: true }
        );
      });
    });

    await input.focus();
    await input.fill('2024/06/20 16:45:00');
    await input.blur();

    const emittedValue = await ixChangePromise;
    expect(emittedValue).toBe('2024/06/20 16:45:00');
  }
);

regressionTest(
  'applies every datetime picked and emits ixChange once the picker closes',
  async ({ mount, page }) => {
    await mount(
      `<ix-datetime-input format="yyyy/LL/dd HH:mm:ss" value="2024/05/05 09:10:11"></ix-datetime-input>`
    );

    const dateTimeInputElement = page.locator('ix-datetime-input');
    const dateTimeAccessor = await createAccessor(dateTimeInputElement);
    const events = await recordEvents(dateTimeInputElement, [
      'ixChange',
      'valueChange',
    ]);

    await dateTimeAccessor.openByCalendar();
    await dateTimeAccessor.selectDay(15);
    await expect
      .poll(async () => (await events()).at(-1))
      .toEqual({ type: 'valueChange', detail: '2024/05/15 09:10:11' });

    await dateTimeAccessor.selectTime(14, 30, 45);
    await expect
      .poll(async () => (await events()).at(-1))
      .toEqual({ type: 'valueChange', detail: '2024/05/15 14:30:45' });
    expect((await events()).filter(({ type }) => type === 'ixChange')).toEqual(
      []
    );

    await dateTimeAccessor.confirm();

    await expect
      .poll(async () =>
        (await events()).filter(({ type }) => type === 'ixChange')
      )
      .toEqual([{ type: 'ixChange', detail: '2024/05/15 14:30:45' }]);
  }
);

regressionTest(
  'does not emit ixChange when picker closed without changes',
  async ({ mount, page }) => {
    await mount(
      `<ix-datetime-input value="2024/05/05 09:10:11"></ix-datetime-input>`
    );

    const dateTimeInput = page.locator('ix-datetime-input');
    const calendarButton = dateTimeInput.locator('ix-icon-button').first();

    // Set up event listener that stores flag on the element itself
    await dateTimeInput.evaluate((el: DateTimeInputElementWithEventFlag) => {
      el._changeEventFired = false;
      el.addEventListener('ixChange', () => {
        el._changeEventFired = true;
      });
    });

    await calendarButton.click();
    await expect(
      dateTimeInput.getByRole('button', { name: 'Done' })
    ).toBeVisible();

    // Close picker without confirming (press Escape key)
    await page.keyboard.press('Escape');
    await expect(
      dateTimeInput.getByRole('button', { name: 'Done' })
    ).not.toBeVisible();

    // Wait a bit to ensure no event is fired
    await page.waitForTimeout(100);

    const eventFired = await dateTimeInput.evaluate(
      (el: DateTimeInputElementWithEventFlag) => el._changeEventFired
    );
    expect(eventFired).toBe(false);
  }
);

regressionTest(
  'does not emit ixChange on blur when value unchanged',
  async ({ mount, page }) => {
    await mount(
      `<ix-datetime-input value="2024/05/05 09:10:11"></ix-datetime-input>`
    );

    const dateTimeInput = page.locator('ix-datetime-input');
    const input = dateTimeInput.getByRole('textbox');

    // Set up event listener that stores flag on the element itself
    await dateTimeInput.evaluate((el: DateTimeInputElementWithEventFlag) => {
      el._changeEventFired = false;
      el.addEventListener('ixChange', () => {
        el._changeEventFired = true;
      });
    });

    // Focus and blur without changing value
    await input.focus();
    await page.waitForTimeout(50);
    await input.blur();
    await page.waitForTimeout(100);

    const eventFired = await dateTimeInput.evaluate(
      (el: DateTimeInputElementWithEventFlag) => el._changeEventFired
    );
    expect(eventFired).toBe(false);
  }
);

regressionTest(
  'does not emit ixChange when picker opened and toggled via calendar button',
  async ({ mount, page }) => {
    await mount(
      `<ix-datetime-input value="2024/05/05 09:10:11"></ix-datetime-input>`
    );

    const dateTimeInput = page.locator('ix-datetime-input');
    const calendarButton = dateTimeInput.locator('ix-icon-button').first();

    // Set up event listener that stores flag on the element itself
    await dateTimeInput.evaluate((el: DateTimeInputElementWithEventFlag) => {
      el._changeEventFired = false;
      el.addEventListener('ixChange', () => {
        el._changeEventFired = true;
      });
    });

    // Open picker
    await calendarButton.click();
    await expect(
      dateTimeInput.getByRole('button', { name: 'Done' })
    ).toBeVisible();

    // Close picker by clicking calendar button again (toggle off)
    await calendarButton.click();
    await expect(
      dateTimeInput.getByRole('button', { name: 'Done' })
    ).not.toBeVisible();

    // Wait to ensure no event is fired
    await page.waitForTimeout(100);

    const eventFired = await dateTimeInput.evaluate(
      (el: DateTimeInputElementWithEventFlag) => el._changeEventFired
    );
    expect(eventFired).toBe(false);
  }
);

regressionTest('picker syncs with input value', async ({ mount, page }) => {
  await mount(
    `<ix-datetime-input value="2024/05/15 14:30:45"></ix-datetime-input>`
  );

  const dateTimeInputElement = page.locator('ix-datetime-input');
  const dateTimeAccessor = await createAccessor(dateTimeInputElement);
  await dateTimeAccessor.openByCalendar();
  // Use getByLabel to find by aria-label (day cells are divs, not buttons)
  const selectedDay = dateTimeInputElement.getByRole('gridcell', {
    name: '15 May',
  });
  await expect(selectedDay).toHaveClass(/selected/);

  const hourElement = dateTimeInputElement.getByRole('option', {
    name: 'hr: 14',
  });
  const minuteElement = dateTimeInputElement.getByRole('option', {
    name: 'min: 30',
  });
  const secondElement = dateTimeInputElement.getByRole('option', {
    name: 'sec: 45',
  });

  await expect(hourElement).toHaveClass(/selected/);
  await expect(minuteElement).toHaveClass(/selected/);
  await expect(secondElement).toHaveClass(/selected/);
});

regressionTest('input changes reflect in picker', async ({ mount, page }) => {
  await mount(
    `<ix-datetime-input value="2024/05/05 09:10:11"></ix-datetime-input>`
  );

  const dateTimeInputElement = page.locator('ix-datetime-input');
  const dateTimeAccessor = await createAccessor(dateTimeInputElement);
  const input = dateTimeInputElement.getByRole('textbox');

  await input.fill('2024/05/20 15:45:30');

  await expect(dateTimeInputElement).toHaveAttribute(
    'value',
    '2024/05/20 15:45:30'
  );

  await dateTimeAccessor.openByCalendar();

  const selectedDay = dateTimeInputElement.getByLabel('20 May');
  await expect(selectedDay).toHaveClass(/selected/);

  const hourElement = dateTimeInputElement.getByRole('option', {
    name: 'hr: 15',
  });
  const minuteElement = dateTimeInputElement.getByRole('option', {
    name: 'min: 45',
  });
  const secondElement = dateTimeInputElement.getByRole('option', {
    name: 'sec: 30',
  });

  await expect(hourElement).toHaveClass(/selected/);
  await expect(minuteElement).toHaveClass(/selected/);
  await expect(secondElement).toHaveClass(/selected/);
});

regressionTest('invalid date format shows error', async ({ mount, page }) => {
  await mount(
    `<ix-datetime-input value="2024/05/05 09:10:11"></ix-datetime-input>`
  );

  const dateTimeInput = page.locator('ix-datetime-input');
  const dateTimeAccessor = await createAccessor(dateTimeInput);
  const input = dateTimeInput.getByRole('textbox');
  await input.fill('2025/13/45 25:70:99');

  await expect(input).toHaveClass(/is-invalid/);
  await dateTimeAccessor.expectToHaveErrorMessage('Date time is not valid');
});

regressionTest('validates minDate constraint', async ({ mount, page }) => {
  await mount(`
    <ix-datetime-input
      value="2024/01/10 10:00:00"
      min-date="2024/01/20"
    ></ix-datetime-input>
  `);

  const dateTimeInput = page.locator('ix-datetime-input');
  const input = dateTimeInput.getByRole('textbox');
  await expect(input).toHaveClass(/is-invalid/);
});

regressionTest('validates maxDate constraint', async ({ mount, page }) => {
  await mount(`
    <ix-datetime-input
      value="2024/12/25 10:00:00"
      max-date="2024/12/20"
    ></ix-datetime-input>
  `);

  const dateTimeInput = page.locator('ix-datetime-input');
  const input = dateTimeInput.getByRole('textbox');
  await expect(input).toHaveClass(/is-invalid/);
});

regressionTest(
  'validates minDate with date boundary',
  async ({ mount, page }) => {
    await mount(`
    <ix-datetime-input
      value="2024/01/19 23:59:59"
      min-date="2024/01/20"
    ></ix-datetime-input>
  `);

    const dateTimeInput = page.locator('ix-datetime-input');
    const input = dateTimeInput.getByRole('textbox');
    await expect(input).toHaveClass(/is-invalid/);
  }
);

regressionTest(
  'validates maxDate with date boundary',
  async ({ mount, page }) => {
    await mount(`
    <ix-datetime-input
      value="2024/12/20 23:59:59"
      max-date="2024/12/20"
    ></ix-datetime-input>
  `);

    const dateTimeInput = page.locator('ix-datetime-input');
    const input = dateTimeInput.getByRole('textbox');
    await expect(input).not.toHaveClass(/is-invalid/);
  }
);

regressionTest(
  'validates minDate with date-only format',
  async ({ mount, page }) => {
    await mount(`
    <ix-datetime-input
      value="2024/01/15 10:00:00"
      min-date="2024/01/20"
    ></ix-datetime-input>
  `);

    const dateTimeInput = page.locator('ix-datetime-input');
    const input = dateTimeInput.getByRole('textbox');
    await expect(input).toHaveClass(/is-invalid/);
  }
);

regressionTest(
  'picker disables calendar days outside minDate and maxDate',
  async ({ mount, page }) => {
    await mount(`
    <ix-datetime-input
      value="2026/04/25 14:00:00"
      min-date="2026/04/20"
      max-date="2026/04/29"
    ></ix-datetime-input>
  `);

    const dateTimeInput = page.locator('ix-datetime-input');
    const acc = await createAccessor(dateTimeInput);

    await acc.openByCalendar();
    await expect(
      dateTimeInput.getByRole('gridcell', { name: /^15\s.+/ })
    ).toHaveClass(/disabled/);
    await expect(
      dateTimeInput.getByRole('gridcell', { name: /^30\s.+/ })
    ).toHaveClass(/disabled/);
  }
);

regressionTest(
  'picker confirm updates value with date and time bounds',
  async ({ mount, page }) => {
    await mount(`
      <ix-datetime-input
        value="2026/03/10 14:30:00"
        format="yyyy/LL/dd HH:mm:ss"
        min-date="2026/03/01"
        max-date="2026/03/31"
        min-time="09:00:00"
        max-time="18:00:00"
        label="Appointment"
      ></ix-datetime-input>
    `);

    const dateTimeInput = page.locator('ix-datetime-input');
    const input = dateTimeInput.getByRole('textbox');
    const acc = await createAccessor(dateTimeInput);

    await expectNestedDatetimePickerFormats(
      dateTimeInput,
      'yyyy/LL/dd',
      'HH:mm:ss'
    );
    await expect(input).toHaveValue('2026/03/10 14:30:00');
    await expect(dateTimeInput.getByText('Appointment')).toBeVisible();

    await acc.openByCalendar();
    await acc.selectDay(20);
    await acc.selectTime(16, 45, 30);
    await acc.confirm();

    await expect(dateTimeInput).toHaveAttribute('value', '2026/03/20 16:45:30');
    await expect(input).toHaveValue('2026/03/20 16:45:30');
    await expect(input).not.toHaveClass(/is-invalid/);
  }
);

regressionTest(
  'minTime and maxTime constrain time on every day',
  async ({ mount, page }) => {
    await mount(`
    <ix-datetime-input
      value="2026/02/15 14:00:00"
      min-time="13:00:00"
      max-time="17:30:00"
      label="Meeting time"
    ></ix-datetime-input>
  `);

    const dateTimeInput = page.locator('ix-datetime-input');
    const input = dateTimeInput.getByRole('textbox');
    const acc = await createAccessor(dateTimeInput);

    await expectNestedDatetimePickerFormats(
      dateTimeInput,
      'yyyy/LL/dd',
      'HH:mm:ss'
    );
    await expect(dateTimeInput.getByText('Meeting time')).toBeVisible();
    await expect(input).not.toHaveClass(/is-invalid/);

    await acc.openByCalendar();
    await expect(
      dateTimeInput.getByRole('option', { name: 'hr: 12', exact: true })
    ).toBeDisabled();
    await page.keyboard.press('Escape');
    await input.fill('2026/02/15 12:00:00');
    await expect(dateTimeInput).toHaveAttribute('value', '2026/02/15 12:00:00');
    await expect(input).toHaveClass(/is-invalid/);

    await acc.openByCalendar();
    await acc.selectTime(14, 30, 0);
    await acc.confirm();
    await expect(dateTimeInput).toHaveAttribute('value', '2026/02/15 14:30:00');
    await expect(input).not.toHaveClass(/is-invalid/);
  }
);

regressionTest(
  'minTime with non-zero minutes: typed value before min is invalid',
  async ({ mount, page }) => {
    await mount(`
    <ix-datetime-input
      value="2026/04/28 14:00:00"
      min-time="13:10:00"
      max-time="17:30:00"
    ></ix-datetime-input>
  `);

    const dateTimeInput = page.locator('ix-datetime-input');
    const input = dateTimeInput.getByRole('textbox');

    await expect(input).not.toHaveClass(/is-invalid/);

    await input.fill('2026/04/28 13:05:00');
    await expect(input).toHaveClass(/is-invalid/);

    await input.fill('2026/04/28 13:10:00');
    await expect(input).not.toHaveClass(/is-invalid/);
  }
);

regressionTest(
  'minTime with non-zero minutes: hours before min hour disabled in picker',
  async ({ mount, page }) => {
    await mount(`
    <ix-datetime-input
      value="2026/04/28 14:00:00"
      min-time="13:10:00"
      max-time="17:30:00"
    ></ix-datetime-input>
  `);

    const dateTimeInput = page.locator('ix-datetime-input');
    const acc = await createAccessor(dateTimeInput);

    await acc.openByCalendar();

    await expect(
      dateTimeInput.getByRole('option', { name: 'hr: 12', exact: true })
    ).toBeDisabled();
    await expect(
      dateTimeInput.getByRole('option', { name: 'hr: 13', exact: true })
    ).not.toBeDisabled();
  }
);

regressionTest(
  'constraint-invalid value: picker time matches input after reopen',
  async ({ mount, page }) => {
    await mount(`
    <ix-datetime-input
      value="2026/04/28 14:00:00"
      min-time="13:10:00"
      max-time="17:30:00"
    ></ix-datetime-input>
  `);

    const dateTimeInput = page.locator('ix-datetime-input');
    const input = dateTimeInput.getByRole('textbox');
    const acc = await createAccessor(dateTimeInput);

    await input.fill('2026/04/28 13:00:00');
    await expect(input).toHaveClass(/is-invalid/);
    await expect(input).toHaveValue('2026/04/28 13:00:00');

    await acc.openByCalendar();
    await expect(
      dateTimeInput.getByRole('option', { name: 'hr: 13', exact: true })
    ).toHaveClass(/selected/);
  }
);

regressionTest(
  'typed max-window edge: 17:30 valid, 17:31 and 18:00 invalid (13:10–17:30)',
  async ({ mount, page }) => {
    await mount(`
    <ix-datetime-input
      value="2026/04/28 14:00:00"
      min-time="13:10:00"
      max-time="17:30:00"
      label="Preview parity"
    ></ix-datetime-input>
  `);

    const dateTimeInput = page.locator('ix-datetime-input');
    const input = dateTimeInput.getByRole('textbox');
    await expect(input).not.toHaveClass(/is-invalid/);

    await input.fill('2026/04/28 17:30:00');
    await expect(input).not.toHaveClass(/is-invalid/);

    await input.fill('2026/04/28 17:31:00');
    await expect(input).toHaveClass(/is-invalid/);

    await input.fill('2026/04/28 18:00:00');
    await expect(input).toHaveClass(/is-invalid/);
  }
);

regressionTest(
  'picker: hour 18 disabled; confirm 17:30 valid (13:10–17:30)',
  async ({ mount, page }) => {
    await mount(`
    <ix-datetime-input
      value="2026/04/28 14:00:00"
      min-time="13:10:00"
      max-time="17:30:00"
    ></ix-datetime-input>
  `);

    const dateTimeInput = page.locator('ix-datetime-input');
    const input = dateTimeInput.getByRole('textbox');
    const acc = await createAccessor(dateTimeInput);

    await acc.openByCalendar();
    await expect(
      dateTimeInput.getByRole('option', { name: 'hr: 18', exact: true })
    ).toBeDisabled();
    await acc.selectTime(17, 30, 0);
    await acc.confirm();
    await expect(dateTimeInput).toHaveAttribute('value', '2026/04/28 17:30:00');
    await expect(input).not.toHaveClass(/is-invalid/);
  }
);

regressionTest(
  'minTime and maxTime apply on another calendar day (May, no minDate)',
  async ({ mount, page }) => {
    await mount(`
    <ix-datetime-input
      value="2026/05/01 14:00:00"
      min-time="13:10:00"
      max-time="17:30:00"
      label="Other day"
    ></ix-datetime-input>
  `);

    const dateTimeInput = page.locator('ix-datetime-input');
    const input = dateTimeInput.getByRole('textbox');
    const acc = await createAccessor(dateTimeInput);

    await expect(input).not.toHaveClass(/is-invalid/);
    await acc.openByCalendar();
    await expect(
      dateTimeInput.getByRole('option', { name: 'hr: 12', exact: true })
    ).toBeDisabled();
    await expect(
      dateTimeInput.getByRole('option', { name: 'hr: 18', exact: true })
    ).toBeDisabled();

    await acc.selectTime(16, 0, 0);
    await acc.confirm();
    await expect(dateTimeInput).toHaveAttribute('value', '2026/05/01 16:00:00');
    await expect(input).not.toHaveClass(/is-invalid/);
  }
);

regressionTest(
  'with hour 13 selected, minutes before 10 are disabled (13:10–17:30)',
  async ({ mount, page }) => {
    await mount(`
    <ix-datetime-input
      value="2026/04/28 14:00:00"
      min-time="13:10:00"
      max-time="17:30:00"
    ></ix-datetime-input>
  `);

    const dateTimeInput = page.locator('ix-datetime-input');
    const acc = await createAccessor(dateTimeInput);

    await acc.openByCalendar();
    await dateTimeInput
      .getByRole('option', { name: 'hr: 13', exact: true })
      .click();
    await expect(
      dateTimeInput.getByRole('option', { name: 'min: 5', exact: true })
    ).toBeDisabled();
    await expect(
      dateTimeInput.getByRole('option', { name: 'min: 10', exact: true })
    ).not.toBeDisabled();
  }
);

regressionTest(
  'minTime and maxTime apply on minDate and maxDate only',
  async ({ mount, page }) => {
    await mount(`
    <ix-datetime-input
      value="2026/02/15 14:00:00"
      min-date="2026/02/01"
      max-date="2026/02/28"
      min-time="13:00:00"
      max-time="17:30:00"
      label="Availability"
    ></ix-datetime-input>
  `);

    const dateTimeInput = page.locator('ix-datetime-input');
    const input = dateTimeInput.getByRole('textbox');
    const acc = await createAccessor(dateTimeInput);

    await expectNestedDatetimePickerFormats(
      dateTimeInput,
      'yyyy/LL/dd',
      'HH:mm:ss'
    );
    await expect(dateTimeInput.getByText('Availability')).toBeVisible();
    await expect(input).not.toHaveClass(/is-invalid/);

    await acc.openByCalendar();
    await acc.selectTime(12, 0, 0);
    await acc.confirm();
    await expect(dateTimeInput).toHaveAttribute('value', '2026/02/15 12:00:00');
    await expect(input).not.toHaveClass(/is-invalid/);

    await input.fill('2026/02/01 12:00:00');
    await expect(dateTimeInput).toHaveAttribute('value', '2026/02/01 12:00:00');
    await expect(input).toHaveClass(/is-invalid/);

    await input.fill('2026/02/28 18:00:00');
    await expect(dateTimeInput).toHaveAttribute('value', '2026/02/28 18:00:00');
    await expect(input).toHaveClass(/is-invalid/);
  }
);

regressionTest('minTime without maxTime', async ({ mount, page }) => {
  await mount(`
    <ix-datetime-input
      value="2026/02/15 23:00:00"
      min-time="13:00:00"
      label="Earliest start"
    ></ix-datetime-input>
  `);

  const dateTimeInput = page.locator('ix-datetime-input');
  const input = dateTimeInput.getByRole('textbox');
  const acc = await createAccessor(dateTimeInput);

  await expectNestedDatetimePickerFormats(
    dateTimeInput,
    'yyyy/LL/dd',
    'HH:mm:ss'
  );
  await expect(input).not.toHaveClass(/is-invalid/);

  await acc.openByCalendar();
  await expect(
    dateTimeInput.getByRole('option', { name: 'hr: 10', exact: true })
  ).toBeDisabled();
  await page.keyboard.press('Escape');
  await input.fill('2026/02/15 10:00:00');
  await expect(dateTimeInput).toHaveAttribute('value', '2026/02/15 10:00:00');
  await expect(input).toHaveClass(/is-invalid/);

  await acc.openByCalendar();
  await acc.selectTime(15, 0, 0);
  await acc.confirm();
  await expect(dateTimeInput).toHaveAttribute('value', '2026/02/15 15:00:00');
  await expect(input).not.toHaveClass(/is-invalid/);
});

regressionTest('maxTime without minTime', async ({ mount, page }) => {
  await mount(`
    <ix-datetime-input
      value="2026/02/15 10:00:00"
      max-time="17:30:00"
      label="Latest end"
    ></ix-datetime-input>
  `);

  const dateTimeInput = page.locator('ix-datetime-input');
  const input = dateTimeInput.getByRole('textbox');
  const acc = await createAccessor(dateTimeInput);

  await expectNestedDatetimePickerFormats(
    dateTimeInput,
    'yyyy/LL/dd',
    'HH:mm:ss'
  );
  await expect(input).not.toHaveClass(/is-invalid/);

  await acc.openByCalendar();
  await expect(
    dateTimeInput.getByRole('option', { name: 'hr: 20', exact: true })
  ).toBeDisabled();
  await page.keyboard.press('Escape');
  await input.fill('2026/02/15 20:00:00');
  await expect(dateTimeInput).toHaveAttribute('value', '2026/02/15 20:00:00');
  await expect(input).toHaveClass(/is-invalid/);
});

regressionTest(
  'minTime and maxTime with dd-MM-yyyy HH:mm:ss',
  async ({ mount, page }) => {
    await mount(`
    <ix-datetime-input
      format="dd-MM-yyyy HH:mm:ss"
      value="15-02-2026 14:00:00"
      min-time="13:00:00"
      max-time="17:30:00"
      label="EU date layout"
    ></ix-datetime-input>
  `);

    const dateTimeInput = page.locator('ix-datetime-input');
    const input = dateTimeInput.getByRole('textbox');
    const acc = await createAccessor(dateTimeInput);

    await expectNestedDatetimePickerFormats(
      dateTimeInput,
      'dd-MM-yyyy',
      'HH:mm:ss'
    );
    await expect(input).not.toHaveClass(/is-invalid/);

    await acc.openByCalendar();
    await expect(
      dateTimeInput.getByRole('option', { name: 'hr: 12', exact: true })
    ).toBeDisabled();
    await page.keyboard.press('Escape');
    await input.fill('15-02-2026 12:00:00');
    await expect(dateTimeInput).toHaveAttribute('value', '15-02-2026 12:00:00');
    await expect(input).toHaveClass(/is-invalid/);

    await acc.openByCalendar();
    await acc.selectTime(14, 30, 0);
    await acc.confirm();
    await expect(dateTimeInput).toHaveAttribute('value', '15-02-2026 14:30:00');
    await expect(input).not.toHaveClass(/is-invalid/);
  }
);

regressionTest(
  'minTime and maxTime on boundary days with dd-MM-yyyy HH:mm:ss',
  async ({ mount, page }) => {
    await mount(`
    <ix-datetime-input
      format="dd-MM-yyyy HH:mm:ss"
      value="15-02-2026 14:00:00"
      min-date="01-02-2026"
      max-date="28-02-2026"
      min-time="13:00:00"
      max-time="17:30:00"
      label="February window"
    ></ix-datetime-input>
  `);

    const dateTimeInput = page.locator('ix-datetime-input');
    const input = dateTimeInput.getByRole('textbox');
    const acc = await createAccessor(dateTimeInput);

    await expectNestedDatetimePickerFormats(
      dateTimeInput,
      'dd-MM-yyyy',
      'HH:mm:ss'
    );
    await expect(input).not.toHaveClass(/is-invalid/);

    await acc.openByCalendar();
    await acc.selectTime(12, 0, 0);
    await acc.confirm();
    await expect(dateTimeInput).toHaveAttribute('value', '15-02-2026 12:00:00');
    await expect(input).not.toHaveClass(/is-invalid/);

    await input.fill('01-02-2026 12:00:00');
    await expect(dateTimeInput).toHaveAttribute('value', '01-02-2026 12:00:00');
    await expect(input).toHaveClass(/is-invalid/);

    await input.fill('28-02-2026 18:00:00');
    await expect(dateTimeInput).toHaveAttribute('value', '28-02-2026 18:00:00');
    await expect(input).toHaveClass(/is-invalid/);
  }
);

regressionTest(
  'minTime and maxTime with yyyy-MM-dd HH:mm',
  async ({ mount, page }) => {
    await mount(`
    <ix-datetime-input
      format="yyyy-MM-dd HH:mm"
      value="2026-02-15 14:30"
      min-time="13:00"
      max-time="17:30"
      label="No seconds"
    ></ix-datetime-input>
  `);

    const dateTimeInput = page.locator('ix-datetime-input');
    const input = dateTimeInput.getByRole('textbox');
    const acc = await createAccessor(dateTimeInput);

    await expectNestedDatetimePickerFormats(
      dateTimeInput,
      'yyyy-MM-dd',
      'HH:mm'
    );
    await expect(input).not.toHaveClass(/is-invalid/);

    await acc.openByCalendar();
    await expect(
      dateTimeInput.getByRole('option', { name: 'hr: 12', exact: true })
    ).toBeDisabled();
    await page.keyboard.press('Escape');
    await input.fill('2026-02-15 12:00');
    await expect(dateTimeInput).toHaveAttribute('value', '2026-02-15 12:00');
    await expect(input).toHaveClass(/is-invalid/);

    await acc.openByCalendar();
    await acc.selectTime(16, 0);
    await acc.confirm();
    await expect(dateTimeInput).toHaveAttribute('value', '2026-02-15 16:00');
    await expect(input).not.toHaveClass(/is-invalid/);
  }
);

regressionTest(
  "minTime and maxTime with yyyy-MM-dd'T'HH:mm:ss",
  async ({ mount, page }) => {
    await mount(`
    <ix-datetime-input
      format="yyyy-MM-dd'T'HH:mm:ss"
      value="2026-02-15T14:30:00"
      min-time="13:00:00"
      max-time="17:30:00"
      label="ISO-style T separator"
    ></ix-datetime-input>
  `);

    const dateTimeInput = page.locator('ix-datetime-input');
    const input = dateTimeInput.getByRole('textbox');
    const acc = await createAccessor(dateTimeInput);

    await expectNestedDatetimePickerFormats(
      dateTimeInput,
      'yyyy-MM-dd',
      'HH:mm:ss'
    );
    await expect(input).not.toHaveClass(/is-invalid/);

    await acc.openByCalendar();
    await expect(
      dateTimeInput.getByRole('option', { name: 'hr: 12', exact: true })
    ).toBeDisabled();
    await page.keyboard.press('Escape');
    await input.fill('2026-02-15T12:00:00');
    await expect(dateTimeInput).toHaveAttribute('value', '2026-02-15T12:00:00');
    await expect(input).toHaveClass(/is-invalid/);

    await acc.openByCalendar();
    await acc.selectTime(16, 0, 0);
    await acc.confirm();
    await expect(dateTimeInput).toHaveAttribute('value', '2026-02-15T16:00:00');
    await expect(input).not.toHaveClass(/is-invalid/);
  }
);

regressionTest(
  'invalid time on minDate can be corrected in picker',
  async ({ mount, page }) => {
    await mount(`
    <ix-datetime-input
      value="2026/02/01 12:00:00"
      format="yyyy/LL/dd HH:mm:ss"
      min-date="2026/02/01"
      max-date="2026/02/28"
      min-time="13:00:00"
      max-time="17:30:00"
      label="Opening day"
    ></ix-datetime-input>
  `);

    const dateTimeInput = page.locator('ix-datetime-input');
    const input = dateTimeInput.getByRole('textbox');
    await expectNestedDatetimePickerFormats(
      dateTimeInput,
      'yyyy/LL/dd',
      'HH:mm:ss'
    );
    await expect(input).toHaveClass(/is-invalid/);

    const dateTimeAccessor = await createAccessor(dateTimeInput);
    await dateTimeAccessor.openByCalendar();

    await expect(
      dateTimeInput.getByRole('option', { name: 'hr: 12', exact: true })
    ).toHaveClass(/selected/);

    await dateTimeAccessor.selectTime(14, 0, 0);
    await dateTimeAccessor.confirm();
    await expect(dateTimeInput).toHaveAttribute('value', '2026/02/01 14:00:00');
    await expect(input).not.toHaveClass(/is-invalid/);
  }
);

regressionTest(
  'typed middle day April 28: early and late time valid (Apr 27–29, 13:10–17:30)',
  async ({ mount, page }) => {
    await mount(`
    <ix-datetime-input
      value="2026/04/28 14:00:00"
      min-date="2026/04/27"
      max-date="2026/04/29"
      min-time="13:10:00"
      max-time="17:30:00"
      label="Apr window"
    ></ix-datetime-input>
  `);

    const dateTimeInput = page.locator('ix-datetime-input');
    const input = dateTimeInput.getByRole('textbox');

    await input.fill('2026/04/28 12:00:00');
    await expect(input).not.toHaveClass(/is-invalid/);

    await input.fill('2026/04/28 20:00:00');
    await expect(input).not.toHaveClass(/is-invalid/);
  }
);

regressionTest(
  'typed April min/max window: out-of-range dates and boundary asymmetric times',
  async ({ mount, page }) => {
    await mount(`
    <ix-datetime-input
      value="2026/04/28 14:00:00"
      min-date="2026/04/27"
      max-date="2026/04/29"
      min-time="13:10:00"
      max-time="17:30:00"
    ></ix-datetime-input>
  `);

    const dateTimeInput = page.locator('ix-datetime-input');
    const input = dateTimeInput.getByRole('textbox');

    await input.fill('2026/04/26 14:00:00');
    await expect(input).toHaveClass(/is-invalid/);
    await input.fill('2026/04/30 14:00:00');
    await expect(input).toHaveClass(/is-invalid/);

    await input.fill('2026/04/28 14:00:00');
    await expect(input).not.toHaveClass(/is-invalid/);

    await input.fill('2026/04/27 13:05:00');
    await expect(input).toHaveClass(/is-invalid/);
    await input.fill('2026/04/27 13:10:00');
    await expect(input).not.toHaveClass(/is-invalid/);
    await input.fill('2026/04/27 20:00:00');
    await expect(input).not.toHaveClass(/is-invalid/);

    await input.fill('2026/04/29 12:00:00');
    await expect(input).not.toHaveClass(/is-invalid/);
    await input.fill('2026/04/29 17:31:00');
    await expect(input).toHaveClass(/is-invalid/);
    await input.fill('2026/04/29 17:30:00');
    await expect(input).not.toHaveClass(/is-invalid/);
  }
);

regressionTest(
  'recovery by typing on April min/max boundary days',
  async ({ mount, page }) => {
    await mount(`
    <ix-datetime-input
      value="2026/04/28 14:00:00"
      min-date="2026/04/27"
      max-date="2026/04/29"
      min-time="13:10:00"
      max-time="17:30:00"
    ></ix-datetime-input>
  `);

    const dateTimeInput = page.locator('ix-datetime-input');
    const input = dateTimeInput.getByRole('textbox');

    await input.fill('2026/04/27 13:05:00');
    await expect(input).toHaveClass(/is-invalid/);
    await input.fill('2026/04/27 14:00:00');
    await expect(input).not.toHaveClass(/is-invalid/);

    await input.fill('2026/04/29 18:00:00');
    await expect(input).toHaveClass(/is-invalid/);
    await input.fill('2026/04/29 17:00:00');
    await expect(input).not.toHaveClass(/is-invalid/);
  }
);

regressionTest(
  'invalid time on maxDate corrected in picker (April)',
  async ({ mount, page }) => {
    await mount(`
    <ix-datetime-input
      value="2026/04/29 18:00:00"
      min-date="2026/04/27"
      max-date="2026/04/29"
      min-time="13:10:00"
      max-time="17:30:00"
      label="Last day"
    ></ix-datetime-input>
  `);

    const dateTimeInput = page.locator('ix-datetime-input');
    const input = dateTimeInput.getByRole('textbox');
    await expect(input).toHaveClass(/is-invalid/);

    const acc = await createAccessor(dateTimeInput);
    await acc.openByCalendar();
    await expect(
      dateTimeInput.getByRole('option', { name: 'hr: 18', exact: true })
    ).toHaveClass(/selected/);

    await acc.selectTime(17, 0, 0);
    await acc.confirm();
    await expect(dateTimeInput).toHaveAttribute('value', '2026/04/29 17:00:00');
    await expect(input).not.toHaveClass(/is-invalid/);
  }
);

regressionTest('required field validation', async ({ mount, page }) => {
  await mount(
    `<ix-datetime-input required label="Appointment"></ix-datetime-input>`
  );

  const dateTimeInput = page.locator('ix-datetime-input');
  const input = dateTimeInput.getByRole('textbox');

  await expect(dateTimeInput).toHaveAttribute('required');
  await expect(dateTimeInput.getByText('Appointment*')).toBeVisible();

  await input.focus();
  // Small delay between focus and blur
  await page.waitForTimeout(50);
  await input.blur();

  await expect(dateTimeInput).toHaveClass(/ix-invalid--required/, {
    timeout: 5000,
  });
});

regressionTest('recovers from invalid state', async ({ mount, page }) => {
  await mount(
    `<ix-datetime-input value="2024/05/05 09:10:11"></ix-datetime-input>`
  );

  const dateTimeInputElement = page.locator('ix-datetime-input');
  const input = dateTimeInputElement.getByRole('textbox');

  await input.fill('invalid-datetime');
  await expect(input).toHaveClass(/is-invalid/);

  await input.fill('2024/06/15 10:30:00');
  await expect(input).not.toHaveClass(/is-invalid/);
  await expect(dateTimeInputElement).toHaveAttribute(
    'value',
    '2024/06/15 10:30:00'
  );
});

regressionTest('form-ready - basic submission', async ({ mount, page }) => {
  await mount(`
    <form>
      <ix-datetime-input name="appointment-time"></ix-datetime-input>
    </form>
  `);

  const formElement = page.locator('form');
  preventFormSubmission(formElement);

  const dateTimeInput = page.locator('ix-datetime-input');
  const input = dateTimeInput.getByRole('textbox');
  await input.fill('2024/05/05 14:30:00');
  await input.blur();

  await expectFormValue(formElement, 'appointment-time', '2024/05/05 14:30:00');
});

regressionTest('form-ready - initial value', async ({ mount, page }) => {
  await mount(`
    <form>
      <ix-datetime-input
        name="appointment-time"
        value="2024/12/25 10:00:00"
      ></ix-datetime-input>
    </form>
  `);

  const formElement = page.locator('form');
  preventFormSubmission(formElement);

  await expectFormValue(formElement, 'appointment-time', '2024/12/25 10:00:00');
});

regressionTest(
  'updating value attribute updates validity',
  async ({ mount, page }) => {
    await mount(
      `<ix-datetime-input value="2024/05/05 09:10:11"></ix-datetime-input>`
    );

    const dateTimeInput = page.locator('ix-datetime-input');
    const input = dateTimeInput.getByRole('textbox');

    await dateTimeInput.evaluateHandle((el) => {
      el.setAttribute('value', 'invalid-datetime');
    });
    await expect(input).toHaveClass(/is-invalid/);

    await dateTimeInput.evaluateHandle((el) => {
      el.setAttribute('value', '2024/06/10 12:30:45');
    });
    await expect(input).not.toHaveClass(/is-invalid/);
  }
);

regressionTest('respects custom format props', async ({ mount, page }) => {
  await mount(`
    <ix-datetime-input
      format="dd-MM-yyyy HH:mm:ss"
      value="15-06-2024 14:30:45"
    ></ix-datetime-input>
  `);

  const dateTimeInput = page.locator('ix-datetime-input');
  const input = dateTimeInput.getByRole('textbox');
  await expect(input).toHaveValue('15-06-2024 14:30:45');
});

for (const { format, value, expected } of [
  {
    format: "dd.MM.yyyy 'um' HH:mm",
    value: '20.01.2026 um 13:07',
    expected: '21.01.2026 um 13:07',
  },
  {
    format: "'Date:' yyyy/LL/dd HH:mm",
    value: 'Date: 2026/01/20 13:07',
    expected: 'Date: 2026/01/21 13:07',
  },
]) {
  regressionTest(
    `applies a picked day and keeps the time with format ${format}`,
    async ({ mount, page }) => {
      // The calendar opens on the current month if it cannot read the value
      await page.clock.setFixedTime(new Date(2026, 0, 20, 8, 45));
      await mount(
        `<ix-datetime-input format="${format}" value="${value}"></ix-datetime-input>`
      );

      const dateTimeInput = page.locator('ix-datetime-input');
      await expect(dateTimeInput).toHaveAttribute('hydrated');
      const acc = await createAccessor(dateTimeInput);

      await acc.openByCalendar();
      await acc.selectDay(21);

      await expect(dateTimeInput).toHaveAttribute('value', expected);
    }
  );
}

regressionTest(
  'applies a picked 24-hour time when a quoted word contains an AM/PM token letter',
  async ({ mount, page }) => {
    await mount(
      `<ix-datetime-input format="yyyy-MM-dd'at'HH:mm" value="2026-01-20at13:07"></ix-datetime-input>`
    );

    const dateTimeInput = page.locator('ix-datetime-input');
    await expect(dateTimeInput).toHaveAttribute('hydrated');
    const acc = await createAccessor(dateTimeInput);

    await acc.openByCalendar();
    await acc.selectTime(3, 30);
    await acc.confirm();

    await expect(dateTimeInput).toHaveAttribute('value', '2026-01-20at03:30');
  }
);

regressionTest(
  'validates date-only minDate and maxDate and disables out-of-range days when a quoted literal ends the date',
  async ({ mount, page }) => {
    await mount(`
      <ix-datetime-input
        format="yyyy'年'MM'月'dd'日' HH:mm"
        value="2026年01月20日 13:07"
        min-date="2026年01月25日"
        max-date="2026年01月28日"
      ></ix-datetime-input>
    `);

    const dateTimeInput = page.locator('ix-datetime-input');
    await expect(dateTimeInput).toHaveAttribute('hydrated');
    const input = dateTimeInput.getByRole('textbox');
    await expect(input).toHaveClass(/is-invalid/);

    // Start from a valid value, so the next check cannot pass on the old class
    await dateTimeInput.evaluate((el: HTMLIxDatetimeInputElement) => {
      el.value = '2026年01月26日 13:07';
    });
    await expect(input).not.toHaveClass(/is-invalid/);

    await dateTimeInput.evaluate((el: HTMLIxDatetimeInputElement) => {
      el.value = '2026年01月29日 13:07';
    });
    await expect(input).toHaveClass(/is-invalid/);

    await dateTimeInput.evaluate((el: HTMLIxDatetimeInputElement) => {
      el.value = '2026年01月26日 13:07';
    });
    await expect(input).not.toHaveClass(/is-invalid/);

    const acc = await createAccessor(dateTimeInput);
    await acc.openByCalendar();
    await expect(
      dateTimeInput.getByRole('gridcell', { name: /^24\s.+/ })
    ).toHaveClass(/disabled/);
    await expect(
      dateTimeInput.getByRole('gridcell', { name: /^29\s.+/ })
    ).toHaveClass(/disabled/);
  }
);

regressionTest(
  'validates date-only minDate and maxDate with spaced quoted date literals',
  async ({ mount, page }) => {
    await mount(`
      <ix-datetime-input
        format="yyyy '年' MM '月' dd '日' HH:mm"
        value="2026 年 01 月 20 日 13:07"
        min-date="2026 年 01 月 25 日"
        max-date="2026 年 01 月 28 日"
      ></ix-datetime-input>
    `);

    const dateTimeInput = page.locator('ix-datetime-input');
    await expect(dateTimeInput).toHaveAttribute('hydrated');
    const input = dateTimeInput.getByRole('textbox');
    await expect(input).toHaveClass(/is-invalid/);

    await dateTimeInput.evaluate((el: HTMLIxDatetimeInputElement) => {
      el.value = '2026 年 01 月 26 日 13:07';
    });
    await expect(input).not.toHaveClass(/is-invalid/);

    await dateTimeInput.evaluate((el: HTMLIxDatetimeInputElement) => {
      el.value = '2026 年 01 月 29 日 13:07';
    });
    await expect(input).toHaveClass(/is-invalid/);

    await dateTimeInput.evaluate((el: HTMLIxDatetimeInputElement) => {
      el.value = '2026 年 01 月 26 日 13:07';
    });
    await expect(input).not.toHaveClass(/is-invalid/);

    const acc = await createAccessor(dateTimeInput);
    await acc.openByCalendar();
    await expect(
      dateTimeInput.getByRole('gridcell', { name: /^24\s.+/ })
    ).toHaveClass(/disabled/);
    await expect(
      dateTimeInput.getByRole('gridcell', { name: /^29\s.+/ })
    ).toHaveClass(/disabled/);
  }
);

regressionTest(
  'validates date-only minDate and maxDate with a space-separated date suffix',
  async ({ mount, page }) => {
    await mount(`
      <ix-datetime-input
        format="dd.MM.yyyy 'г.' HH:mm"
        value="20.01.2026 г. 13:07"
        min-date="25.01.2026 г."
        max-date="28.01.2026 г."
      ></ix-datetime-input>
    `);

    const dateTimeInput = page.locator('ix-datetime-input');
    await expect(dateTimeInput).toHaveAttribute('hydrated');
    const input = dateTimeInput.getByRole('textbox');
    await expect(input).toHaveClass(/is-invalid/);

    await dateTimeInput.evaluate((el: HTMLIxDatetimeInputElement) => {
      el.value = '26.01.2026 г. 13:07';
    });
    await expect(input).not.toHaveClass(/is-invalid/);

    await dateTimeInput.evaluate((el: HTMLIxDatetimeInputElement) => {
      el.value = '29.01.2026 г. 13:07';
    });
    await expect(input).toHaveClass(/is-invalid/);

    await dateTimeInput.evaluate((el: HTMLIxDatetimeInputElement) => {
      el.value = '26.01.2026 г. 13:07';
    });
    await expect(input).not.toHaveClass(/is-invalid/);

    const acc = await createAccessor(dateTimeInput);
    await acc.openByCalendar();
    await expect(
      dateTimeInput.getByRole('gridcell', { name: /^24\s.+/ })
    ).toHaveClass(/disabled/);
    await expect(
      dateTimeInput.getByRole('gridcell', { name: /^29\s.+/ })
    ).toHaveClass(/disabled/);
  }
);

regressionTest(
  'validates date-only minDate and maxDate and picks a day when a quoted word has no spaces around it',
  async ({ mount, page }) => {
    await mount(`
      <ix-datetime-input
        format="yyyy-MM-dd'at'HH:mm"
        value="2026-01-20at13:07"
        min-date="2026-01-25"
        max-date="2026-01-28"
      ></ix-datetime-input>
    `);

    const dateTimeInput = page.locator('ix-datetime-input');
    await expect(dateTimeInput).toHaveAttribute('hydrated');
    const input = dateTimeInput.getByRole('textbox');
    await expect(input).toHaveClass(/is-invalid/);

    await dateTimeInput.evaluate((el: HTMLIxDatetimeInputElement) => {
      el.value = '2026-01-26at13:07';
    });
    await expect(input).not.toHaveClass(/is-invalid/);

    await dateTimeInput.evaluate((el: HTMLIxDatetimeInputElement) => {
      el.value = '2026-01-29at13:07';
    });
    await expect(input).toHaveClass(/is-invalid/);

    await dateTimeInput.evaluate((el: HTMLIxDatetimeInputElement) => {
      el.value = '2026-01-20at13:07';
    });

    const acc = await createAccessor(dateTimeInput);
    await acc.openByCalendar();
    await expect(
      dateTimeInput.getByRole('gridcell', { name: /^24\s.+/ })
    ).toHaveClass(/disabled/);
    await expect(
      dateTimeInput.getByRole('gridcell', { name: /^29\s.+/ })
    ).toHaveClass(/disabled/);

    await acc.selectDay(26);

    await expect(dateTimeInput).toHaveAttribute('value', '2026-01-26at13:07');
    await expect(input).not.toHaveClass(/is-invalid/);
  }
);

regressionTest(
  'picker disables calendar days outside full-format minDate and maxDate',
  async ({ mount, page }) => {
    await mount(`
      <ix-datetime-input
        format="yyyy/LL/dd HH:mm:ss"
        value="2026/01/26 13:07:00"
        min-date="2026/01/25 00:00:00"
        max-date="2026/01/28 23:59:59"
      ></ix-datetime-input>
    `);

    const dateTimeInput = page.locator('ix-datetime-input');
    await expect(dateTimeInput).toHaveAttribute('hydrated');
    await expect(dateTimeInput.getByRole('textbox')).not.toHaveClass(
      /is-invalid/
    );

    const acc = await createAccessor(dateTimeInput);
    await acc.openByCalendar();
    await expect(
      dateTimeInput.getByRole('gridcell', { name: /^24\s.+/ })
    ).toHaveClass(/disabled/);
    await expect(
      dateTimeInput.getByRole('gridcell', { name: /^29\s.+/ })
    ).toHaveClass(/disabled/);
  }
);

for (const { name, attributes, minDate, maxDate } of [
  {
    name: 'a locale with non-Latin digits',
    attributes: 'locale="ar-SA"',
    minDate: '2026/01/25',
    maxDate: '2026/01/28',
  },
  {
    name: 'a four-digit year and a two-digit year format',
    attributes: 'format="dd.MM.yy HH:mm"',
    minDate: '25.01.1950',
    maxDate: '28.01.2075',
  },
]) {
  regressionTest(
    `passes date-only minDate and maxDate unchanged to the picker with ${name}`,
    async ({ mount, page }) => {
      await mount(
        `<ix-datetime-input ${attributes} min-date="${minDate}" max-date="${maxDate}"></ix-datetime-input>`
      );

      await expect(page.locator('ix-datetime-input')).toHaveAttribute(
        'hydrated'
      );
      const picker = page.locator('ix-datetime-input ix-datetime-picker');
      await expect(picker).toHaveJSProperty('minDate', minDate);
      await expect(picker).toHaveJSProperty('maxDate', maxDate);
    }
  );
}

regressionTest(
  'keeps days selectable when a two-digit year format has a quoted date suffix',
  async ({ mount, page }) => {
    await mount(`
      <ix-datetime-input
        format="dd.MM.yy 'г.' HH:mm"
        value="20.01.26 г. 13:07"
        min-date="25.01.1950 г."
        max-date="28.01.2075 г."
      ></ix-datetime-input>
    `);

    const dateTimeInput = page.locator('ix-datetime-input');
    await expect(dateTimeInput).toHaveAttribute('hydrated');
    await expect(dateTimeInput.getByRole('textbox')).not.toHaveClass(
      /is-invalid/
    );

    const acc = await createAccessor(dateTimeInput);
    await acc.openByCalendar();
    await expect(
      dateTimeInput.getByRole('gridcell', { name: /^20\s.+/ })
    ).not.toHaveClass(/disabled/);
  }
);

for (const { name, attributes, value, minDate, maxDate } of [
  {
    name: 'a quoted separator that contains a time token letter',
    attributes: `format="dd.MM.yyyy 'um' HH:mm"`,
    value: '24.01.2026 um 13:07',
    minDate: '25.01.2026',
    maxDate: '28.01.2026',
  },
  {
    name: 'a quoted date prefix that contains a time token letter',
    attributes: `format="'Date:' yyyy/LL/dd HH:mm"`,
    value: 'Date: 2026/01/24 13:07',
    minDate: 'Date: 2026/01/25',
    maxDate: 'Date: 2026/01/28',
  },
  {
    name: 'a quoted date suffix and a quoted separator',
    attributes: `format="dd MMM yyyy 'AD' 'at' HH:mm"`,
    value: '24 Jan 2026 AD at 13:07',
    minDate: '25 Jan 2026 AD',
    maxDate: '28 Jan 2026 AD',
  },
  {
    name: 'a quoted date suffix and a locale with non-Latin digits',
    attributes: `locale="ar-SA" format="yyyy/LL/dd 'م' HH:mm"`,
    value: '2026/01/24 م 13:07',
    minDate: '2026/01/25 م',
    maxDate: '2026/01/28 م',
  },
]) {
  regressionTest(
    `applies date-only minDate and maxDate to input and calendar with ${name}`,
    async ({ mount, page }) => {
      // The calendar opens on the current month if it cannot read the value
      await page.clock.setFixedTime(new Date(2026, 0, 20, 12));
      await mount(
        `<ix-datetime-input ${attributes} value="${value}" min-date="${minDate}" max-date="${maxDate}"></ix-datetime-input>`
      );

      const dateTimeInput = page.locator('ix-datetime-input');
      await expect(dateTimeInput).toHaveAttribute('hydrated');
      await expect(dateTimeInput.getByRole('textbox')).toHaveClass(
        /is-invalid/
      );

      const acc = await createAccessor(dateTimeInput);
      await acc.openByCalendar();
      const day = (dayOfMonth: number) =>
        dateTimeInput.getByRole('gridcell', {
          name: new RegExp(`^${dayOfMonth}\\s.+`),
        });

      await expect(day(24)).toHaveClass(/disabled/);
      await expect(day(26)).not.toHaveClass(/disabled/);
      await expect(day(29)).toHaveClass(/disabled/);
    }
  );
}

regressionTest('respects locale prop', async ({ mount, page }) => {
  await mount(`
    <ix-datetime-input
      locale="de-DE"
      value="2024/05/05 09:10:11"
    ></ix-datetime-input>
  `);

  const dateTimeInput = page.locator('ix-datetime-input');
  const input = dateTimeInput.getByRole('textbox');
  await expect(input).toHaveValue(/2024/);
});

regressionTest(
  'shows default error message for invalid input',
  async ({ mount, page }) => {
    await mount(
      `<ix-datetime-input value="2024/05/05 09:10:11"></ix-datetime-input>`
    );

    const dateTimeInput = page.locator('ix-datetime-input');
    const dateTimeAccessor = await createAccessor(dateTimeInput);
    const input = dateTimeInput.getByRole('textbox');
    await input.fill('invalid-datetime');

    await dateTimeAccessor.expectToHaveErrorMessage('Date time is not valid');
  }
);

regressionTest(
  'invalidText takes precedence over i18n',
  async ({ mount, page }) => {
    await mount(`
    <ix-datetime-input
      value="2024/05/05 09:10:11"
      invalid-text="Custom error message"
      i18n-error-date-time-unparsable="i18n error message"
    ></ix-datetime-input>
  `);

    const dateTimeInput = page.locator('ix-datetime-input');
    const dateTimeAccessor = await createAccessor(dateTimeInput);
    const input = dateTimeInput.getByRole('textbox');
    await input.fill('invalid-datetime');
    await input.blur();

    await dateTimeAccessor.expectToHaveErrorMessage('Custom error message');
  }
);

regressionTest('handles empty value', async ({ mount, page }) => {
  await mount(`<ix-datetime-input></ix-datetime-input>`);

  const dateTimeInputElement = page.locator('ix-datetime-input');
  // Calendar button is aria-hidden, so CSS selector is used
  const calendarButton = dateTimeInputElement.locator('ix-icon-button').first();
  await calendarButton.click();

  await expect(
    dateTimeInputElement.getByRole('button', { name: 'Done' })
  ).toBeVisible();
});

regressionTest('handles rapid value changes', async ({ mount, page }) => {
  await mount(
    `<ix-datetime-input value="2024/05/05 09:10:11"></ix-datetime-input>`
  );

  const dateTimeInput = page.locator('ix-datetime-input');
  const input = dateTimeInput.getByRole('textbox');

  await input.fill('2024/01/01 00:00:00');
  await input.fill('2024/06/15 12:30:45');
  await input.fill('2024/12/31 23:59:59');

  await expect(input).toHaveValue('2024/12/31 23:59:59');
  await expect(input).not.toHaveClass(/is-invalid/);
});

// Dates and times used by the confirmation tests. The picked date stays in
// the month of `committed`, which the picker shows on open.
const committed = DateTime.fromISO('2024-05-10T10:30:00');
const pickedDate = committed.plus({ days: 10 });
const picked = pickedDate.plus({ hours: 1 });

const formatValue = (value: DateTime) =>
  formatDateTime(value, DEFAULT_DATETIME_FORMAT);

const datetimeInputAccessor = (page: Page) =>
  createDropdownPickerAccessor(page, {
    host: 'ix-datetime-input',
    trigger: (host) => host.locator('ix-icon-button').first(),
    dropdown: (host) => host.getByTestId('datetime-dropdown'),
  });

const dayCell = (page: Page, date: DateTime) =>
  calendarDayCell(page.locator('ix-datetime-input ix-date-picker'), date);

const hourCell = (page: Page, time: DateTime) =>
  timePickerHourCell(page.locator('ix-datetime-input ix-time-picker'), time);

regressionTest.describe('require confirmation', () => {
  regressionTest.beforeEach(async ({ mount, page }) => {
    await mountHydrated(mount, page, 'ix-datetime-input', {
      value: formatValue(committed),
      'require-confirmation': true,
    });
  });

  regressionTest(
    'confirm applies the picked date and time',
    async ({ page }) => {
      const datetimeInput = datetimeInputAccessor(page);
      const events = await recordEvents(datetimeInput.host, [
        'valueChange',
        'ixChange',
      ]);

      await datetimeInput.open();
      await dayCell(page, picked).click();
      await hourCell(page, picked).click();

      await expect(datetimeInput.host.locator('input')).toHaveValue(
        formatValue(committed)
      );
      expect(await events()).toEqual([]);

      await datetimeInput.host.getByTestId('confirm').click();

      await datetimeInput.expectClosed();
      await expect(datetimeInput.host.locator('input')).toHaveValue(
        formatValue(picked)
      );
      expect(await events()).toContainEqual({
        type: 'valueChange',
        detail: formatValue(picked),
      });
      expect(await events()).toContainEqual({
        type: 'ixChange',
        detail: formatValue(picked),
      });
    }
  );

  regressionTest('confirm is reachable by keyboard', async ({ page }) => {
    const datetimeInput = datetimeInputAccessor(page);

    await datetimeInput.open();
    await dayCell(page, pickedDate).click();
    await tabUntilFocused(page, 'Confirm');
    await page.keyboard.press('Enter');

    await datetimeInput.expectClosed();
    await expect(datetimeInput.host.locator('input')).toHaveValue(
      formatValue(pickedDate)
    );
  });

  for (const dismissal of PENDING_SELECTION_DISMISSALS) {
    regressionTest(
      `${dismissal} discards the picked date and time`,
      async ({ page }) => {
        const datetimeInput = datetimeInputAccessor(page);
        const events = await recordEvents(datetimeInput.host, [
          'valueChange',
          'ixChange',
        ]);

        await datetimeInput.open();
        await dayCell(page, picked).click();
        await hourCell(page, picked).click();
        await datetimeInput.dismiss(dismissal);

        await datetimeInput.expectClosed();
        await expect(datetimeInput.host.locator('input')).toHaveValue(
          formatValue(committed)
        );
        expect(await events()).toEqual([]);

        await datetimeInput.open();
        await expect(dayCell(page, committed)).toHaveAttribute(
          'aria-selected',
          'true'
        );
        await expect(dayCell(page, picked)).toHaveAttribute(
          'aria-selected',
          'false'
        );
        await expect(hourCell(page, committed)).toHaveAttribute(
          'aria-selected',
          'true'
        );
      }
    );
  }
});

regressionTest(
  'renders done and no cancel button without require confirmation',
  async ({ mount, page }) => {
    await mountHydrated(mount, page, 'ix-datetime-input', {
      value: formatValue(committed),
    });
    const datetimeInput = datetimeInputAccessor(page);

    await datetimeInput.open();
    await expect(datetimeInput.host.getByTestId('cancel')).toHaveCount(0);
    await expect(
      datetimeInput.host.getByRole('button', { name: 'Done' })
    ).toBeVisible();
  }
);

regressionTest.describe('without require confirmation', () => {
  regressionTest.beforeEach(async ({ mount, page }) => {
    await mountHydrated(mount, page, 'ix-datetime-input', {
      value: formatValue(committed),
    });
  });

  regressionTest(
    'applies every pick and stays open until done',
    async ({ page }) => {
      const datetimeInput = datetimeInputAccessor(page);
      const input = datetimeInput.host.locator('input');

      await datetimeInput.open();
      await dayCell(page, pickedDate).click();
      await expect(input).toHaveValue(formatValue(pickedDate));

      await hourCell(page, picked).click();
      await expect(input).toHaveValue(formatValue(picked));
      await datetimeInput.expectOpen();

      await datetimeInput.host.getByRole('button', { name: 'Done' }).click();

      await datetimeInput.expectClosed();
      await expect(input).toHaveValue(formatValue(picked));
    }
  );

  regressionTest(
    'done is disabled until something is picked and after reopening',
    async ({ page }) => {
      const datetimeInput = datetimeInputAccessor(page);
      const done = datetimeInput.host.getByRole('button', { name: 'Done' });

      await datetimeInput.open();
      await expect(done).toBeDisabled();

      await dayCell(page, pickedDate).click();
      await expect(done).toBeEnabled();

      await datetimeInput.dismiss('escape');
      await datetimeInput.expectClosed();

      await datetimeInput.open();
      await expect(done).toBeDisabled();
    }
  );
});

regressionTest(
  'accessibility with require confirmation',
  async ({ mount, page, makeAxeBuilder }) => {
    await mount(
      `<ix-datetime-input label="Date and time" require-confirmation value="2024/05/10 10:30:00"></ix-datetime-input>`
    );
    const datetimeInput = datetimeInputAccessor(page);
    await expect(datetimeInput.host).toHaveAttribute('hydrated');
    await datetimeInput.open();

    const accessibilityScanResults = await analyzeWithOpenPicker(
      makeAxeBuilder,
      'ix-datetime-input',
      'ix-icon-button'
    );
    expect(accessibilityScanResults.violations).toEqual([]);
  }
);

regressionTest.describe('required while picking', () => {
  const nextMonthDay = DateTime.now().plus({ months: 1 }).set({ day: 15 });

  const pickNextMonthDay = async (page: Page) => {
    await page
      .locator('ix-datetime-input ix-date-picker')
      .getByRole('button', { name: 'Next month' })
      .click();
    await dayCell(page, nextMonthDay).click();
  };

  for (const requireConfirmation of [false, true]) {
    regressionTest(
      `picking does not mark the field touched (requireConfirmation: ${requireConfirmation})`,
      async ({ mount, page }) => {
        await mountHydrated(mount, page, 'ix-datetime-input', {
          required: true,
          'require-confirmation': requireConfirmation,
        });
        const datetimeInput = datetimeInputAccessor(page);
        const events = await recordEvents(datetimeInput.host, ['ixBlur']);

        await datetimeInput.open();
        await pickNextMonthDay(page);

        expect(await events()).toEqual([]);
        await expect(datetimeInput.host).not.toHaveClass(
          /ix-invalid--required/
        );

        await datetimeInput.host
          .getByRole('button', {
            name: requireConfirmation ? 'Confirm' : 'Done',
          })
          .click();

        await datetimeInput.expectClosed();
        await expect(datetimeInput.host.locator('input')).toHaveValue(
          new RegExp(`^${formatDateTime(nextMonthDay)} `)
        );
        await expect(datetimeInput.host).not.toHaveClass(
          /ix-invalid--required/
        );
      }
    );
  }

  for (const dismissal of PENDING_SELECTION_DISMISSALS) {
    regressionTest(
      `${dismissal} without a date marks the field touched`,
      async ({ mount, page }) => {
        await mountHydrated(mount, page, 'ix-datetime-input', {
          required: true,
          'require-confirmation': true,
        });
        const datetimeInput = datetimeInputAccessor(page);
        const events = await recordEvents(datetimeInput.host, ['ixBlur']);

        await datetimeInput.open();
        await pickNextMonthDay(page);
        await datetimeInput.dismiss(dismissal);
        await datetimeInput.expectClosed();

        if (dismissal === 'escape') {
          // Escape returns focus to the field, it is left on the next Tab
          await expect(datetimeInput.host.locator('input')).toBeFocused();
          expect(await events()).toEqual([]);
          await page.keyboard.press('Tab');
        }

        await expect(datetimeInput.host).toHaveClass(/ix-invalid--required/);
        expect(await events()).toEqual([{ type: 'ixBlur', detail: null }]);
      }
    );
  }
});
