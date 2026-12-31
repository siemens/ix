/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

export type WorkflowStepI18n = {
  step: string;
  of: string;
  status: Record<'open' | 'success' | 'done' | 'warning' | 'error', string>;
};

// Fallback for steps used outside ix-workflow-steps.
export const defaultWorkflowStepI18n: WorkflowStepI18n = {
  step: 'Step',
  of: 'of',
  status: {
    open: 'Open',
    success: 'Success',
    done: 'Done',
    warning: 'Warning',
    error: 'Error',
  },
};
