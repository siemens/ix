/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component } from '@angular/core';

@Component({
  standalone: false,
  selector: 'app-example',
  templateUrl: './system-banner-dismissible.html',
  styleUrls: ['./system-banner-dismissible.css'],
})
export default class SystemBannerDismissible {
  // ix-application moves focus from the close button to the main content.
  visible = true;
}
