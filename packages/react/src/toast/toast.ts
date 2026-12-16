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
import { Component, createElement, Fragment, useLayoutEffect } from 'react';
import ReactDOMClient from 'react-dom/client';

export type ToastConfig = {
  message?: string | React.ReactNode;
  action?: React.ReactNode;
};

/**
 * Settings that can be changed on an open toast. The message also accepts
 * React nodes.
 *
 * @since 6.2.0
 */
export type ToastUpdateConfig = Omit<IxToastUpdateConfig, 'message'> & {
  message?: IxToastUpdateConfig['message'] | React.ReactNode;
};

/**
 * Result of `showToast`. `update` also accepts React nodes as message.
 *
 * @since 6.2.0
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

/**
 * Catches render errors of the message, so the update that rendered it can
 * reject instead of waiting for a commit that never happens. Renders the next
 * message again once it receives one.
 */
class MessageBoundary extends Component<
  { children: React.ReactNode; onError: (error: unknown) => void },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    this.props.onError(error);
  }

  componentDidUpdate(
    prevProps: { children: React.ReactNode },
    prevState: { failed: boolean }
  ) {
    if (prevState.failed && prevProps.children !== this.props.children) {
      this.setState({ failed: false });
    }
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * Renders a string with `<br>` between its lines, like core does for string
 * messages.
 */
function withLineBreaks(text: string): React.ReactNode {
  const lines = text.split(/\r\n|\r|\n/);
  return createElement(
    Fragment,
    null,
    ...lines.flatMap((line, index) =>
      index === 0 ? [line] : [createElement('br'), line]
    )
  );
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

  // Renders waiting for a commit. A commit or a render error settles all of
  // them, because React may batch several renders into one commit.
  type PendingRender = {
    resolve: () => void;
    reject: (error: unknown) => void;
  };
  const pendingRenders: PendingRender[] = [];
  const settleRenders = () => {
    pendingRenders.splice(0).forEach(({ resolve }) => resolve());
  };
  const failRenders = (error: unknown) => {
    pendingRenders.splice(0).forEach(({ reject }) => reject(error));
  };
  const withCommitSignal = (node: React.ReactNode) =>
    createElement(
      MessageBoundary,
      { onError: failRenders },
      createElement(
        CommitSignal,
        { onCommit: settleRenders },
        typeof node === 'string' ? withLineBreaks(node) : node
      )
    );

  const renderMessage = (content: ReactContent, node: React.ReactNode) =>
    new Promise<void>((resolve, reject) => {
      pendingRenders.push({ resolve, reject });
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

    // Pass the settings to core right away, so updates apply in call order,
    // and resolve once React has committed the message. Rejects if the
    // message throws while rendering.
    const content = messageContent ?? createContent();
    const rendered = renderMessage(content, message);

    if (content === messageContent) {
      await Promise.all([toastInstance.update(rest), rendered]);
      return;
    }

    messageContent = content;
    await Promise.all([
      toastInstance.update({ ...rest, message: content.container }),
      rendered,
    ]);
  };

  return { ...toastInstance, update };
}
