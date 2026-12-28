/*
 * SPDX-FileCopyrightText: 2024 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { iconEye, iconEyeCancelled } from '@siemens/ix-icons/icons';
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
import { A11yAttributes } from '../utils/a11y';
import { isServer } from '../utils/internal/component';
import {
  AriaRoutingMixin,
  fieldAriaPolicy,
} from '../utils/internal/mixins/accessibility/aria-routing.mixin';
import {
  HookValidationLifecycle,
  IxInputFieldComponent,
  ValidationResults,
  revalidate,
} from '../utils/input';
import { makeRef } from '../utils/make-ref';
import { InputElement, SlotEnd, SlotStart } from './input.fc';
import {
  addDisposableChangesAndVisibilityObservers,
  adjustPaddingForStartAndEnd,
  checkAllowedKeys,
  checkInternalValidity,
  resetInputValidation,
  DisposableChangesAndVisibilityObservers,
  getAriaAttributesForInput,
  mapValidationResult,
  onInputFocus,
  onInputBlurWithChange,
  revalidateAfterPropChange,
  onEnterKeyChangeEmit,
  syncNativeControlValue,
} from './input.util';

let inputIds = 0;

/**
 * Text input for entering and validating a single-line value.
 *
 * Set `aria-label`, `aria-labelledby`, `aria-description` and `aria-describedby`
 * on `ix-input` to name or describe the native input. These attributes move
 * off the host. With ARIA element reflection, external descriptions precede
 * the current helper or error message. External `aria-errormessage` references
 * are combined with the field's own validation error when invalid.
 * Keep ARIA values in application state. To clear a moved attribute, call
 * `removeAttribute()` on the host directly; DOM diffs and clones cannot see it.
 *
 * @documentation https://ix.siemens.io/docs/components/input/guide.md
 * @documentation https://ix.siemens.io/docs/components/forms-field/guide.md
 * @documentation https://ix.siemens.io/docs/components/forms-layout/guide.md
 * @documentation https://ix.siemens.io/docs/components/forms-validation/guide.md
 *
 * @figma-main-component-id 42365:39459
 *
 * @form-ready
 * @slot start - Element will be displayed at the start of the input
 * @slot end - Element will be displayed at the end of the input
 */
