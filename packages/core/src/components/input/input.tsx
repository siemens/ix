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
import {
  HookValidationLifecycle,
  IxInputFieldComponent,
  ValidationResults,
} from '../utils/input';
import { DefaultMixins } from '../utils/internal/component';
import { InputSlotPaddingMixin } from '../utils/internal/mixins/input/input-slot-padding.mixin';
import { TextFieldMixin } from '../utils/internal/mixins/input/text-field.mixin';
import { makeRef } from '../utils/make-ref';
import { InputElement, SlotEnd, SlotStart } from './input.fc';
import {
  checkAllowedKeys,
  mapValidationResult,
  onEnterKeyChangeEmit,
  onInputFocus,
  onTextFieldBlur,
} from './input.util';

/**
 * Text input for entering and validating a single-line value.
 *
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
  shadow: true,
  formAssociated: true,
})
export class Input
  extends Mixin(...DefaultMixins, TextFieldMixin, InputSlotPaddingMixin)
  implements IxInputFieldComponent<string>
{
  @Element() override hostElement!: HTMLIxInputElement;
  @AttachInternals() override formInternals!: ElementInternals;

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
  @Prop({ reflect: true, mutable: true }) override value: string = '';

  /**
   * Specifies whether the text field is required.
   */
  @Prop({ reflect: true }) override required: boolean = false;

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
  @Event() override validityStateChange!: EventEmitter<ValidityState>;

  /**
   * Event emitted when the text field loses focus.
   */
  @Event() ixBlur!: EventEmitter<void>;

  /**
   * Event emitted when the text field loses focus and the value has changed.
   */
  @Event() ixChange!: EventEmitter<string>;

  @State() inputType = 'text';

  /** @internal */
  public initialValue?: string;
  override readonly inputRef = makeRef<HTMLInputElement>();
  override readonly slotEndRef = makeRef<HTMLDivElement>();
  override readonly slotStartRef = makeRef<HTMLDivElement>();
  private readonly passwordToggleRef = () => this.updatePaddings();

  @HookValidationLifecycle({ useTouchedForAria: true })
  updateClassMappings(result: ValidationResults) {
    mapValidationResult(this, result);
  }

  @Watch('value')
  onValueChange(newValue: string) {
    this.updateFormInternalValue(newValue);
  }

  @Watch('type')
  updateInputType() {
    this.inputType = this.type;
  }

  override componentWillLoad() {
    this.updateFormInternalValue(this.value);
    this.inputType = this.type;
  }

  updateFormInternalValue(value: string) {
    this.formInternals.setFormValue(value);
    this.value = value;
    this.syncTouchedNativeValue(value);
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
  getValidityState(): Promise<ValidityState> {
    return this.getNativeValidityState();
  }

  /**
   * Clears the input field value and resets validation state.
   * Sets the value to empty and removes touched state to suppress validation.
   * @since 6.0.0
   */
  @Method()
  async clear(): Promise<void> {
    await this.clearField(() => {
      this.initialValue = '';
      this.updateFormInternalValue('');
      this.valueChange.emit('');
    });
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
          controlRef={this.inputRef}
        >
          <div class="input-wrapper">
            <SlotStart
              slotStartRef={this.slotStartRef}
              onSlotChange={() => this.updatePaddings()}
            ></SlotStart>
            <InputElement
              id={this.controlId}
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
              onBlur={() =>
                onTextFieldBlur(this, this.inputRef.current, this.value)
              }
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
