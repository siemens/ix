/*
 * SPDX-FileCopyrightText: 2024 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

export * from '@siemens/ix';
export * from './components';
export { IxIcon } from './ix-icon';
export { IxTree } from './tree';
export {
  ModalService,
  IxActiveModal,
  ModalConfig,
  ModalContext,
} from './providers/modal';
export {
  ShowToastResult,
  ToastConfig,
  ToastService,
  ToastUpdateConfig,
} from './providers/toast';
export { MessageService } from './providers/message';
export { LoadingService } from './providers/loading';
export * from './directives/control-value-accessors';
export { IxDropdownTriggerDirective } from './directives/dropdown-trigger';
export * from './module';
export { createMarkdownComponent } from '@siemens/ix-angular/common';
