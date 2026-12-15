/*
 * SPDX-FileCopyrightText: 2024 Siemens AG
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
  Mixin,
  Host,
  Method,
  Prop,
  State,
} from '@stencil/core';
import { UploadFileState } from './upload-file-state';
import { iconError, iconSuccess } from '@siemens/ix-icons/icons';
import {
  AriaRoutingMixin,
  fieldAriaPolicy,
} from '../utils/internal/mixins/accessibility/aria-routing.mixin';

/**
 * Control for selecting and uploading files.
 *
 * @documentation https://ix.siemens.io/docs/components/upload/guide.md
 * @figma-main-component-id 1028:14676
 */
@Component({
  tag: 'ix-upload',
  styleUrl: 'upload.scss',
  shadow: true,
})
export class Upload extends Mixin(AriaRoutingMixin) {
  /**
   * The accept attribute specifies the types of files that the server accepts (that can be submitted through a file upload).
   * See {@link https://www.w3schools.com/tags/att_input_accept.asp}
   */
  @Prop() accept?: string;

  /**
   * If multiple is true the user can drop or select multiple files
   */
  @Prop() multiple = false;

  /**
   * If directoryUpload is true the user can drop or select a folder containing one or more files
   *
   * @since 5.1.0
   */
  @Prop() directoryUpload = false;

  /**
   * Whether the text should wrap to more than one line
   */
  @Prop() multiline = false;

  /**
   * Disable all input events
   */
  @Prop() disabled = false;

  /**
   * After a file is uploaded you can set the upload component to a defined state
   */
  @Prop() state: UploadFileState = UploadFileState.SELECT_FILE;

  /**
   * Will be used by state = UploadFileState.SELECT_FILE
   */
  @Prop() selectFileText?: string;

  /**
   * Will be used by state = UploadFileState.LOADING
   */
  @Prop() loadingText?: string;

  /**
   * Will be used by state = UploadFileState.UPLOAD_FAILED
   */
  @Prop() uploadFailedText = 'Upload failed. Please try again.';

  /**
   * Will be used by state = UploadFileState.UPLOAD_SUCCESSED
   */
  @Prop() uploadSuccessText = 'Upload successful';

  /**
   * Label for upload file or folder button
   */
  @Prop({ attribute: 'i18n-upload-file' }) i18nUploadFile?: string;

  /**
   * Text for disabled state
   */
  @Prop({ attribute: 'i18n-upload-disabled' }) i18nUploadDisabled =
    'File upload currently not possible.';

  /**
   * You get an array of Files after drop-action or browse action is finished
   */
  @Event() filesChanged!: EventEmitter<Array<File>>;

  @Element() override hostElement!: HTMLIxUploadElement;

  get inputElement(): HTMLInputElement {
    return this.hostElement.shadowRoot!.querySelector('#upload-browser')!;
  }

  @State() isFileOver = false;

  private filesToUpload?: Array<File>;

  override readonly ariaPolicy = {
    ...fieldAriaPolicy,
    target: 'delegate',
  } as const;

  private fileDropped(evt: DragEvent) {
    evt.preventDefault();

    if (this.disabled) {
      return;
    }

    if (!evt.dataTransfer) {
      return;
    }

    const file: File | FileList = evt.dataTransfer.files;
    this.isFileOver = false;

    this.filesToUpload = this.convertToFileArray(file);
    this.filesChanged.emit(this.filesToUpload);
  }

  private fileOver(event: DragEvent) {
    if (!event.dataTransfer) {
      return;
    }

    if (this.state !== UploadFileState.LOADING) {
      event.preventDefault();
      const allowsMoveOnly = ['move', 'linkMove'].includes(
        event.dataTransfer.effectAllowed
      );
      event.dataTransfer.dropEffect = allowsMoveOnly ? 'move' : 'copy';
    }

    const { types, items } = event.dataTransfer;
    const fileCount = Array.from(items).filter(
      (item) => item.kind === 'file'
    ).length;

    if (!types.includes('Files') || (!this.multiple && fileCount > 1)) {
      event.preventDefault();
      event.stopPropagation();
      event.dataTransfer.effectAllowed = 'none';
      event.dataTransfer.dropEffect = 'none';
    } else {
      this.isFileOver = true;
    }
  }

