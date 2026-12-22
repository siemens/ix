/*
 * SPDX-FileCopyrightText: 2022 Siemens AG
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
  Prop,
  State,
  Watch,
} from '@stencil/core';
import { BaseButton, BaseButtonProps } from '../button/base-button';
import {
  iconChevronLeftSmall,
  iconChevronRightSmall,
} from '@siemens/ix-icons/icons';

/**
 * Control for navigating between pages of content.
 *
 * @documentation https://ix.siemens.io/docs/components/pagination/code.md
 * @figma-main-component-id 2302:67995, 2554:79100
 */
@Component({
  tag: 'ix-pagination',
  styleUrl: 'pagination.scss',
  shadow: true,
})
export class Pagination {
  private readonly baseButtonConfig: BaseButtonProps = {
    variant: 'subtle-tertiary',
    iconOnly: true,
    iconOval: false,
    disabled: false,
    icon: '',
    loading: false,
    selected: false,
    type: 'button',
  };

  private readonly maxCountPages = 7;

  @Element() hostElement!: HTMLIxPaginationElement;

  /**
   * Advanced mode
   */
  @Prop() advanced = false;

  /**
   * Number of items shown at once.
   * Can only be changed in advanced mode.
   */
  @Prop() itemCount = 15;

  @Watch('itemCount')
  onItemCountChange(itemCount: number) {
    this.committedItemCount = itemCount;
    this.itemCountInputValue = '';
  }

  /**
   * Hide item count in advanced mode
   */
  @Prop() hideItemCount = false;

  /**
   * Custom item count options for advanced mode.
   * Provide an array of positive numbers to display in the items per page dropdown.
   */
  @Prop() itemCountOptions: number[] = [10, 15, 20, 40, 100];

  /**
   * Total number of pages
   */
  @Prop() count: number = 0;

  /**
   * Zero based index of currently selected page
   */
  @Prop({ mutable: true }) selectedPage = 0;

  /**
   * i18n label for 'Page'
   */
  @Prop({ attribute: 'i18n-page' }) i18nPage = 'Page';

  /**
   * i18n label for the pagination navigation landmark
   *
   * @since 6.0.0
   */
  @Prop({ attribute: 'i18n-pagination' }) i18nPagination = 'Pagination';

  /**
   * i18n label for 'of'
   */
  @Prop({ attribute: 'i18n-of' }) i18nOf = 'of';

  /**
   * i18n label for 'Items'
   */
  @Prop({ attribute: 'i18n-items' }) i18nItems = 'Items';

  /**
   * ARIA label for the chevron left icon button
   * Will be set as aria-label on the nested HTML button element
   */
  @Prop() ariaLabelChevronLeftIconButton?: string = 'Previous page';

  /**
   * ARIA label for the chevron right icon button
   * Will be set as aria-label on the nested HTML button element
   */
  @Prop() ariaLabelChevronRightIconButton?: string = 'Next page';

  /**
   * ARIA label for the page selection input
   * Will be set as aria-label on the nested HTML input element
   */
  @Prop() ariaLabelPageSelection = 'Page selection input';

  /**
   * ARIA label for the jump backward button. The `{page}` placeholder is
   * replaced with the translated `i18nPage` label and destination page number
   * (e.g. "Jump backward to Page 3"). Custom labels without `{page}` are used
   * unchanged.
   *
   * @since 6.0.0
   */
  @Prop() ariaLabelJumpBackward = 'Jump backward to {page}';

  /**
   * ARIA label for the jump forward button. The `{page}` placeholder is
   * replaced with the translated `i18nPage` label and destination page number
   * (e.g. "Jump forward to Page 9"). Custom labels without `{page}` are used
   * unchanged.
   *
   * @since 6.0.0
   */
  @Prop() ariaLabelJumpForward = 'Jump forward to {page}';

  /**
   * Page selection event
   */
  @Event() pageSelected!: EventEmitter<number>;

  /**
   * Item count change event
   */
  @Event() itemCountChanged!: EventEmitter<number>;

  @State() private committedItemCount?: number;

  private itemCountInputValue = '';

  private selectPage(index: number) {
    const oldIndex = this.selectedPage;

    if (index < 0) {
      this.selectedPage = 0;
    } else if (index > this.count - 1) {
      this.selectedPage = this.count - 1;
    } else {
      this.selectedPage = index;
    }

    const { defaultPrevented } = this.pageSelected.emit(this.selectedPage);

    if (defaultPrevented) {
      this.selectedPage = oldIndex;
    }
  }

