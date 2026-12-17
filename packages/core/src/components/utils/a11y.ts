/*
 * SPDX-FileCopyrightText: 2023 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { isHttpUrl, isSvgDataUrl } from './condition-checks';

export const a11yBoolean = (value: boolean | undefined) =>
  value ? 'true' : 'false';

const kebabCaseToUpperCaseSentence = (kebabCase: string) => {
  const withoutFilledSuffix = kebabCase.replace('-filled', '');
  const words = withoutFilledSuffix.split('-');
  const sentence = words
    .map((word) => {
      const trimWord = word.trim();
      const digitLessWord = trimWord.replace(/\d+/g, '');

      if (digitLessWord.length === 0) {
        return trimWord;
      }

      return digitLessWord;
    })
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

  return sentence;
};

const SVG_DESC_OPEN = '<desc>';
const SVG_DESC_CLOSE = '</desc>';

/**
 * Returns the text between the last `<desc>` and the last `</desc>` in linear
 * time (avoids backtracking on untrusted icon data).
 */
const getSvgDescription = (svg: string) => {
  const end = svg.lastIndexOf(SVG_DESC_CLOSE);
  if (end < 0) {
    return undefined;
  }

  const start = svg.lastIndexOf(SVG_DESC_OPEN, end - SVG_DESC_OPEN.length);
  if (start < 0) {
    return undefined;
  }

  return svg.slice(start + SVG_DESC_OPEN.length, end);
};

export const getFallbackLabelFromIconName = (iconName?: string) => {
  if (!iconName) {
    return 'Unknown';
  }

  if (isHttpUrl(iconName)) {
    return 'Unknown';
  }

  if (isSvgDataUrl(iconName)) {
    const fallbackName = getSvgDescription(iconName);
    if (fallbackName !== undefined) {
      return kebabCaseToUpperCaseSentence(fallbackName);
    }
    return 'Unknown';
  }

  const label = kebabCaseToUpperCaseSentence(iconName);

  if (label.length === 0) {
    return 'Unknown';
  }

  return label;
};

export const a11yHostAttributes = (
  hostElement: HTMLElement,
  ignoreAttributes: A11yAttributeName[] = [],
  removeAttributes = true
): Record<A11yAttributeName, string> => {
  const attributeObject: Record<string, string> = {};
  a11yAttributes.forEach((attr) => {
    if (hostElement.hasAttribute(attr)) {
      const value = hostElement.getAttribute(attr);
      if (value !== null && !ignoreAttributes.includes(attr)) {
        attributeObject[attr] = hostElement.getAttribute(attr) ?? '';
        if (removeAttributes) {
          hostElement.removeAttribute(attr);
        }
      }
    }
  });

  return attributeObject;
};

export type A11yAttributeName =
  | 'role'
  | 'aria-activedescendant'
  | 'aria-atomic'
  | 'aria-autocomplete'
  | 'aria-braillelabel'
  | 'aria-brailleroledescription'
  | 'aria-busy'
  | 'aria-checked'
  | 'aria-colcount'
  | 'aria-colindex'
  | 'aria-colindextext'
  | 'aria-colspan'
  | 'aria-controls'
  | 'aria-current'
  | 'aria-describedby'
  | 'aria-description'
  | 'aria-details'
  | 'aria-disabled'
  | 'aria-errormessage'
  | 'aria-expanded'
  | 'aria-flowto'
  | 'aria-haspopup'
  | 'aria-hidden'
  | 'aria-invalid'
  | 'aria-keyshortcuts'
  | 'aria-label'
  | 'aria-labelledby'
  | 'aria-level'
  | 'aria-live'
  | 'aria-multiline'
  | 'aria-multiselectable'
  | 'aria-orientation'
  | 'aria-owns'
  | 'aria-placeholder'
  | 'aria-posinset'
  | 'aria-pressed'
  | 'aria-readonly'
  | 'aria-relevant'
  | 'aria-required'
  | 'aria-roledescription'
  | 'aria-rowcount'
  | 'aria-rowindex'
  | 'aria-rowindextext'
  | 'aria-rowspan'
  | 'aria-selected'
  | 'aria-setsize'
  | 'aria-sort'
  | 'aria-valuemax'
  | 'aria-valuemin'
  | 'aria-valuenow'
  | 'aria-valuetext';

export const a11yAttributes: A11yAttributeName[] = [
  'role',
  'aria-activedescendant',
  'aria-atomic',
  'aria-autocomplete',
  'aria-braillelabel',
  'aria-brailleroledescription',
  'aria-busy',
  'aria-checked',
  'aria-colcount',
  'aria-colindex',
  'aria-colindextext',
  'aria-colspan',
  'aria-controls',
  'aria-current',
  'aria-describedby',
  'aria-description',
  'aria-details',
  'aria-disabled',
  'aria-errormessage',
  'aria-expanded',
  'aria-flowto',
  'aria-haspopup',
  'aria-hidden',
  'aria-invalid',
  'aria-keyshortcuts',
  'aria-label',
  'aria-labelledby',
  'aria-level',
  'aria-live',
  'aria-multiline',
  'aria-multiselectable',
  'aria-orientation',
  'aria-owns',
  'aria-placeholder',
  'aria-posinset',
  'aria-pressed',
  'aria-readonly',
  'aria-relevant',
  'aria-required',
  'aria-roledescription',
  'aria-rowcount',
  'aria-rowindex',
  'aria-rowindextext',
  'aria-rowspan',
  'aria-selected',
  'aria-setsize',
  'aria-sort',
  'aria-valuemax',
  'aria-valuemin',
  'aria-valuenow',
  'aria-valuetext',
];

type PartialRecord<K extends A11yAttributeName, T> = {
  [P in K]?: T;
};
export type A11yAttributes = PartialRecord<A11yAttributeName, string>;

/**
 * Usually called by ref={(ref) => forceTabIndex(ref, -1)} to workaround an issue
 * where the tabIndex is not applied to the element after re-render.
 */
export const forceTabIndex = (
  element: HTMLElement | undefined,
  tabIndex: number
) => {
  if (element) {
    element.tabIndex = tabIndex;
  }
};
