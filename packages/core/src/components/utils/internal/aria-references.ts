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
  // Getters hide detached elements without clearing the browser's stored
  // references. Always replace the list, even when both appear empty.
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
  if (node.childElementCount)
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
          if (record.target instanceof Element && record.target.id)
            changed.add(record.target.id);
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

interface ReferenceBinding {
  root: Root;
  property: ReferenceProperty;
  ids: string[];
  additions: HTMLElement[];
}

function bindReferences(target: Target, bindings: ReferenceBinding[]) {
  const roots = new Map<Root, string[]>();
  for (const { root, ids } of bindings) {
    roots.set(root, [...(roots.get(root) ?? []), ...ids]);
  }
  const subscriptions = Array.from(roots, ([root, ids]) => {
    const scoped = bindings.filter((binding) => binding.root === root);
    const update = () => {
      for (const { property, ids, additions } of scoped) {
        const elements = ids
          .map((id) => root.getElementById(id))
          .filter((element): element is HTMLElement => element !== null);
        reflect(target, property, [...new Set([...elements, ...additions])]);
      }
    };
    update();
    return observeReferences(root, ids, update);
  });
  return () => subscriptions.forEach((stop) => stop());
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
    controller = new AriaReferences(host);
    controllers.set(host, controller);
  }
  return controller;
}

export function withoutReflectedAttributes(
  target: HTMLElement,
  inherited: A11yAttributes
) {
  const attributes = { ...inherited };
  for (const name of referenceNames) {
    // Writing the ID string after reflection would clear the element list.
    if (references[name] in target) {
      delete attributes[name];
    }
  }
  return attributes;
}

export function bindProxyReferences(host: HTMLElement, target: HTMLElement) {
  const binding = new AriaReferences(host);
  binding.syncProxy(target);
  return () => binding.disconnect();
}

class AriaReferences {
  private routed = false;
  private readonly descriptions = new Set<HTMLElement>();
  private nativeDescriptions?: ReturnType<typeof bindNativeDescriptions>;
  private delegateTarget?: AriaReferences;
  private readonly explicit: Partial<
    Record<ReferenceProperty, readonly Element[]>
  > = {};
  private target?: Target;
  private unsubscribe?: () => void;
  private attributes?: A11yAttributes;
  private delegated?: {
    host: HTMLElement;
    attributes: A11yAttributes;
  };
  private readonly messages: Partial<
    Record<ReferenceName, HTMLElement | null>
  > = {};
  private readonly reflected = new Set<ReferenceName>();

  constructor(private readonly host: HTMLElement) {}

  route() {
    // A badge can connect before its slotted custom element upgrades.
    this.nativeDescriptions?.restore();
    this.nativeDescriptions = undefined;
    this.routed = true;
  }

  addDescription(description: HTMLElement) {
    const update = () => {
      if (this.routed) {
        (this.delegateTarget ?? this).refresh();
      } else if (this.descriptions.size) {
        this.nativeDescriptions ??= bindNativeDescriptions(
          this.host,
          this.descriptions
        );
        this.nativeDescriptions.update();
      } else {
        this.nativeDescriptions?.restore();
        this.nativeDescriptions = undefined;
      }
    };
    this.descriptions.add(description);
    update();
    return () => {
      this.descriptions.delete(description);
      update();
    };
  }

  capture(name: ReferenceName, value: string | null) {
    const property = references[name];
    // Assigning an element list reflects an empty string. Read the list before
    // removing the attribute, including targets with no ID.
    const elements = value === '' ? readElements(this.host, property) : null;
    if (elements?.length) this.explicit[property] = elements;
    else delete this.explicit[property];
  }

  syncFieldMessage(name: MessageName, message: HTMLElement | null) {
    const property = references[name];
    const external =
      this.attributes?.[name]?.trim() ||
      this.explicit[property] ||
      (name === 'aria-describedby' && this.descriptions.size);
    if (!external || !this.target || !(property in this.target)) {
      this.messages[name] = message;
      return false;
    }
    this.setMessage(name, message);
    return true;
  }

  delegate(host: HTMLElement, attributes: A11yAttributes) {
    ariaReferencesFor(host).delegateTarget = this;
    if (
      this.delegated?.host === host &&
      this.delegated.attributes === attributes
    )
      return;
    this.delegated = { host, attributes };
    this.refresh();
  }

  setMessage(name: MessageName, message: HTMLElement | null) {
    if (this.messages[name] === message) return;
    this.messages[name] = message;
    this.refresh();
  }

