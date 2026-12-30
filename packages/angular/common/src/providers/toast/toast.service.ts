/*
 * SPDX-FileCopyrightText: 2024 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { EmbeddedViewRef, Injectable, TemplateRef } from '@angular/core';
import {
  getToastContainer,
  toast,
  ToastUpdateConfig as IxToastUpdateConfig,
} from '@siemens/ix';
import {
  ShowToastResult,
  ToastConfig,
  ToastUpdateConfig,
} from './toast.config';

@Injectable({
  providedIn: 'root',
})
export class ToastService {
  /**
   * Sets the position of the toast container
   */
  public setPosition(position: 'bottom-right' | 'top-right') {
    getToastContainer().position = position;
  }

  /**
   * Gets the position of the toast container
   */
  public getPosition() {
    return getToastContainer().position;
  }

  /**
   * Display a toast based on the provided configuration
   */
  public async show(config: ToastConfig): Promise<ShowToastResult> {
    const context: {
      close: (() => void) | null;
    } = {
      close: null,
    };

    const createView = (template: TemplateRef<any>) => {
      const view = template.createEmbeddedView({
        $implicit: context,
      });
      view.detectChanges();
      return view;
    };

    let embeddedView: EmbeddedViewRef<any> | undefined;
    let embeddedViewAction: EmbeddedViewRef<any> | undefined;
    let node: HTMLElement | string | undefined = config.message as string;
    let nodeAction: HTMLElement | undefined;

    if (config.message instanceof TemplateRef) {
      embeddedView = createView(config.message);
      node = embeddedView.rootNodes[0];
    }
    if (config.action instanceof TemplateRef) {
      embeddedViewAction = createView(config.action);
      nodeAction = embeddedViewAction.rootNodes[0];
    }

    const instance = await toast({
      ...config,
      message: node,
      action: nodeAction,
    });

    let closed = false;

    context.close = () => {
      instance.close();
    };

    instance.onClose.once(() => {
      closed = true;
      embeddedView?.destroy();
      embeddedViewAction?.destroy();
    });

    const update = async (updateConfig: ToastUpdateConfig) => {
      if (closed) {
        return;
      }

      if (!('message' in updateConfig)) {
        return instance.update(updateConfig as IxToastUpdateConfig);
      }

      const { message, ...rest } = updateConfig;
      const previousView = embeddedView;

      if (message instanceof TemplateRef) {
        const view = createView(message);

        // Change detection of the new view can close the toast, e.g. from a
        // child's ngOnInit. The close listener only destroyed the old view.
        if (closed) {
          view.destroy();
          return;
        }

        embeddedView = view;
        await instance.update({
          ...rest,
          message: view.rootNodes[0],
        });
      } else {
        embeddedView = undefined;
        await instance.update({ ...rest, message });
      }

      previousView?.destroy();
    };

    return { ...instance, update };
  }
}
