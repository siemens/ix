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
import { A11yAttributes, a11yBoolean, a11yHostAttributes } from '../utils/a11y';
import Animation from '../utils/animation';
import { focusElementInContext } from '../utils/focus/focus-utilities';
import { IX_MODAL_AUTOFOCUS_SELECTOR } from '../utils/modal/modal';
import { waitForElement } from '../utils/waitForElement';
import { IxModalSize } from './modal.types';

type DomElement = InstanceType<typeof globalThis.Element>;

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
  private accessibleNameObserver?: MutationObserver;
  private referencedLabelObserver?: MutationObserver;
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

  private getLabelElement(id: string) {
    const root = this.hostElement.getRootNode();
    const hostRoot =
      root instanceof Document || root instanceof ShadowRoot ? root : document;

    return (
      hostRoot.getElementById(id) ??
      (hostRoot === document ? null : document.getElementById(id))
    );
  }

  private getAccessibleText(
    element: DomElement,
    visited = new Set<DomElement>(),
    isReferencedElement = false,
    isResolvingReference = false
  ): string {
    if (visited.has(element)) {
      return '';
    }
    visited.add(element);

    if (
      !isReferencedElement &&
      element.getAttribute('aria-hidden') === 'true'
    ) {
      return '';
    }

    const labelledBy = isResolvingReference
      ? null
      : element.getAttribute('aria-labelledby');
    if (labelledBy) {
      const label = labelledBy
        .split(/\s+/)
        .filter(Boolean)
        .map((id) => this.getLabelElement(id))
        .filter((labelElement): labelElement is HTMLElement => !!labelElement)
        .map((labelElement) =>
          this.getAccessibleText(labelElement, new Set(visited), true, true)
        )
        .filter(Boolean)
        .join(' ');

      if (label) {
        return label;
      }
    }

    const ariaLabel = element.getAttribute('aria-label');
    if (ariaLabel) {
      return ariaLabel.trim();
    }

    if (element.tagName === 'IMG' || element.tagName === 'AREA') {
      return element.getAttribute('alt')?.trim() ?? '';
    }

    if (
      element.tagName === 'INPUT' &&
      (element as HTMLInputElement).type === 'image'
    ) {
      return element.getAttribute('alt')?.trim() ?? '';
    }

    if (element.tagName === 'BR') {
      return ' ';
    }

    return Array.from(element.childNodes)
      .map((child) =>
        child.nodeType === Node.TEXT_NODE
          ? (child.textContent ?? '')
          : child instanceof globalThis.Element
            ? this.getAccessibleText(
                child,
                new Set(visited),
                false,
                isResolvingReference
              )
            : ''
      )
      .join('')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private observeReferencedLabels() {
    if (!this.referencedLabelObserver) {
      return;
    }

    this.referencedLabelObserver.disconnect();

    const labelledBy =
      this.hostElement.getAttribute('aria-labelledby') ??
      this.ariaAttributes['aria-labelledby'];
    const labels = new Set<DomElement>();

    const addReferencedLabels = (references: string | null | undefined) => {
      references
        ?.split(/\s+/)
        .filter(Boolean)
        .forEach((id) => {
          const label = this.getLabelElement(id);
          if (label) {
            labels.add(label);
            if (label.parentElement) {
              labels.add(label.parentElement);
            }
          }
        });
    };

    addReferencedLabels(labelledBy);

    const header = this.hostElement.querySelector('ix-modal-header');
    if (header) {
      labels.add(header);
      addReferencedLabels(header.getAttribute('aria-labelledby'));
    }

    for (const label of labels) {
      this.referencedLabelObserver.observe(label, {
        attributes: true,
        attributeFilter: [
          'alt',
          'aria-hidden',
          'aria-label',
          'aria-labelledby',
        ],
        childList: true,
        characterData: true,
        subtree: true,
      });
    }
  }

  private syncDialogAccessibleName() {
    const dialog = this.getDialogElement();
    const labelledBy =
      this.hostElement.getAttribute('aria-labelledby') ??
      this.ariaAttributes['aria-labelledby'];
    const label =
      this.hostElement.getAttribute('aria-label') ??
      this.ariaAttributes['aria-label'];

    if (labelledBy) {
      const labelText = labelledBy
        .split(/\s+/)
        .filter(Boolean)
        .map((id) => this.getLabelElement(id))
        .filter((element): element is HTMLElement => !!element)
        .map((element) =>
          this.getAccessibleText(element, new Set<DomElement>(), true, true)
        )
        .filter(Boolean)
        .join(' ');

      if (labelText) {
        dialog.setAttribute('aria-label', labelText);
        dialog.removeAttribute('aria-labelledby');
        return;
      }
    }

    if (label) {
      dialog.setAttribute('aria-label', label);
      dialog.removeAttribute('aria-labelledby');
      return;
    }

    const header = this.hostElement.querySelector('ix-modal-header');
    const headerText = header ? this.getAccessibleText(header) : '';

    if (headerText) {
      dialog.setAttribute('aria-label', headerText);
      dialog.removeAttribute('aria-labelledby');
      return;
    }

    dialog.removeAttribute('aria-label');
    dialog.removeAttribute('aria-labelledby');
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

  private closeDialog<T = unknown>(
    type: 'dismiss' | 'close',
    reason: T,
    emitter: EventEmitter
  ) {
    this.slideOutModal(() => {
      this.modalVisible = false;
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
      this.syncDialogAccessibleName();
      this.modalVisible = true;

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
    this.ariaAttributes = a11yHostAttributes(this.hostElement);
  }

  componentDidLoad() {
    this.accessibleNameObserver = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (
          mutation.type === 'attributes' &&
          mutation.target === this.hostElement
        ) {
          if (mutation.attributeName === 'aria-label') {
            this.ariaAttributes['aria-label'] =
              this.hostElement.getAttribute('aria-label') ?? undefined;
          } else if (mutation.attributeName === 'aria-labelledby') {
            this.ariaAttributes['aria-labelledby'] =
              this.hostElement.getAttribute('aria-labelledby') ?? undefined;
          }
        }
      }

      this.observeReferencedLabels();
      this.syncDialogAccessibleName();
    });
    this.accessibleNameObserver.observe(this.hostElement, {
      attributes: true,
      attributeFilter: ['aria-label', 'aria-labelledby'],
      childList: true,
      characterData: true,
      subtree: true,
    });

    this.referencedLabelObserver = new MutationObserver(() => {
      this.syncDialogAccessibleName();
      this.observeReferencedLabels();
    });
    this.observeReferencedLabels();
  }

  disconnectedCallback() {
    this.accessibleNameObserver?.disconnect();
    this.referencedLabelObserver?.disconnect();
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
