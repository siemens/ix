'use client';
/*
 * SPDX-FileCopyrightText: 2024 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { defineCustomElement as defineToastContainer } from '@siemens/ix/components/ix-toast-container.js';
import { defineCustomElement as defineToast } from '@siemens/ix/components/ix-toast.js';

import type {
  ToastConfig as IxToastConfig,
  ShowToastResult as IxShowToastResult,
  ToastUpdateConfig as IxToastUpdateConfig,
} from '@siemens/ix';
import { toast } from '@siemens/ix/components';
import ReactDOMClient from 'react-dom/client';

export type ToastConfig = {
  message?: string | React.ReactNode;
  action?: React.ReactNode;
};

/**
 * Settings that can be changed on an open toast. The message also accepts
 * React nodes.
 *
 * @since 6.1.0
 */
export type ToastUpdateConfig = Omit<IxToastUpdateConfig, 'message'> & {
  message?: IxToastUpdateConfig['message'] | React.ReactNode;
};

/**
 * Result of `showToast`. `update` also accepts React nodes as message.
 *
 * @since 6.1.0
 */
export type ShowToastResult = Omit<IxShowToastResult, 'update'> & {
  update: (config: ToastUpdateConfig) => Promise<void>;
};

type ReactContent = {
  root: ReactDOMClient.Root;
  container: HTMLElement;
};

function renderIntoContainer(node: React.ReactNode): ReactContent {
  const container = document.createElement('DIV');
  const root = ReactDOMClient.createRoot(container);
  root.render(node);
  return { root, container };
}

export async function showToast(
  config: Omit<IxToastConfig, 'message' | 'action'> & ToastConfig
): Promise<ShowToastResult> {
  // Define custom element, otherwise dynamic creation of toast container will fail
  defineToast();
  defineToastContainer();

  const isPlainMessage = typeof config.message === 'string' && !config.action;

  let messageContent =
    !isPlainMessage && config.message
      ? renderIntoContainer(config.message)
      : undefined;
  const actionContent = config.action
    ? renderIntoContainer(config.action)
    : undefined;

  const toastInstance = await toast({
    ...config,
    message: isPlainMessage
      ? (config.message as string)
      : messageContent?.container,
    action: actionContent?.container,
  });

  const unmountMessage = () => {
    messageContent?.root.unmount();
    messageContent = undefined;
  };

  let closed = false;

  toastInstance.onClose.once(() => {
    closed = true;
    unmountMessage();
    actionContent?.root.unmount();
  });

  const update = async (updateConfig: ToastUpdateConfig) => {
    if (closed) {
      return;
    }

    if (!('message' in updateConfig)) {
      return toastInstance.update(updateConfig as IxToastUpdateConfig);
    }

    const { message, ...rest } = updateConfig;

    // Strings go to the existing React root when there is one, so React only
    // changes the text instead of replacing the message element.
    const isCoreMessage =
      message === undefined ||
      message === null ||
      message instanceof HTMLElement ||
      (typeof message === 'string' && !messageContent);

    if (isCoreMessage) {
      unmountMessage();
      return toastInstance.update({
        ...rest,
        message: (message ?? undefined) as IxToastUpdateConfig['message'],
      });
    }

    if (messageContent) {
      messageContent.root.render(message);
      return toastInstance.update(rest);
    }

    messageContent = renderIntoContainer(message);
    return toastInstance.update({
      ...rest,
      message: messageContent.container,
    });
  };

  return { ...toastInstance, update };
}
