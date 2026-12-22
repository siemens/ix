/*
 * SPDX-FileCopyrightText: 2023 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { FunctionalComponent, h } from '@stencil/core';
import { A11yAttributes, a11yBoolean } from '../utils/a11y';
import { ButtonVariant } from './button';
import { ButtonIconSize, DEFAULT_BUTTON_ICON_SIZE } from './base-button.types';
import { AnchorInterface } from './button.interface';
import type { SpinnerSize } from '../spinner/spinner.types';
import { overlayCoordinator } from '../utils/nested-overlay/overlay-coordinator';

export type ButtonAlignment = 'center' | 'start';

export const getButtonClasses = (
  variant: ButtonVariant,
  iconOnly = false,
  iconOval = false,
  selected: boolean,
  disabled: boolean
) => {
  return {
    btn: true,
    [`btn-${variant}`]: true,
    'btn-icon': iconOnly,
    'btn-oval': iconOval,
    selected: selected,
    disabled: disabled,
  };
};

export type BaseButtonProps = {
  type: string;
  variant: ButtonVariant;
  iconOnly: boolean;
  iconOval: boolean;
  selected: boolean;
  disabled: boolean;
  loading: boolean;
  inert?: boolean;
  icon?: string;
  iconRight?: string;
  onClick?: Function;
  ariaAttributes?: A11yAttributes;
  extraClasses?: { [key: string]: boolean };
  iconSize?: ButtonIconSize;
  iconColor?: string;
  alignment?: ButtonAlignment;
  tabIndex?: number;
  afterContent?: any;
} & AnchorInterface;

const getSpinnerSize = (btnProps: BaseButtonProps): SpinnerSize => {
  if (!btnProps.icon) {
    return 'sm';
  }

  switch (btnProps.iconSize) {
    case '12':
      return 'xxs';
    case '16':
      return 'xs';
    case DEFAULT_BUTTON_ICON_SIZE:
      return 'sm';
    default:
      return 'sm';
  }
};

export const preventDisabledClick = (event: Event, disabled: boolean) => {
  if (disabled) {
    event.stopImmediatePropagation();
    event.preventDefault();
    overlayCoordinator.dismissOutsideForSuppressedClick(event);
  }
};

const handleOnClick = (e: Event, props: BaseButtonProps) => {
  if (props.disabled || props.loading) {
    preventDisabledClick(e, true);
    return;
  }
  if (props.onClick) {
    props.onClick(e);
  }
};

const isIconDecorative = (
  ariaAttributes: A11yAttributes,
  children: any
): boolean => {
  const hasTextContent = children && children.length > 0;
  const hasAriaLabel = !!(
    ariaAttributes['aria-label'] || ariaAttributes['aria-labelledby']
  );
  return hasTextContent || hasAriaLabel;
};

export const BaseButton: FunctionalComponent<BaseButtonProps> = (
  props: BaseButtonProps,
  children
) => {
  const extraClasses = props.extraClasses ?? {};
  const ariaAttributes = props.ariaAttributes ?? {};

  const iconIsDecorative = isIconDecorative(ariaAttributes, children);

  const commonAttributes = {
    ...ariaAttributes,
    inert: props.inert ? true : undefined,
    tabindex: props.disabled ? -1 : (props.tabIndex ?? 0),
    class: {
      ...getButtonClasses(
        props.variant,
        props.iconOnly,
        props.iconOval,
        props.selected,
        props.disabled || props.loading
      ),
      ...extraClasses,
    },
  };

  const buttonContent = [
    props.loading ? (
      <ix-spinner size={getSpinnerSize(props)} hideTrack></ix-spinner>
    ) : null,
    props.icon && !props.loading ? (
      <ix-icon
        class="icon"
        name={props.icon}
        size={props.iconSize as any}
        color={props.iconColor}
        aria-hidden={iconIsDecorative ? 'true' : undefined}
      ></ix-icon>
    ) : null,
    <div
      class={{
        content: true,
        [`content-${props.alignment}`]: !!props.alignment,
      }}
    >
      {children}
    </div>,
    props.iconRight ? (
      <ix-icon
        class="icon-right"
        name={props.iconRight}
        size={props.iconSize as any}
        color={props.iconColor}
        aria-hidden={iconIsDecorative ? 'true' : undefined}
      ></ix-icon>
    ) : null,
    props.afterContent ? props.afterContent : null,
  ];

  // If href is provided, render as an anchor tag
  if (props.href) {
    return (
      <a
        {...commonAttributes}
        aria-disabled={a11yBoolean(props.disabled)}
        href={props.disabled ? undefined : props.href}
        target={props.target}
        role="button"
        rel={props.rel}
        onClick={(e: Event) => handleOnClick(e, props)}
      >
        {buttonContent}
      </a>
    );
  }

  // Otherwise, render as a button
  return (
    <button
      {...commonAttributes}
      aria-disabled={a11yBoolean(props.disabled)}
      disabled={props.disabled || props.loading}
      onClick={(e: Event) => handleOnClick(e, props)}
      type={props.type}
    >
      {buttonContent}
    </button>
  );
};