  private increase() {
    if (this.selectedPage === this.count - 1) {
      return;
    }

    this.selectPage(this.selectedPage + 1);
  }

  private decrease() {
    if (this.selectedPage === 0) {
      return;
    }

    this.selectPage(this.selectedPage - 1);
  }

  private getPageButton(index: number) {
    const baseButtonProps: BaseButtonProps = {
      ...this.baseButtonConfig,
      onClick: () => this.selectPage(index),
      selected: this.selectedPage === index,
      ariaAttributes: {
        'aria-label': `${this.i18nPage} ${index + 1}`,
        ...(this.selectedPage === index ? { 'aria-current': 'page' } : {}),
      },
    };

    return <BaseButton {...baseButtonProps}>{index + 1}</BaseButton>;
  }

  private renderPageButtons() {
    const pagesBeforeOverflow = Math.floor(this.maxCountPages / 2);
    const hasOverflow = this.count > this.maxCountPages;
    const hasOverflowStart =
      hasOverflow && this.selectedPage > pagesBeforeOverflow;
    const hasOverflowEnd =
      hasOverflow && this.selectedPage < this.count - pagesBeforeOverflow - 1;
    const pageButtons = [];

    let start = 0;
    let end = Math.min(this.count, this.maxCountPages);
    let pageCount = Math.floor((this.maxCountPages - 4) / 2);
    const jump = Math.max(0, 2 * pageCount + 1);
    const jumpBackwardsLabel = this.ariaLabelJumpBackward.replace(
      '{page}',
      `${this.i18nPage} ${
        (hasOverflowEnd
          ? this.selectedPage - jump
          : this.count - this.maxCountPages) + 1
      }`
    );
    const jumpForwardsLabel = this.ariaLabelJumpForward.replace(
      '{page}',
      `${this.i18nPage} ${
        (hasOverflowStart ? this.selectedPage + jump : this.maxCountPages - 1) +
        1
      }`
    );

    if (hasOverflowStart) {
      const baseButtonProps = {
        ...this.baseButtonConfig,
        onClick: () => {
          if (hasOverflowEnd) {
            this.selectPage(this.selectedPage - jump);
          } else {
            this.selectPage(this.count - this.maxCountPages);
          }
        },
      };
      pageButtons.push(this.getPageButton(0));
      pageButtons.push(
        <BaseButton
          {...baseButtonProps}
          ariaAttributes={{
            'aria-label': jumpBackwardsLabel,
          }}
        >
          ...
        </BaseButton>
      );

      if (hasOverflowEnd) {
        start = this.count - this.maxCountPages + 2;
      } else {
        start = this.count - this.maxCountPages + 2;
        end = this.count;
      }
    }

    if (hasOverflowEnd) {
      if (hasOverflowStart) {
        start = this.selectedPage - pageCount;
        end = this.selectedPage + pageCount + 1;
      } else {
        end = this.maxCountPages - 2;
      }
    }

    for (let i = start; i < end; i++) {
      pageButtons.push(this.getPageButton(i));
    }

    if (hasOverflowEnd) {
      const baseButtonProps = {
        ...this.baseButtonConfig,
        onClick: () => {
          if (hasOverflowStart) {
            this.selectPage(this.selectedPage + jump);
          } else {
            this.selectPage(this.maxCountPages - 1);
          }
        },
      };
      pageButtons.push(
        <BaseButton
          {...baseButtonProps}
          ariaAttributes={{
            'aria-label': jumpForwardsLabel,
          }}
        >
          ...
        </BaseButton>
      );
      pageButtons.push(this.getPageButton(this.count - 1));
    }

    return <span class="page-buttons">{pageButtons}</span>;
  }

  private handlePageInput(inputValue: string) {
    const value = Number.parseInt(inputValue, 10);
    if (!Number.isNaN(value)) {
      const clampedValue = Math.max(1, Math.min(value, this.count));
      this.selectPage(clampedValue - 1);
    }
  }

  private get itemCountSelectOptions() {
    const currentCount = this.committedItemCount ?? this.itemCount;
    return this.itemCountOptions.includes(currentCount)
      ? this.itemCountOptions
      : [...this.itemCountOptions, currentCount];
  }

