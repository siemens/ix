/*
 * SPDX-FileCopyrightText: 2024 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { iconCalendar } from '@siemens/ix-icons/icons';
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
import { parseWithLocale } from '../utils/datetime/date-time-locale';
import { DateDisplayFormat } from '../utils/datetime/date-display-format';
import { SlotEnd, SlotStart } from '../input/input.fc';
import {
  DisposableChangesAndVisibilityObservers,
  PickerValidityStateTracker,
  addDisposableChangesAndVisibilityObservers,
  adjustPaddingForStartAndEnd,
  createPickerValidityStateTracker,
  emitPickerValidityState,
  handleSubmitOnEnterKeydown,
  onInputBlurWithChange,
  onInputFocus,
  resetInputValidation,
} from '../input/input.util';
import {
  ClassMutationObserver,
  HookValidationLifecycle,
  IxInputFieldComponent,
  ValidationResults,
  createClassMutationObserver,
  getValidationText,
  revalidate,
} from '../utils/input';
import {
  closeDropdown as closeDropdownUtil,
  createValidityState,
  createPickerInputBlur,
  handleIconClick,
  openDropdown as openDropdownUtil,
  shouldShowInputInvalid,
} from '../utils/input/picker-input.util';
import { MakeRef, makeRef } from '../utils/make-ref';
import type { DateInputValidityState } from './date-input.types';
import { DefaultMixins, isServer } from '../utils/internal/component';
import {
  AriaRoutingMixin,
  fieldAriaPolicy,
} from '../utils/internal/mixins/accessibility/aria-routing.mixin';
import {
  InputPickerMixin,
  InputPickerMixinContract,
} from '../utils/internal/mixins/input/input-picker.mixin';
import { hasKeyboardMode } from '../utils/internal/mixins/setup.mixin';
import { a11yBoolean, forceTabIndex } from '../utils/a11y';

/**
 * Text input for entering and validating a date value.
 *
 * @documentation https://ix.siemens.io/docs/components/input-date/guide.md
 * @figma-main-component-id 442365:42749
 *
 * @form-ready
 * @slot start - Element will be displayed at the start of the input
 * @slot end - Element will be displayed at the end of the input
 */
