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
} from '@stencil/core';
import { BaseButtonProps, preventDisabledClick } from '../button/base-button';
import { ButtonVariant } from '../button/button';
import {
  DEFAULT_BUTTON_ICON_SIZE,
  type ButtonIconSize,
} from '../button/base-button.types';
import { BaseIconButton } from '../icon-button/base-icon-button';
import { a11yBoolean, getFallbackLabelFromIconName } from '../utils/a11y';
import { DefaultMixins } from '../utils/internal/component';
import {
  InheritAriaAttributesMixin,
  InheritAriaAttributesMixinContract,
} from '../utils/internal/mixins/accessibility/inherit-aria-attributes.mixin';

/**
 * Icon button that toggles between a pressed and unpressed state.
 *
 * @documentation https://ix.siemens.io/docs/components/toggle-button/guide.md
 * @figma-main-component-id 107597:25227
 */
@Component({
  tag: 'ix-icon-toggle-button',
  shadow: true,
  styleUrl: './icon-toggle-button.scss',
})
export class IconToggleButton
  extends Mixin(...DefaultMixins, InheritAriaAttributesMixin)
  implements InheritAriaAttributesMixinContract
{
  /**
   * Button variant.
   */
  @Prop() variant: ButtonVariant = 'subtle-primary';

  /**
   * Outline button
   */
  @Prop() outline = false;

  /**
   * Button with no background or outline
   */
  @Prop() ghost = false;

  /**
   * Icon name
   */
  @Prop() icon?: string;

  /**
   * Button in oval shape
   */
  @Prop() oval: boolean = false;

  /**
   * Show button as pressed
   */
  @Prop() pressed = false;

  /**
   * Size of icon in button.
   * `12` and `16` shrink the control. `20` and `24` keep a 32×32 control.
   * Defaults to `20`.
   *
   * @since 6.0.0 Size `20` is available
   * @breaking-change 6.0.0 Default changed to `20`
   */
  @Prop() size: ButtonIconSize = DEFAULT_BUTTON_ICON_SIZE;

  /**
   * Disable the button
   */
  @Prop({ reflect: true }) disabled = false;

  /**
   * Loading button
   */
  @Prop() loading: boolean = false;

  /**
   * Pressed change event
   */
  @Event() pressedChange!: EventEmitter<boolean>;

  @Element() override hostElement!: HTMLIxIconToggleButtonElement;

  @Listen('click', { capture: true })
  handleClick(event: Event) {
    preventDisabledClick(event, this.disabled || this.loading);
  }

  private dispatchPressedChange() {
    this.pressedChange.emit(!this.pressed);
  }

  private getIconSizeClass() {
    return {
      'btn-icon-12': this.size === '12',
      'btn-icon-16': this.size === '16',
      'btn-icon-32':
        this.size === '24' ||
        this.size === DEFAULT_BUTTON_ICON_SIZE ||
        !this.size,
      'icon-24': this.size === '24',
    };
  }

  override render() {
    const baseButtonProps: BaseButtonProps = {
      variant: this.variant,
      iconOnly: true,
      iconOval: this.oval,
      selected: this.pressed,
      disabled: this.disabled || this.loading,
      icon: this.icon,
      iconSize: this.size,
      loading: this.loading,
      onClick: () => this.dispatchPressedChange(),
      type: 'button',
      ariaAttributes: {
        ...this.inheritAriaAttributes,
        'aria-pressed': a11yBoolean(this.pressed),
        'aria-label':
          this.inheritAriaAttributes['aria-label'] ??
          getFallbackLabelFromIconName(this.icon),
      },
      extraClasses: {
        'icon-button': true,
        ...this.getIconSizeClass(),
      },
    };

    return (
      <Host
        class={{
          ...this.getIconSizeClass(),
          disabled: this.disabled || this.loading,
        }}
      >
        <BaseIconButton {...baseButtonProps}></BaseIconButton>
      </Host>
    );
  }
}
