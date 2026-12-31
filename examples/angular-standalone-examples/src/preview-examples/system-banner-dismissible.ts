/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from '@angular/core';
import {
  IxApplication,
  IxApplicationHeader,
  IxButton,
  IxContent,
  IxContentHeader,
  IxMenu,
  IxMenuItem,
  IxSystemBanner,
} from '@siemens/ix-angular/standalone';

@Component({
  selector: 'app-example',
  imports: [
    IxApplication,
    IxApplicationHeader,
    IxButton,
    IxContent,
    IxContentHeader,
    IxMenu,
    IxMenuItem,
    IxSystemBanner,
  ],
  template: `
    <ix-application>
      @if (visible) {
      <ix-system-banner
        slot="banner"
        variant="danger"
        message="The connection to the server was lost. Changes are saved locally."
        dismissible
        (closeAnimationCompleted)="visible = false"
      ></ix-system-banner>
      }

      <ix-application-header name="My Application">
        <div class="placeholder-logo" slot="logo"></div>
      </ix-application-header>

      <ix-menu>
        <ix-menu-item>Item 1</ix-menu-item>
        <ix-menu-item>Item 2</ix-menu-item>
      </ix-menu>

      <ix-content>
        <ix-content-header
          slot="header"
          header-title="My Content Page"
        ></ix-content-header>
        <div class="content">
          @if (!visible) {
          <ix-button (click)="visible = true">Show banner</ix-button>
          }
        </div>
      </ix-content>
    </ix-application>
  `,
  styleUrls: ['./system-banner-dismissible.css'],
})
export default class SystemBannerDismissible {
  // ix-application moves focus from the close button to the main content.
  visible = true;
}
