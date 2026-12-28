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
  Host,
  Method,
  Prop,
  State,
} from '@stencil/core';
import { animate, Easing } from '../utils/animate';
import {
  A11yAttributes,
  a11yBoolean,
  a11yHostAttributes,
  getAccessibleText,
} from '../utils/a11y';
import Animation from '../utils/animation';
import { focusElementInContext } from '../utils/focus/focus-utilities';
import { IX_MODAL_AUTOFOCUS_SELECTOR } from '../utils/modal/modal';
import { waitForElement } from '../utils/waitForElement';
import { IxModalSize } from './modal.types';

/**
 * Dialog overlay that presents content or requires user interaction on top of the page.
 *
 * @documentation https://ix.siemens.io/docs/components/modal/guide.md
 * @figma-main-component-id 160960:19146
 *
 * @slot - Modal content.
 */
@Component({
  tag: 'ix-modal',
  styleUrl: 'modal.scss',
  shadow: true,
})
export class Modal {
  private ariaAttributes: A11yAttributes = {};
  private isMouseDownInsideDialog = false;
  @Element() hostElement!: HTMLIxModalElement;

  /**
   * Modal size
   */
  @Prop() size: IxModalSize = '360';

  /**
   * Should the modal animation be disabled
   */
  @Prop() disableAnimation = false;

  /**
   * Hide the backdrop behind the modal dialog
   */
  @Prop() hideBackdrop = false;

  /**
   * Dismiss modal on backdrop click (outside the dialog panel).
   * Ignored when **isNonBlocking** is `true`.
   */
  @Prop() closeOnBackdropClick = false;

  /**
   * Is called before the modal is dismissed.
   *
   * - Return `true` to proceed in dismissing the modal
   * - Return `false` to abort in dismissing the modal
   */
  @Prop() beforeDismiss?: (reason?: unknown) => boolean | Promise<boolean>;

  /**
   * Centered modal
   */
  @Prop() centered = false;

  /**
   * Non-modal dialog: page stays interactive, no lightbox or focus trap; `aria-modal` is `false`.
   * Set before calling `showModal()`; changing while open is unsupported.
   */
  @Prop({ reflect: true }) isNonBlocking = false;

  /**
   * Dialog close
   */
  @Event() dialogClose!: EventEmitter;

  /**
   * Dialog cancel
   */
  @Event() dialogDismiss!: EventEmitter;

  @State() modalVisible = false;
  @State() accessibleName?: string;

  private nameObserver?: MutationObserver;
  private observedSources: Element[] = [];

  get dialog() {
    return this.hostElement.shadowRoot!.querySelector('dialog');
  }

  private getDialogElement() {
    const dialog = this.dialog;

    if (!dialog) {
      throw new Error('Modal dialog element not found');
    }

    return dialog;
  }

  private slideInModal() {
    const dialog = this.getDialogElement();
    dialog.classList.remove('modal-open-settled');
    const duration = this.disableAnimation ? 0 : Animation.mediumTime;
    const [fromY, toY] = this.centered ? ['-90%', '-50%'] : ['0px', '40px'];

    const markEntranceSettled = () =>
      dialog.classList.add('modal-open-settled');

    animate(
      dialog,
      [
        { opacity: 0, transform: `translateX(-50%) translateY(${fromY})` },
        { opacity: 1, transform: `translateX(-50%) translateY(${toY})` },
      ],
      {
        duration,
        easing: Easing.easeOutQuad,
        onComplete: markEntranceSettled,
      }
    );

    if (duration === 0) {
      markEntranceSettled();
    }
  }