@Component({
  tag: 'ix-input',
  styleUrl: 'input.scss',
  shadow: {
    delegatesFocus: true,
  },
  formAssociated: true,
})
export class Input
  extends Mixin(AriaRoutingMixin)
  implements IxInputFieldComponent<string>
{
  @Element() override hostElement!: HTMLIxInputElement;
  @AttachInternals() formInternals!: ElementInternals;

  override readonly ariaPolicy = fieldAriaPolicy;

  /**
   * The type of the text field. Possible values are 'text', 'email', or 'password'.
   */
  @Prop() type: 'text' | 'email' | 'password' | 'tel' | 'url' = 'text';

  /**
   * The name of the text field.
   */
  @Prop({ reflect: true }) name?: string;

  /**
   * The placeholder text for the text field.
   */
  @Prop({ reflect: true }) placeholder?: string;

  /**
   * The value of the text field.
   */
  @Prop({ reflect: true, mutable: true }) value: string = '';

  /**
   * Specifies whether the text field is required.
   */
  @Prop({ reflect: true }) required: boolean = false;

  private revalidateAfterRender = false;

  @Watch('required')
  onRequiredChange() {
    // Native validity reflects `required` only after rendering
    this.revalidateAfterRender = true;
  }

  /**
   * Specifies whether the text field is disabled.
   */
  @Prop({ reflect: true }) disabled: boolean = false;

  /**
   * Specifies whether the text field is readonly.
   */
  @Prop({ reflect: true }) readonly: boolean = false;

  /**
   * The helper text for the text field.
   */
  @Prop() helperText?: string;

  /**
   * The info text for the text field.
   */
  @Prop() infoText?: string;

  /**
   * Specifies whether to show the text as a tooltip.
   */
  @Prop() showTextAsTooltip?: boolean;

  /**
   * The valid text for the text field.
   */
  @Prop() validText?: string;

  /**
   * The warning text for the text field.
   */
  @Prop() warningText?: string;

  /**
   * The label for the text field.
   */
  @Prop({ reflect: true }) label?: string;

  /**
   * The error text for the text field.
   */
  @Prop() invalidText?: string;

  /**
   * The pattern for the text field.
   */
  @Prop() pattern?: string;

  /**
   * The maximum length of the text field.
   */
  @Prop() maxLength?: number;

  /**
   * The minimum length of the text field.
   */
  @Prop() minLength?: number;

  /**
   * The allowed characters pattern for the text field.
   */
  @Prop() allowedCharactersPattern?: string;

  /**
   * If false, pressing Enter will submit the form (if inside a form).
   * Set to true to suppress submit on Enter.
   */
  @Prop({ reflect: true }) suppressSubmitOnEnter: boolean = false;

  /**
   * Text alignment within the input. 'start' aligns the text to the start of the input, 'end' aligns the text to the end of the input.
   */
  @Prop() textAlignment: 'start' | 'end' = 'start';

  /**
   * Event emitted when the value of the text field changes.
   */
  @Event() valueChange!: EventEmitter<string>;

  /**
   * Event emitted when the validity state of the text field changes.
   */
  @Event() validityStateChange!: EventEmitter<ValidityState>;

  /**
   * Event emitted when the text field loses focus.
   */
  @Event() ixBlur!: EventEmitter<void>;

  /**
   * Event emitted when the text field loses focus and the value has changed.
   */
  @Event() ixChange!: EventEmitter<string>;

  @State() isInvalid = false;
  @State() isValid = false;
  @State() isInfo = false;
  @State() isWarning = false;
  @State() isInvalidByRequired = false;

  @State() inputType = 'text';

  /** @internal */
  public initialValue?: string;
  private readonly inputRef = makeRef<HTMLInputElement>(this.ariaTarget);
  private readonly slotEndRef = makeRef<HTMLDivElement>();
  private readonly slotStartRef = makeRef<HTMLDivElement>();
  private readonly passwordToggleRef = () => this.updatePaddings();
  private readonly inputId = `input-${inputIds++}`;
  private touched = false;

  private disposableChangesAndVisibilityObservers?: DisposableChangesAndVisibilityObservers;

  @HookValidationLifecycle({ useTouchedForAria: true })
  updateClassMappings(result: ValidationResults) {
    mapValidationResult(this, result);
  }

  @Watch('value')
  onValueChange(value: string) {
    syncNativeControlValue(this.inputRef.current, value);
    this.syncFormInternals(value);
  }

  @Watch('type')
  updateInputType() {
    this.inputType = this.type;
  }

  override componentWillLoad() {
    this.syncFormInternals(this.value);
    this.inputType = this.type;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (isServer) return;
    this.disposableChangesAndVisibilityObservers =
      addDisposableChangesAndVisibilityObservers(
        this.hostElement,
        this.updatePaddings.bind(this)
      );
  }

  private updatePaddings() {
    adjustPaddingForStartAndEnd(
      this.slotStartRef.current,
      this.slotEndRef.current,
      this.inputRef.current
    );
  }

  override componentDidRender() {
    super.componentDidRender();
    if (isServer) return;
    if (this.revalidateAfterRender) {
      this.revalidateAfterRender = false;
      void revalidateAfterPropChange(this, this.inputRef.current, this.touched);
    } else {
      void revalidate(this);
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.disposableChangesAndVisibilityObservers?.();
  }

  updateFormInternalValue(value: string) {
    // Form value and validity are synced in `onValueChange`
    this.value = value;
  }

  private syncFormInternals(value: string) {
    if (isServer) return;
    this.formInternals.setFormValue(value);

    if (this.inputRef.current && this.touched) {
      checkInternalValidity(this, this.inputRef.current);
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
   * Returns the native input element used in the text field.
   */
  @Method()
  getNativeInputElement() {
    return this.inputRef.waitForCurrent();
  }

  /**
   * Returns the validity state of the input field.
   */
  @Method()
  async getValidityState(): Promise<ValidityState> {
    const input = await this.inputRef.waitForCurrent();
    return Promise.resolve(input.validity);
  }

  /**
   * Focuses the input field
   */
  @Method()
  async focusInput(): Promise<void> {
    return (await this.getNativeInputElement()).focus();
  }

  /**
   * Returns whether the text field has been touched.
   * @internal
   */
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
    const input = await this.getNativeInputElement();
    this.touched = false;
    this.initialValue = '';
    resetInputValidation(this, input);
    this.updateFormInternalValue('');
    this.valueChange.emit('');
  }

  override render() {
    const inputAria: A11yAttributes = {
      'aria-label': this.label,
      ...this.controlAria,
      ...getAriaAttributesForInput(this),
    };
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
          controlRef={this.inputRef}
        >
          <div class="input-wrapper">
            <SlotStart
              slotStartRef={this.slotStartRef}
              onSlotChange={() => this.updatePaddings()}
            ></SlotStart>
            <InputElement
              id={this.inputId}
              readonly={this.readonly}
              disabled={this.disabled}
              maxLength={this.maxLength}
              minLength={this.minLength}
              pattern={this.pattern}
              type={this.inputType}
              isInvalid={this.isInvalid}
              required={this.required}
              value={this.value}
              placeholder={this.placeholder}
              inputRef={this.inputRef}
              onKeyPress={(event) => checkAllowedKeys(this, event)}
              onFocus={() => onInputFocus(this, this.value)}
              onEnterKeyChange={(event) =>
                onEnterKeyChangeEmit(event, this, this.value)
              }
              valueChange={(value) => this.valueChange.emit(value)}
              updateFormInternalValue={(value) =>
                this.updateFormInternalValue(value)
              }
              onBlur={() => {
                onInputBlurWithChange(this, this.inputRef.current, this.value);
                this.touched = true;
              }}
              ariaAttributes={inputAria}
              form={this.formInternals.form ?? undefined}
              suppressSubmitOnEnter={this.suppressSubmitOnEnter}
              textAlignment={this.textAlignment}
            ></InputElement>
            <SlotEnd
              slotEndRef={this.slotEndRef}
              onSlotChange={() => this.updatePaddings()}
            >
              {this.type === 'password' && !this.disabled && (
                <ix-icon-button
                  ref={this.passwordToggleRef}
                  iconColor="--si-sys-color-text-disabled"
                  class="password-eye"
                  variant="tertiary"
                  size="16"
                  icon={
                    this.inputType === 'password' ? iconEye : iconEyeCancelled
                  }
                  onClick={() => {
                    if (this.inputType === 'password') {
                      this.inputType = 'text';
                      return;
                    }

                    this.inputType = 'password';
                  }}
                ></ix-icon-button>
              )}
            </SlotEnd>
          </div>
          {!!this.maxLength && this.maxLength > 0 && (
            <ix-typography
              class="bottom-text"
              slot="bottom-right"
              textColor="secondary"
            >
              {(this.value ?? '').length}/{this.maxLength}
            </ix-typography>
          )}
        </ix-field-wrapper>
      </Host>
    );
  }
}
