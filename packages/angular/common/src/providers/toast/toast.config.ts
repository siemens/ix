/*
 * SPDX-FileCopyrightText: 2024 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { TemplateRef } from '@angular/core';
import {
  ShowToastResult as IxShowToastResult,
  ToastConfig as IxToastConfig,
  ToastUpdateConfig as IxToastUpdateConfig,
} from '@siemens/ix';

export type ToastConfig = Omit<IxToastConfig, 'message' | 'action'> & {
  message?: string | TemplateRef<any>;
  action?: TemplateRef<any>;
};

/**
 * Settings that can be changed on an open toast. The message also accepts a
 * `TemplateRef`.
 *
 * @since 6.1.0
 */
export type ToastUpdateConfig = Omit<IxToastUpdateConfig, 'message'> & {
  message?: IxToastUpdateConfig['message'] | TemplateRef<any>;
};

/**
 * Result of `ToastService.show`. `update` also accepts a `TemplateRef` as
 * message.
 *
 * @since 6.1.0
 */
export type ShowToastResult = Omit<IxShowToastResult, 'update'> & {
  update: (config: ToastUpdateConfig) => Promise<void>;
};
