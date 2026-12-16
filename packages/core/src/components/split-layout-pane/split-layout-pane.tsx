/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, Event, EventEmitter, Host, Prop, h } from '@stencil/core';

/**
 * Pane of an `ix-split-layout`. Configures the size, resizing, collapsing and scrolling behavior of one section.
 * Sizes accept any CSS length, for example `200px`, `30%` or `12rem`.
 *
 * @since 6.2.0
 *
 * @slot - Content of the pane.
 */
@Component({
  tag: 'ix-split-layout-pane',
  styleUrl: 'split-layout-pane.scss',
  shadow: true,
})
export class SplitLayoutPane {
  /**
   * Size of the pane along the split direction, for example `200px`, `30%` or `12rem`.
   * Panes without a size share the remaining space. Keep at least one pane without a size.
   * The size is updated when the user resizes the pane.
   *
   * @since 6.2.0
   */
  @Prop({ reflect: true }) size?: string;

  /**
   * Minimum size of the pane, for example `100px`, `10%` or `6rem`.
   *
   * @since 6.2.0
   */
  @Prop({ reflect: true }) minSize?: string;

  /**
   * Maximum size of the pane, for example `400px`, `50%` or `24rem`.
   *
   * @since 6.2.0
   */
  @Prop({ reflect: true }) maxSize?: string;

  /**
   * If true, the splitters next to the pane cannot resize it.
   *
   * @since 6.2.0
   */
  @Prop({ reflect: true }) disableResizing = false;

  /**
   * If true, the pane can be collapsed by double-clicking an adjacent splitter or pressing Enter while it is focused.
   *
   * @since 6.2.0
   */
  @Prop({ reflect: true }) collapsible = false;

  /**
   * Collapsed state of the pane.
   *
   * @since 6.2.0
   */
  @Prop({ reflect: true }) collapsed = false;

  /**
   * If true, overflowing content of the pane is clipped instead of scrollable.
   *
   * @since 6.2.0
   */
  @Prop({ reflect: true }) disableScrolling = false;

  /**
   * Emitted after the user resized the pane. Contains the new size, in `%` if `size` was declared in percent, otherwise in `px`.
   *
   * @since 6.2.0
   */
  @Event() sizeChange!: EventEmitter<string>;

  /**
   * Emitted after the user collapsed or expanded the pane.
   *
   * @since 6.2.0
   */
  @Event() collapsedChange!: EventEmitter<boolean>;

  render() {
    return (
      <Host>
        <slot></slot>
      </Host>
    );
  }
}
