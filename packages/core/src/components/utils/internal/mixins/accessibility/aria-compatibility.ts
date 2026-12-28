/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 */
import type { A11yAttributeName } from '../../../a11y';

type Clear = (name: string) => void;
let properties: Map<string, string> | undefined;

// Once relocated, removing an absent attribute produces no mutation record.
// Keep these hooks on the individual host, including while it is detached.
// Calls through Element.prototype bypass them.
export function observeRelocatedRemovals(
  host: HTMLElement,
  clear: Clear,
  has: (name: string) => boolean
) {
  const { removeAttribute, removeAttributeNS, toggleAttribute } = host;
  Object.defineProperties(host, {
    removeAttribute: {
      configurable: true,
      writable: true,
      value(this: HTMLElement, name: string) {
        removeAttribute.call(this, name);
        if (this === host) clear(String(name).toLowerCase());
      },
    },
    removeAttributeNS: {
      configurable: true,
      writable: true,
      value(this: HTMLElement, namespace: string | null, name: string) {
        removeAttributeNS.call(this, namespace, name);
        if (this === host && !namespace) clear(name);
      },
    },
    toggleAttribute: {
      configurable: true,
      writable: true,
      value(this: HTMLElement, name: string, force?: boolean) {
        const attribute = String(name).toLowerCase();
        // A pending physical write takes precedence over the relocated value.
        if (this === host && !host.hasAttribute(name) && has(attribute)) {
          if (force) return true;
          clear(attribute);
          return false;
        }
        const present =
          force === undefined
            ? toggleAttribute.call(this, name)
            : toggleAttribute.call(this, name, force);
        if (this === host && !present) clear(attribute);
        return present;
      },
    },
  });

  // Native ARIA setters do not dispatch through removeAttribute().
  properties ??= new Map(
    Object.getOwnPropertyNames(Element.prototype)
      .filter((prop) => prop === 'role' || prop.startsWith('aria'))
      .map((prop) => [prop.toLowerCase().replace(/elements?$/, ''), prop])
  );
  return (name: A11yAttributeName) => {
    const property = properties?.get(name.replace('-', ''));
    if (!property || Object.prototype.hasOwnProperty.call(host, property))
      return;
    const descriptor = Object.getOwnPropertyDescriptor(
      Element.prototype,
      property
    );
    const set = descriptor?.set;
    if (!set || !descriptor.get) return;
    Object.defineProperty(host, property, {
      ...descriptor,
      set(this: HTMLElement, value: unknown) {
        set.call(this, value);
        if (this === host && !host.hasAttribute(name)) clear(name);
      },
    });
  };
}
