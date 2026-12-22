/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { iconGlobe } from '@siemens/ix-icons/icons';
import {
  Component,
  Element,
  Event,
  EventEmitter,
  Host,
  Prop,
  State,
  h,
} from '@stencil/core';
import { isSafeLinkUrl } from '../markdown/markdown-url';
import { makeRef } from '../utils/make-ref';
import type { ChatSource, ChatSourceWithLinks } from './chat-source-chip.types';

/**
 * Chip that shows the sources of an AI response. Clicking the chip opens a popover that lists the sources.
 *
 * Place it in the `sources` slot of `ix-chat-ai-message`. `ix-markdown` renders footnote references
 * (e.g. `text[^1][^2]`) as inline source chips.
 *
 * @since 6.2.0
 */
@Component({
  tag: 'ix-chat-source-chip',
  styleUrl: 'chat-source-chip.scss',
  shadow: true,
})
export class ChatSourceChip {
  @Element() hostElement!: HTMLIxChatSourceChipElement;

  /**
   * Sources listed in the popover. Sources need a title or a description. Without sources nothing is rendered.
   */
  @Prop() sources: ChatSource[] = [];

  /**
   * Compact variant for use inside text, e.g. for footnote references in `ix-markdown`.
   */
  @Prop({ reflect: true }) inline = false;

  /**
   * Label of the chip, e.g. "Sources". Shown as is.
   * Without label, the chip shows the title of the first source and the number of further sources,
   * e.g. "Database ABC +1". If the first source has no title, `i18nSource` is shown instead.
   */
  @Prop() label?: string;

  /**
   * Label shown instead of the title when the first source has no title and no `label` is set.
   */
  @Prop({ attribute: 'i18n-source' }) i18nSource = 'Source';

  /**
   * Emitted when the user clicks a source link in the popover, including links in the description of footnote sources of `ix-markdown` (`url` is then the clicked link). Links open in a new tab. Sources without a `url` are shown as plain text.
   * Call `preventDefault()` to handle the click yourself, e.g. to show the source in a side panel.
   */
  @Event({ cancelable: true }) sourceClick!: EventEmitter<ChatSource>;

  @State() open = false;

  private readonly triggerRef = makeRef<HTMLButtonElement>();
  private readonly trigger = this.triggerRef.waitForCurrent();
  private popover?: HTMLIxPopoverElement;

  private get validSources() {
    return (this.sources ?? []).filter(
      (source) => !!(source?.title || source?.description)
    );
  }

  private handleShowChanged(event: CustomEvent<boolean>) {
    event.stopPropagation();
    this.open = event.detail;
  }

  private handleSourceClick(event: MouseEvent, source: ChatSource) {
    const { defaultPrevented } = this.sourceClick.emit(source);
    if (defaultPrevented) {
      event.preventDefault();
    }
    void this.popover?.hidePopover();
  }

  private renderLabel(sources: ChatSource[]) {
    if (this.label !== undefined) {
      return <span class="title">{this.label}</span>;
    }

    const more = sources.length - 1;
    return [
      <span class="title">{sources[0]?.title || this.i18nSource}</span>,
      more > 0 && [' ', <span class="count">+{more}</span>],
    ];
  }

  private renderDescription(source: ChatSourceWithLinks) {
    if (!source.descriptionParts) {
      return source.description;
    }
    return source.descriptionParts.map((part) => {
      if (typeof part === 'string') {
        return part;
      }
      if (!isSafeLinkUrl(part.url)) {
        return part.text;
      }
      return (
        <a
          class="description-link"
          href={part.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(event) =>
            this.handleSourceClick(event, {
              title: source.title,
              description: source.description,
              url: part.url,
            })
          }
        >
          {part.text}
        </a>
      );
    });
  }

  private renderSourceContent(source: ChatSourceWithLinks) {
    if (!source.title) {
      return <span class="source-title">{this.renderDescription(source)}</span>;
    }
    return [
      <span class="source-title">{source.title}</span>,
      source.description && (
        <span class="source-description">{this.renderDescription(source)}</span>
      ),
    ];
  }

  private renderSource(source: ChatSourceWithLinks) {
    const url =
      !source.descriptionParts && source.url && isSafeLinkUrl(source.url)
        ? source.url
        : undefined;

    return (
      <li class="source-item">
        {url ? (
          <a
            class="source"
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(event) => this.handleSourceClick(event, source)}
          >
            {this.renderSourceContent(source)}
          </a>
        ) : (
          <div class="source">{this.renderSourceContent(source)}</div>
        )}
      </li>
    );
  }

  render() {
    const sources = this.validSources;

    return (
      <Host class={{ empty: sources.length === 0, open: this.open }}>
        <button
          type="button"
          class="chip"
          ref={this.triggerRef}
          hidden={sources.length === 0}
        >
          <ix-icon
            class="icon"
            name={iconGlobe}
            size="20"
            aria-hidden="true"
          ></ix-icon>
          <span class="label">{this.renderLabel(sources)}</span>
        </button>
        <ix-popover
          ref={(ref) => (this.popover = ref)}
          trigger={this.trigger}
          placement="bottom"
          hasSpike
          closeOnClickOutside
          onShowChange={(event) => event.stopPropagation()}
          onShowChanged={(event) => this.handleShowChanged(event)}
        >
          <ix-popover-content noPadding>
            <ul class="sources">
              {sources.map((source) => this.renderSource(source))}
            </ul>
          </ix-popover-content>
        </ix-popover>
      </Host>
    );
  }
}
