/*
 * SPDX-FileCopyrightText: 2023 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {
  Component,
  Element,
  h,
  Host,
  Listen,
  Prop,
  Watch,
  Mixin,
} from '@stencil/core';
import { BaseButton, BaseButtonProps } from './base-button';
import {
  BaseButtonStyle,
  BaseButtonVariant,
  ButtonIconSize,
  DEFAULT_BUTTON_ICON_SIZE,
} from './base-button.types';
import { IxButtonComponent } from './button-component';
import { AnchorTarget } from './button.interface';
import { DefaultMixins } from '../utils/internal/component';
import {
  AriaRoutingMixin,
  buttonAriaPolicy,
} from '../utils/internal/mixins/accessibility/aria-routing.mixin';

export type ButtonVariant =
  | `${BaseButtonVariant}`
  | `${BaseButtonStyle}-${BaseButtonVariant}`;

/**
 * Triggers an action or event when activated by the user.
 *
 * Set `aria-labelledby` and `aria-describedby` on `ix-button` using IDs in
 * its own tree. The button moves control attributes to the native button or
 * link; they are not retained as attributes on the host. Cross-root labels
 * and descriptions require browser support for ARIA element reflection.
 * Keep ARIA values in application state. To clear a moved attribute, call
 * `removeAttribute()` on the host directly; DOM diffs and clones cannot see it.
 *
 * @documentation https://ix.siemens.io/docs/components/button/guide.md
 * @figma-main-component-id 225:5535
 *
 * @slot - Button label.
 */
@Component({
  tag: 'ix-button',
  shadow: {
    delegatesFocus: true,
  },
  styleUrl: './button.scss',
})
export class Button
  extends Mixin(...DefaultMixins, AriaRoutingMixin)
  implements IxButtonComponent
{
  /**
   * Button variant
   */
  @Prop() variant: ButtonVariant = 'primary';

  /**
   * Disable the button
   */
  @Prop({ reflect: true }) disabled = false;

  /**
   * Type of the button
   */
  @Prop() type: 'button' | 'submit' = 'button';

  /**
   * Loading button
   */
  @Prop() loading: boolean = false;

  /**
   * @internal
   * @since 6.0.0
   */
  // eslint-disable-next-line @stencil-community/reserved-member-names
  @Prop({ reflect: true }) inert = false;

  /**
   * Provide a form element ID to automatically submit the from if the button is pressed. Only works in combination with type="submit".
   */
  @Prop() form?: string;

  /**
   * Icon name
   */
  @Prop() icon?: string;

  /**
   * Icon name for the right side of the button
   */
  @Prop() iconRight?: string;

  /** @internal */
  @Prop() alignment: 'center' | 'start' = 'center';

  /**
   * Size of leading and trailing icons
   *
   * @internal
   */
  @Prop() iconSize: ButtonIconSize = DEFAULT_BUTTON_ICON_SIZE;

  /**
   * URL for the button link. When provided, the button will render as an anchor tag.
   */
  @Prop() href?: string;

  /**
   * Specifies where to open the linked document when href is provided.
   */
  @Prop() target?: AnchorTarget = '_self';

  /**
   * Specifies the relationship between the current document and the linked document when href is provided.
   */
  @Prop() rel?: string;

  @Element() override hostElement!: HTMLIxButtonElement;

  override readonly ariaPolicy = buttonAriaPolicy;

  /**
   * Temp. workaround until stencil issue is fixed (https://github.com/ionic-team/stencil/issues/2284)
   */
  submitButtonElement?: HTMLButtonElement;

  @Listen('click', { capture: true })
  handleClick(event: Event) {
    if (this.disabled || this.loading) {
      event.stopPropagation();
      event.preventDefault();
    }
  }

  override componentDidLoad() {
    if (this.type !== 'submit') {
      return;
    }
    const submitButton = document.createElement('button');
    submitButton.style.display = 'none';
    submitButton.type = 'submit';
    submitButton.tabIndex = -1;

    if (this.form) {
      submitButton.setAttribute('form', this.form);
    }
    this.hostElement.appendChild(submitButton);
    this.submitButtonElement = submitButton;
  }

  @Watch('form')
  handleFormChange(newValue: string | undefined) {
    if (this.submitButtonElement) {
      if (newValue) {
        this.submitButtonElement.setAttribute('form', newValue);
      } else {
        this.submitButtonElement.removeAttribute('form');
      }
    }
  }

  override componentDidRender() {
    super.componentDidRender();
    if (
      this.submitButtonElement &&
      !this.hostElement.contains(this.submitButtonElement)
    ) {
      this.hostElement.appendChild(this.submitButtonElement);
    }
  }

  dispatchFormEvents() {
    if (
      this.type === 'submit' &&
      this.submitButtonElement &&
      !this.disabled &&
      !this.loading
    ) {
      this.submitButtonElement.click();
    }
  }

  setFocus() {
    this.hostElement
      .shadowRoot!.querySelector<
        HTMLButtonElement | HTMLAnchorElement
      >(this.href ? 'a' : 'button')
      ?.focus();
  }

  override render() {
    const baseButtonProps: BaseButtonProps = {
      variant: this.variant,
      iconOnly: false,
      iconOval: false,
      selected: false,
      disabled: this.disabled || this.loading,
      icon: this.icon,
      iconRight: this.iconRight,
      iconSize: this.iconSize,
      loading: this.loading,
      inert: this.inert,
      onClick: () => this.dispatchFormEvents(),
      type: this.type,
      alignment: this.alignment,
      ariaAttributes: this.controlAria,
      controlRef: this.ariaTarget,
      href: this.href,
      target: this.target,
      rel: this.rel,
    };

    return (
      <Host
        class={{
          disabled: this.disabled || this.loading,
        }}
        tabIndex={this.disabled || this.loading ? -1 : 0}
      >
        <BaseButton {...baseButtonProps}>
          <slot></slot>
        </BaseButton>
      </Host>
    );
  }
}
