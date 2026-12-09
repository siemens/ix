/*
 * SPDX-FileCopyrightText: 2025 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { TypedEvent } from '../utils/typed-event';
import type { ToastUpdateConfig } from './toast-utils';

export type ShowToastResult = {
  onClose: TypedEvent<any | undefined>;
  close: (result?: any) => void;
  pause: () => void;
  resume: () => void;
  isPaused: () => Promise<boolean>;
  /**
   * Changes the open toast in place. Only the settings that are passed change.
   *
   * Passing `autoClose` or `autoCloseDelay` restarts the auto-close countdown
   * (or stops it for `autoClose: false`). Other updates leave the countdown
   * untouched. Has no effect once the toast is closed.
   *
   * @since 6.1.0
   */
  update: (config: ToastUpdateConfig) => Promise<void>;
};