  private slideOutModal(completeCallback: Function) {
    const dialog = this.getDialogElement();
    dialog.classList.remove('modal-open-settled');
    const duration = this.disableAnimation ? 0 : Animation.mediumTime;
    const [fromY, toY] = this.centered ? ['-50%', '-90%'] : ['40px', '0px'];

    animate(
      dialog,
      [
        { opacity: 1, transform: `translateX(-50%) translateY(${fromY})` },
        { opacity: 0, transform: `translateX(-50%) translateY(${toY})` },
      ],
      {
        duration,
        easing: Easing.easeOutQuad,
        onComplete: () => {
          if (completeCallback) {
            completeCallback();
          }
        },
      }
    );
  }

  private getReferencedElements() {
    const ids = (this.hostElement.getAttribute('aria-labelledby') ?? '')
      .split(/\s+/)
      .filter(Boolean);
    const root = this.hostElement.getRootNode() as Document | ShadowRoot;

    return ids
      .map((id) => root.getElementById?.(id) ?? null)
      .filter((element): element is HTMLElement => element !== null);
  }

  /**
   * The dialog lives in the shadow root, so IDREFs of the host cannot be
   * resolved there. Resolve the name in the host scope instead.
   */
  private updateAccessibleName() {
    const header = this.hostElement.querySelector('ix-modal-header');

    this.accessibleName =
      getAccessibleText(this.getReferencedElements()) ||
      this.hostElement.getAttribute('aria-label')?.trim() ||
      getAccessibleText(header ? [header] : []) ||
      undefined;
  }

  private observeAccessibleName() {
    this.nameObserver?.disconnect();
    const isHeader = (node: Node) =>
      node.nodeType === Node.ELEMENT_NODE &&
      ((node as Element).localName === 'ix-modal-header' ||
        !!(node as Element).querySelector('ix-modal-header'));

    const observer = new MutationObserver((records) => {
      // Ignore unrelated content changes (e.g. a grid inside the modal)
      const relevant = records.some(
        (record) =>
          record.target === this.hostElement ||
          this.observedSources.some((source) =>
            source.contains(record.target)
          ) ||
          [
            ...Array.from(record.addedNodes),
            ...Array.from(record.removedNodes),
          ].some(isHeader)
      );
      if (!relevant) {
        return;
      }

      this.updateAccessibleName();

      // The header or the referenced labels may have changed
      const current = this.getNameSources();
      const changed =
        current.length !== this.observedSources.length ||
        current.some((element, i) => element !== this.observedSources[i]);
      if (changed) {
        this.observeAccessibleName();
      }
    });
    this.nameObserver = observer;

    // Naming attributes stay on the host so their removal is observable.
    // The subtree catches a header inserted later, also inside a wrapper.
    observer.observe(this.hostElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['aria-label', 'aria-labelledby'],
    });

