/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {
  Build,
  Component,
  Element,
  Event,
  EventEmitter,
  Host,
  Prop,
  h,
} from '@stencil/core';
import { createMarkdownParser, MarkdownRenderer } from './markdown-renderer';
import { MarkdownStreamReconciler } from './markdown-stream';
import {
  MarkdownOptions,
  MarkdownSource,
  resolveMarkdownOptions,
} from './markdown.types';

export type MarkdownAction = {
  name: string;
  attributes: Record<string, string>;
};

/**
 * Scope class Stencil assigns to elements of the scoped `ix-markdown`
 * component. Imperatively created elements need it to receive styles.
 */
const SCOPE_CLASS = 'sc-ix-markdown';

/**
 * Renders Markdown with iX look and feel. Raw HTML is shown as text,
 * only `<br>` becomes a line break. Links are limited to http(s), mailto and
 * relative URLs, images to http(s) URLs.
 *
 * @since 6.2.0
 */
@Component({
  tag: 'ix-markdown',
  styleUrl: 'markdown.scss',
  scoped: true,
})
export class Markdown {
  @Element() hostElement!: HTMLIxMarkdownElement;

  /**
   * Markdown source to render.
   *
   * @since 6.2.0
   */
  @Prop() markdown: string = '';

  /**
   * Options for rendering: remark `plugins`, `components` that map node
   * types or Directive names to Custom components, `extensions`, a
   * `highlight` hook for fenced code and a `repair` hook for streaming.
   * A plain object that can be shared
   * between views. Replace the object to apply changes.
   *
   * @since 6.2.0
   */
  @Prop() options?: MarkdownOptions;

  /**
   * Set while the Markdown source is still growing, e.g. while an LLM
   * answer is streamed. Completed blocks keep their DOM, only the open
   * (last) block is re-rendered. With `options.repair`, unfinished syntax
   * of the open block is closed for display; without it, the open block
   * renders as-is and unfinished markers show until they are closed.
   * When it turns `false`, the final result is reconciled.
   *
   * @since 6.2.0
   */
  @Prop() streaming: boolean = false;

  /**
   * Emitted when a button Directive with an `action` attribute is clicked or a Custom component calls `emitAction`.
   *
   * @since 6.2.0
   */
  @Event() actionClick!: EventEmitter<MarkdownAction>;

  /**
   * Accessible name of the button that copies a table as CSV.
   *
   * @since 6.2.0
   */
  @Prop({ attribute: 'i18n-copy-table' }) i18nCopyTable = 'Copy table as CSV';

  /**
   * Accessible name of the button that downloads a table as CSV file.
   *
   * @since 6.2.0
   */
  @Prop({ attribute: 'i18n-download-table' }) i18nDownloadTable =
    'Download table as CSV';

  /**
   * Sources of footnote references, matched by `id` to the footnote label
   * (case-insensitive), e.g. `id: 'manual'` for `[^manual]`. A provided
   * source replaces the footnote definition, references without definition
   * are resolved as well.
   *
   * @since 6.2.0
   */
  @Prop() sources?: MarkdownSource[];

  /**
   * Label of a footnote source chip whose first source has no title, e.g.
   * for numeric footnotes like `[^1]`.
   *
   * @since 6.2.0
   */
  @Prop({ attribute: 'i18n-source' }) i18nSource = 'Source';

  private reconciler?: MarkdownStreamReconciler;
  private renderedMarkdown?: string;
  private renderedOptions?: MarkdownOptions;
  private renderedStreaming?: boolean;
  private renderedLabels?: string;
  private frame?: number;
  private resolved?: ReturnType<typeof resolveMarkdownOptions>;
  private parser?: ReturnType<typeof createMarkdownParser>;

  componentDidRender() {
    this.scheduleRender();
  }

  connectedCallback() {
    this.scheduleRender();
  }

  disconnectedCallback() {
    this.reconciler?.dispose();
    this.renderedMarkdown = undefined;
    this.renderedOptions = undefined;
    this.renderedStreaming = undefined;
    if (this.frame !== undefined) {
      cancelAnimationFrame(this.frame);
      this.frame = undefined;
    }
  }

  /**
   * Coalesces updates to at most one render per animation frame.
   */
  private scheduleRender() {
    if (!Build.isBrowser || this.frame !== undefined) {
      return;
    }
    if (!this.isDirty()) {
      return;
    }
    this.frame = requestAnimationFrame(() => {
      this.frame = undefined;
      this.renderMarkdown();
    });
  }

  private isDirty() {
    return (
      this.renderedMarkdown !== this.markdown ||
      this.renderedOptions !== this.options ||
      this.renderedStreaming !== this.streaming ||
      this.renderedLabels !== this.labelsKey()
    );
  }

  private labelsKey() {
    return JSON.stringify([
      this.i18nCopyTable,
      this.i18nDownloadTable,
      this.i18nSource,
      this.sources,
    ]);
  }

  private renderMarkdown() {
    if (!this.isDirty()) {
      return;
    }

    if (!this.parser || this.renderedOptions !== this.options) {
      this.resolved = resolveMarkdownOptions(this.options);
      this.parser = createMarkdownParser(this.resolved.plugins);
    }
    const renderer = new MarkdownRenderer(document, SCOPE_CLASS, {
      highlight: this.resolved?.highlight,
      components: this.resolved?.components,
      parse: this.parser,
      emitAction: (name, attributes) =>
        this.actionClick.emit({ name, attributes }),
      i18nCopyTable: this.i18nCopyTable,
      i18nDownloadTable: this.i18nDownloadTable,
      i18nSource: this.i18nSource,
      sources: this.sources,
    });
    if (!this.reconciler) {
      this.reconciler = new MarkdownStreamReconciler(
        this.hostElement,
        renderer
      );
    }
    const markdown = this.markdown;
    const options = this.options;
    const streaming = this.streaming;
    const labels = this.labelsKey();
    this.reconciler.setRenderer(renderer, this.resolved?.repair);
    this.reconciler.update(
      markdown ?? '',
      streaming,
      this.renderedOptions !== options || this.renderedLabels !== labels
    );
    this.renderedMarkdown = markdown;
    this.renderedOptions = options;
    this.renderedStreaming = streaming;
    this.renderedLabels = labels;
  }

  render() {
    return <Host aria-busy={this.streaming ? 'true' : undefined}></Host>;
  }
}
