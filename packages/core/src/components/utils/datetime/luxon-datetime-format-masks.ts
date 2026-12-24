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
 * A trailing quoted literal that belongs to the date, like `dd'日'`, `dd'.'`, or
 * `yyyy 'г.'`, unlike a Latin separator word such as `'T'`, `'at'`, or `'um'`.
 */
const DATE_SUFFIX_LITERAL = /'(?![A-Za-z]+')[^'\s]+'$/;

/**
 * Luxon date mask: substring of `format` before the first time token, trimmed.
 * Matches splitting used for `ix-datetime-input` / `ix-datetime-picker` embedded date column.
 */
export function getLuxonDateOnlyFormatMask(
  format: string,
  fallback: string = LUXON_DEFAULT_DATE_ONLY_FORMAT
): string {
  const timeTokenIndex = firstLuxonTimeTokenIndex(format);

  if (timeTokenIndex === -1) {
    return format;
  }

  let end = timeTokenIndex;
  while (end > 0) {
    if (format[end - 1] === "'") {
      if (DATE_SUFFIX_LITERAL.test(format.slice(0, end))) {
        break;
      }
      // Quotes before the first time token are paired
      end = format.lastIndexOf("'", end - 2);
    } else if (' \tT'.includes(format[end - 1])) {
      end--;
    } else {
      break;
    }
  }

  const prefix = format.slice(0, end).trimEnd();

  return prefix === '' ? fallback : prefix;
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
