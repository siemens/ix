/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { A11yAttributeName, a11yAttributes } from './../../../a11y';

type AriaMutationHandler = (
  attributeNames: ReadonlySet<A11yAttributeName>
) => void;

interface AriaObserverRegistration {
  handler: AriaMutationHandler;
}

const reportMutationError = (error: unknown) => {
  if (typeof reportError === 'function') {
    reportError(error);
    return;
  }

  console.error(error);
};

// A MutationObserver can watch many direct targets and keeps only weak references
// to them, so all IX hosts can share one observer without observing a whole subtree.
const registrations = new WeakMap<HTMLElement, AriaObserverRegistration>();
const suppressedHosts = new WeakSet<HTMLElement>();
let observer: MutationObserver | undefined;
let registrationCount = 0;

const dispatchMutations: MutationCallback = (mutations) => {
  const changesByHandler = new Map<
    AriaMutationHandler,
    Set<A11yAttributeName>
  >();

  mutations.forEach((mutation) => {
    const hostElement = mutation.target as HTMLElement;
    if (suppressedHosts.has(hostElement)) {
      return;
    }

    const registration = registrations.get(hostElement);
    const attributeName = mutation.attributeName as A11yAttributeName | null;
    if (!registration || !attributeName) {
      return;
    }

    let changedAttributes = changesByHandler.get(registration.handler);
    if (!changedAttributes) {
      changedAttributes = new Set();
      changesByHandler.set(registration.handler, changedAttributes);
    }
    changedAttributes.add(attributeName);
  });

  changesByHandler.forEach((attributeNames, handler) => {
    try {
      handler(attributeNames);
    } catch (error) {
      reportMutationError(error);
    }
  });
};

const getObserver = () => {
  if (typeof MutationObserver === 'undefined') {
    return undefined;
  }

  observer ??= new MutationObserver(dispatchMutations);
  return observer;
};

export const observeAriaAttributes = (
  hostElement: HTMLElement,
  handler: AriaMutationHandler
): boolean => {
  const ariaObserver = getObserver();
  if (!ariaObserver) {
    return false;
  }

  if (!registrations.has(hostElement)) {
    registrationCount++;
  }
  registrations.set(hostElement, { handler });
  ariaObserver.observe(hostElement, {
    attributeFilter: a11yAttributes,
    attributes: true,
  });
  return true;
};

export const unobserveAriaAttributes = (hostElement: HTMLElement) => {
  if (!registrations.delete(hostElement)) {
    return;
  }

  registrationCount--;
  if (registrationCount === 0) {
    observer?.disconnect();
    observer = undefined;
  }
};

export const runWithoutAriaAttributeObservation = <T>(
  hostElement: HTMLElement,
  callback: () => T
): T => {
  const registration = registrations.get(hostElement);
  if (!registration || !observer) {
    return callback();
  }

  const activeObserver = observer;
  dispatchMutations(activeObserver.takeRecords(), activeObserver);
  suppressedHosts.add(hostElement);

  try {
    return callback();
  } finally {
    const remainingMutations = activeObserver
      .takeRecords()
      .filter((mutation) => mutation.target !== hostElement);
    suppressedHosts.delete(hostElement);
    dispatchMutations(remainingMutations, activeObserver);
  }
};

export const flushAriaAttributeMutations = () => {
  if (observer) {
    dispatchMutations(observer.takeRecords(), observer);
  }
};

type AriaRemovalHandler = (attributeName: A11yAttributeName) => void;

const ariaPropertyAttributes = new Map(
  a11yAttributes.map((attributeName) => [
    attributeName.replace('-', ''),
    attributeName,
  ])
);
const removalHandlers = new WeakMap<HTMLElement, AriaRemovalHandler>();
const patchedPrototypes = new WeakSet<object>();

const patchAriaRemovalOnPrototype = (prototype: object) => {
  const { removeAttribute, toggleAttribute } = Element.prototype;

  const notifyRemoval = (host: HTMLElement, attributeName: string) => {
    // HTML attribute names are matched case-insensitively.
    const normalizedName = String(attributeName).toLowerCase();
    if (
      a11yAttributes.includes(normalizedName as A11yAttributeName) &&
      !host.hasAttribute(normalizedName)
    ) {
      removalHandlers.get(host)?.(normalizedName as A11yAttributeName);
    }
  };

  // ARIA attributes are moved from the host to the internal element during
  // initialization. When Angular later calls removeAttribute(), the host
  // attribute is already absent, so no MutationObserver record is created.
  // Intercept the call to also clear the forwarded internal attribute.
  Object.defineProperty(prototype, 'removeAttribute', {
    configurable: true,
    writable: true,
    value: function (this: HTMLElement, attributeName: string) {
      removeAttribute.call(this, attributeName);
      notifyRemoval(this, attributeName);
    },
  });

  Object.defineProperty(prototype, 'toggleAttribute', {
    configurable: true,
    writable: true,
    value: function (
      this: HTMLElement,
      attributeName: string,
      force?: boolean
    ) {
      const result =
        force === undefined
          ? toggleAttribute.call(this, attributeName)
          : toggleAttribute.call(this, attributeName, force);
      if (!result) {
        notifyRemoval(this, attributeName);
      }
      return result;
    },
  });

  const visitedProperties = new Set<string>();
  for (
    let current: object | null = Object.getPrototypeOf(prototype);
    current;
    current = Object.getPrototypeOf(current)
  ) {
    for (const propertyName of Object.getOwnPropertyNames(current)) {
      const attributeName = ariaPropertyAttributes.get(
        propertyName.toLowerCase()
      );
      if (!attributeName || visitedProperties.has(propertyName)) {
        continue;
      }
      visitedProperties.add(propertyName);

      const descriptor = Object.getOwnPropertyDescriptor(current, propertyName);
      if (!descriptor?.get || !descriptor.set) {
        continue;
      }
      const { get, set } = descriptor;

      // Native reflected setters do not call the patched removeAttribute.
      Object.defineProperty(prototype, propertyName, {
        configurable: true,
        enumerable: descriptor.enumerable,
        get,
        set(this: HTMLElement, value: string | null) {
          set.call(this, value);
          if (!this.hasAttribute(attributeName)) {
            removalHandlers.get(this)?.(attributeName);
          }
        },
      });
    }
  }
};

// Patches are applied once per component prototype and dispatch to the
// per-host handler, so instances do not define own accessors.
export const patchAriaAttributeRemoval = (
  hostElement: HTMLElement,
  handler: AriaRemovalHandler
) => {
  removalHandlers.set(hostElement, handler);

  const prototype = Object.getPrototypeOf(hostElement);
  if (!patchedPrototypes.has(prototype)) {
    patchedPrototypes.add(prototype);
    patchAriaRemovalOnPrototype(prototype);
  }
};
