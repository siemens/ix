/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 */

/** Used when a format string has time tokens but no date prefix (e.g. time-only mask). */
export const LUXON_DEFAULT_DATE_ONLY_FORMAT = 'yyyy/LL/dd';

/** Used when a format string has no time tokens. */
export const LUXON_DEFAULT_TIME_ONLY_FORMAT = 'HH:mm:ss';

/**
 * Index of the first time token, or -1. Luxon treats text in single quotes as
 * literal, so letters in it (e.g. `'um'`) are not tokens.
 */
function firstLuxonTimeTokenIndex(format: string): number {
  let isQuoted = false;

  for (let i = 0; i < format.length; i++) {
    if (format[i] === "'") {
      isQuoted = !isQuoted;
    } else if (!isQuoted && /[HhmsaSZ]/.test(format[i])) {
      return i;
    }
  }

  return -1;
}

/**
 * Luxon date masks of `format`, from the one with all quoted literals before
 * the time to the one without any, e.g. `dd.MM.yyyy 'AD' 'at'`,
 * `dd.MM.yyyy 'AD'` and `dd.MM.yyyy` for `dd.MM.yyyy 'AD' 'at' HH:mm`.
 * A literal can belong to the date or separate it from the time, so date-only
 * values have to be matched against all of them. Empty without a date part.
 */
export function getLuxonDateOnlyFormatMasks(format: string): string[] {
  const timeTokenIndex = firstLuxonTimeTokenIndex(format);

  if (timeTokenIndex === -1) {
    return [format];
  }

  const masks: string[] = [];
  let end = timeTokenIndex;
  while (end > 0) {
    if (format[end - 1] === "'") {
      masks.push(format.slice(0, end));
      // Quotes before the first time token are paired
      end = format.lastIndexOf("'", end - 2);
    } else if (/[\sT]/.test(format[end - 1])) {
      end--;
    } else {
      return [...masks, format.slice(0, end)];
    }
  }

  return [];
}

/**
 * Luxon date mask: substring of `format` before the first time token, with
 * trailing separators and quoted literals stripped.
 * Matches splitting used for `ix-datetime-input` / `ix-datetime-picker` embedded date column.
 */
export function getLuxonDateOnlyFormatMask(
  format: string,
  fallback: string = LUXON_DEFAULT_DATE_ONLY_FORMAT
): string {
  return getLuxonDateOnlyFormatMasks(format).pop() ?? fallback;
}

/**
 * Luxon time mask: substring of `format` from the first time token through the end.
 */
export function getLuxonTimeFormatMask(
  format: string,
  fallback: string = LUXON_DEFAULT_TIME_ONLY_FORMAT
): string {
  const timeTokenIndex = firstLuxonTimeTokenIndex(format);

  if (timeTokenIndex === -1) {
    return fallback;
  }

  return format.slice(timeTokenIndex);
}
