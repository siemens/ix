/*
 * SPDX-FileCopyrightText: 2024 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import type { ShowToastResult } from './toast-container.types';
import type { ToastType } from './toast.types';

export type { ToastType } from './toast.types';
export type ToastPosition = 'bottom-right' | 'top-right';

export interface ToastConfig {
  /**
   * Title of the toast
   */
  title?: string;
  /**
   * Message of the toast
   */
  message?: string | HTMLElement;
  /**
   * Action element that is displayed below the toast message/title
   */
  action?: HTMLElement;
  /**
   * Type of the toast. Defaults to `information`.
   */
  type?: ToastType;
  /**
   * Controls whether the toast closes automatically after a delay
   */
  autoClose?: boolean;
  /**
   * Sets the delay for autoClose in milliseconds
   */
  autoCloseDelay?: number;
  /**
   * Icon that is displayed with the toast
   */
  icon?: string;
  /**
   * Icon color as a CSS custom property name, for example
   * `--si-sys-color-text-primary`.
   */
  iconColor?: string;
  /**
   * Allows to hide the icon in the toast
   */
  hideIcon?: boolean;
}

/**
 * Settings that can be changed on an open toast with `ShowToastResult.update`.
 *
 * Only the keys that are present are applied. A key that is present with the
 * value `undefined` resets that setting to its default.
 *
 * @since 6.1.0
 */
export type ToastUpdateConfig = {
  // `| undefined` keeps the reset working with `exactOptionalPropertyTypes`.
  [Key in keyof UpdatableToastConfig]?: UpdatableToastConfig[Key] | undefined;
};

type UpdatableToastConfig = Pick<
  ToastConfig,
  | 'title'
  | 'message'
  | 'type'
  | 'autoClose'
  | 'autoCloseDelay'
  | 'icon'
  | 'iconColor'
  | 'hideIcon'
>;

/**
 * Gets the toast container.
 */
export function getToastContainer() {
  const containerList = Array.from(
    document.querySelectorAll('ix-toast-container')
  );
  const [container] = containerList;
  if (containerList.length > 1) {
    console.warn(
      'Multiple toast containers were found. Only the first one will be used.'
    );
    return container;
  }
  if (!container) {
    const toastContainer = document.createElement('ix-toast-container');
    document.body.appendChild(toastContainer);

    return toastContainer;
  }
  return container;
}

/**
 * Sets the position of the toast container
 */
export function setToastPosition(position: ToastPosition) {
  const container = getToastContainer();
  container.setAttribute('position', position);
}

/**
 * Display a toast based on the provided configuration
 */
function toast(config: ToastConfig): Promise<ShowToastResult> {
  const container = getToastContainer();
  return container.showToast(config);
}

/**
 * Display a base toast with the information icon in the primary text color and no left-side status strip.
 *
 * @since 6.0.0
 */
toast.base = (config: ToastConfig) => {
  return toast({
    ...config,
    type: 'base',
  });
};

/**
 * Display a danger toast based on the provided configuration
 *
 * @since 6.0.0
 */
toast.danger = (config: ToastConfig) => {
  return toast({
    ...config,
    type: 'danger',
  });
};

/**
 * Display a warning toast based on the provided configuration
 */
toast.warning = (config: ToastConfig) => {
  return toast({
    ...config,
    type: 'warning',
  });
};

/**
 * Display a caution toast based on the provided configuration
 *
 * @since 6.0.0
 */
toast.caution = (config: ToastConfig) => {
  return toast({
    ...config,
    type: 'caution',
  });
};

/**
 * Display an information toast based on the provided configuration
 *
 * @since 6.0.0
 */
toast.information = (config: ToastConfig) => {
  return toast({
    ...config,
    type: 'information',
  });
};

/**
 * Display a critical toast based on the provided configuration
 *
 * @since 6.0.0
 */
toast.critical = (config: ToastConfig) => {
  return toast({
    ...config,
    type: 'critical',
  });
};

/**
 * Display a success toast based on the provided configuration
 */
toast.success = (config: ToastConfig) => {
  return toast({
    ...config,
    type: 'success',
  });
};

/**
 * Display an error toast based on the provided configuration
 */
toast.error = (config: ToastConfig) => {
  return toast({
    ...config,
    type: 'error',
  });
};

export { toast };
