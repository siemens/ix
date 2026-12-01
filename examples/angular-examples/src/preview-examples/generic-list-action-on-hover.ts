/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from '@angular/core';
import { addIcons } from '@siemens/ix-icons';
import { iconClose, iconPlus, iconTrashcan } from '@siemens/ix-icons/icons';

@Component({
  standalone: false,
  selector: 'app-example',
  templateUrl: './generic-list-action-on-hover.html',
  styles: [
    `
      :host {
        display: block;
      }

      .advanced-search {
        box-sizing: border-box;
        width: min(100%, 44rem);
        padding: 1.5rem;
        border-radius: 0.25rem;
        background: var(--theme-color-component-1);
        color: var(--theme-color-std-text);
      }

      header,
      footer,
      footer > div {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.5rem;
      }

      h2 {
        margin: 0;
        font: inherit;
        font-weight: 600;
      }

      p {
        margin: 0.5rem 0;
        color: var(--theme-color-soft-text);
      }

      .condition-group {
        box-sizing: border-box;
        padding: 0.25rem;
        border: 1px solid var(--theme-color-soft-bdr);
        border-radius: 0.25rem;
      }

      .condition-controls {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr)) 2rem 2rem;
        align-items: center;
        gap: 0.5rem;
        width: min(34rem, calc(100vw - 10rem));
      }

      select,
      input {
        box-sizing: border-box;
        width: 100%;
        min-width: 0;
        height: 2rem;
        padding: 0 0.5rem;
        border: 1px solid var(--theme-color-std-bdr);
        border-radius: 0;
        background: var(--theme-color-component-2);
        color: var(--theme-color-std-text);
        font: inherit;
      }

      .operator {
        width: auto;
        margin-left: 2.5rem;
        border: 0;
        background: transparent;
        color: var(--theme-color-primary);
        font-weight: 600;
      }

      .between-groups {
        margin-block: 0.5rem;
      }

      .add-condition {
        margin-top: 1rem;
      }

      footer {
        margin-top: 1rem;
      }
    `,
  ],
})
export default class GenericListActionOnHover {
  constructor() {
    addIcons({ iconClose, iconPlus, iconTrashcan });
  }
}
