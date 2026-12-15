/*
 * SPDX-FileCopyrightText: 2023 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, Element, h, Host, Prop } from '@stencil/core';
import {
  observeDefaultLabel,
  unobserveAriaAttributes,
} from '../utils/internal/mixins/accessibility/aria-attribute-observer';
import type { SpinnerSize } from './spinner.types';

/**
 * Animated indicator that signals an ongoing loading process.
 *
 * @documentation https://ix.siemens.io/docs/components/spinner/code.md
 * @figma-main-component-id 453:5375
 */
@Component({
  tag: 'ix-spinner',
  styleUrl: 'spinner.scss',
  shadow: true,
})
export class Spinner {
  @Element() hostElement!: HTMLIxSpinnerElement;

  /**
   * Variant of spinner
   */
  @Prop() variant: 'primary' | 'secondary' = 'secondary';

  /**
   * Size of the spinner.
   *
   * - **xxs**: 12px.
   * - **xs**: 16px.
   * - **sm**: 20px.
   * - **md**: 32px (default).
   * - **xxl**: 96px.
   *
   * @breaking-change 6.0.0 Size values renamed and remapped to different pixel sizes
   */
  @Prop() size: SpinnerSize = 'md';

  /**
   * @internal
   */
  @Prop() hideTrack = false;

  connectedCallback() {
    observeDefaultLabel(this.hostElement, 'Loading');
  }

  disconnectedCallback() {
    unobserveAriaAttributes(this.hostElement);
  }

  render() {
    return (
      <Host role="status" aria-busy="true">
        <div
          class={{
            primary: this.variant === 'primary',
            [this.size]: true,
            'hide-track': this.hideTrack,
          }}
        ></div>
      </Host>
    );
  }
}
