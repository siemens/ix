/*
 * SPDX-FileCopyrightText: 2024 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {
  AttachInternals,
  Component,
  Element,
  Event,
  EventEmitter,
  Host,
  Method,
  Mixin,
  Prop,
  State,
  Watch,
  h,
} from '@stencil/core';
import {
  HookValidationLifecycle,
  IxInputFieldComponent,
  ValidationResults,
  revalidate,
} from '../utils/input';
import { A11yAttributeName } from '../utils/a11y';
import { DefaultMixins } from '../utils/internal/component';
import {
  InheritAriaAttributesMixin,
  InheritAriaAttributesMixinContract,
} from '../utils/internal/mixins/accessibility/inherit-aria-attributes.mixin';
import { makeRef } from '../utils/make-ref';
import { TextareaElement } from './input.fc';
import {
  getAriaAttributesForInput,
  HOST_ONLY_ARIA_ATTRIBUTES,
  resetInputValidation,
  mapValidationResult,
  onInputFocus,
  onInputBlurWithChange,
  revalidateAfterPropChange,
  checkInternalValidity,
  syncNativeControlValue,
} from './input.util';
import { normalizeCssDimension } from '../utils/unit-conversion.util';
import type { TextareaResizeBehavior } from './textarea.types';

let sequentialInstanceId = 0;

/**
 * Multi-line text input for entering and validating longer text.
 *
 * @form-ready
 * @documentation https://ix.siemens.io/docs/components/textarea/guide.md
 */
