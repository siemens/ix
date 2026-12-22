/*
 * SPDX-FileCopyrightText: 2023 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { h, type VNode } from '@stencil/core';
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

/** Adds or removes `id` in an IDREF list attribute, keeping other IDs. */
export const setAriaReference = (
  element: HTMLElement,
  attribute: 'aria-describedby' | 'aria-errormessage',
  id: string,
  present: boolean
) => {
  const current = element.getAttribute(attribute) ?? '';
  const ids = current
    .split(/\s+/)
    .filter((existingId) => existingId !== '' && existingId !== id);

  if (present) {
    ids.push(id);
  }

  // Write only on change to avoid triggering mutation observers
  const next = ids.join(' ');
  if (next === current) {
    return;
  }

  if (next) {
    element.setAttribute(attribute, next);
  } else {
    element.removeAttribute(attribute);
  }
};

export const HOST_DESCRIPTION_SLOT = 'host-description';

/**
 * Slot for the {@link syncDescription} element; pair with the `a11y.host-description` SCSS mixin.
 * Rendered here so Stencil doesn't list it as public API. `onChange` re-syncs if a framework removes it.
 */
export const renderHostDescriptionSlot = (onChange: () => void): VNode =>
  h('slot', { name: HOST_DESCRIPTION_SLOT, onSlotchange: onChange });

let descriptionId = 0;
// Reused when a framework re-render drops the element, so targets keep no stale id
const descriptionIds = new WeakMap<HTMLElement, Map<string, string>>();

/** Describes `targets` via a light DOM child of `owner` (IDREFs can't reach into shadow roots). Returns its id. */
export const syncDescription = (
  owner: HTMLElement,
  text: string | null | undefined,
  {
    slot = HOST_DESCRIPTION_SLOT,
    targets = [owner],
  }: { slot?: string; targets?: HTMLElement[] } = {}
) => {
  let element = Array.from(owner.children).find(
    (child): child is HTMLElement =>
      child instanceof HTMLElement && child.slot === slot
  );

  if (!text && !element) {
    return undefined;
  }

  if (!element) {
    element = document.createElement('span');
    element.slot = slot;
    // Keeps it out of ancestors' name from content; describedby still reads it
    element.setAttribute('aria-hidden', 'true');
    owner.appendChild(element);
  }
  if (!element.id) {
    let ids = descriptionIds.get(owner);
    if (!ids) {
      ids = new Map();
      descriptionIds.set(owner, ids);
    }
    element.id = ids.get(slot) ?? `ix-${slot}-${++descriptionId}`;
    ids.set(slot, element.id);
  }

  if (text) {
    if (element.textContent !== text) {
      element.textContent = text;
    }
  } else {
    element.remove();
  }

  for (const target of targets) {
    setAriaReference(target, 'aria-describedby', element.id, !!text);
  }
  return element.id;
};

/** `textContent` without the {@link syncDescription} element. */
export const getHostTextContent = (host: HTMLElement) =>
  Array.from(host.childNodes)
    .filter(
      (node) =>
        !(node instanceof HTMLElement && node.slot === HOST_DESCRIPTION_SLOT)
    )
    .map((node) => node.textContent ?? '')
    .join('');