  syncProxy(target: HTMLElement) {
    const attributes: A11yAttributes = {};
    for (const name of referenceNames) {
      const value = this.host.getAttribute(name);
      if (value === null) continue;
      if (!(references[name] in target)) target.setAttribute(name, value);
      else {
        this.capture(name, value);
        attributes[name] = value;
      }
    }
    this.sync(target, attributes);
  }

  sync(target: HTMLElement, attributes: A11yAttributes) {
    if (!target.isConnected) {
      this.disconnect();
      return;
    }
    if (target === this.target && this.attributes === attributes) {
      return;
    }
    this.target = target;
    this.attributes = attributes;
    this.refresh();
  }

  private refresh() {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
    const target = this.target;
    if (!target || !this.attributes || !target.isConnected) {
      return;
    }
    if (
      this.delegated &&
      this.host.getRootNode() !== this.delegated.host.shadowRoot
    ) {
      this.delegated = undefined;
    }
    const bindings: ReferenceBinding[] = [];
    for (const name of referenceNames) {
      const binding = this.resolve(target, name, this.attributes);
      if (binding) bindings.push(binding);
    }
    if (bindings.length) this.unsubscribe = bindReferences(target, bindings);
  }

  private resolve(
    target: Target,
    name: ReferenceName,
    attributes: A11yAttributes
  ): ReferenceBinding | undefined {
    const property = references[name];
    const additions = name === 'aria-describedby' ? [...this.descriptions] : [];
    if (name === 'aria-describedby' && this.delegated)
      additions.push(...ariaReferencesFor(this.delegated.host).descriptions);
    // A nested trigger may control a local popup but use its parent's label.
    const delegated =
      this.delegated?.attributes[name] !== undefined
        ? this.delegated
        : undefined;
    const host = delegated?.host ?? this.host;
    const value = (delegated?.attributes ?? attributes)[name];
    if (!(property in target)) {
      if (additions.length || this.reflected.delete(name)) {
        const merged = new Set(value?.match(/\S+/g));
        additions.forEach((node) => merged.add(node.id));
        if (merged.size) target.setAttribute(name, [...merged].join(' '));
        else target.removeAttribute(name);
        if (additions.length) this.reflected.add(name);
      }
      return;
    }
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
    if (!ids && !explicit?.length && !additions.length) {
      // Never clear component-owned relationships (e.g. the select listbox).
      if (this.reflected.delete(name) && target.getAttribute(name) === '')
        target.removeAttribute(name);
      if (
        local &&
        !target.getAttribute(name)?.split(/\s+/).includes(local.id)
      ) {
        target.setAttribute(name, local.id);
      }
      return;
    }
    if (local) additions.push(local);
    this.reflected.add(name);
    if (!ids) {
      reflect(target, property, [
        ...new Set([...(explicit ?? []), ...additions]),
      ]);
      return;
    }
    const root = host.getRootNode();
    if (root instanceof Document || root instanceof ShadowRoot) {
      return { root, property, ids, additions };
    }
  }

  disconnect() {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
    this.attributes = undefined;
    this.target = undefined;
    this.delegateTarget = undefined;
  }
}

// Native anchors keep their author attributes. Observe only author writes,
// never our own merged output, and restore the latest value on disposal.
function bindNativeDescriptions(host: Target, descriptions: Set<HTMLElement>) {
  const name = 'aria-describedby';
  const property = references[name];
  let value: string | null;
  let explicit: readonly Element[] | undefined;
  const read = () => {
    value = host.getAttribute(name);
    explicit = value === '' ? readElements(host, property) : undefined;
  };
  const observer = new MutationObserver(() => {
    read();
    // An unregistered custom element can relocate or rewrite the attribute.
    // Track its latest value for cleanup, but never compete with its writer.
    if (host.localName.includes('-') || host.hasAttribute('is')) return;
    update();
  });
  const pause = () => {
    if (observer.takeRecords().length) read();
    observer.disconnect();
  };
  const update = () => {
    pause();
    if (explicit?.length) {
      reflect(host, property, [...new Set([...explicit, ...descriptions])]);
    } else {
      const ids = new Set(value?.match(/\S+/g));
      descriptions.forEach((node) => ids.add(node.id));
      host.setAttribute(name, [...ids].join(' '));
    }
    observer.observe(host, { attributeFilter: [name] });
  };
  read();
  return {
    update,
    restore() {
      pause();
      if (explicit?.length) reflect(host, property, explicit);
      else if (value === null) host.removeAttribute(name);
      else host.setAttribute(name, value);
    },
  };
}
