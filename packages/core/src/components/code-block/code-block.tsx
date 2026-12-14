/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { iconCopy, iconSingleCheck } from '@siemens/ix-icons/icons';
import { Component, Element, Host, Prop, State, h } from '@stencil/core';

import { makeRef } from '../utils/make-ref';
import type { CodeBlockHighlight } from './code-block.types';

const COPIED_FEEDBACK_DURATION = 1500;

type HighlightResult = {
  code: string;
  language?: string;
  highlight: CodeBlockHighlight;
  node?: Node;
};

function getFileExtension(filename?: string) {
  const name = filename?.split(/[\\/]/).pop() ?? '';
  const dot = name.lastIndexOf('.');
  if (dot <= 0 || dot === name.length - 1) {
    return undefined;
  }
  return name.slice(dot + 1);
}

function countLines(code: string) {
  return code.replace(/(\r\n|\r|\n)$/, '').split(/\r\n|\r|\n/).length;
}

/**
 * Displays code with line numbers and a header showing the filename, the
 * language and a copy button. Used by `ix-markdown` to render fenced code.
 *
 * @slot actions - Additional actions shown in the header before the copy
 * button. Consumers are responsible for handling overflow of many actions.
 *
 * @internal
 * @since 6.1.0
 */
@Component({
  tag: 'ix-code-block',
  styleUrl: 'code-block.scss',
  shadow: true,
})
export class CodeBlock {
  @Element() hostElement!: HTMLIxCodeBlockElement;

  /**
   * The code to display.
   */
  @Prop() code: string = '';

  /**
   * Language of the code, shown as a label in the header. Falls back to the
   * extension of `filename`, then to `i18nPlainText`.
   */
  @Prop() language?: string;

  /**
   * Optional filename, shown in the header.
   */
  @Prop() filename?: string;

  /**
   * Hide the line numbers.
   */
  @Prop() hideLineNumbers = false;

  /**
   * Hide the copy button.
   */
  @Prop() disableCopy = false;

  /**
   * Language label shown when no language is set or can be derived from the
   * filename.
   */
  @Prop({ attribute: 'i18n-plain-text' }) i18nPlainText = 'PlainText';

  /**
   * Accessible label of the copy button.
   */
  @Prop({ attribute: 'i18n-copy' }) i18nCopy = 'Copy code';

  /**
   * Label announced and shown after the code was copied.
   */
  @Prop({ attribute: 'i18n-copied' }) i18nCopied = 'Copied';

  /**
   * Optional syntax highlighter. Receives the code and language and returns a
   * DOM node that replaces the plain code body. HTML strings are not supported.
   */
  @Prop() highlight?: CodeBlockHighlight;

  @State() private copied = false;

  private highlightedContainer?: HTMLDivElement;
  private readonly copyButtonRef = makeRef<HTMLIxIconButtonElement>();
  private readonly tooltipRef = makeRef<HTMLIxTooltipElement>();
  private highlighted?: HighlightResult;
  private mountedHighlight?: HighlightResult;

  private copiedTimeout?: ReturnType<typeof setTimeout>;

  disconnectedCallback() {
    this.resetCopied();
  }

  componentWillRender() {
    this.updateHighlighted();
  }

  componentDidRender() {
    const node = this.highlighted?.node;
    if (
      !node ||
      !this.highlightedContainer ||
      this.mountedHighlight === this.highlighted
    ) {
      return;
    }

    // A returned DocumentFragment is emptied when mounted, so mount each
    // highlight result only once.
    this.highlightedContainer.replaceChildren(node);
    this.mountedHighlight = this.highlighted;
  }

  private get detectedLanguage() {
    return this.language || getFileExtension(this.filename);
  }

  private updateHighlighted() {
    const { code, highlight } = this;
    const language = this.detectedLanguage;
    if (!highlight) {
      this.highlighted = undefined;
      return;
    }

    const current = this.highlighted;
    if (
      current?.code === code &&
      current.language === language &&
      current.highlight === highlight
    ) {
      return;
    }

    const result = highlight(code, language);
    this.highlighted = {
      code,
      language,
      highlight,
      node: result instanceof Node ? result : undefined,
    };
  }

  private resetCopied() {
    clearTimeout(this.copiedTimeout);
    this.copiedTimeout = undefined;
    this.copied = false;
    this.tooltipRef.current?.hideTooltip(0);
  }

  private async copyCode() {
    try {
      await navigator.clipboard.writeText(this.code);
    } catch {
      // Only confirm a successful copy.
      return;
    }

    if (!this.hostElement.isConnected) {
      return;
    }

    clearTimeout(this.copiedTimeout);
    this.copied = true;
    const copyButton = this.copyButtonRef.current;
    if (copyButton) {
      this.tooltipRef.current?.showTooltip(copyButton);
    }
    this.copiedTimeout = setTimeout(
      () => this.resetCopied(),
      COPIED_FEEDBACK_DURATION
    );
  }

  private renderCopy() {
    if (this.disableCopy) {
      return null;
    }

    return [
      <span class="status" role="status">
        {this.copied ? this.i18nCopied : ''}
      </span>,
      <ix-icon-button
        class="copy"
        variant="tertiary"
        size="16"
        icon={this.copied ? iconSingleCheck : iconCopy}
        aria-label={this.copied ? this.i18nCopied : this.i18nCopy}
        ref={this.copyButtonRef}
        onClick={() => this.copyCode()}
      ></ix-icon-button>,
      <ix-tooltip ref={this.tooltipRef} placement="top">
        {this.i18nCopied}
      </ix-tooltip>,
    ];
  }

  private renderLineNumbers() {
    if (this.hideLineNumbers) {
      return null;
    }

    const lineNumbers = Array.from(
      { length: countLines(this.code) },
      (_, index) => index + 1
    ).join('\n');

    return (
      <div class="line-numbers" aria-hidden="true">
        {lineNumbers}
      </div>
    );
  }

  render() {
    return (
      <Host>
        <div class="header">
          <div class="label">
            {this.filename && <span class="filename">{this.filename}</span>}
            <span class="language">
              {this.detectedLanguage || this.i18nPlainText}
            </span>
          </div>
          <div class="actions">
            <slot name="actions"></slot>
            {this.renderCopy()}
          </div>
        </div>
        <div class="content">
          {this.renderLineNumbers()}
          {this.highlighted?.node ? (
            <div
              class="body highlighted"
              tabIndex={0}
              ref={(ref) => (this.highlightedContainer = ref)}
            ></div>
          ) : (
            <pre class="body" tabIndex={0}>
              <code>{this.code}</code>
            </pre>
          )}
        </div>
      </Host>
    );
  }
}
