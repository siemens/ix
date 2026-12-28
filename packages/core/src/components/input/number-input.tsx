/*
 * SPDX-FileCopyrightText: 2025 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { iconMinus, iconPlus } from '@siemens/ix-icons/icons';
import {
  AttachInternals,
  Component,
  Element,
  Event,
  EventEmitter,
  h,
  Host,
  Method,
  Mixin,
  Prop,
  State,
  Watch,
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
import { InputElement, SlotEnd, SlotStart } from './input.fc';
import {
  addDisposableChangesAndVisibilityObservers,
  adjustPaddingForStartAndEnd,
  checkAllowedKeys,
  checkInternalValidity,
  resetInputValidation,
  DisposableChangesAndVisibilityObservers,
  getAriaAttributesForInput,
  HOST_ONLY_ARIA_ATTRIBUTES,
  mapValidationResult,
  onInputFocus,
  onInputBlurWithChange,
  revalidateAfterPropChange,
  onEnterKeyChangeEmit,
} from './input.util';

let numberInputIds = 0;

const INVALID_NUMBER_INPUT_REGEX = /[^\dEe+\-.,]/;

/** Delay before a held stepper button starts to auto-repeat (ms) */
const STEPPER_REPEAT_DELAY = 400;
/** First auto-repeat interval of a held stepper button (ms) */
const STEPPER_REPEAT_INTERVAL = 100;
/** Fastest auto-repeat interval of a held stepper button (ms) */
const STEPPER_REPEAT_MIN_INTERVAL = 25;
/** Factor applied to the interval after each repeat to speed up stepping */
const STEPPER_REPEAT_ACCELERATION = 0.9;

