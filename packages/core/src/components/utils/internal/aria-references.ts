/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 */
import type { A11yAttributeName, A11yAttributes } from '../a11y';

const references = {
  'aria-describedby': 'ariaDescribedByElements',
  'aria-labelledby': 'ariaLabelledByElements',
  'aria-controls': 'ariaControlsElements',
  'aria-details': 'ariaDetailsElements',
  'aria-errormessage': 'ariaErrorMessageElements',
  'aria-flowto': 'ariaFlowToElements',
  'aria-owns': 'ariaOwnsElements',
  'aria-activedescendant': 'ariaActiveDescendantElement',
} as const satisfies Partial<Record<A11yAttributeName, string>>;

type Root = Document | ShadowRoot;
type ReferenceName = keyof typeof references;
type ReferenceProperty = (typeof references)[ReferenceName];
type MessageName = 'aria-describedby' | 'aria-errormessage';
const activeDescendant = 'ariaActiveDescendantElement';
type Target = HTMLElement &
  Partial<
    Record<
      Exclude<ReferenceProperty, typeof activeDescendant>,
      readonly Element[] | null
    >
  > & { ariaActiveDescendantElement?: Element | null };

export const referenceNames = Object.keys(references) as ReferenceName[];
export function isAriaReference(
  name: A11yAttributeName
): name is ReferenceName {
  return name in references;
}

function readElements(target: Target, property: ReferenceProperty) {
  if (property !== activeDescendant) return target[property] ?? [];
  const element = target[property];
  return element ? [element] : [];
}

function reflect(
  target: Target,
  property: ReferenceProperty,
  elements: readonly Element[]
) {
  const current = readElements(target, property);
  if (
    current.length === elements.length &&
    elements.every((element, index) => element === current[index])
  )
    return;
  if (property === activeDescendant) target[property] = elements[0] ?? null;
  else target[property] = elements;
}
type Update = () => void;
const observers = new WeakMap<
  Root,
  { observer: MutationObserver; updates: Map<string, Set<Update>> }
>();

function collectIds(node: Node, ids: Set<string>) {
  if (!(node instanceof Element)) return;
  if (node.id) ids.add(node.id);
  node.querySelectorAll('[id]').forEach((element) => ids.add(element.id));
}

// A referenced sibling can appear, disappear or change ID without a host
// render. Only bindings naming an affected ID are resolved again.
function observeReferences(root: Root, ids: Iterable<string>, update: Update) {
  let entry = observers.get(root);
  if (!entry) {
    const updates = new Map<string, Set<Update>>();
    const observer = new MutationObserver((records) => {
      const changed = new Set<string>();
      for (const record of records) {
        if (record.type === 'attributes') {
          if (record.oldValue) changed.add(record.oldValue);
          collectIds(record.target, changed);
        } else {
          record.addedNodes.forEach((node) => collectIds(node, changed));
          record.removedNodes.forEach((node) => collectIds(node, changed));
        }
      }
      const pending = new Set<Update>();
      changed.forEach((id) =>
        updates.get(id)?.forEach((run) => pending.add(run))
      );
      pending.forEach((run) => run());
    });
    observer.observe(root, {
      subtree: true,
      childList: true,
      attributeFilter: ['id'],
      attributeOldValue: true,
    });
    entry = { observer, updates };
    observers.set(root, entry);
  }
  const { observer, updates } = entry;
  const watched = new Set(ids);
  for (const id of watched) {
    let runs = updates.get(id);
    if (!runs) updates.set(id, (runs = new Set()));
    runs.add(update);
  }
  return () => {
    for (const id of watched) {
      const runs = updates.get(id);
      runs?.delete(update);
      if (!runs?.size) updates.delete(id);
    }
    if (!updates.size) {
      observer.disconnect();
      observers.delete(root);
    }
  };
}

// The parent and the nested control may render in either order.
const controllers = new WeakMap<HTMLElement, AriaReferences>();

// With external references, setting a string ID in validation would discard
// the reflected elements. Otherwise leave native, same-tree ID merging intact.
export function syncFieldMessage(
  host: HTMLElement,
  name: MessageName,
  message: HTMLElement | null
) {
  return controllers.get(host)?.syncFieldMessage(name, message) ?? false;
}

export function ariaReferencesFor(host: HTMLElement) {
  let controller = controllers.get(host);
  if (!controller) {
    controller = new AriaReferences();
    controllers.set(host, controller);
  }
  return controller;
}

export function withoutReflectedAttributes(
  host: HTMLElement,
  inherited: A11yAttributes
) {
  const attributes = { ...inherited };
  for (const name of referenceNames) {
    // Writing the ID string after reflection would clear the element list.
    if (references[name] in host) {
      delete attributes[name];
    }
  }
  return attributes;
}

