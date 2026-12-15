/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 */
import type { A11yAttributeName, A11yAttributes } from '../../../a11y';
import { ariaReferencesFor, isAriaReference } from '../../aria-references';
import {
  observeAriaAttributes,
  unobserveAriaAttributes,
} from './aria-attribute-observer';
import { observeRelocatedRemovals } from './aria-compatibility';

export interface AriaPolicy {
  target: 'control' | 'delegate';
  forward: readonly A11yAttributeName[];
  relocate?: readonly A11yAttributeName[];
  managed?: () => A11yAttributes;
}

const controllers = new WeakMap<HTMLElement, AriaController>();

// Internal consumers such as ix-badge must merge their IDs with the original
// IDs, even after the control has taken ownership of the relationship.
export function descriptionIds(host: HTMLElement) {
  return (
    host.getAttribute('aria-describedby') ??
    controllers.get(host)?.attributes['aria-describedby']
  );
}

export class AriaController {
  private watchProperty?: (name: A11yAttributeName) => void;
  private readonly remove: HTMLElement['removeAttribute'];
  private readonly names: readonly A11yAttributeName[];
  attributes: A11yAttributes = {};

  constructor(
    private readonly host: HTMLElement,
    private readonly policy: AriaPolicy,
    private readonly update: (attributes: A11yAttributes) => void
  ) {
    this.remove = host.removeAttribute.bind(host);
    this.names = [...policy.forward, ...(policy.relocate ?? [])];
    controllers.set(host, this);
  }

  connect() {
    this.read();
    observeAriaAttributes(this.host, (names) => this.read(names));
  }

  private read(changes?: ReadonlySet<A11yAttributeName>) {
    const next = { ...this.attributes };
    let changed = false;
    for (const name of this.names) {
      if (changes && !changes.has(name)) continue;
      const value = this.host.getAttribute(name);
      if (this.policy.relocate?.includes(name)) {
        // Ignore our own removal records. Consumer removals arrive via clear().
        if (value === null) continue;
        if (typeof Element !== 'undefined') {
          this.watchProperty ??= observeRelocatedRemovals(
            this.host,
            this.clear
          );
          this.watchProperty(name);
        }
        if (isAriaReference(name)) {
          ariaReferencesFor(this.host).capture(this.host, name, value);
          changed = true;
        }
        this.remove(name);
      }
      if (value === (next[name] ?? null)) continue;
      if (value === null) delete next[name];
      else next[name] = value;
      changed = true;
    }
    if (changed) {
      this.attributes = next;
      this.update(next);
    }
  }

  private clear = (attribute: string) => {
    const name = this.policy.relocate?.find(
      (candidate) => candidate === attribute
    );
    if (!name || this.attributes[name] === undefined) return false;
    if (isAriaReference(name)) {
      ariaReferencesFor(this.host).capture(this.host, name, null);
    }
    const next = { ...this.attributes };
    delete next[name];
    this.attributes = next;
    this.update(next);
    return true;
  };

  sync(target: HTMLElement) {
    if (this.policy.target === 'delegate') {
      ariaReferencesFor(target).delegate(
        this.host,
        this.attributes,
        this.policy.managed?.()
      );
    } else {
      ariaReferencesFor(this.host).sync(this.host, target, this.attributes);
    }
  }

  disconnect() {
    unobserveAriaAttributes(this.host);
    if (this.policy.target === 'control')
      ariaReferencesFor(this.host).disconnect();
  }
}