  private async handleItemCountInput(
    inputValue: string,
    select: HTMLIxSelectElement
  ) {
    const count = this.itemCountSelectOptions.find(
      (option) => `${option}` === inputValue
    );
    this.itemCountInputValue = '';
    if (count === undefined) {
      const input = await select.getNativeInputElement();
      input.value = `${this.committedItemCount ?? this.itemCount}`;
      return;
    }

    this.committedItemCount = count;
    this.itemCountChanged.emit(count);
  }

  @Listen('keydown', { capture: true })
  handleSelectKeyDown(event: KeyboardEvent) {
    if (event.key !== 'Escape') {
      return;
    }

    const itemCountSelect =
      this.hostElement.shadowRoot?.querySelector('ix-select');
    if (itemCountSelect && event.composedPath().includes(itemCountSelect)) {
      this.itemCountInputValue = '';
    }
  }

  render() {
    return (
      <Host role="navigation" aria-label={this.i18nPagination}>
        <ix-icon-button
          disabled={!this.count || this.selectedPage === 0}
          tabIndex={!this.count || this.selectedPage === 0 ? -1 : 0}
          variant="subtle-tertiary"
          icon={iconChevronLeftSmall}
          onClick={() => this.decrease()}
          aria-label={this.ariaLabelChevronLeftIconButton}
        ></ix-icon-button>

        {this.advanced ? (
          <div class="advanced-pagination">
            <ix-typography format="body">{this.i18nPage}</ix-typography>
            <input
              aria-label={this.ariaLabelPageSelection}
              class="page-selection"
              type="number"
              min="1"
              max={this.count}
              value={this.selectedPage + 1}
              onChange={(event: Event) => {
                const inputElement = event.target as HTMLInputElement;
                this.handlePageInput(inputElement.value);
              }}
              onKeyDown={(event: KeyboardEvent) => {
                if (['e', 'E', '+', '-', '.'].includes(event.key))
                  event.preventDefault();
                if (event.key === 'Enter') {
                  const inputElement = event.target as HTMLInputElement;
                  this.handlePageInput(inputElement.value);
                  inputElement.blur();
                }
              }}
              onBlur={(e: Event) => {
                const inputElement = e.target as HTMLInputElement;
                inputElement.value = (this.selectedPage + 1).toString();
              }}
            />
            <span class="total-count">
              <ix-typography format="body">
                {this.i18nOf} {this.count}
              </ix-typography>
            </span>
          </div>
        ) : (
          <span class="basic-pagination">{this.renderPageButtons()} </span>
        )}

        <ix-icon-button
          disabled={!this.count || this.selectedPage === this.count - 1}
          tabIndex={
            !this.count || this.selectedPage === this.count - 1 ? -1 : 0
          }
          variant="subtle-tertiary"
          icon={iconChevronRightSmall}
          onClick={() => this.increase()}
          aria-label={this.ariaLabelChevronRightIconButton}
        ></ix-icon-button>

        {this.advanced && !this.hideItemCount && (
          <span class="item-count">
            <ix-typography format="body">{this.i18nItems}</ix-typography>
            <ix-select
              hideListHeader
              i18nPlaceholder=""
              i18nSelectListHeader=""
              value={`${this.committedItemCount ?? this.itemCount}`}
              onInputChange={(event) => {
                this.itemCountInputValue = event.detail;
              }}
              onKeyDown={(event: KeyboardEvent) => {
                if (event.key === 'Enter' && !event.isComposing) {
                  void this.handleItemCountInput(
                    this.itemCountInputValue,
                    event.currentTarget as HTMLIxSelectElement
                  );
                }
              }}
              onIxBlur={(event) => {
                void this.handleItemCountInput(
                  this.itemCountInputValue,
                  event.target as HTMLIxSelectElement
                );
              }}
              onValueChange={(e) => {
                void this.handleItemCountInput(
                  Array.isArray(e.detail) ? e.detail[0] : e.detail,
                  e.target as HTMLIxSelectElement
                );
              }}
            >
              {this.itemCountSelectOptions.map((option) => (
                <ix-select-item
                  label={`${option}`}
                  value={`${option}`}
                ></ix-select-item>
              ))}
            </ix-select>
          </span>
        )}
      </Host>
    );
  }
}
