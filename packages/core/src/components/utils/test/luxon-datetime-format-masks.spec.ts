/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 */

import { describe, expect, it } from 'vitest';
import {
  LUXON_DEFAULT_DATE_ONLY_FORMAT,
  LUXON_DEFAULT_TIME_ONLY_FORMAT,
  getLuxonDateOnlyFormatMask,
  getLuxonDatePrefixWithLiteralMask,
  getLuxonTimeFormatMask,
} from '../datetime/luxon-datetime-format-masks';

describe('getLuxonDateOnlyFormatMask', () => {
  it('returns full string when there are no time tokens', () => {
    expect(getLuxonDateOnlyFormatMask('yyyy/LL/dd')).toBe('yyyy/LL/dd');
    expect(getLuxonDateOnlyFormatMask('dd-MM-yyyy')).toBe('dd-MM-yyyy');
  });

  it('strips time suffix with space separator', () => {
    expect(getLuxonDateOnlyFormatMask('yyyy/LL/dd HH:mm:ss')).toBe(
      'yyyy/LL/dd'
    );
    expect(getLuxonDateOnlyFormatMask('dd-MM-yyyy HH:mm:ss')).toBe(
      'dd-MM-yyyy'
    );
    expect(getLuxonDateOnlyFormatMask('yyyy-MM-dd HH:mm')).toBe('yyyy-MM-dd');
  });

  it('strips T literal before time', () => {
    expect(getLuxonDateOnlyFormatMask("yyyy-MM-dd'T'HH:mm:ss")).toBe(
      'yyyy-MM-dd'
    );
  });

  it.each([
    ["dd.MM.yyyy 'um' HH:mm", 'dd.MM.yyyy'],
    ["LL/dd/yyyy 'at' hh:mm a", 'LL/dd/yyyy'],
    ["d 'de' LLLL yyyy 'a las' HH:mm", "d 'de' LLLL yyyy"],
    ["yyyy-MM-dd' at 'HH:mm", 'yyyy-MM-dd'],
    ["yyyy-MM-dd'at'HH:mm", 'yyyy-MM-dd'],
    ["yyyy-MM-dd'um'HH:mm", 'yyyy-MM-dd'],
    ["'Date:' yyyy/LL/dd HH:mm", "'Date:' yyyy/LL/dd"],
  ])('ignores time token letters in quoted literals of %s', (format, mask) => {
    expect(getLuxonDateOnlyFormatMask(format)).toBe(mask);
  });

  it.each([
    ["yyyy'年'MM'月'dd'日' HH:mm", "yyyy'年'MM'月'dd"],
    ["yyyy '年' MM '月' dd '日' HH:mm", "yyyy '年' MM '月' dd"],
    ["yyyy'年'MM'月'dd'日'HH:mm", "yyyy'年'MM'月'dd"],
    ["yyyy. MM. dd'.' HH:mm", 'yyyy. MM. dd'],
    ["dd.MM.yyyy'г.' HH:mm", 'dd.MM.yyyy'],
    ["dd.MM.yyyy 'г.' HH:mm", 'dd.MM.yyyy'],
    ["dd.MM.yyyy 'в' HH:mm", 'dd.MM.yyyy'],
  ])('strips trailing quoted literal before time of %s', (format, mask) => {
    expect(getLuxonDateOnlyFormatMask(format)).toBe(mask);
  });

  it('strips an empty quoted literal before time', () => {
    expect(getLuxonDateOnlyFormatMask("yyyy-MM-dd''HH:mm")).toBe('yyyy-MM-dd');
  });

  it('uses fallback when only a quoted literal precedes the time', () => {
    expect(getLuxonDateOnlyFormatMask("'um' HH:mm")).toBe(
      LUXON_DEFAULT_DATE_ONLY_FORMAT
    );
  });

  it('uses fallback when prefix is empty', () => {
    expect(getLuxonDateOnlyFormatMask('HH:mm:ss')).toBe(
      LUXON_DEFAULT_DATE_ONLY_FORMAT
    );
    expect(getLuxonDateOnlyFormatMask(' HH:mm:ss', 'custom')).toBe('custom');
  });
});

describe('getLuxonDatePrefixWithLiteralMask', () => {
  it.each([
    ["yyyy'年'MM'月'dd'日' HH:mm", "yyyy'年'MM'月'dd'日'"],
    ["yyyy '年' MM '月' dd '日' HH:mm", "yyyy '年' MM '月' dd '日'"],
    ["yyyy'年'MM'月'dd'日'HH:mm", "yyyy'年'MM'月'dd'日'"],
    ["yyyy. MM. dd'.' HH:mm", "yyyy. MM. dd'.'"],
    ["dd.MM.yyyy 'г.' HH:mm", "dd.MM.yyyy 'г.'"],
  ])(
    'returns the date prefix with its trailing quoted literal for %s',
    (format, mask) => {
      expect(getLuxonDatePrefixWithLiteralMask(format)).toBe(mask);
    }
  );

  it('returns undefined when no trailing literal was stripped or no date precedes time', () => {
    expect(
      getLuxonDatePrefixWithLiteralMask('yyyy/LL/dd HH:mm:ss')
    ).toBeUndefined();
    expect(getLuxonDatePrefixWithLiteralMask('yyyy/LL/dd')).toBeUndefined();
    expect(getLuxonDatePrefixWithLiteralMask('HH:mm:ss')).toBeUndefined();
    expect(getLuxonDatePrefixWithLiteralMask("'um' HH:mm")).toBeUndefined();
  });
});

describe('getLuxonTimeFormatMask', () => {
  it('returns fallback when there are no time tokens', () => {
    expect(getLuxonTimeFormatMask('yyyy/LL/dd')).toBe(
      LUXON_DEFAULT_TIME_ONLY_FORMAT
    );
    expect(getLuxonTimeFormatMask('yyyy/LL/dd', 'HH:mm')).toBe('HH:mm');
  });

  it('returns suffix from first time token', () => {
    expect(getLuxonTimeFormatMask('yyyy/LL/dd HH:mm:ss')).toBe('HH:mm:ss');
    expect(getLuxonTimeFormatMask("yyyy-MM-dd'T'HH:mm:ss")).toBe('HH:mm:ss');
    expect(getLuxonTimeFormatMask('yyyy-MM-dd HH:mm')).toBe('HH:mm');
  });

  it('ignores time token letters in quoted literals', () => {
    expect(getLuxonTimeFormatMask("dd.MM.yyyy 'um' HH:mm")).toBe('HH:mm');
    expect(getLuxonTimeFormatMask("LL/dd/yyyy 'at' hh:mm a")).toBe('hh:mm a');
    expect(getLuxonTimeFormatMask("'Date:' yyyy/LL/dd", 'HH:mm')).toBe('HH:mm');
  });
});
