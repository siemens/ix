/*
 * SPDX-FileCopyrightText: 2023 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { iconEye } from '@siemens/ix-icons/icons';
import {
  Component,
  Element,
  Event,
  EventEmitter,
  h,
  Host,
  Prop,
  State,
  Watch,
} from '@stencil/core';
import { animate } from '../utils/animate';
import Animation from '../utils/animation';
import { createMutationObserver } from '../utils/mutation-observer';
import { FlipTileVariant } from './flip-tile.types';
import { hasSlottedElements } from '../utils/shadow-dom';

/**
 * Tile that flips between a front and back side to reveal additional content.
 *
 * @documentation https://ix.siemens.io/docs/components/flip/code.md
 * @figma-main-component-id 162362:111923
 *
 * @slot header - Header content.
 * @slot - Front-side content.
 * @slot footer - Back-side content.
 */
@Component({
  tag: 'ix-flip-tile',
  styleUrl: 'flip-tile.scss',
  shadow: true,
})
export class FlipTile {
  @Element() hostElement!: HTMLIxFlipTileElement;

  /**
   * Variation of the Flip
   *
   * Use `outline` or `filled` for a neutral tile, or a status for a colored border and footer.
   *
   * @breaking-change 6.0.0 Status variant values renamed
   */
  @Prop() variant: FlipTileVariant = 'filled';

  /**
   * Height in pixels
   *
   * @breaking-change 6.0.0 Numeric values are interpreted as pixels instead of rem
   */
  @Prop() height: number | 'auto' = 242;

  /**
   * Width in pixels
   *
   * @breaking-change 6.0.0 Numeric values are interpreted as pixels instead of rem
   */
  @Prop() width: number | 'auto' = 256;

  /**
   * Index of the currently visible content
   */
  @Prop() index = 0;

  /**
   * ARIA label for the eye icon button
   * Will be set as aria-label on the nested HTML button element
   */
  @Prop() ariaLabelEyeIconButton?: string = 'Show next content';

  /**
   * Event emitted when the index changes
   */
  @Event() toggle!: EventEmitter<number>;

  @State() isFlipAnimationActive: boolean = false;

  @State() hasFooterSlot = false;

  private contentItems: Array<HTMLIxFlipTileContentElement> = [];
  private observer?: MutationObserver;

  @Watch('index')
  watchIndex(newIndex: number, oldIndex: number) {
    if (newIndex === oldIndex) {
      return;
    }

    this.doFlipAnimation(newIndex);
  }

  componentDidLoad() {
    this.observer = createMutationObserver(() => this.updateContentItems());
    this.observer.observe(this.hostElement, {
      childList: true,
    });
  }

  componentWillLoad() {
    this.updateContentItems();
    this.updateContentVisibility(this.index);
  }

  disconnectedCallback() {
    if (this.observer) {
      this.observer.disconnect();
    }
  }

  private handleFooterSlotChange(event: Event) {
    const { target } = event;
    const slot = target as HTMLSlotElement;
    this.hasFooterSlot = hasSlottedElements(slot);
  }

  private updateContentItems() {
    this.contentItems = Array.from(
      this.hostElement.querySelectorAll('ix-flip-tile-content')
    );
  }

  private updateContentVisibility(indexVisible: number) {
    this.contentItems.forEach(
      (content, index) => (content.contentVisible = index === indexVisible)
    );
  }

  private toggleIndex() {
    let newIndex;

    const oldIndex = this.index;

    if (this.index >= this.contentItems.length - 1) {
      newIndex = 0;
    } else {
      newIndex = this.index + 1;
    }

    const { defaultPrevented } = this.toggle.emit(newIndex);

    if (defaultPrevented) {
      this.index = oldIndex;
      return;
    }

    this.doFlipAnimation(newIndex);
  }

  private doFlipAnimation(index: number) {
    if (this.isFlipAnimationActive) {
      return;
    }

    this.isFlipAnimationActive = true;

    animate(
      this.hostElement.shadowRoot!.querySelector<HTMLElement>(
        '.flip-tile-container'
      )!,
      [
        { transform: 'rotateY(0)', offset: 0 },
        { transform: 'rotateY(90deg)', offset: 0.5 },
        { transform: 'rotateY(270deg)', offset: 0.51 },
        { transform: 'rotateY(360deg)', offset: 1 },
      ],
      {
        duration: Animation.defaultTime,
        easing: 'ease-in-out',
        persist: false,
        onComplete: () => {
          this.index = index;
          this.updateContentVisibility(this.index);
        },
      }
    );

    setTimeout(() => {
      this.isFlipAnimationActive = false;
    }, 2 * Animation.defaultTime);
  }

  render() {
    return (
      <Host
        class={{
          [`flip-tile-variant-${this.variant}`]: true,
        }}
        style={{
          height: `${this.height}${this.height === 'auto' ? '' : 'px'}`,
          'min-height': `${this.height}${this.height === 'auto' ? '' : 'px'}`,
          'max-height': `${this.height}${this.height === 'auto' ? '' : 'px'}`,
          width: `${this.width}${this.width === 'auto' ? '' : 'px'}`,
          'min-width': `${this.width}${this.width === 'auto' ? '' : 'px'}`,
          'max-width': `${this.width}${this.width === 'auto' ? '' : 'px'}`,
        }}
      >
        <div class="flip-tile-container">
          <div class="flip-tile-header">
            <div class="header-slot-container">
              <slot name="header"></slot>
            </div>
            <ix-icon-button
              icon={iconEye}
              variant="tertiary"
              onClick={() => this.toggleIndex()}
              aria-label={this.ariaLabelEyeIconButton}
            ></ix-icon-button>
          </div>

          <div class="content-container">
            <slot></slot>
          </div>
          <div
            class={{
              footer: true,
              'show-footer': this.hasFooterSlot,
            }}
          >
            <slot
              name="footer"
              onSlotchange={(event) => this.handleFooterSlotChange(event)}
            ></slot>
          </div>
        </div>
      </Host>
    );
  }
}
