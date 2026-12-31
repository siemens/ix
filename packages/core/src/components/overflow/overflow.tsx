/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {
  Component,
  Element,
  Event,
  EventEmitter,
  h,
  Host,
  Listen,
  Method,
  Mixin,
  Prop,
  Watch,
} from '@stencil/core';
import { A11yAttributeName } from '../utils/a11y';
import { DefaultMixins } from '../utils/internal/component';
import {
  InheritAriaAttributesMixin,
  InheritAriaAttributesMixinContract,
} from '../utils/internal/mixins/accessibility/inherit-aria-attributes.mixin';
import {
  captureOverflowFocus,
  watchOverflowMenuFocus,
} from '../utils/overflow/overflow-focus';
import {
  OverflowLayout,
  OverflowManager,
} from '../utils/overflow/overflow-manager';
import {
  OverflowChangeEvent,
  OverflowDirection,
  OverflowOrientation,
} from './overflow.types';

const ITEM_SELECTOR = 'ix-overflow-item';

function haveSameEntries<T>(first: T[], second: T[]) {
  return (
    first.length === second.length &&
    first.every((entry, index) => entry === second[index])
  );
}

/**
 * Shows items in a row or column and hides the ones which do not fit.
 * Provide a menu in the **overflow-menu** slot to access the hidden items.
 *
 * @since 6.2.0
 *
 * @slot - `ix-overflow-item` elements, which are hidden when they do not fit. Other elements always stay visible.
 * @slot overflow-menu - Element which gives access to the hidden items. Only shown while something is hidden.
 */