  private fileLeave() {
    this.isFileOver = false;
  }

  private fileChangeEvent(event: Event) {
    if (this.disabled) {
      return;
    }

    if (!event.target) {
      return;
    }

    this.filesToUpload = this.convertToFileArray(
      (event.target as HTMLInputElement).files
    );

    this.filesChanged.emit(this.filesToUpload);

    // Workaround for bug in native input element, that prevents the user from uploading
    // a file with the same name as the most recent one, but with changed content.
    this.inputElement.type = '';
    this.inputElement.type = 'file';
  }

  private convertToFileArray(filesFromEvent: FileList | File | null): File[] {
    let files = [];

    if (!filesFromEvent) {
      return [];
    }

    if (filesFromEvent instanceof FileList) {
      files = Array.from(filesFromEvent);
    } else {
      files = [filesFromEvent];
    }
    return files;
  }

  private renderUploadState() {
    if (this.disabled) {
      return (
        <span class="state">
          <span class="upload-text">{this.i18nUploadDisabled}</span>
        </span>
      );
    }

    switch (this.state) {
      case UploadFileState.SELECT_FILE:
        return (
          <span class="state">
            <span class="upload-text">
              {this.selectFileText ??
                (this.directoryUpload
                  ? '+ Drag folder here or…'
                  : '+ Drag files here or…')}
            </span>
          </span>
        );
      case UploadFileState.LOADING:
        return (
          <span class="state">
            <ix-spinner variant="primary"></ix-spinner>
            <span class="upload-text">
              {this.loadingText ??
                (this.directoryUpload ? 'Checking folder…' : 'Checking files…')}
            </span>
          </span>
        );
      case UploadFileState.UPLOAD_FAILED:
        return (
          <span class="state">
            <ix-icon name={iconError} class="icon-error"></ix-icon>
            <span class="upload-text">{this.uploadFailedText}</span>
          </span>
        );
      case UploadFileState.UPLOAD_SUCCESSED:
        return (
          <span class="state">
            <ix-icon name={iconSuccess} class="icon-success"></ix-icon>
            <span class="upload-text">{this.uploadSuccessText}</span>
          </span>
        );
      default:
        return '';
    }
  }

  /**
   * Set files
   * @param obj
   */
  @Method()
  async setFilesToUpload(obj: any) {
    this.filesToUpload = obj;
  }

  override render() {
    const disabled = this.disabled || this.state === UploadFileState.LOADING;
    const directoryAttributes = this.directoryUpload
      ? ({ webkitdirectory: true, directory: true, multiple: true } as Record<
          string,
          boolean
        >)
      : {};
    const defaultAriaLabel = this.directoryUpload
      ? 'Upload folder'
      : 'Upload files';
    const ariaLabel = this.routedAria['aria-label'] ?? defaultAriaLabel;
    return (
      <Host aria-disabled={disabled}>
        <div
          class={{
            'file-upload-area': true,
            'file-over':
              this.state !== UploadFileState.LOADING && this.isFileOver,
            checking: this.state === UploadFileState.LOADING,
            disabled: this.disabled,
            multiline: this.multiline,
          }}
          onDrop={(e) => {
            if (this.state !== UploadFileState.LOADING) {
              this.fileDropped(e);
            }
          }}
          onDragOver={(e) => this.fileOver(e)}
          onDragLeave={() => this.fileLeave()}
        >
          {this.renderUploadState()}
          <div>
            <input
              aria-label={ariaLabel}
              aria-disabled={disabled}
              multiple={this.multiple}
              type="file"
              class="upload-browser"
              id="upload-browser"
              {...directoryAttributes}
              tabindex="-1"
              onChange={(e) => {
                this.fileChangeEvent(e);
              }}
              accept={this.accept}
              disabled={disabled}
            />
            <ix-button
              ref={this.ariaTarget}
              {...this.controlAria}
              variant="secondary"
              aria-disabled={disabled}
              onClick={() => this.inputElement.click()}
              disabled={disabled}
            >
              {this.i18nUploadFile ??
                (this.directoryUpload ? 'Upload folder…' : 'Upload file…')}
            </ix-button>
          </div>
        </div>
      </Host>
    );
  }
}
