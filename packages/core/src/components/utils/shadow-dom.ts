/*
 * SPDX-FileCopyrightText: 2024 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
export function closestElement(selector: string, el: any): null | Element {
  if (!el) {
    return null;
  }
  return (
    el.closest(selector) ||
    closestElement(selector, (el.getRootNode() as any).host)
  );
}

export function getSlottedElements<R = any>(slot: any): R[] {
  return slot.assignedElements({ flatten: true });
}

export function hasSlottedElements(slot: any) {
  if (!slot) {
    return false;
  }
  return slot.assignedElements({ flatten: true }).length !== 0;
}

export function hasSlottedContent(slot?: HTMLSlotElement | null) {
  if (!slot) {
    return false;
  }

  if (hasSlottedElements(slot)) {
    return true;
  }

  return slot
    .assignedNodes({ flatten: true })
    .some(
      (node) =>
        node.nodeType === Node.TEXT_NODE &&
        (node.textContent ?? '').trim().length > 0
    );
}

/**
 * Whether the node is slottable content: an element or non-blank text.
 * Comments (e.g. framework placeholders) and whitespace are ignored.
 */
export function isContentNode(node: Node) {
  return (
    node.nodeType === Node.ELEMENT_NODE ||
    (node.nodeType === Node.TEXT_NODE && !!node.textContent?.trim())
  );
}

/**
 * Whether the host has light DOM content for its default slot.
 * Use it before the first render, when no `slotchange` has fired yet.
 */
export function hasDefaultSlotContent(host: Element) {
  return Array.from(host.childNodes).some(
    (node) =>
      isContentNode(node) &&
      !(
        node.nodeType === Node.ELEMENT_NODE &&
        (node as Element).hasAttribute('slot')
      )
  );
}

/**
 * Whether the host has light DOM elements for the named slot.
 * Use it before the first render, when no `slotchange` has fired yet.
 */
export function hasNamedSlotContent(host: Element, name: string) {
  return Array.from(host.children).some(
    (child) => child.getAttribute('slot') === name
  );
}

/**
 * Whether focus is inside light DOM content assigned to the host's default slot.
 */
export function hasFocusInDefaultSlot(host: Element) {
  return Array.from(host.children).some(
    (child) => !child.hasAttribute('slot') && child.matches(':focus-within')
  );
}

export function containsElement(target: Element, element: Element) {
  const hasShadowDom = target.shadowRoot;

  if (hasShadowDom) {
    target.contains(element) || target.shadowRoot.contains(element);
  }

  return target.contains(element);
}

export function closestPassShadow(node: Node | null, selector: string) {
  if (!node) {
    return null;
  }

  if (node instanceof ShadowRoot) {
    return closestPassShadow(node.host, selector);
  }

  if (node instanceof HTMLElement) {
    if (node.matches(selector)) {
      return node;
    }

    return closestPassShadow(node.assignedSlot ?? node.parentNode, selector);
  }

  return closestPassShadow(node.parentNode, selector);
}

/**
 * Returns an array of elements representing the path from the given element
 * to the document root, similar to Event.composedPath().
 * This function respects shadow DOM boundaries and traverses through them.
 *
 * @param element - The HTMLElement to start the path from
 * @returns An array of Elements including the element itself, shadow roots, and parent elements
 *
 * @example
 * ```typescript
 * const button = document.querySelector('ix-button');
 * const path = getComposedPath(button);
 * // Returns: [button, shadow-root, ix-button, body, html, document]
 * ```
 */
export function getComposedPath(element: HTMLElement): Element[] {
  const path: Element[] = [];
  let currentElement: Node | null = element;

  while (currentElement) {
    if (currentElement instanceof Element) {
      path.push(currentElement);

      // Check if we're inside a shadow root
      const rootNode = currentElement.getRootNode();
      if (rootNode instanceof ShadowRoot) {
        // Continue with the shadow host
        currentElement = rootNode.host;
        continue;
      }

      // Move to the parent element
      currentElement = currentElement.parentElement;
    } else if (currentElement instanceof Document) {
      // Reached the document, stop here
      break;
    } else {
      // Move to parent node for other node types
      currentElement = currentElement.parentNode;
    }
  }

  return path;
}
