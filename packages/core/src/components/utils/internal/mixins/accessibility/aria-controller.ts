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
  reserved?: readonly A11yAttributeName[];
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
    this.names = [
      ...new Set([
        ...policy.forward,
        ...(policy.relocate ?? []),
        ...(policy.reserved ?? []),
      ]),
    ];
    ariaReferencesFor(host).route();
  }

  connect() {
    this.read();
    observeAriaAttributes(this.host, this.read);
  }

  private read = (changes?: ReadonlySet<A11yAttributeName>) => {
    const next = { ...this.attributes };
    let changed = false;
    for (const name of this.names) {
      if (changes && !changes.has(name)) continue;
      const value = this.host.getAttribute(name);
      if (this.policy.reserved?.includes(name)) {
        if (value !== null) this.remove(name);
        continue;
      }
      if (this.policy.relocate?.includes(name)) {
        // Ignore our own removal records. Consumer removals arrive via clear().
        if (value === null) continue;
        if (typeof Element !== 'undefined') {
          this.watchProperty ??= observeRelocatedRemovals(
            this.host,
            this.clear,
            (attribute) => this.relocatedName(attribute) !== undefined
          );
          this.watchProperty(name);
        }
        if (isAriaReference(name)) {
          ariaReferencesFor(this.host).capture(name, value);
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
  };

  private relocatedName(attribute: string) {
    return this.policy.relocate?.find(
      (candidate) =>
        candidate === attribute && this.attributes[candidate] !== undefined
    );
  }

  private clear = (attribute: string) => {
    const name = this.relocatedName(attribute);
    if (!name) return;
    if (isAriaReference(name)) {
      ariaReferencesFor(this.host).capture(name, null);
    }
    const next = { ...this.attributes };
    delete next[name];
    this.attributes = next;
    this.update(next);
  };

  sync(target: HTMLElement) {
    if (this.policy.target === 'delegate') {
      ariaReferencesFor(target).delegate(this.host, this.attributes);
    } else {
      ariaReferencesFor(this.host).sync(target, this.attributes);
    }
  }

  disconnect() {
    unobserveAriaAttributes(this.host);
    ariaReferencesFor(this.host).disconnect();
  }
}
