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
  Mixin,
  Prop,
  Watch,
  State,
} from '@stencil/core';
import {
  AriaRoutingMixin,
  controlPolicy,
} from '../utils/internal/mixins/accessibility/aria-routing.mixin';
import {
  ClassMutationObserver,
  createClassMutationObserver,
  HTMLIxFormComponentElement,
  isIxInputFieldComponent,
} from '../utils/input';
import { IxComponentInterface } from '../utils/internal';
import { MakeRef, makeRef } from '../utils/make-ref';
import { closestPassShadow } from '../utils/shadow-dom';

/**
 * Label for a form field.
 *
 * @documentation https://ix.siemens.io/docs/components/forms-field/guide.md
 * @documentation https://ix.siemens.io/docs/components/forms-layout/guide.md
 * @documentation https://ix.siemens.io/docs/components/forms-validation/guide.md
 * @figma-main-component-id 1682:60975
 *
 * @slot - Label content.
 */
@Component({
  tag: 'ix-field-label',
  styleUrl: 'field-label.scss',
  shadow: true,
})
export class FormFieldLabel
  extends Mixin(AriaRoutingMixin)
  implements IxComponentInterface
{
  @Element() override hostElement!: HTMLIxFieldLabelElement;

  /**
   * A value is required or must be checked for the form to be submittable
   */
  @Prop({ reflect: true, mutable: true }) required?: boolean;

  /**
   * The id of the form element that the label is associated with
   */
  @Prop({ reflect: true }) htmlFor?: string;

  /** @internal */
  @Prop() controlRef?:
    | MakeRef<HTMLElement>
    | MakeRef<HTMLInputElement>
    | MakeRef<HTMLTextAreaElement>;

  /** @internal */
  @Prop({ mutable: true }) isInvalid: boolean = false;

  @State() textOverflow: 'wrap' | 'no-wrap' = 'wrap';

  private explicitIsInvalid: boolean | undefined = undefined;

  @Watch('isInvalid')
  isInvalidChanged(newValue: boolean) {
    this.explicitIsInvalid = newValue;
  }

  private htmlForObserver?: MutationObserver;
  private htmlForClassObserver?: ClassMutationObserver;
  private controlRefClassObserver?: ClassMutationObserver;
  override readonly ariaPolicy = controlPolicy();
  private readonly labelRef = makeRef<HTMLLabelElement>(this.ariaTarget);

  override connectedCallback() {
    super.connectedCallback();
    this.registerHtmlForObserver();
    this.registerControlRefObserver();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this.htmlForObserver) {
      this.htmlForObserver.disconnect();
    }
    if (this.htmlForClassObserver) {
      this.htmlForClassObserver.destroy();
    }
    if (this.controlRefClassObserver) {
      this.controlRefClassObserver.destroy();
    }
  }

  override componentWillRender() {
    this.checkForInternalState();

    if (closestPassShadow(this.hostElement, 'ix-range-field')) {
      this.textOverflow = 'no-wrap';
    }
  }

  @Watch('htmlFor')
  private registerHtmlForObserver() {
    if (typeof MutationObserver === 'undefined') {
      return;
    }

    if (this.htmlForObserver) {
      this.htmlForObserver.disconnect();
    }

    if (this.htmlFor) {
      this.htmlForObserver ??= new MutationObserver(() =>
        this.checkForInternalState()
      );
      this.htmlForObserver.observe(window.document, {
        childList: true,
        subtree: true,
      });
    }
  }

  @Watch('controlRef')
  private async registerControlRefObserver() {
    if (typeof MutationObserver === 'undefined') {
      return;
    }

    if (this.controlRefClassObserver) {
      this.controlRefClassObserver.destroy();
    }

    if (this.controlRef && !this.htmlFor) {
      const input = await this.controlRef.waitForCurrent();

      this.controlRefClassObserver = createClassMutationObserver(input, () =>
        this.checkForInvalidState(input)
      );
    }
  }

  private registerHtmlForClassObserver(
    forElement: HTMLIxFormComponentElement<unknown>
  ) {
    if (this.htmlForClassObserver) {
      this.htmlForClassObserver.destroy();
    }

    this.htmlForClassObserver = createClassMutationObserver(forElement, () =>
      this.checkForInvalidState(forElement)
    );
  }

  private checkForInvalidState(elementToCheck: HTMLElement) {
    const hasInvalidClass =
      elementToCheck.classList.contains('is-invalid') ||
      elementToCheck.classList.contains('ix-invalid');

    this.isInvalid = this.explicitIsInvalid ?? hasInvalidClass;
  }

  private async checkForInternalState() {
    if (typeof MutationObserver === 'undefined') return;
    if (this.htmlFor) {
      const forElement = document.getElementById(
        this.htmlFor
      ) as HTMLIxFormComponentElement<unknown>;
      if (forElement) {
        if (typeof forElement.required === 'boolean') {
          this.required = forElement.required;
        }

        this.registerHtmlForClassObserver(forElement);
        this.checkForInvalidState(forElement);
        return;
      }
    }

    if (this.controlRef) {
      const input = await this.controlRef.waitForCurrent();
      this.required = (
        input as HTMLInputElement | HTMLTextAreaElement
      ).required;
    }
  }

  private async focusOnClick() {
    if (this.htmlFor) {
      const target = document.getElementById(this.htmlFor);
      if (target) {
        let input: HTMLElement | null = null;
        if (isIxInputFieldComponent(target)) {
          input = await target.getNativeInputElement();
        } else {
          input = target;
        }
        if (typeof input.focus === 'function') {
          input.focus();
        }
      }
    }

    if (this.controlRef) {
      (await this.controlRef.waitForCurrent()).focus();
    }
  }

  override render() {
    return (
      <Host
        onClick={() => this.focusOnClick()}
        class={{
          'text-overflow-wrap': this.textOverflow === 'wrap',
          'text-overflow-no-wrap': this.textOverflow === 'no-wrap',
        }}
      >
        <label htmlFor={this.htmlFor} {...this.controlAria} ref={this.labelRef}>
          <ix-typography
            textColor={this.isInvalid ? 'danger' : 'secondary'}
            format="body"
          >
            <slot></slot>
            {this.required && <span>*</span>}
          </ix-typography>
        </label>
      </Host>
    );
  }
}
