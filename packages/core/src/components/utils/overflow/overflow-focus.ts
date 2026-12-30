/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { dropdownController } from '../../dropdown/dropdown-controller';
import {
  getDeepActiveElement,
  isWithinInertSubtree,
} from '../focus/focus-trap';
import {
  focusableQueryString,
  tryFocusElement,
} from '../focus/focus-utilities';
import {
  isOverflowHidden,
  MENU_SLOT,
  type OverflowLayout,
} from './overflow-manager';

function isWithin(container: Element, node: Node | null) {
  let current: Node | null | undefined = node;

  while (current && current !== container) {
    current = current.parentNode ?? (current as Partial<ShadowRoot>).host;
  }

  return !!current;
}

// Visits elements in the order they are rendered, through shadow roots and slots.
function* walk(element: Element): Generator<Element> {
  yield element;

  const assigned =
    element instanceof HTMLSlotElement ? element.assignedElements() : [];
  const children =
    assigned.length > 0
      ? assigned
      : Array.from((element.shadowRoot ?? element).children);

  for (const child of children) {
    yield* walk(child);
  }
}

function isFocusable(element: Element) {
  if (
    !element.matches(focusableQueryString) ||
    isWithinInertSubtree(element)
  ) {
    return false;
  }

  if (typeof element.checkVisibility === 'function') {
    return element.checkVisibility({ visibilityProperty: true });
  }

  let current: Element | null = element;
  while (current) {
    const style = getComputedStyle(current);
    if (
      style.display === 'none' ||
      style.visibility === 'hidden' ||
      style.visibility === 'collapse'
    ) {
      return false;
    }
    current = current.parentElement;
  }

  return true;
}

function focusFirst(element: Element) {
  for (const candidate of walk(element)) {
    if (isFocusable(candidate)) {
      tryFocusElement(candidate);

      if (isWithin(candidate, getDeepActiveElement())) {
        return true;
      }
    }
  }

  return false;
}

function focusNearest(children: Element[], index: number) {
  const previous = children.slice(0, index).reverse();
  const next = children.slice(index + 1);

  return [...previous, ...next].some(focusFirst);
}

function getMenuElements(host: Element) {
  return Array.from(host.children).filter((child) => child.slot === MENU_SLOT);
}

function getOpenDropdowns(elements: Element[]) {
  return elements
    .flatMap((element) => Array.from(walk(element)))
    .map((element) => element.getAttribute('data-ix-dropdown-trigger'))
    .map((id) => (id ? dropdownController.getDropdownById(id) : undefined))
    .filter((dropdown) => dropdown !== undefined)
    .filter((dropdown) => dropdown.isPresent());
}

/**
 * Has to be called before the layout is applied. The returned function moves
 * the focus on if the focused element is gone afterwards.
 */
export function captureOverflowFocus(host: Element, layout: OverflowLayout) {
  const active = getDeepActiveElement();
  const children = Array.from(host.children);
  const menuElements = getMenuElements(host);
  const focusedIndex = children.findIndex((child) => isWithin(child, active));

  const hiding = layout.hiddenItems.filter((item) => !isOverflowHidden(item));
  const returning = layout.visibleItems.filter(isOverflowHidden);
  const menuDropdowns = getOpenDropdowns(menuElements);

  const isItemHiding = hiding.some((item) => item === children[focusedIndex]);
  // The dropdown of a custom trigger can be placed outside of the host.
  const isMenuHiding =
    !layout.hasOverflow &&
    [
      ...menuElements,
      ...menuDropdowns.map(({ hostElement }) => hostElement),
    ].some((element) => isWithin(element, active));

  const obsoleteDropdowns = [
    ...getOpenDropdowns(hiding),
    ...(layout.hasOverflow ? [] : menuDropdowns),
  ];

  return () => {
    if (isItemHiding) {
      menuElements.some(focusFirst) || focusNearest(children, focusedIndex);
    } else if (isMenuHiding) {
      returning.some(focusFirst) || focusNearest(children, children.length);
    }

    // They would be open again as soon as their trigger returns.
    obsoleteDropdowns.forEach((dropdown) =>
      dropdownController.dismiss(dropdown)
    );
  };
}

function clearDanglingActiveDescendant(host: Element) {
  const elements = getMenuElements(host).flatMap((menu) => [
    menu,
    ...Array.from(menu.querySelectorAll('[aria-activedescendant]')),
  ]);

  for (const element of elements) {
    const id = element.getAttribute('aria-activedescendant');
    const root = element.getRootNode() as Document | ShadowRoot;

    if (id && !root.getElementById(id)) {
      element.removeAttribute('aria-activedescendant');
    }
  }
}

/**
 * Moves the focus to the menu when the focused menu entry is removed.
 * Returns a function to stop watching.
 */
export function watchOverflowMenuFocus(host: HTMLElement) {
  let focusedEntry: Element | undefined;

  const onFocusIn = (event: FocusEvent) => {
    const target = event.composedPath()[0] as Element;
    const isInMenu = getMenuElements(host).some((menu) =>
      isWithin(menu, target)
    );
    focusedEntry = isInMenu ? target : undefined;
  };

  // Browsers may report the removal of an element as a loss of focus. Whether it
  // was removed or left by the user is only known afterwards.
  const onFocusOut = () => {
    const entry = focusedEntry;
    queueMicrotask(() => {
      if (entry === focusedEntry && entry?.isConnected) {
        focusedEntry = undefined;
      }
    });
  };

  const observer = new MutationObserver(() => {
    clearDanglingActiveDescendant(host);

    if (!focusedEntry || focusedEntry.isConnected) {
      return;
    }
    focusedEntry = undefined;

    const active = getDeepActiveElement();
    if (active && active !== document.body) {
      return;
    }

    const children = Array.from(host.children);
    getMenuElements(host).some(focusFirst) ||
      focusNearest(children, children.length);
  });

  host.addEventListener('focusin', onFocusIn);
  host.addEventListener('focusout', onFocusOut);
  observer.observe(host, { childList: true, subtree: true });

  return () => {
    host.removeEventListener('focusin', onFocusIn);
    host.removeEventListener('focusout', onFocusOut);
    observer.disconnect();
  };
}