@Component({
  tag: 'ix-textarea',
  styleUrl: 'textarea.scss',
  shadow: {
    delegatesFocus: true,
  },
  formAssociated: true,
})
export class Textarea
  extends Mixin(...DefaultMixins, InheritAriaAttributesMixin)
  implements IxInputFieldComponent<string>, InheritAriaAttributesMixinContract
{
  @Element() override hostElement!: HTMLIxTextareaElement;
  @AttachInternals() formInternals!: ElementInternals;

  /**
   * The name of the textarea field.
   */
  @Prop({ reflect: true }) name?: string;

  /**
   * The placeholder text for the textarea field.
   */
  @Prop({ reflect: true }) placeholder?: string;

  /**
   * The value of the textarea field.
   */
  @Prop({ reflect: true, mutable: true }) value: string = '';

  /**
   * Determines if the textarea field is required.
   */
  @Prop({ reflect: true }) required: boolean = false;

  private revalidateAfterRender = false;

  @Watch('value')
  onValueChange(value: string) {
    syncNativeControlValue(this.textAreaRef.current, value);
    this.syncFormInternals(value);
  }

  @Watch('required')
  onRequiredChange() {
    // Native validity reflects `required` only after rendering
    this.revalidateAfterRender = true;
  }

  /**
   * Determines if the textarea field is disabled.
   */
  @Prop() disabled: boolean = false;

  /**
   * Determines if the textarea field is readonly.
   */
  @Prop() readonly: boolean = false;

  /**
   * The helper text for the textarea field.
   */
  @Prop() helperText?: string;

  /**
   * The info text for the textarea field.
   */
  @Prop() infoText?: string;

  /**
   * Determines if the text should be displayed as a tooltip.
   */
  @Prop() showTextAsTooltip?: boolean;

  /**
   * The valid text for the textarea field.
   */
  @Prop() validText?: string;

  /**
   * The warning text for the textarea field.
   */
  @Prop() warningText?: string;

  /**
   * The label for the textarea field.
   */
  @Prop({ reflect: true }) label?: string;

  /**
   * The error text for the textarea field.
   */
  @Prop() invalidText?: string;

  /**
   * The height of the textarea field (e.g. "52px").
   * Will take precedence over `textareaRows` prop if both are set.
   */
  @Prop() textareaHeight?: string;

  /**
   * The width of the textarea field (e.g. "200px").
   * Will take precedence over `textareaCols` prop if both are set.
   */
  @Prop() textareaWidth?: string;

  /**
   * The height of the textarea specified by number of rows.
   * Will be overridden by `textareaHeight` prop if both are set.
   */
  @Prop() textareaRows?: number;

  /**
   * The width of the textarea specified by number of characters.
   * Will be overridden by `textareaWidth` prop if both are set.
   */
  @Prop() textareaCols?: number;

  /**
   * Determines the resize behavior of the textarea field.
   * Resizing can be enabled in one direction, both directions or completely disabled.
   */
  @Prop() resizeBehavior: TextareaResizeBehavior = 'both';

  /**
   * The maximum length of the textarea field.
   */
  @Prop() maxLength?: number;

  /**
   * The minimum length of the textarea field.
   */
  @Prop() minLength?: number;

  /**
   * Event emitted when the value of the textarea field changes.
   */
  @Event() valueChange!: EventEmitter<string>;

  /**
   * Event emitted when the validity state of the textarea field changes.
   */
  @Event() validityStateChange!: EventEmitter<ValidityState>;

  /**
   * Event emitted when the textarea field loses focus.
   */
  @Event() ixBlur!: EventEmitter<void>;

  /**
   * Event emitted when the textarea field loses focus and the value has changed.
   */
  @Event() ixChange!: EventEmitter<string>;

  @State() isInvalid = false;
  @State() isValid = false;
  @State() isInfo = false;
  @State() isWarning = false;
  @State() isInvalidByRequired = false;

  private readonly textAreaRef = makeRef<HTMLTextAreaElement>(() => {
    this.initResizeObserver();
  });
  private readonly inputId = `ix-textarea-${sequentialInstanceId++}`;
  private touched = false;
  /** @internal */
  public initialValue?: string;
  private resizeObserver?: ResizeObserver;
  private isManuallyResized = false;
  @State() private manualHeight?: string;
  @State() private manualWidth?: string;
  private isProgrammaticResize = false;
  private lastObservedInlineHeight?: string;
  private lastObservedInlineWidth?: string;

  @HookValidationLifecycle({ useTouchedForAria: true })
  updateClassMappings(result: ValidationResults) {
    mapValidationResult(this, result);
  }

  @Watch('textareaHeight')
  @Watch('textareaWidth')
  @Watch('textareaRows')
  @Watch('textareaCols')
  onDimensionPropsChange() {
    this.resetManualResizeState();
    this.isProgrammaticResize = true;
  }

  @Watch('resizeBehavior')
  onResizeBehaviorChange() {
    this.initResizeObserver();
  }

  override getIgnoredAriaAttributes(): A11yAttributeName[] {
    return HOST_ONLY_ARIA_ATTRIBUTES;
  }

  override componentWillLoad() {
    super.componentWillLoad();
    this.syncFormInternals(this.value);
  }

  override componentDidRender() {
    if (this.revalidateAfterRender) {
      this.revalidateAfterRender = false;
      void revalidateAfterPropChange(
        this,
        this.textAreaRef.current,
        this.touched
      );
    } else {
      void revalidate(this);
    }
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.resizeObserver?.disconnect();
  }

  private resetManualResizeState() {
    this.isManuallyResized = false;
    this.manualHeight = undefined;
    this.manualWidth = undefined;
  }

  private updateLastObservedInlineStyles(textarea: HTMLTextAreaElement) {
    this.lastObservedInlineHeight = textarea.style.height;
    this.lastObservedInlineWidth = textarea.style.width;
  }

  private hasInlineStyleChange(textarea: HTMLTextAreaElement) {
    return (
      textarea.style.height !== this.lastObservedInlineHeight ||
      textarea.style.width !== this.lastObservedInlineWidth
    );
  }

  private initResizeObserver() {
    this.resizeObserver?.disconnect();

    const textarea = this.textAreaRef.current;
    if (!textarea) return;

    if (this.resizeBehavior === 'none') return;

    let isInitialResize = true;
    this.updateLastObservedInlineStyles(textarea);

    this.resizeObserver = new ResizeObserver(() => {
      const textarea = this.textAreaRef.current;

      if (!textarea) {
        return;
      }

      if (isInitialResize) {
        isInitialResize = false;
        this.updateLastObservedInlineStyles(textarea);
        return;
      }

      const hasInlineStyleChange = this.hasInlineStyleChange(textarea);
      this.updateLastObservedInlineStyles(textarea);

      if (!hasInlineStyleChange) {
        return;
      }

      if (this.isProgrammaticResize) {
        this.isProgrammaticResize = false;
        return;
      }

      this.isManuallyResized = true;
      this.manualHeight = textarea.style.height;
      this.manualWidth = textarea.style.width;
    });

    this.resizeObserver.observe(textarea);
  }

  updateFormInternalValue(value: string) {
    // Form value and validity are synced in `onValueChange`
    this.value = value;
  }

  private syncFormInternals(value: string) {
    this.formInternals.setFormValue(value);

    if (this.textAreaRef.current && this.touched) {
      checkInternalValidity(this, this.textAreaRef.current);
    }
  }

  /** @internal */
  @Method()
  async getAssociatedFormElement(): Promise<HTMLFormElement | null> {
    return this.formInternals.form;
  }

  /** @internal */
  @Method()
  hasValidValue(): Promise<boolean> {
    return Promise.resolve(!!this.value);
  }

  /**
   * Get the native textarea element.
   */
  @Method()
  getNativeInputElement(): Promise<HTMLTextAreaElement> {
    return this.textAreaRef.waitForCurrent();
  }

  /**
   * Returns the validity state of the textarea field.
   * @since 6.0.0
   */
  @Method()
  async getValidityState(): Promise<ValidityState> {
    const textarea = await this.textAreaRef.waitForCurrent();
    return textarea.validity;
  }

  /**
   * Focuses the input field
   */
  @Method()
  async focusInput(): Promise<void> {
    return (await this.getNativeInputElement()).focus();
  }

  /**
   * Check if the textarea field has been touched.
   * @internal
   * */
  @Method()
  isTouched(): Promise<boolean> {
    return Promise.resolve(this.touched);
  }

  /**
   * Clears the input field value and resets validation state.
   * Sets the value to empty and removes touched state to suppress validation.
   * @since 6.0.0
   */
  @Method()
  async clear(): Promise<void> {
    const textarea = await this.getNativeInputElement();
    this.touched = false;
    this.initialValue = '';
    resetInputValidation(this, textarea);
    this.updateFormInternalValue('');
    this.valueChange.emit('');
  }

  private getTextareaHeight(): string | undefined {
    if (this.isManuallyResized) {
      return this.manualHeight;
    }

    return normalizeCssDimension(this.textareaHeight);
  }

  private getTextareaWidth(): string | undefined {
    if (this.isManuallyResized) {
      return this.manualWidth || '100%';
    }

    return normalizeCssDimension(this.textareaWidth);
  }

  override render() {
    return (
      <Host
        class={{
          disabled: this.disabled,
          readonly: this.readonly,
        }}
      >
        <ix-field-wrapper
          required={this.required}
          label={this.label}
          helperText={this.helperText}
          invalidText={this.invalidText}
          infoText={this.infoText}
          warningText={this.warningText}
          validText={this.validText}
          showTextAsTooltip={this.showTextAsTooltip}
          isInvalid={this.isInvalid}
          isValid={this.isValid}
          isInfo={this.isInfo}
          isWarning={this.isWarning}
          controlRef={this.textAreaRef}
        >
          {!!this.maxLength && this.maxLength > 0 && (
            <ix-typography
              class="bottom-text"
              slot="bottom-right"
              textColor="secondary"
            >
              {(this.value ?? '').length}/{this.maxLength}
            </ix-typography>
          )}
          <div class="input-wrapper">
            <TextareaElement
              id={this.inputId}
              minLength={this.minLength}
              maxLength={this.maxLength}
              textareaCols={this.textareaCols}
              textareaRows={this.textareaRows}
              textareaHeight={this.getTextareaHeight()}
              textareaWidth={this.getTextareaWidth()}
              resizeBehavior={this.resizeBehavior}
              readonly={this.readonly}
              disabled={this.disabled}
              isInvalid={this.isInvalid}
              required={this.required}
              value={this.value}
              placeholder={this.placeholder}
              textAreaRef={this.textAreaRef}
              ariaAttributes={getAriaAttributesForInput(
                this,
                this.inheritAriaAttributes
              )}
              onFocus={() => onInputFocus(this, this.value)}
              valueChange={(value) => this.valueChange.emit(value)}
              updateFormInternalValue={(value) =>
                this.updateFormInternalValue(value)
              }
              onBlur={() => {
                onInputBlurWithChange(
                  this,
                  this.textAreaRef.current,
                  this.value
                );
                this.touched = true;
              }}
            ></TextareaElement>
          </div>
        </ix-field-wrapper>
      </Host>
    );
  }
}
