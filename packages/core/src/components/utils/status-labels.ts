/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import type { StatusVariant } from './status.types';

/** Default accessible names of the notification status icons. */
export const STATUS_LABELS: Readonly<
  Record<
    Exclude<StatusVariant, 'base' | 'accent' | 'neutral'> | 'error',
    string
  >
> = {
  information: 'Information',
  success: 'Success',
  caution: 'Caution',
  warning: 'Warning',
  error: 'Error',
  danger: 'Danger',
  critical: 'Critical',
};

/** Variants that need immediate attention, announced with `role="alert"`. */
export const ALERT_VARIANTS: ReadonlySet<keyof typeof STATUS_LABELS> = new Set([
  'warning',
  'error',
  'danger',
  'critical',
]);