    this.observedSources = this.getNameSources();
    this.observedSources.forEach((element) =>
      observer.observe(element, {
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: [
          'aria-label',
          'alt',
          'hidden',
          'aria-hidden',
          'class',
          'style',
        ],
        subtree: true,
      })
    );
  }

  private getNameSources() {
    const header = this.hostElement.querySelector('ix-modal-header');
    return [...this.getReferencedElements(), ...(header ? [header] : [])];
  }

  private stopObservingAccessibleName() {
    this.nameObserver?.disconnect();
    this.nameObserver = undefined;
  }

  private closeDialog<T = unknown>(
    type: 'dismiss' | 'close',
    reason: T,
    emitter: EventEmitter
  ) {
    this.slideOutModal(() => {
      this.modalVisible = false;
      this.stopObservingAccessibleName();
      this.getDialogElement().close(JSON.stringify({ type, reason }, null, 2));
      emitter.emit(reason);
    });
  }

  private isInsideDialog(event: MouseEvent) {
    if (!this.dialog) {
      return false;
    }

    const path = event.composedPath();

    if (!path.includes(this.dialog)) {
      return false;
    }

    if (event.target !== this.dialog) {
      return true;
    }

    const rect = this.dialog.getBoundingClientRect();
    const { clientX, clientY } = event;

    return (
      clientX >= rect.left &&
      clientX <= rect.right &&
      clientY >= rect.top &&
      clientY <= rect.bottom
    );
  }

  private onMouseDown(event: MouseEvent) {
    this.isMouseDownInsideDialog = this.isInsideDialog(event);
  }

  private onMouseUp(event: MouseEvent) {
    const isMouseUpInsideDialog = this.isInsideDialog(event);

    if (
      this.closeOnBackdropClick &&
      !this.isNonBlocking &&
      !this.isMouseDownInsideDialog &&
      !isMouseUpInsideDialog
    ) {
      void this.dismissModal();
    }
  }

  private async scheduleInitialAutofocus() {
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const direct = this.hostElement.querySelector<HTMLElement>(
            IX_MODAL_AUTOFOCUS_SELECTOR
          );
          if (direct) {
            focusElementInContext(direct, direct, { focusVisible: true });
          }
          resolve();
        });
      });
    });
  }

  /**
   * Show the dialog
   */
  @Method()
  async showModal() {
    try {
      const dialog = await waitForElement<HTMLDialogElement>(
        'dialog',
        this.hostElement.shadowRoot
      );
      this.modalVisible = true;
      this.updateAccessibleName();
      this.observeAccessibleName();

      // Render is async; set the name now so it is current when focus moves
      if (this.accessibleName) {
        dialog.setAttribute('aria-label', this.accessibleName);
      } else {
        dialog.removeAttribute('aria-label');
      }

      if (this.isNonBlocking) {
        dialog.show();
      } else {
        dialog.showModal();
      }

      this.slideInModal();

      await this.scheduleInitialAutofocus();
    } catch (error) {
      console.error('Failed to show modal dialog', error);
    }
  }

  /**
   * Dismiss the dialog
   */
  @Method()
  async dismissModal<T = unknown>(reason?: T) {
    if (!this.modalVisible) {
      return;
    }

    let allowDismiss = true;

    if (this.beforeDismiss !== undefined) {
      allowDismiss = await this.beforeDismiss(reason);
    }
    if (!allowDismiss) {
      return;
    }

    this.closeDialog('dismiss', reason, this.dialogDismiss);
  }

  /**
   * Close the dialog
   */
  @Method()
  async closeModal<T = unknown>(reason: T) {
    if (!this.modalVisible) {
      return;
    }

    this.closeDialog('close', reason, this.dialogClose);
  }

  componentWillLoad() {
    this.ariaAttributes = a11yHostAttributes(this.hostElement, [
      'aria-label',
      'aria-labelledby',
    ]);
  }

  connectedCallback() {
    if (this.modalVisible) {
      this.updateAccessibleName();
      this.observeAccessibleName();
    }
  }

  disconnectedCallback() {
    this.stopObservingAccessibleName();
  }

  render() {
    return (
      <Host
        class={{
          visible: this.modalVisible,
          'no-backdrop': this.hideBackdrop,
          'align-center': this.centered,
          'non-blocking': this.isNonBlocking,
        }}
      >
        <div class="dialog-backdrop">
          <dialog
            aria-modal={a11yBoolean(!this.isNonBlocking)}
            aria-describedby={this.ariaAttributes['aria-describedby']}
            aria-label={this.accessibleName}
            class={{
              modal: true,
              [`modal-size-${this.size}`]: true,
            }}
            onClose={() => this.dismissModal()}
            onMouseDown={(event) => this.onMouseDown(event)}
            onMouseUp={(event) => this.onMouseUp(event)}
            onKeyDown={(e: KeyboardEvent) => {
              // Non-blocking uses dialog.show(); Escape is not guaranteed to fire cancel like showModal().
              if (this.isNonBlocking && e.key === 'Escape') {
                e.preventDefault();
                void this.dismissModal();
              }
            }}
            onCancel={(e) => {
              e.preventDefault();
              void this.dismissModal();
            }}
          >
            <slot></slot>
          </dialog>
        </div>
      </Host>
    );
  }
}
