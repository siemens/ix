/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 */
import { MixedInCtor, State } from '@stencil/core';
import type { A11yAttributeName, A11yAttributes } from '../../../a11y';
import {
  ariaReferencesFor,
  referenceNames,
  withoutReflectedAttributes,
} from '../../aria-references';
import { isServer, type StencilLifecycle } from '../../component';
import { AriaController, type AriaPolicy } from './aria-controller';

// Preserve the existing button forwarding surface, including custom roles.
// Live-region semantics stay on the host. BaseButton
// owns aria-disabled. New ARIA attributes must opt in explicitly.
export const buttonControlAttributes = [
  'role',
  ...referenceNames,
  'aria-autocomplete',
  'aria-braillelabel',
  'aria-brailleroledescription',
  'aria-busy',
  'aria-checked',
  'aria-colcount',
  'aria-colindex',
  'aria-colindextext',
  'aria-colspan',
  'aria-current',
  'aria-description',
  'aria-expanded',
  'aria-haspopup',
  'aria-hidden',
  'aria-invalid',
  'aria-keyshortcuts',
  'aria-label',
  'aria-level',
  'aria-multiline',
  'aria-multiselectable',
  'aria-orientation',
  'aria-placeholder',
  'aria-posinset',
  'aria-pressed',
  'aria-readonly',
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
] as const satisfies readonly A11yAttributeName[];

// Visibility applies to the whole subtree. The native control also needs it
// when used as decorative chrome by another component.
export function controlPolicy(...keep: A11yAttributeName[]): AriaPolicy {
  return {
    target: 'control',
    forward: ['aria-hidden'],
    relocate: [...buttonControlAttributes, 'aria-disabled' as const].filter(
      (name) => name !== 'aria-hidden' && !keep.includes(name)
    ),
  };
}

export const buttonAriaPolicy = controlPolicy('aria-disabled');
export const fieldAriaPolicy = {
  target: 'control',
  forward: [],
  relocate: ['aria-label', ...referenceNames, 'aria-description'],
} as const satisfies AriaPolicy;

/** Unlisted attributes stay on the host. Only explicit relocation needs hooks. */
export const AriaRoutingMixin = <B extends MixedInCtor<StencilLifecycle>>(
  Base: B
) => {
  class AriaRouting extends Base {
    readonly ariaPolicy: AriaPolicy = { target: 'control', forward: [] };
    @State() routedAria: A11yAttributes = {};
    #target?: HTMLElement;
    #controller?: AriaController;

    get #host() {
      if (!this.hostElement) {
        throw new Error('ARIA routing requires a component host.');
      }
      return this.hostElement;
    }

    readonly ariaTarget = (element?: HTMLElement) => {
      this.#target = element;
    };

    get controlAria() {
      return withoutReflectedAttributes(
        this.#target ?? this.#host,
        this.routedAria
      );
    }

    override connectedCallback() {
      super.connectedCallback?.();
      this.#controller ??= new AriaController(
        this.#host,
        // Server output keeps author attributes on the host, so the client
        // can resolve references after hydration.
        isServer
          ? {
              ...this.ariaPolicy,
              forward: [
                ...this.ariaPolicy.forward,
                ...(this.ariaPolicy.relocate ?? []),
              ].filter((name) => !this.ariaPolicy.reserved?.includes(name)),
              relocate: [],
              reserved: [],
            }
          : this.ariaPolicy,
        (attributes) => {
          this.routedAria = attributes;
        }
      );
      this.#controller.connect();
      if (this.#target) this.#controller.sync(this.#target);
    }

    override componentDidRender() {
      super.componentDidRender?.();
      if (this.#target) this.#controller?.sync(this.#target);
      else if (this.ariaPolicy.target === 'control')
        ariaReferencesFor(this.#host).disconnect();
    }

    override disconnectedCallback() {
      this.#controller?.disconnect();
      super.disconnectedCallback?.();
    }
  }
  return AriaRouting;
};
