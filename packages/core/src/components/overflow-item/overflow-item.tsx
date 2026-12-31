/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, Element, h, Host, Mixin, Prop, Watch } from '@stencil/core';
import { DefaultMixins } from '../utils/internal/component';
import { releaseOverflowElement } from '../utils/overflow/overflow-manager';

/**
 * Marks content which `ix-overflow` can hide. Wraps exactly one element.
 *
 * @since 6.2.0
 *
 * @slot - The element which is shown or hidden.
 */
@Component({
  tag: 'ix-overflow-item',
  styleUrl: 'overflow-item.scss',
  shadow: true,
})
export class OverflowItem extends Mixin(...DefaultMixins) {
  @Element() override hostElement!: HTMLIxOverflowItemElement;

  /**
   * Name of the item in **visibleIds** and **hiddenIds**.
   * Falls back to the `id` of the element.
   *
   * @since 6.2.0
   */
  // eslint-disable-next-line @stencil-community/reserved-member-names -- No browser implements the microdata `itemId`.
  @Prop() itemId?: string;

  /**
   * Items with a higher priority stay visible longer.
   *
   * @since 6.2.0
   */
  @Prop() priority = 0;

  /**
   * Never hide the item. Takes precedence over **priority**.
   *
   * @since 6.2.0
   */
  @Prop() pinned = false;

  override componentDidLoad() {
    // The parent may have measured before the properties were available.
    this.notifyParent();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    releaseOverflowElement(this.hostElement);
  }

  @Watch('itemId')
  @Watch('priority')
  @Watch('pinned')
  onConfigChange() {
    this.notifyParent();
  }

  // Not an `@Event()`, which would become part of the public API.
  private notifyParent() {
    this.hostElement.dispatchEvent(
      new CustomEvent('ix-overflow-item:configChange', { bubbles: true })
    );
  }

  override render() {
    return (
      <Host>
        <slot />
      </Host>
    );
  }
}
