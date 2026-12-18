/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from '@angular/core';
import type { ListItemTransferEvent } from '@siemens/ix';
import {
  IxList,
  IxListItem,
  IxTypography,
} from '@siemens/ix-angular/standalone';
import { addIcons } from '@siemens/ix-icons';
import { iconProject } from '@siemens/ix-icons/icons';

@Component({
  selector: 'app-example',
  imports: [IxList, IxListItem, IxTypography],
  templateUrl: './generic-list-drag-between-lists.html',
  styleUrls: ['./generic-list-drag-between-lists.css'],
})
export default class GenericListDragBetweenLists {
  constructor() {
    addIcons({ iconProject });
  }

  onItemTransfer(event: CustomEvent<ListItemTransferEvent>) {
    console.log(event);
  }
}