@Component({
  tag: 'ix-overflow',
  styleUrl: 'overflow.scss',
  shadow: true,
})
export class Overflow
  extends Mixin(...DefaultMixins, InheritAriaAttributesMixin)
  implements InheritAriaAttributesMixinContract
{
  @Element() override hostElement!: HTMLIxOverflowElement;

  /**
   * Whether the items are placed in a row or a column.
   *
   * @since 6.2.0
   */
  @Prop({ reflect: true }) orientation: OverflowOrientation = 'horizontal';

  /**
   * Which side is hidden first among items of equal priority.
   *
   * @since 6.2.0
   */
  @Prop() overflowDirection: OverflowDirection = 'end';

  /**
   * Number of items which always stay visible.
   * Pinned items count towards it, other elements do not.
   *
   * @since 6.2.0
   */
  @Prop() minimumVisible = 0;

  /**
   * Fired after the first measurement and whenever the hidden items or their IDs change.
   *
   * @since 6.2.0
   */
  @Event() overflowChange!: EventEmitter<OverflowChangeEvent>;

  private manager?: OverflowManager;
  private menuElement?: HTMLDivElement;
  private layout?: OverflowLayout;
  private reportedState?: OverflowChangeEvent;
  private hasGroupRole = false;
  private restoreFocus?: () => void;
  private stopWatchingMenuFocus?: () => void;
  private remeasureAfterRender = false;

  // The host keeps its ARIA attributes. `role` is ignored, because the group
  // role which is set here must not be treated as an author role.
  override getIgnoredAriaAttributes(): A11yAttributeName[] {
    return ['role'];
  }

  override shouldRemoveAriaAttributesFromHost() {
    return false;
  }

  override connectedCallback() {
    super.connectedCallback();
    this.stopWatchingMenuFocus?.();
    this.stopWatchingMenuFocus = watchOverflowMenuFocus(this.hostElement);
    this.manager?.connect();
  }

  override componentDidLoad() {
    if (!this.menuElement) {
      return;
    }

    this.manager = new OverflowManager({
      host: this.hostElement,
      menu: this.menuElement,
      itemSelector: ITEM_SELECTOR,
      getOptions: () => ({
        orientation:
          this.hostElement.getAttribute('orientation') === 'vertical'
            ? 'vertical'
            : 'horizontal',
        overflowDirection: this.overflowDirection,
        minimumVisible: this.minimumVisible,
      }),
      onBeforeApply: (layout) => {
        this.restoreFocus = captureOverflowFocus(this.hostElement, layout);
      },
      onLayout: this.onLayout,
    });

    if (this.hostElement.isConnected) {
      this.manager.connect();
    }
  }

  override componentDidRender() {
    this.syncGroupRole();
    if (this.remeasureAfterRender) {
      this.remeasureAfterRender = false;
      void this.manager?.recalculate();
    }
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.stopWatchingMenuFocus?.();
    this.manager?.disconnect();
  }

  @Watch('orientation')
  @Watch('overflowDirection')
  @Watch('minimumVisible')
  onOptionsChange() {
    this.remeasureAfterRender = true;
  }

  @Listen('ix-overflow-item:configChange')
  onItemConfigChange(event: Event) {
    // Items of a nested `ix-overflow` belong to that one.
    if ((event.target as Element).parentElement !== this.hostElement) {
      return;
    }

    event.stopPropagation();
    this.manager?.schedule();
  }

  /**
   * Measure the items again.
   * Changes of size and content are detected automatically. Style-only changes
   * such as `gap` or item margins require calling this method.
   *
   * @since 6.2.0
   */
  @Method()
  async recalculate(): Promise<void> {
    await this.manager?.recalculate();
  }

  /**
   * Returns which items are currently visible and hidden.
   *
   * @since 6.2.0
   */
  @Method()
  async getOverflowState(): Promise<OverflowChangeEvent> {
    return this.createState(
      this.layout ?? {
        visibleItems: this.getDisplayedItems(),
        hiddenItems: [],
        hasOverflow: false,
      }
    );
  }

  private getDisplayedItems() {
    return Array.from(this.hostElement.children).filter(
      (child): child is HTMLIxOverflowItemElement =>
        child.matches(ITEM_SELECTOR) &&
        getComputedStyle(child).display !== 'none'
    );
  }

  private createState(layout: OverflowLayout): OverflowChangeEvent {
    const visibleItems = layout.visibleItems as HTMLIxOverflowItemElement[];
    const hiddenItems = layout.hiddenItems as HTMLIxOverflowItemElement[];
    const getIds = (items: HTMLIxOverflowItemElement[]) =>
      items.map((item) => item.itemId || item.id).filter(Boolean);

    return {
      visibleItems: [...visibleItems],
      hiddenItems: [...hiddenItems],
      visibleIds: getIds(visibleItems),
      hiddenIds: getIds(hiddenItems),
      hiddenCount: hiddenItems.length,
      hasOverflow: layout.hasOverflow,
    };
  }

  private readonly onLayout = (layout: OverflowLayout) => {
    this.layout = layout;
    this.restoreFocus?.();
    this.restoreFocus = undefined;

    const state = this.createState(layout);
    const reported = this.reportedState;

    if (
      reported &&
      haveSameEntries(reported.hiddenItems, state.hiddenItems) &&
      haveSameEntries(reported.hiddenIds, state.hiddenIds)
    ) {
      return;
    }

    // The Stencil event emitter dispatches this state object to all listeners;
    // it is intentionally shared and must not be mutated.
    this.reportedState = this.createState(layout);
    this.overflowChange.emit(state);
  };

  private syncGroupRole() {
    const isNamed = !!(
      this.inheritAriaAttributes['aria-label'] ||
      this.inheritAriaAttributes['aria-labelledby']
    );

    if (this.hasGroupRole) {
      const role = this.hostElement.getAttribute('role');
      if (role !== 'group') {
        this.hasGroupRole = false;
      }
    }

    if (isNamed) {
      if (!this.hostElement.hasAttribute('role')) {
        this.hostElement.setAttribute('role', 'group');
        this.hasGroupRole = true;
      }
    } else if (this.hasGroupRole) {
      this.hostElement.removeAttribute('role');
      this.hasGroupRole = false;
    }
  }

  private readonly setMenuElement = (element?: HTMLDivElement) => {
    this.menuElement = element;
  };

  override render() {
    return (
      <Host>
        <slot />
        {/* `hidden` is only the initial value, the manager changes it. */}
        <div class="overflow-menu" hidden ref={this.setMenuElement}>
          <slot name="overflow-menu" />
        </div>
      </Host>
    );
  }
}
