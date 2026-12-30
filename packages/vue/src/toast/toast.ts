/*
 * SPDX-FileCopyrightText: 2022 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type {
  ToastConfig as IxToastConfig,
  ShowToastResult,
  ToastUpdateConfig,
} from '@siemens/ix';
import { getToastContainer, toast } from '@siemens/ix/components';
import { defineCustomElement as defineIxToast } from '@siemens/ix/components/ix-toast.js';
import { defineCustomElement as defineIxToastContainer } from '@siemens/ix/components/ix-toast-container.js';
import { defineCustomElement as defineIxIcon } from '@siemens/ix-icons/components/ix-icon.js';

export type ToastConfig = {
  message?: string | HTMLElement;
  action?: HTMLElement;
};

export function setToastPosition(position: 'bottom-right' | 'top-right') {
  getToastContainer().position = position;
}

function cloneMessage(message: IxToastConfig['message']) {
  return message && typeof message !== 'string'
    ? (message.cloneNode(true) as HTMLElement)
    : message;
}

function withClonedUpdate(toastInstance: ShowToastResult): ShowToastResult {
  return {
    ...toastInstance,
    update: (config: ToastUpdateConfig) =>
      toastInstance.update(
        'message' in config
          ? { ...config, message: cloneMessage(config.message) }
          : config
      ),
  };
}

export async function showToast(
  config: Omit<IxToastConfig, 'message' | 'action'> & ToastConfig
): Promise<ShowToastResult> {
  // Define components upfront to prevent undefined components
  defineIxIcon();
  defineIxToastContainer();
  defineIxToast();

  if (typeof config.message === 'string' && !config.action) {
    const toastInstance = await toast(config as IxToastConfig);
    return withClonedUpdate(toastInstance);
  }

  const clonedMessage = cloneMessage(config.message);
  let clonedAction: HTMLElement | undefined = undefined;

  if (config.action) {
    clonedAction = config.action.cloneNode(true) as HTMLElement;
  }

  const toastInstance = await toast({
    ...config,
    message: clonedMessage,
    action: clonedAction,
  });

  return withClonedUpdate(toastInstance);
}
