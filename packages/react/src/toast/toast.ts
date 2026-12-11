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
import { createElement, useLayoutEffect } from 'react';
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

/**
 * Wraps the message so the wrapper knows when React has committed it.
 * Used for every render into the message root, so React keeps the message
 * subtree in place across updates.
 */
function CommitSignal({
  children,
  onCommit,
}: {
  children: React.ReactNode;
  onCommit: () => void;
}) {
  useLayoutEffect(onCommit);
  return children;
}

function createContent(): ReactContent {
  const container = document.createElement('DIV');
  const root = ReactDOMClient.createRoot(container);
  return { root, container };
}

function renderIntoContainer(node: React.ReactNode): ReactContent {
  const content = createContent();
  content.root.render(node);
  return content;
}

export async function showToast(
  config: Omit<IxToastConfig, 'message' | 'action'> & ToastConfig
): Promise<ShowToastResult> {
  // Define custom element, otherwise dynamic creation of toast container will fail
  defineToast();
  defineToastContainer();

  const isPlainMessage = typeof config.message === 'string' && !config.action;

  // Renders waiting for a commit. A commit settles all of them, because
  // React may batch several renders into one commit.
  const pendingRenders: Array<() => void> = [];
  const settleRenders = () => {
    pendingRenders.splice(0).forEach((resolve) => resolve());
  };
  const withCommitSignal = (node: React.ReactNode) =>
    createElement(CommitSignal, { onCommit: settleRenders }, node);

  const renderMessage = (content: ReactContent, node: React.ReactNode) =>
    new Promise<void>((resolve) => {
      pendingRenders.push(resolve);
      content.root.render(withCommitSignal(node));
    });

  let messageContent =
    !isPlainMessage && config.message
      ? renderIntoContainer(withCommitSignal(config.message))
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
    // An unmounted root never commits pending renders.
    settleRenders();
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

    // Wait for React to commit the message, so `update()` resolves once the
    // whole update is visible.
    if (messageContent) {
      await renderMessage(messageContent, message);
      return toastInstance.update(rest);
    }

    const content = createContent();
    messageContent = content;
    await renderMessage(content, message);

    // A later update or a close replaced this root while it rendered.
    if (messageContent !== content) {
      return toastInstance.update(rest);
    }

    return toastInstance.update({
      ...rest,
      message: content.container,
    });
  };

  return { ...toastInstance, update };
}
