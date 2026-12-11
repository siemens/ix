/*
 * SPDX-FileCopyrightText: 2024 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, Element, h, Host, Method, Prop } from '@stencil/core';
import { TypedEvent } from '../utils/typed-event';
import type { ShowToastResult } from './toast-container.types';
import type { ToastConfig, ToastUpdateConfig } from './toast-utils';

const DEFAULT_TOAST_TYPE = 'information';
const DEFAULT_AUTO_CLOSE_DELAY = 5000;

function setToastMessage(
  toast: HTMLIxToastElement,
  message: ToastConfig['message']
) {
  Array.from(toast.childNodes)
    .filter((node) => !(node instanceof HTMLElement && node.slot === 'action'))
    .forEach((node) => node.remove());

  if (!message) {
    return;
  }

  if (typeof message === 'string') {
    // Same line-break handling as the `innerText` setter, without removing
    // the action slot content.
    const text = document.createElement('span');
    text.innerText = message;
    toast.prepend(...Array.from(text.childNodes));
    return;
  }

  toast.prepend(message);
}

/**
 * Applies the settings present in `config` to the toast element. A key that is
 * present with the value `undefined` resets that setting to its default.
 */
function applyToastConfig(
  toast: HTMLIxToastElement,
  config: ToastUpdateConfig
) {
  if ('title' in config) {
    toast.toastTitle = config.title;
  }
  if ('type' in config) {
    toast.type = config.type ?? DEFAULT_TOAST_TYPE;
  }
  if ('autoClose' in config) {
    toast.preventAutoClose = config.autoClose === false;
  }
  if ('autoCloseDelay' in config) {
    toast.autoCloseDelay = config.autoCloseDelay ?? DEFAULT_AUTO_CLOSE_DELAY;
  }
  if ('icon' in config) {
    toast.icon = config.icon;
  }
  if ('iconColor' in config) {
    toast.iconColor = config.iconColor;
  }
  if ('hideIcon' in config) {
    toast.hideIcon = config.hideIcon ?? false;
  }
  if ('message' in config) {
    setToastMessage(toast, config.message);
  }
}

/**
 * Container that positions and manages toast notifications.
 *
 * @documentation https://ix.siemens.io/docs/components/toast/guide.md
 * @slot - Toast messages.
 */
@Component({
  tag: 'ix-toast-container',
  styleUrl: './toast-container.scss',
  shadow: true,
})
export class ToastContainer {
  @Element() hostElement!: HTMLIxToastContainerElement;

  /**
   * Position of the toast container. Determines where the toasts will be displayed on the screen.
   */
  @Prop() position: 'bottom-right' | 'top-right' = 'bottom-right';

  /**
   * Display a toast message
   * @param config
   */
  @Method()
  async showToast(config: ToastConfig): Promise<ShowToastResult> {
    const toast = document.createElement('ix-toast');
    const onClose = new TypedEvent<any | undefined>();
    let closed = false;

    function removeToast(result?: any) {
      // The toast's own close fallback can fire after the toast was removed.
      if (closed) {
        return;
      }
      closed = true;
      toast.remove();
      onClose.emit(result);
    }

    applyToastConfig(toast, {
      title: config.title,
      type: config.type,
      autoClose: config.autoClose,
      autoCloseDelay: config.autoCloseDelay,
      icon: config.icon,
      iconColor: config.iconColor,
      hideIcon: config.hideIcon,
      message: config.message,
    });

    toast.addEventListener(
      'closeToast',
      (event: CustomEvent<any | undefined>) => {
        const { detail } = event;
        removeToast(detail);
      }
    );

    if (config.action && config.action instanceof HTMLElement) {
      config.action.slot = 'action';
      toast.appendChild(config.action);
    }

    this.hostElement.appendChild(toast);

    return {
      onClose,
      close: (result?: any) => {
        removeToast(result);
      },
      pause: () => {
        toast.pause();
      },
      resume: () => {
        toast.resume();
      },
      isPaused: () => {
        return toast.isPaused();
      },
      update: async (update: ToastUpdateConfig) => {
        if (closed) {
          return;
        }

        applyToastConfig(toast, update);

        if ('autoClose' in update || 'autoCloseDelay' in update) {
          await toast.restartAutoClose();
        }
      },
    };
  }

  render() {
    return (
      <Host
        class={{
          'toast-container--bottom-right': this.position === 'bottom-right',
          'toast-container--top-right': this.position === 'top-right',
        }}
      >
        <slot></slot>
      </Host>
    );
  }
}
