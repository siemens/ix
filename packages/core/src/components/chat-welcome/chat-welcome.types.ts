/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

export type ChatPromptSuggestion = {
  /**
   * Text displayed on the suggestion button
   */
  label: string;
  /**
   * Prompt to use when the suggestion is selected, if it differs from the label
   */
  prompt?: string;
  /**
   * Icon displayed before the label
   */
  icon?: string;
};
