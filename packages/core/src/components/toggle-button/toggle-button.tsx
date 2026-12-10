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
  Event,
  EventEmitter,
  h,
  Host,
  Listen,
  Mixin,
  Prop,
  State,
} from '@stencil/core';
import {
  BaseButton,
  BaseButtonProps,
  preventDisabledClick,
} from '../button/base-button';
import { BaseButtonVariant } from '../button/base-button.types';
import { ButtonVariant } from '../button/button';
import { a11yBoolean, getFallbackLabelFromIconName } from '../utils/a11y';
import { DefaultMixins } from '../utils/internal/component';
import {
  InheritAriaAttributesMixin,
  InheritAriaAttributesMixinContract,
} from '../utils/internal/mixins/accessibility/inherit-aria-attributes.mixin';

export type ToggleButtonVariant = Exclude<
  ButtonVariant,
  `danger-${BaseButtonVariant}`
>;

/**
 * Button that toggles between a pressed and unpressed state.
 *
 * @documentation https://ix.siemens.io/docs/components/toggle-button/guide.md
 * @figma-main-component-id 8994:173458
 *
 * @slot - Toggle button label.
 */
@Component({
  tag: 'ix-toggle-button',
  shadow: true,
  styleUrl: './toggle-button.scss',
})
export class ToggleButton
  extends Mixin(...DefaultMixins, InheritAriaAttributesMixin)
  implements InheritAriaAttributesMixinContract
{
  @Element() override hostElement!: HTMLIxToggleButtonElement;

  /**
   * Button variant.
   */
  @Prop() variant: ToggleButtonVariant = 'subtle-primary';

  /**
   * Disable the button
   */
  @Prop({ reflect: true }) disabled = false;

  /**
   * Loading button
   */
  @Prop() loading: boolean = false;

  /**
   * Icon name
   */
  @Prop() icon?: string;

  /**
   * Icon name for the right side of the button
   */
  @Prop() iconRight?: string;

  /**
   * Show button as pressed
   */
  @Prop() pressed = false;

  /**
   * Pressed change event
   */
  @Event() pressedChange!: EventEmitter<boolean>;

  @Listen('click', { capture: true })
  handleClick(event: Event) {
    preventDisabledClick(event, this.disabled || this.loading);
  }

  private dispatchPressedChange() {
    this.pressedChange.emit(!this.pressed);
  }

  @State() private hasText = false;

  private textObserver?: MutationObserver;

  private readHasText() {
    const hasVisibleText = (node: Node): boolean => {
      if (node.nodeType === Node.TEXT_NODE) {
        return !!node.textContent?.trim();
      }
      if (node instanceof HTMLElement && node.hidden) {
        return false;
      }
      return Array.from(node.childNodes).some(hasVisibleText);
    };

    return hasVisibleText(this.hostElement);
  }

  private updateHasText() {
    this.hasText = this.readHasText();
  }

  override connectedCallback() {
    super.connectedCallback?.();
    this.updateHasText();

    if (typeof MutationObserver === 'undefined') {
      return;
    }

    this.textObserver ??= new MutationObserver(() => this.updateHasText());
    this.textObserver.observe(this.hostElement, {
      childList: true,
      characterData: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['hidden'],
    });
  }

  override disconnectedCallback() {
    this.textObserver?.disconnect();
    super.disconnectedCallback?.();
  }

  override render() {
    const baseButtonProps: BaseButtonProps = {
      variant: this.variant,
      iconOnly: false,
      iconOval: false,
      selected: this.pressed,
      disabled: this.disabled || this.loading,
      icon: this.icon,
      iconRight: this.iconRight,
      loading: this.loading,
      onClick: () => this.dispatchPressedChange(),
      type: 'button',
      ariaAttributes: {
        ...this.inheritAriaAttributes,
        'aria-pressed': a11yBoolean(this.pressed),
        'aria-label':
          this.inheritAriaAttributes['aria-label'] ??
          (this.hasText ? undefined : getFallbackLabelFromIconName(this.icon)),
      },
    };

    return (
      <Host
        class={{
          disabled: this.disabled || this.loading,
        }}
      >
        <BaseButton {...baseButtonProps}>
          <slot></slot>
        </BaseButton>
      </Host>
    );
  }
}
