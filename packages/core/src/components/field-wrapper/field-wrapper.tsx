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
  h,
  Host,
  Method,
  Mixin,
  Prop,
  State,
  Watch,
} from '@stencil/core';
import { FieldWrapperInterface } from '../utils/input';
import { DefaultMixins } from '../utils/internal/component';
import {
  ComponentIdMixin,
  ComponentIdMixinContract,
} from '../utils/internal/mixins/id.mixin';
import { MakeRef, makeRef } from '../utils/make-ref';
import {
  hasAnyText,
  HelperText,
  resolveTextFromValidationState,
} from './helper-text-util';

/**
 * Layout wrapper that adds label, helper text, and validation messages around a form field.
 *
 * @internal
 *
 * @slot - Field component.
 * @slot bottom-right - Content displayed on the bottom right of the field wrapper.
 */
@Component({
  tag: 'ix-field-wrapper',
  styleUrl: 'field-wrapper.scss',
  shadow: true,
})
export class FieldWrapper
  extends Mixin(...DefaultMixins, ComponentIdMixin)
  implements FieldWrapperInterface, ComponentIdMixinContract
{
  @Element() override hostElement!: HTMLIxFieldWrapperElement;

  /**
   * Show text below the field component
   */
  @Prop() helperText?: string;

  /**
   * Label for the field component
   */
  @Prop() label?: string;

  /**
   * Error text for the field component
   */
  @Prop() invalidText?: string;

  /**
   * Valid text for the field component
   */
  @Prop() validText?: string;

  /**
   * Info text for the field component
   */
  @Prop() infoText?: string;

  /**
   * Warning text for the field component
   */
  @Prop() warningText?: string;

  /**
   * Is the field component invalid
   */
  @Prop() isInvalid: boolean = false;

  /**
   * Is the field component valid
   */
  @Prop() isValid: boolean = false;

  /**
   * Is the field component info
   */
  @Prop() isInfo: boolean = false;

  /**
   * Is the field component warning
   */
  @Prop() isWarning: boolean = false;

  /**
   * Show helper, error, info, warning text as tooltip
   */
  @Prop() showTextAsTooltip: boolean = false;

  /**
   * Show label as required
   */
  @Prop() required: boolean = false;

  /**
   * The control element that the label is associated with
   */
  @Prop() controlRef?:
    | MakeRef<HTMLElement>
    | MakeRef<HTMLInputElement>
    | MakeRef<HTMLTextAreaElement>;

  /**
   * Set once the slotted control references the message containers via
   * `aria-errormessage` / `aria-describedby`.
   */
  @State() private ariaMessagesLinked = false;

  private readonly slotRef = makeRef<HTMLDivElement>();
  private hasExplicitAriaLabel = false;
  private errorMessageElement?: HTMLElement;
  private helperMessageElement?: HTMLElement;

  override componentDidLoad() {
    this.syncAriaLabel(true);
  }

  @Watch('label')
  syncAriaLabel(initialSync = false) {
    if (!this.controlRef || this.hasExplicitAriaLabel) {
      return;
    }

    this.controlRef.waitForCurrent().then((el) => {
      if (
        initialSync &&
        (el.hasAttribute('aria-label') || el.hasAttribute('aria-labelledby'))
      ) {
        this.hasExplicitAriaLabel = true;

        return;
      }

      if (this.label) {
        el.setAttribute('aria-label', this.label);
      } else {
        el.removeAttribute('aria-label');
      }
    });
  }

  override componentWillLoad(): Promise<void> | void {
    this.errorMessageElement = this.getOrCreateMessageContainer(
      'error-message-container',
      'errormessage'
    );
    this.helperMessageElement = this.getOrCreateMessageContainer(
      'helper-message-container',
      'helpermessage'
    );
  }

  /**
   * Keep direct references to the message containers instead of querying them
   * by ID, because consumer IDs are not valid CSS selectors in general.
   */
  private getOrCreateMessageContainer(
    className: string,
    idSuffix: string
  ): HTMLElement {
    const existing = this.hostElement.querySelector<HTMLElement>(
      `.${className}`
    );

    if (existing) {
      return existing;
    }

    const container = document.createElement('span');
    container.classList.add(className);
    container.id = `${this.getHostElementId()}-${idSuffix}`;
    container.hidden = true;
    this.hostElement.appendChild(container);

    return container;
  }

  /**
   * Assigning `textContent` replaces the text node, which would count as a
   * change inside a live region even if the text is identical.
   */
  private setMessageText(element: HTMLElement, text: string) {
    if (element.textContent !== text) {
      element.textContent = text;
    }
  }

  private syncErrorMessageElement() {
    const { errorMessageElement } = this;

    if (!errorMessageElement) {
      return;
    }

    this.setMessageText(
      errorMessageElement,
      this.isInvalid && this.invalidText ? this.invalidText : ''
    );

    // `aria-errormessage` must not reference a hidden element, and a live
    // region only announces changes if it is rendered before its text changes.
    errorMessageElement.hidden = !this.ariaMessagesLinked;
    if (this.ariaMessagesLinked) {
      errorMessageElement.setAttribute('aria-live', 'polite');
    } else {
      errorMessageElement.removeAttribute('aria-live');
    }
  }

  override componentWillRender() {
    const { helperMessageElement } = this;

    this.syncErrorMessageElement();

    if (helperMessageElement) {
      this.setMessageText(
        helperMessageElement,
        resolveTextFromValidationState({
          isInvalid: this.isInvalid,
          invalidText: this.invalidText,
          isWarning: this.isWarning,
          warningText: this.warningText,
          isInfo: this.isInfo,
          infoText: this.infoText,
          isValid: this.isValid,
          validText: this.validText,
          helperText: this.helperText,
        })
      );
    }
  }

  /** @internal */
  @Method()
  getAriaErrorMessageElement(): Promise<HTMLElement | null> {
    return Promise.resolve(this.errorMessageElement ?? null);
  }

  /** @internal */
  @Method()
  getAriaHelperMessageElement(): Promise<HTMLElement | null> {
    return Promise.resolve(this.helperMessageElement ?? null);
  }

  /**
   * Returns the message containers for the slotted control to reference.
   * From then on the error container is the only error text exposed to
   * assistive technology.
   *
   * @internal
   */
  @Method()
  linkAriaMessageElements(): Promise<{
    errorMessageElement: HTMLElement | null;
    helperMessageElement: HTMLElement | null;
  }> {
    this.ariaMessagesLinked = true;
    // The caller sets `aria-errormessage` as soon as this resolves. Render the
    // element now instead of waiting for the next render, so the reference never
    // points at a hidden element.
    this.syncErrorMessageElement();
    return Promise.resolve({
      errorMessageElement: this.errorMessageElement ?? null,
      helperMessageElement: this.helperMessageElement ?? null,
    });
  }

  override render() {
    const textOptions = {
      invalidText: this.invalidText,
      isInvalid: this.isInvalid,
      isValid: this.isValid,
      validText: this.validText,
      isWarning: this.isWarning,
      warningText: this.warningText,
      isInfo: this.isInfo,
      infoText: this.infoText,
      helperText: this.helperText,
    };

    let additionalAriaAttributes = {};
    if (this.isInvalid && this.invalidText && !this.ariaMessagesLinked) {
      additionalAriaAttributes = {
        role: 'alert',
        'aria-live': 'polite',
      };
    }
    return (
      <Host {...additionalAriaAttributes}>
        {this.label && (
          <div class="field-top">
            <ix-field-label
              required={this.required}
              controlRef={this.controlRef}
              isInvalid={this.isInvalid}
              ariaHidden={true}
            >
              {this.label}
            </ix-field-label>
          </div>
        )}
        <div
          class={{
            'slot-wrapper': true,
          }}
          ref={this.slotRef}
        >
          <slot></slot>
        </div>
        <div class={'field-bottom'}>
          {!this.showTextAsTooltip && (
            <HelperText
              {...textOptions}
              hideInvalidTextFromAccessibilityTree={this.ariaMessagesLinked}
            />
          )}
          <div class="bottom-right">
            <slot name="bottom-right"></slot>
          </div>
        </div>

        {this.showTextAsTooltip === true && hasAnyText(textOptions) && (
          <ix-tooltip
            for={this.slotRef.waitForCurrent()}
            showDelay={500}
            placement="bottom"
          >
            <HelperText {...textOptions} />
          </ix-tooltip>
        )}
      </Host>
    );
  }
}