class AriaReferences {
  private readonly explicit: Partial<
    Record<ReferenceProperty, readonly Element[]>
  > = {};
  private target?: Target;
  private unsubscribe?: () => void;
  private source?: { host: HTMLElement; attributes: A11yAttributes };
  private delegated?: {
    host: HTMLElement;
    attributes: A11yAttributes;
    managed?: A11yAttributes;
  };
  private readonly messages: Partial<
    Record<ReferenceName, HTMLElement | null>
  > = {};
  private readonly reflected = new Set<ReferenceName>();

  capture(host: Target, name: ReferenceName, value: string | null) {
    const property = references[name];
    // Assigning an element list reflects an empty string. Read the list before
    // removing the attribute, including targets with no ID.
    const elements = value === '' ? readElements(host, property) : null;
    if (elements?.length) this.explicit[property] = elements;
    else delete this.explicit[property];
  }

  syncFieldMessage(name: MessageName, message: HTMLElement | null) {
    const property = references[name];
    const external =
      this.source?.attributes[name]?.trim() || this.explicit[property];
    if (!external || !this.target || !(property in this.target)) {
      this.messages[name] = message;
      return false;
    }
    this.setMessage(name, message);
    return true;
  }

  delegate(
    host: HTMLElement,
    attributes: A11yAttributes,
    managed?: A11yAttributes
  ) {
    this.delegated = { host, attributes, managed };
    this.refresh();
  }

  setMessage(name: MessageName, message: HTMLElement | null) {
    if (this.messages[name] === message) return;
    this.messages[name] = message;
    this.refresh();
  }

  syncProxy(host: HTMLElement, target: HTMLElement) {
    const attributes: A11yAttributes = {};
    for (const name of referenceNames) {
      const value = host.getAttribute(name);
      if (value === null) continue;
      if (!(references[name] in target)) target.setAttribute(name, value);
      else {
        this.capture(host, name, value);
        attributes[name] = value;
      }
    }
    this.sync(host, target, attributes);
  }

  sync(host: HTMLElement, target: HTMLElement, attributes: A11yAttributes) {
    if (target === this.target && this.source?.attributes === attributes) {
      return;
    }
    this.target = target;
    this.source = { host, attributes };
    this.refresh();
  }

  private refresh() {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
    const target = this.target;
    if (!target || !this.source || !target.isConnected) {
      return;
    }
    if (
      this.delegated &&
      this.source.host.getRootNode() !== this.delegated.host.shadowRoot
    ) {
      for (const name in this.delegated.managed) {
        target.removeAttribute(name);
      }
      this.delegated = undefined;
    }
    // Component-owned trigger state belongs on the native control, not the
    // intermediate generic wrapper where e.g. aria-expanded is prohibited.
    for (const [name, value] of Object.entries(this.delegated?.managed ?? {})) {
      if (value !== undefined && target.getAttribute(name) !== value) {
        target.setAttribute(name, value);
      }
    }
    const bindings: {
      root: Root;
      property: ReferenceProperty;
      ids: string[];
      local?: HTMLElement | null;
    }[] = [];
    for (const name of referenceNames) {
      const property = references[name];
      if (!(property in target)) continue;
      // A nested trigger may control a local popup but use its parent's label.
      const delegated = this.delegated?.attributes[name] !== undefined;
      const source = delegated && this.delegated ? this.delegated : this.source;
      const { host, attributes } = source;
      const value = attributes[name];
      const ids =
        property === activeDescendant
          ? value
            ? [value]
            : undefined
          : value?.match(/\S+/g);
      const local = this.messages[name];
      const explicit = delegated
        ? (controllers.get(host)?.explicit[property] ??
          (value === '' ? readElements(host, property) : undefined))
        : this.explicit[property];
      if (explicit?.length) {
        this.reflected.add(name);
        reflect(target, property, local ? [...explicit, local] : explicit);
        continue;
      }
      if (!ids) {
        // Never clear component-owned relationships (e.g. the select listbox).
        if (this.reflected.delete(name) && target.getAttribute(name) === '')
          target.removeAttribute(name);
        if (
          local &&
          !target.getAttribute(name)?.split(/\s+/).includes(local.id)
        ) {
          target.setAttribute(name, local.id);
        }
        continue;
      }
      const root = host.getRootNode();
      if (root instanceof Document || root instanceof ShadowRoot) {
        this.reflected.add(name);
        bindings.push({ root, property, ids, local });
      }
    }
    if (!bindings.length) {
      return;
    }

    const update = () => {
      for (const { root, property, ids, local } of bindings) {
        const elements = ids
          .map((id) => root.getElementById(id))
          .filter((element): element is HTMLElement => element !== null);
        if (local) elements.push(local);
        reflect(target, property, elements);
      }
    };
    update();
    const roots = new Map<Root, string[]>();
    for (const { root, ids } of bindings) {
      roots.set(root, [...(roots.get(root) ?? []), ...ids]);
    }
    const subscriptions = Array.from(roots, ([root, ids]) =>
      observeReferences(root, ids, update)
    );
    this.unsubscribe = () => subscriptions.forEach((stop) => stop());
  }

  disconnect() {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
    this.source = undefined;
    this.target = undefined;
  }
}