@Component({
  tag: 'ix-date-input',
  styleUrl: 'date-input.scss',
  shadow: {
    delegatesFocus: true,
  },
  formAssociated: true,
})
export class DateInput
  extends Mixin(...DefaultMixins, InputPickerMixin, AriaRoutingMixin)
  implements IxInputFieldComponent<string | undefined>, InputPickerMixinContract
{
  @Element() override hostElement!: HTMLIxDateInputElement;
  @AttachInternals() formInternals!: ElementInternals;

  /**
   * Name of the input element.
   */
  @Prop({ reflect: true }) name?: string;

  /**
   * Placeholder of the input element.
   */
  @Prop({ reflect: true }) placeholder?: string;

  /**
   * Value of the input element.
   */
  @Prop({ reflect: true, mutable: true }) value?: string = '';

  @Watch('value') watchValuePropHandler(newValue: string) {
    this.onInput(newValue);
  }

  /**
   * The earliest date that can be selected by the date input/picker.
   * If not set there will be no restriction.
   */
  @Prop() minDate = '';

  /**
   * The latest date that can be selected by the date input/picker.
   * If not set there will be no restriction.
   */
  @Prop() maxDate = '';

  /**
   * Locale identifier (e.g. 'en' or 'de').
   * The locale is used to translate the labels for weekdays and months,
   * determine the default order of weekdays, and parse user input.
   * Values emitted via `valueChange` are in `format`.
   *
   * @breaking-change 6.0.0 Also used to parse user input and format the values emitted via `valueChange`
   */
  @Prop() locale?: string;

  /**
   * Date format string.
   * See {@link https://moment.github.io/luxon/#/formatting?id=table-of-tokens} for all available tokens.
   */
  @Prop() format: string = 'yyyy/LL/dd';

  /**
   * Date format used to display and type the date in the input field.
   * `value`, `minDate`, `maxDate` and emitted values keep using `format`,
   * e.g. `format="yyyy/LL/dd"` with `displayFormat="yy/LL/dd"` displays a
   * two-digit year without losing the century of the value.
   * Date parts missing in `displayFormat` are kept from the current value
   * when the user types a date. A typed two-digit year resolves to the year
   * closest to the current value.
   * Defaults to `format`.
   * See {@link https://moment.github.io/luxon/#/formatting?id=table-of-tokens} for all available tokens.
   *
   * @since 6.0.0
   */
  @Prop() displayFormat?: string;

  @Watch('locale')
  @Watch('format')
  watchLocaleFormatHandler() {
    // Sync first, so typed text rejected for the previous format is revalidated
    this.syncInputText();
    this.onInput(this.value);
  }

  @Watch('displayFormat')
  watchDisplayFormatHandler() {
    // Only the text changes, so revalidate without emitting `valueChange`
    this.syncInputText();
    this.validateValue(this.value);
  }

  /**
   * Required attribute.
   */
  @Prop() required?: boolean;

  @Watch('required')
  onRequiredChange() {
    void revalidate(this);
  }

  /**
   * Helper text below the input field.
   */
  @Prop() helperText?: string;

  /**
   * Label of the input field.
   */
  @Prop() label?: string;

  /**
   * ARIA label for the calendar icon button.
   * Will be set as aria-label on the nested HTML button element.
   */
  @Prop() ariaLabelCalendarButton?: string = 'Open calendar';

  /**
   * Error text below the input field.
   */
  @Prop({ reflect: true }) invalidText?: string;

  /**
   * Readonly attribute.
   */
  @Prop() readonly: boolean = false;

  /**
   * Disabled attribute.
   */
  @Prop() disabled: boolean = false;

  /**
   * Info text below the input field.
   */
  @Prop() infoText?: string;

  /**
   * Warning text below the input field.
   */
  @Prop() warningText?: string;

  /**
   * Valid text below the input field.
   */
  @Prop() validText?: string;

  /**
   * Show text as tooltip.
   */
  @Prop() showTextAsTooltip?: boolean;

  /**
   * I18n string for the error message when the date is not parsable.
   */
  @Prop({ attribute: 'i18n-error-date-unparsable' }) i18nErrorDateUnparsable =
    'Date is not valid';

  /**
   * Shows week numbers displayed on the left side of the date picker.
   */
  @Prop() showWeekNumbers = false;

  /**
   * The index of the day the week starts on, as a 0-based index into Luxon's
   * `Info.weekdays()` array. That array is always ordered Monday-first
   * regardless of locale, so 0 is Monday, 1 is Tuesday and 6 is Sunday.
   * E.g. weekStartIndex = 6 results in starting the week on Sunday.
   */
  @Prop() weekStartIndex = 0;

  /**
   * ARIA label for the previous month icon button.
   * Will be set as aria-label on the nested HTML button element.
   */
  @Prop() ariaLabelPreviousMonthButton?: string = 'Previous month';

  /**
   * ARIA label for the next month icon button.
   * Will be set as aria-label on the nested HTML button element.
   */
  @Prop() ariaLabelNextMonthButton?: string = 'Next month';

  /**
   * If false, pressing Enter will submit the form (if inside a form).
   * Set to true to suppress submit on Enter.
   */
  @Prop({ reflect: true }) suppressSubmitOnEnter: boolean = false;

  /**
   * Text alignment within the date input. 'start' aligns the text to the start of the input, 'end' aligns the text to the end of the input.
   */
  @Prop() textAlignment: 'start' | 'end' = 'start';

  /**
   * Enable Popover API rendering for dropdown.
   *
   * @default false
   */
  @Prop() enableTopLayer: boolean = false;

  /**
   * If true, changes require clicking confirm.
   * Cancel, Escape or clicking outside all discard pending selections.
   *
   * If false, changes are applied immediately without requiring confirmation.
   *
   * @since 6.0.0
   */
  @Prop() requireConfirmation: boolean = false;

  /**
   * Text of the confirm button shown when `requireConfirmation` is enabled.
   *
   * @since 6.0.0
   */
  @Prop({ attribute: 'i18n-confirm' }) i18nConfirm: string = 'Confirm';

  /**
   * Text of the cancel button shown when `requireConfirmation` is enabled.
   *
   * @since 6.0.0
   */
  @Prop({ attribute: 'i18n-cancel' }) i18nCancel: string = 'Cancel';

  /**
   * Value change event. Emitted when the input value changes.
   *
   * @breaking-change 6.0.0 Emit timing changed with `requireConfirmation`
   */
  @Event({ cancelable: false }) valueChange!: EventEmitter<string | undefined>;

  /**
   * Validation state change event. Emitted when the validation state changes.
   */
  @Event() validityStateChange!: EventEmitter<DateInputValidityState>;

  /** @internal */
  @Event() ixFocus!: EventEmitter<void>;

  /** @internal */
  @Event() ixBlur!: EventEmitter<void>;
  /**
   * Change event. Emitted when the date input loses focus and the value has changed.
   */
  @Event() ixChange!: EventEmitter<string | undefined>;
  @State() show = false;
  @State() from?: string | null = null;
  @State() isInputInvalid = false;
  @State() isInvalid = false;
  @State() isValid = false;
  @State() isInfo = false;
  @State() isWarning = false;
  @State() focus = false;
  @State() inputText = '';

  private readonly dateDisplayFormat = new DateDisplayFormat(this);
  private readonly slotStartRef = makeRef<HTMLDivElement>();
  private readonly slotEndRef = makeRef<HTMLDivElement>();
  private readonly datepickerRef = makeRef<HTMLIxDatePickerElement>();
  override readonly ariaPolicy = fieldAriaPolicy;
  private readonly inputElementRef = makeRef<HTMLInputElement>(this.ariaTarget);
  private readonly dropdownElementRef = makeRef<HTMLIxDropdownElement>();

  private classObserver?: ClassMutationObserver;

  public initialValue?: string;

  public invalidReason?: string;

  public touched = false;

  private readonly inputBlur = createPickerInputBlur({
    isPickerOpen: () => this.show,
    onLeave: () => this.onInputBlur(),
  });

  public validityTracker: PickerValidityStateTracker =
    createPickerValidityStateTracker();

  private disposableChangesAndVisibilityObservers?: DisposableChangesAndVisibilityObservers;

  updateFormInternalValue(value: string | undefined): void {
    if (value) {
      this.formInternals.setFormValue(value);
    } else {
      this.formInternals.setFormValue(null);
    }
    this.value = value;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (isServer) return;
    this.classObserver = createClassMutationObserver(this.hostElement, () =>
      this.checkClassList()
    );

    this.disposableChangesAndVisibilityObservers =
      addDisposableChangesAndVisibilityObservers(
        this.hostElement,
        this.updatePaddings.bind(this)
      );
  }

  override componentWillLoad(): void {
    if (!isServer) this.onInput(this.value);
    this.checkClassList();
    if (!isServer) this.updateFormInternalValue(this.value);
    this.initialValue = this.value;
    this.syncInputText();
  }

  private updatePaddings() {
    adjustPaddingForStartAndEnd(
      this.slotStartRef.current,
      this.slotEndRef.current,
      this.inputElementRef.current
    );
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.classObserver?.destroy();
    this.disposableChangesAndVisibilityObservers?.();
  }

  private applyPickedDate(from?: string) {
    // onInput can refocus the input and reset initialValue.
    const hasValueChanged = this.initialValue !== from;
    this.onInput(from);
    if (hasValueChanged) {
      this.ixChange.emit(from);
      this.initialValue = from;
    }
  }

  private onInputBlur() {
    this.touched = true;
    onInputBlurWithChange(this, this.inputElementRef.current, this.value);
    this.emitValidityStateChangeIfChanged();

    if (!this.isInputInvalid) {
      this.syncInputText();
    }
  }

  private discardPendingSelection() {
    this.datepickerRef.current?.discardPendingSelection();
  }

  @Watch('value')
  watchValue() {
    // Keep the text while the user is typing it, otherwise it would be
    // reformatted on every keystroke
    if (!this.dateDisplayFormat.isTypedValue(this.value)) {
      this.syncInputText();
    }
  }

  private syncInputText() {
    this.inputText = this.dateDisplayFormat.toText();
  }

  private onTextInput(text: string) {
    this.inputText = text;
    void this.onInput(this.dateDisplayFormat.toValue(text));
  }

  /** @internal */
  @Method()
  hasValidValue(): Promise<boolean> {
    return Promise.resolve(!!this.value);
  }

  /** @internal */
  @Method()
  getAssociatedFormElement(): Promise<HTMLFormElement | null> {
    return Promise.resolve(this.formInternals.form);
  }

  async onInput(value: string | undefined) {
    this.value = value;
    if (!this.validateValue(value)) {
      return;
    }

    if (value && !this.isInputInvalid) {
      this.closeDropdown();

      if (hasKeyboardMode()) {
        this.inputElementRef.current?.focus();
      }
    }

    this.valueChange.emit(value);
  }

  /**
   * Updates the validation state, picker state and form value for `value`.
   * Returns `false` if `value` cannot be validated without `format`.
   */
  private validateValue(value: string | undefined): boolean {
    if (!value) {
      this.isInputInvalid = false;
      this.invalidReason = undefined;
      this.from = value;
      void this.emitValidityStateChangeIfChanged();
      this.updateFormInternalValue(value);
      return true;
    }

    if (!this.format) {
      return false;
    }

    const date = this.dateDisplayFormat.parseValue(value);
    const minDate = parseWithLocale(this.minDate, this.format, this.locale);
    const maxDate = parseWithLocale(this.maxDate, this.format, this.locale);

    this.isInputInvalid = !date.isValid || date < minDate || date > maxDate;

    if (this.isInputInvalid) {
      this.invalidReason = date.invalidReason ?? undefined;
      this.from = undefined;
    } else {
      this.from = value;
      this.updateFormInternalValue(value);
    }

    void this.emitValidityStateChangeIfChanged();
    return true;
  }

  onCalenderClick(event: Event) {
    handleIconClick(
      event,
      this.show,
      () => this.openDropdown(),
      this.inputElementRef
    );
  }

  async openDropdown() {
    return openDropdownUtil(this.dropdownElementRef);
  }

  async closeDropdown() {
    return closeDropdownUtil(this.dropdownElementRef);
  }

  private checkClassList() {
    this.isInvalid = this.hostElement.classList.contains('ix-invalid');
  }

  private handleInputKeyDown(event: KeyboardEvent) {
    handleSubmitOnEnterKeydown(
      event,
      this.suppressSubmitOnEnter,
      this.formInternals.form
    );
  }

  private renderInput() {
    return (
      <div class="input-wrapper">
        <SlotStart
          slotStartRef={this.slotStartRef}
          onSlotChange={() => this.updatePaddings()}
        ></SlotStart>
        <input
          aria-haspopup="true"
          aria-label={this.label}
          {...this.controlAria}
          autoComplete="off"
          class={{
            'is-invalid': this.showInputInvalid,
          }}
          disabled={this.disabled}
          readOnly={this.readonly}
          readonly={this.readonly}
          required={this.required}
          ref={this.inputElementRef}
          type="text"
          value={this.inputText}
          placeholder={this.placeholder}
          name={this.name}
          onInput={(event) => {
            const target = event.target as HTMLInputElement;
            this.onTextInput(target.value);
          }}
          onClick={(event) => {
            if (this.show) {
              event.stopPropagation();
              event.preventDefault();
            }
          }}
          onFocus={() => {
            this.inputBlur.onFocus();
            onInputFocus(this, this.value);
            this.ixFocus.emit();
          }}
          onBlur={() => this.inputBlur.onBlur()}
          onKeyDown={(event) => this.handleInputKeyDown(event)}
          style={{
            textAlign: this.textAlignment,
          }}
        ></input>
        <SlotEnd
          slotEndRef={this.slotEndRef}
          onSlotChange={() => this.updatePaddings()}
        >
          <ix-icon-button
            tabindex={-1}
            ref={(ref) => forceTabIndex(ref, -1)}
            aria-label={this.ariaLabelCalendarButton}
            data-testid="open-calendar"
            class={{ 'calendar-hidden': this.disabled || this.readonly }}
            variant="subtle-tertiary"
            size="16"
            icon={iconCalendar}
            aria-expanded={a11yBoolean(this.show)}
            // Keep focus in the field, opening the picker does not leave it
            onMouseDown={(event) => event.preventDefault()}
            onClick={(event) => this.onCalenderClick(event)}
          ></ix-icon-button>
        </SlotEnd>
      </div>
    );
  }

  private get showInputInvalid(): boolean {
    return shouldShowInputInvalid(this.isInputInvalid, this.formInternals);
  }

  @HookValidationLifecycle()
  hookValidationLifecycle({
    isInfo,
    isInvalid,
    isInvalidByRequired,
    isValid,
    isWarning,
  }: ValidationResults) {
    this.isInvalid = isInvalid || isInvalidByRequired || this.showInputInvalid;
    this.isInfo = isInfo;
    this.isValid = isValid;
    this.isWarning = isWarning;
  }

  private emitValidityStateChangeIfChanged() {
    return emitPickerValidityState(this);
  }

  /** @internal */
  @Method()
  getValidityState(): Promise<ValidityState> {
    return Promise.resolve(
      createValidityState(this.isInputInvalid, !!this.required, this.value)
    );
  }

  /**
   * Get the native input element
   */
  @Method()
  getNativeInputElement(): Promise<HTMLInputElement> {
    return this.inputElementRef.waitForCurrent();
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
    await this.closeDropdown();
    this.inputBlur.onFocus();
    this.touched = false;
    this.initialValue = '';
    this.isInputInvalid = false;
    this.invalidReason = undefined;
    this.validityTracker = createPickerValidityStateTracker();
    this.from = '';
    resetInputValidation(this, input);
    const wasEmpty = this.value === '';
    this.updateFormInternalValue('');
    // The value watcher emits for changed values; empty fields need an event too.
    if (wasEmpty) {
      this.valueChange.emit('');
    }
    await revalidate(this);
  }

  getPickerElement(): MakeRef<HTMLIxDropdownElement> | null {
    return this.dropdownElementRef;
  }

  override render() {
    const invalidText = getValidationText(
      this.isInputInvalid,
      this.invalidText,
      this.i18nErrorDateUnparsable
    );

    return (
      <Host
        class={{
          disabled: this.disabled,
          readonly: this.readonly,
          active: this.show,
        }}
        onFocusout={(e: FocusEvent) => {
          const relatedTarget = e.relatedTarget as Node;

          // Related target might be null during rerenders, which would cause the dropdown to close unexpectedly
          if (!relatedTarget) {
            return;
          }

          this.closeDropdown();
        }}
      >
        <ix-field-wrapper
          label={this.label}
          helperText={this.helperText}
          isInvalid={this.isInvalid}
          invalidText={invalidText}
          infoText={this.infoText}
          isInfo={this.isInfo}
          isWarning={this.isWarning}
          warningText={this.warningText}
          isValid={this.isValid}
          validText={this.validText}
          showTextAsTooltip={this.showTextAsTooltip}
          required={this.required}
          controlRef={this.inputElementRef}
        >
          {this.renderInput()}
        </ix-field-wrapper>
        <ix-dropdown
          data-testid="date-dropdown"
          trigger={this.inputElementRef.waitForCurrent()}
          ref={this.dropdownElementRef}
          closeBehavior="outside"
          enableTopLayer={this.enableTopLayer}
          suppressOverflowBehavior
          show={this.show}
          onShowChanged={(event) => {
            this.show = event.detail;

            if (!this.show) {
              if (this.requireConfirmation) {
                this.discardPendingSelection();
              }
              this.inputBlur.onPickerClosed();
            }
          }}
          focusTrapOptions={{
            targetElement: this.datepickerRef,
            trapFocusInShadowDom: true,
          }}
          callbackFocusElement={async () => {
            this.datepickerRef.current?.focusActiveDay();
            return true;
          }}
          keyboardActivationKeys={['ArrowUp', 'ArrowDown']}
        >
          <ix-date-picker
            ref={this.datepickerRef}
            format={this.format}
            locale={this.locale}
            singleSelection
            from={this.from ?? ''}
            minDate={this.minDate}
            maxDate={this.maxDate}
            onDateChange={(event) => {
              event.stopPropagation();
              // With requireConfirmation the value is applied on dateSelect
              if (!this.requireConfirmation) {
                this.applyPickedDate(event.detail.from);
              }
            }}
            onDateRangeChange={(event) => event.stopPropagation()}
            requireConfirmation={this.requireConfirmation}
            i18nConfirm={this.i18nConfirm}
            i18nCancel={this.i18nCancel}
            onDateSelect={(event) => {
              event.stopPropagation();
              if (this.requireConfirmation) {
                this.applyPickedDate(event.detail.from);
              }
              this.closeDropdown();
            }}
            onDateCancel={(event) => {
              event.stopPropagation();
              this.closeDropdown();
            }}
            showWeekNumbers={this.showWeekNumbers}
            weekStartIndex={this.weekStartIndex}
            ariaLabelNextMonthButton={this.ariaLabelNextMonthButton}
            ariaLabelPreviousMonthButton={this.ariaLabelPreviousMonthButton}
            embedded
          ></ix-date-picker>
        </ix-dropdown>
      </Host>
    );
  }
}