/**
 * Text input for entering and validating a numeric value.
 *
 * @documentation https://ix.siemens.io/docs/components/input-number/guide.md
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
  tag: 'ix-number-input',
  styleUrl: 'number-input.scss',
  shadow: {
    delegatesFocus: true,
  },
  formAssociated: true,
})
export class NumberInput
  extends Mixin(...DefaultMixins, InheritAriaAttributesMixin)
  implements IxInputFieldComponent<number>, InheritAriaAttributesMixinContract
{
  @Element() override hostElement!: HTMLIxNumberInputElement;
  @AttachInternals() formInternals!: ElementInternals;

  /**
   * name of the input element
   */
  @Prop({ reflect: true }) name?: string;

  /**
   * placeholder of the input element
   */
  @Prop({ reflect: true }) placeholder?: string;

  /**
   * The value of the input field. Supports numeric values, scientific notation (1E6, 1E-6), or undefined for empty.
   */
  @Prop({ reflect: true, mutable: true }) value?: number = 0;

  /**
   * Indicates if the field is required. When required, empty values (undefined) are not accepted.
   */
  @Prop({ reflect: true }) required: boolean = false;

  private revalidateAfterRender = false;

  @Watch('required')
  onRequiredChange() {
    // Native validity reflects `required` only after rendering
    this.revalidateAfterRender = true;
  }

  /**
   * Disables the input field
   */
  @Prop() disabled: boolean = false;

  /**
   * Indicates if the field is read-only
   */
  @Prop() readonly: boolean = false;

  /**
   * The helper text for the input field
   */
  @Prop() helperText?: string;

  /**
   * The info text for the input field
   */
  @Prop() infoText?: string;

  /**
   * Indicates if the text should be shown as a tooltip
   */
  @Prop() showTextAsTooltip?: boolean;

  /**
   * The valid text for the input field
   */
  @Prop() validText?: string;

  /**
   * The warning text for the input field
   */
  @Prop() warningText?: string;

  /**
   * The label for the input field
   */
  @Prop({ reflect: true }) label?: string;

  /**
   * The error text for the input field
   */
  @Prop() invalidText?: string;

  /**
   * The pattern for the input field
   */
  @Prop() pattern?: string;

  /**
   * The minimum value for the input field
   */
  @Prop() min?: string | number;

  /**
   * The maximum value for the input field
   */
  @Prop() max?: string | number;

  /**
   * The allowed characters pattern for the input field
   */
  @Prop() allowedCharactersPattern?: string;

  /**
   * Indicates if the stepper buttons should be shown.
   * Pressing and holding a stepper button keeps stepping the value
   * (mouse, pen and touch), speeding up the longer the button is held.
   */
  @Prop() showStepperButtons?: boolean;

  /**
   * Step value to increment or decrement the input value. Default step value is 1.
   *
   */
  @Prop() step?: string | number = 1;

  /**
   * If false, pressing Enter will submit the form (if inside a form).
   * Set to true to suppress submit on Enter.
   */
  @Prop({ reflect: true }) suppressSubmitOnEnter: boolean = false;

  /**
   * Text alignment within the number input. 'start' aligns the text to the start of the input, 'end' aligns the text to the end of the input.
   */
  @Prop() textAlignment: 'start' | 'end' = 'end';

  /**
   * If true, the valueChange event will return null instead of 0 for an empty input state.
   * This property will be removed in 5.0.0 and this behaviour will be default.
   */
  @Prop({ reflect: true }) allowEmptyValueChange: boolean = false;

  /**
   * Event emitted when the value of the input field changes
   */
  @Event() valueChange!: EventEmitter<number>;

  /**
   * Event emitted when the validity state of the input field changes
   */
  @Event() validityStateChange!: EventEmitter<ValidityState>;

  /**
   * Event emitted when the input field loses focus
   */
  @Event() ixBlur!: EventEmitter<void>;

  /**
   * Event emitted when the input field loses focus and the value has changed
   */
  @Event() ixChange!: EventEmitter<number>;

  @State() isInvalid = false;
  @State() isValid = false;
  @State() isInfo = false;
  @State() isWarning = false;
  @State() isInvalidByRequired = false;

  private readonly inputRef = makeRef<HTMLInputElement>();
  private readonly slotEndRef = makeRef<HTMLDivElement>();
  private readonly slotStartRef = makeRef<HTMLDivElement>();
  private readonly numberInputId = `number-input-${numberInputIds++}`;
  private touched = false;
  /** @internal */
  public initialValue?: number;

  private disposableChangesAndVisibilityObservers?: DisposableChangesAndVisibilityObservers;

  private stepperRepeatTimeout?: ReturnType<typeof setTimeout>;
  private stepperPointerId?: number;
  private stepperPressedByPointer = false;

  @Watch('disabled')
  @Watch('readonly')
  @Watch('showStepperButtons')
  onStepperAvailabilityChange() {
    this.stopStepperRepeat();
  }

  @Watch('value')
  onValueChange(newValue: number | undefined) {
    this.updateOptionalFormInternalValue(newValue);
  }

  @HookValidationLifecycle({ useTouchedForAria: true })
  updateClassMappings(result: ValidationResults) {
    mapValidationResult(this, result);
  }

  override getIgnoredAriaAttributes(): A11yAttributeName[] {
    return HOST_ONLY_ARIA_ATTRIBUTES;
  }

  override componentWillLoad() {
    super.componentWillLoad();
    this.updateOptionalFormInternalValue(this.value);
  }

  override connectedCallback() {
    super.connectedCallback();
    this.disposableChangesAndVisibilityObservers =
      addDisposableChangesAndVisibilityObservers(
        this.hostElement,
        this.updatePaddings.bind(this)
      );
  }

  override componentDidRender() {
    if (this.revalidateAfterRender) {
      this.revalidateAfterRender = false;
      void revalidateAfterPropChange(this, this.inputRef.current, this.touched);
    } else {
      void revalidate(this);
    }
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.disposableChangesAndVisibilityObservers?.();
    this.stopStepperRepeat();
  }

  private updatePaddings() {
    adjustPaddingForStartAndEnd(
      this.slotStartRef.current,
      this.slotEndRef.current,
      this.inputRef.current
    );
  }

  private convertNumberStringToFloat(input: string): number | undefined {
    if (!input || input.trim() === '') {
      return undefined;
    }

    const parsed = Number.parseFloat(input);
    return Number.isNaN(parsed) ? undefined : parsed;
  }

  private isScientificNotation(input: string): boolean {
    const parsed = Number.parseFloat(input);
    return (
      !Number.isNaN(parsed) && Number.isFinite(parsed) && /[eE]/.test(input)
    );
  }

  private formatValue(value: number | undefined): string {
    if (value === undefined || value === null) {
      return '';
    }
    return value.toString();
  }

  private handleValueChangeEvent(value: number | undefined) {
    this.valueChange.emit(this.allowEmptyValueChange ? value : (value ?? 0));
  }

  updateFormInternalValue(value: number) {
    this.updateOptionalFormInternalValue(value);
  }

  private updateOptionalFormInternalValue(value?: number) {
    const formValue =
      value !== undefined && value !== null ? value.toString() : '';
    this.formInternals.setFormValue(formValue);
    this.value = value;
    if (this.inputRef.current && this.touched) {
      if (
        this.convertNumberStringToFloat(this.inputRef.current.value) !== value
      ) {
        this.inputRef.current.value = formValue;
      }
      checkInternalValidity(this, this.inputRef.current);
    }
  }

  private readonly handleInputChange = (inputValue: string) => {
    const parsedValue = this.convertNumberStringToFloat(inputValue);
    const isScientificNotation = this.isScientificNotation(inputValue.trim());

    if (isScientificNotation) {
      this.formInternals.setFormValue(inputValue);
    }

    this.handleValueChangeEvent(parsedValue);
  };

  private readonly handleBlur = () => {
    if (!this.inputRef.current) return;

    const inputValue = this.inputRef.current.value;

    const parsedValue = this.convertNumberStringToFloat(inputValue);

    this.updateOptionalFormInternalValue(parsedValue);
    if (parsedValue !== undefined && this.inputRef.current) {
      this.inputRef.current.value = this.formatValue(parsedValue);
    }

    this.updateOptionalFormInternalValue(parsedValue);
    onInputBlurWithChange(this, this.inputRef.current, parsedValue);
    this.touched = true;
  };

  private readonly handleKeyDown = (event: KeyboardEvent) => {
    if (this.disabled || this.readonly) {
      return;
    }

    switch (event.key) {
      case 'ArrowUp':
        event.preventDefault();
        this.handleStepOperation('up');
        break;
      case 'ArrowDown':
        event.preventDefault();
        this.handleStepOperation('down');
        break;
    }
  };

  private readonly handleBeforeInput = (event: InputEvent) => {
    if (this.disabled || this.readonly) return;

    if (event.inputType === 'insertText') {
      const character = event.data;

      if (character && INVALID_NUMBER_INPUT_REGEX.test(character)) {
        event.preventDefault();
      }
    }

    if (event.inputType === 'insertFromPaste') {
      const dataTransfer =
        event.dataTransfer ||
        (event as InputEvent & { clipboardData?: DataTransfer }).clipboardData;
      const text = dataTransfer?.getData?.('text') ?? '';
      if (INVALID_NUMBER_INPUT_REGEX.test(text)) {
        event.preventDefault();
      }
    }
  };

  private readonly handlePaste = (event: ClipboardEvent) => {
    // Fallback for browsers that don't fire beforeinput for paste
    const text = event.clipboardData?.getData('text') ?? '';
    if (INVALID_NUMBER_INPUT_REGEX.test(text)) {
      event.preventDefault();
    }
  };

  private getDecimalPlaces(num: number): number {
    // (?:\.(\d+))? --> match[1] --> decimal digits
    // (?:[eE]([+-]?\d+))? --> match[2] --> exponent
    const match = /(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/.exec('' + num);

    if (!match) {
      return 0;
    }

    // combine decimal digits and exponent to get number of decimal places
    return Math.max(
      0,
      (match[1] ? match[1].length : 0) - (match[2] ? +match[2] : 0)
    );
  }

  /**
   * Steps the value up or down once.
   * Returns false if the value could not move further in this direction
   * (min or max reached), so a held stepper button can stop repeating.
   */
  private handleStepOperation(operation: 'up' | 'down'): boolean {
    if (!this.inputRef.current) {
      return false;
    }

    const currentValue =
      this.convertNumberStringToFloat(this.inputRef.current.value) ?? 0;
    const stepValue =
      typeof this.step === 'string'
        ? Number.parseFloat(this.step)
        : (this.step ?? 1);

    let newValue: number;

    if (operation === 'up') {
      newValue = currentValue + stepValue;
    } else {
      newValue = currentValue - stepValue;
    }

    // Round to avoid floating point precision errors
    const decimalPlaces = Math.max(
      this.getDecimalPlaces(currentValue),
      this.getDecimalPlaces(stepValue)
    );
    newValue = Number(newValue.toFixed(decimalPlaces));

    let reachedLimit = false;

    if (this.min !== undefined) {
      const minValue =
        typeof this.min === 'string' ? Number.parseFloat(this.min) : this.min;
      newValue = Math.max(newValue, minValue);
      reachedLimit ||= operation === 'down' && newValue <= minValue;
    }

    if (this.max !== undefined) {
      const maxValue =
        typeof this.max === 'string' ? Number.parseFloat(this.max) : this.max;
      newValue = Math.min(newValue, maxValue);
      reachedLimit ||= operation === 'up' && newValue >= maxValue;
    }

    this.inputRef.current.value = newValue.toString();
    this.updateFormInternalValue(newValue);
    checkInternalValidity(this, this.inputRef.current);
    this.handleValueChangeEvent(newValue);

    return !reachedLimit && Number.isFinite(newValue);
  }

  private readonly handleStepperPointerDown = (
    event: PointerEvent,
    operation: 'up' | 'down'
  ) => {
    if (this.disabled || this.readonly) {
      return;
    }

    // Only the primary mouse button steps, like a native click
    if (event.pointerType === 'mouse' && event.button !== 0) {
      return;
    }

    this.stopStepperRepeat();
    this.stepperPressedByPointer = true;

    if (!this.handleStepOperation(operation)) {
      return;
    }

    this.stepperPointerId = event.pointerId;
    this.addStepperReleaseListeners();
    this.scheduleStepperRepeat(operation, STEPPER_REPEAT_DELAY, 0);
  };

  private scheduleStepperRepeat(
    operation: 'up' | 'down',
    delay: number,
    repeatCount: number
  ) {
    this.stepperRepeatTimeout = setTimeout(() => {
      if (!this.handleStepOperation(operation)) {
        this.stopStepperRepeat();
        return;
      }

      const nextInterval = Math.max(
        STEPPER_REPEAT_MIN_INTERVAL,
        STEPPER_REPEAT_INTERVAL *
          Math.pow(STEPPER_REPEAT_ACCELERATION, repeatCount)
      );
      this.scheduleStepperRepeat(operation, nextInterval, repeatCount + 1);
    }, delay);
  }

  private readonly handleStepperPointerRelease = (event: Event) => {
    const pointerId = (event as PointerEvent).pointerId;
    if (
      pointerId !== undefined &&
      this.stepperPointerId !== undefined &&
      pointerId !== this.stepperPointerId
    ) {
      return;
    }
    this.stopStepperRepeat();
  };

  private readonly stopStepperRepeatListener = () => this.stopStepperRepeat();

  private addStepperReleaseListeners() {
    // Listen on window so releasing the pointer anywhere ends the repeat
    window.addEventListener('pointerup', this.handleStepperPointerRelease);
    window.addEventListener('pointercancel', this.handleStepperPointerRelease);
    window.addEventListener('blur', this.stopStepperRepeatListener);
    document.addEventListener(
      'visibilitychange',
      this.stopStepperRepeatListener
    );
  }

  private stopStepperRepeat() {
    if (this.stepperRepeatTimeout !== undefined) {
      clearTimeout(this.stepperRepeatTimeout);
      this.stepperRepeatTimeout = undefined;
    }
    this.stepperPointerId = undefined;
    window.removeEventListener('pointerup', this.handleStepperPointerRelease);
    window.removeEventListener(
      'pointercancel',
      this.handleStepperPointerRelease
    );
    window.removeEventListener('blur', this.stopStepperRepeatListener);
    document.removeEventListener(
      'visibilitychange',
      this.stopStepperRepeatListener
    );
  }

  private readonly handleStepperContextMenu = (event: MouseEvent) => {
    // A touch long press opens the context menu while the button is held
    if (this.stepperPointerId !== undefined) {
      event.preventDefault();
    }
  };

  private handleStepperClick(event: MouseEvent, operation: 'up' | 'down') {
    // Pointer presses already stepped on pointerdown. Only clicks without a
    // pointer press (keyboard activation, programmatic click) step here.
    const pressedByPointer = this.stepperPressedByPointer;
    this.stepperPressedByPointer = false;

    if (event.detail === 0 || !pressedByPointer) {
      this.handleStepOperation(operation);
    }
  }

  /** @internal */
  @Method()
  async getAssociatedFormElement(): Promise<HTMLFormElement | null> {
    return this.formInternals.form;
  }

  /** @internal */
  @Method()
  async hasValidValue(): Promise<boolean> {
    const nativeInput = await this.getNativeInputElement();
    if (nativeInput.value === '') {
      return !this.required;
    }

    const parsedValue = this.convertNumberStringToFloat(nativeInput.value);
    return parsedValue !== undefined;
  }

  /**
   * Returns the native input element used under the hood
   */
  @Method()
  getNativeInputElement(): Promise<HTMLInputElement> {
    return this.inputRef.waitForCurrent();
  }

  /**
   * Focuses the input field
   */
  @Method()
  async focusInput(): Promise<void> {
    return (await this.getNativeInputElement()).focus();
  }

  /**
   * Returns true if the input field has been touched
   * @internal
   */
  @Method()
  isTouched(): Promise<boolean> {
    return Promise.resolve(this.touched);
  }

  /**
   * Clears the input field value and resets validation state.
   * Sets the value to empty and removes touched state to suppress validation.
   * Emits 0 unless allowEmptyValueChange is enabled, in which case it emits undefined.
   * @since 6.0.0
   */
  @Method()
  async clear(): Promise<void> {
    const input = await this.getNativeInputElement();
    this.touched = false;
    this.initialValue = undefined;
    resetInputValidation(this, input);
    this.updateOptionalFormInternalValue(undefined);
    this.handleValueChangeEvent(undefined);
  }

  /**
   * Returns the validity state of the number input field.
   * @since 6.0.0
   */
  @Method()
  async getValidityState(): Promise<ValidityState> {
    const input = await this.inputRef.waitForCurrent();
    return input.validity;
  }

  override render() {
    const showStepperButtons =
      this.showStepperButtons && (this.disabled || this.readonly) === false;

    return (
      <Host
        class={{
          disabled: this.disabled,
          readonly: this.readonly,
        }}
      >
        <ix-field-wrapper
          id={this.numberInputId}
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
          <div
            class={{
              'input-wrapper': true,
              'show-stepper-buttons': !!this.showStepperButtons,
            }}
          >
            <SlotStart
              slotStartRef={this.slotStartRef}
              onSlotChange={() => this.updatePaddings()}
            ></SlotStart>

            <InputElement
              id={this.numberInputId}
              readonly={this.readonly}
              disabled={this.disabled}
              step={this.step}
              min={this.min}
              max={this.max}
              pattern={this.pattern}
              type={'number'}
              isInvalid={this.isInvalid}
              required={this.required}
              value={this.formatValue(this.value)}
              placeholder={this.placeholder}
              inputRef={this.inputRef}
              onKeyPress={(event) => checkAllowedKeys(this, event)}
              onKeyDown={(event) => this.handleKeyDown(event)}
              onBeforeInput={(event) => this.handleBeforeInput(event)}
              onPaste={(event) => this.handlePaste(event)}
              onFocus={() => onInputFocus(this, this.value)}
              onEnterKeyChange={(event) =>
                onEnterKeyChangeEmit(event, this, this.value)
              }
              valueChange={this.handleInputChange}
              updateFormInternalValue={(value) => {
                const parsedValue = this.convertNumberStringToFloat(value);
                const isScientificNotation = this.isScientificNotation(
                  value.trim()
                );

                if (isScientificNotation) {
                  // For scientific notation, update form value with raw notation
                  // but update component value with parsed number
                  this.formInternals.setFormValue(value);
                  this.value = parsedValue;
                } else {
                  this.updateOptionalFormInternalValue(parsedValue);
                }
              }}
              onBlur={this.handleBlur}
              ariaAttributes={getAriaAttributesForInput(
                this,
                this.inheritAriaAttributes
              )}
              form={this.formInternals.form ?? undefined}
              suppressSubmitOnEnter={this.suppressSubmitOnEnter}
              textAlignment={this.textAlignment}
            ></InputElement>
            <SlotEnd
              slotEndRef={this.slotEndRef}
              onSlotChange={() => this.updatePaddings()}
            >
              <div
                class={{
                  'number-stepper-container': true,
                  'container-hidden': !showStepperButtons,
                }}
              >
                <ix-icon-button
                  variant="subtle-tertiary"
                  icon={iconMinus}
                  size="16"
                  class="number-stepper-button step-minus"
                  aria-label="decrement number"
                  onPointerDown={(event: PointerEvent) =>
                    this.handleStepperPointerDown(event, 'down')
                  }
                  onPointerLeave={this.handleStepperPointerRelease}
                  onContextMenu={this.handleStepperContextMenu}
                  onClick={(event: MouseEvent) =>
                    this.handleStepperClick(event, 'down')
                  }
                ></ix-icon-button>
                <ix-icon-button
                  variant="subtle-tertiary"
                  icon={iconPlus}
                  size="16"
                  class="number-stepper-button step-plus"
                  aria-label="increment number"
                  onPointerDown={(event: PointerEvent) =>
                    this.handleStepperPointerDown(event, 'up')
                  }
                  onPointerLeave={this.handleStepperPointerRelease}
                  onContextMenu={this.handleStepperContextMenu}
                  onClick={(event: MouseEvent) =>
                    this.handleStepperClick(event, 'up')
                  }
                ></ix-icon-button>
              </div>
            </SlotEnd>
          </div>
        </ix-field-wrapper>
      </Host>
    );
  }
}
