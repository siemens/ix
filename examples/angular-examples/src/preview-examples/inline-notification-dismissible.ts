/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  ViewChild,
} from '@angular/core';

@Component({
  standalone: false,
  selector: 'app-example',
  templateUrl: './inline-notification-dismissible.html',
  styleUrls: ['./inline-notification-dismissible.css'],
})
export default class InlineNotificationDismissible {
  @ViewChild('showButton', { read: ElementRef })
  showButton?: ElementRef<HTMLIxButtonElement>;

  visible = true;

  constructor(private readonly changeDetector: ChangeDetectorRef) {}

  onCloseAnimationCompleted() {
    this.visible = false;
    this.changeDetector.detectChanges();
    // The close button is gone, so focus a nearby element.
    // ix-button delegates focus, which needs its first render.
    this.showButton?.nativeElement
      .componentOnReady()
      .then((button) => button.focus());
  }
}
