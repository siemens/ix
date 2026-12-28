/*
 * SPDX-FileCopyrightText: 2025 Siemens AG
 * SPDX-License-Identifier: MIT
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
import { DateTime } from 'luxon';
import { formatWithLocale } from '../utils/datetime/date-time-locale';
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
} from '../input/input.util';
import {
  getTimeConstraintsOnDay,
  isTimeWithinConstraints,
} from '../time-picker/time-picker-constraints';
import {
  ClassMutationObserver,
  HookValidationLifecycle,
  IxInputFieldComponent,
  ValidationResults,
  checkFieldClasses,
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
import { DateTimeInputValidityState } from './datetime-input.types';
import {
  getLuxonDateOnlyFormatMask,
  getLuxonDatePrefixWithLiteralMask,
  getLuxonTimeFormatMask,
} from '../utils/datetime/luxon-datetime-format-masks';
import { a11yBoolean } from '../utils/a11y';
import { DefaultMixins } from '../utils/internal/component';
import {
  InputPickerMixin,
  InputPickerMixinContract,
} from '../utils/internal/mixins/input/input-picker.mixin';

/**
 * Text input for entering and validating a combined date and time value.
 *
 * @documentation https://ix.siemens.io/docs/components/input-date-time/guide.md
 * @since 5.0.0
 * @form-ready
 *
 * @slot start - Element will be displayed at the start of the input
 * @slot end - Element will be displayed at the end of the input
 */

@Component({
  tag: 'ix-datetime-input',
  styleUrl: 'datetime-input.scss',
  shadow: {
    delegatesFocus: true,
  },
  formAssociated: true,
})
export class DatetimeInput
  extends Mixin(...DefaultMixins, InputPickerMixin)
  implements IxInputFieldComponent<string | undefined>, InputPickerMixinContract
{
  @Element() override hostElement!: HTMLIxDatetimeInputElement;
  @AttachInternals() formInternals!: ElementInternals;

  /** Name of the form control for form submission */
  @Prop({ reflect: true }) name?: string;

  /** Placeholder text when input is empty */
  @Prop({ reflect: true }) placeholder?: string;

  /** Value in `format` (e.g., "2026/01/21 13:07:04" for default format) */
  @Prop({ reflect: true, mutable: true }) value?: string = '';

  /**
   * Luxon date and time format of `value`, `minDate`, `maxDate` and emitted values
   * (e.g., 'yyyy/LL/dd HH:mm:ss' → "2026/01/20 13:07:04").
   *
   * See {@link https://moment.github.io/luxon/#/formatting?id=table-of-tokens} for all available tokens.
   */
  @Prop() format: string = 'yyyy/LL/dd HH:mm:ss';

  /**
   * Luxon date and time format used to display and type the value in the input field.
   * `value`, `minDate`, `maxDate` and emitted values keep using `format`,
   * e.g. `format="yyyy/LL/dd HH:mm:ss"` with `displayFormat="yy/LL/dd HH:mm"`
   * displays a two-digit year without losing the century of the value.
   * Date and time parts missing in `displayFormat`, like seconds, are kept
   * from the current value when the user types a date. A typed two-digit
   * year resolves to the year closest to the current value.
   * Defaults to `format`.
   *
   * See {@link https://moment.github.io/luxon/#/formatting?id=table-of-tokens} for all available tokens.
   *
   * @since 6.0.0
   */
  @Prop() displayFormat?: string;

  /** Locale for date/time formatting (e.g., 'en-US', 'de-DE') */
  @Prop() locale?: string;

  @Watch('locale')
  @Watch('format')
  watchLocaleFormatPropHandler() {
    // Sync first, so typed text rejected for the previous format is revalidated
    this.syncInputText();
    this.onInput(this.value);
  }

  @Watch('displayFormat')
  watchDisplayFormatPropHandler() {
    // Only the text changes, so revalidate without emitting `valueChange`
    this.syncInputText();
    this.validateValue(this.value);
  }

  /** Whether the field is required */
  @Prop() required: boolean = false;

  @Watch('required')
  onRequiredChange() {
    void revalidate(this);
  }

  /** Whether the input is disabled */
  @Prop() disabled: boolean = false;

  /** Whether the input is read-only (calendar icon hidden) */
  @Prop() readonly: boolean = false;

  /** Minimum allowed date (matching format or date-only, e.g., "2026/01/20") */
  @Prop() minDate?: string;

  /** Maximum allowed date (matching format or date-only, e.g., "2026/12/31") */
  @Prop() maxDate?: string;

  /**
   * Earliest selectable time (tokens matching the time portion of `format`). Invalid non-empty values are ignored.
   *
   * @since 5.0.0
   */
  @Prop() minTime?: string;

  /**
   * Latest selectable time (tokens matching the time portion of `format`). Invalid non-empty values are ignored.
   *
   * @since 5.0.0
   */
  @Prop() maxTime?: string;

  /** Label text displayed above the input */
  @Prop() label?: string;

  /** Helper text displayed below the input */
  @Prop() helperText?: string;

  /** Validation message for invalid state */
  @Prop({ reflect: true }) invalidText?: string;

  /** Informational message */
  @Prop() infoText?: string;

  /** Warning message */
  @Prop() warningText?: string;

  /** Success/valid message */
  @Prop() validText?: string;

  /** Show helper text as tooltip instead of below input */
  @Prop() showTextAsTooltip: boolean = false;

  /** Error message when datetime cannot be parsed */
  @Prop() i18nErrorDateTimeUnparsable: string = 'Date time is not valid';

  /**
   * Text for done button in picker (prop name matches datetime-picker)
   *
   * @breaking-change 6.0.0 Default changed from `Confirm` to `Done`
   */
  @Prop() i18nDone: string = 'Done';

  /**
   * Text for confirm button in picker when `requireConfirmation` is enabled
   *
   * @since 6.0.0
   */
  @Prop({ attribute: 'i18n-confirm' }) i18nConfirm: string = 'Confirm';

  /**
   * Text for cancel button in picker when `requireConfirmation` is enabled
   *
   * @since 6.0.0
   */
  @Prop({ attribute: 'i18n-cancel' }) i18nCancel: string = 'Cancel';

  /** Header text for time picker section */
  @Prop() i18nTime: string = 'Time';

  /** ARIA label for previous month navigation button */
  @Prop() ariaLabelPreviousMonthButton?: string = 'Previous month';

  /** ARIA label for next month navigation button */
  @Prop() ariaLabelNextMonthButton?: string = 'Next month';

  /**
   * ARIA label for the calendar icon button
   * Will be set as aria-label on the nested HTML button element
   */
  @Prop() ariaLabelCalendarButton?: string = 'Toggle calendar';

  /** Show week numbers in date picker */
  @Prop() showWeekNumbers: boolean = false;

  /** First day of week (0=Sunday, 1=Monday, etc.) */
  @Prop() weekStartIndex: number = 0;

  /** Prevent form submission when Enter is pressed */
  @Prop({ reflect: true }) suppressSubmitOnEnter: boolean = false;

  /** Text alignment within the input field */
  @Prop() textAlignment: 'start' | 'end' = 'start';

  /**
   * Enable Popover API rendering for dropdown.
   */
  @Prop() enableTopLayer: boolean = false;

  /**
   * If true, a date and time picked in the dropdown are only applied after the
   * user confirms them with the confirm button. The cancel button, pressing
   * Escape or clicking outside the dropdown discards the pending selection.
   *
   * @since 6.0.0
   */
  @Prop() requireConfirmation: boolean = false;

  /**
   * Emitted when the datetime value changes. Payload is in `format` or undefined
   *
   * @breaking-change 6.0.0 Emit timing changed for picker selections
   */
  @Event() valueChange!: EventEmitter<string | undefined>;

  /** Emitted when validation state changes */
  @Event() validityStateChange!: EventEmitter<DateTimeInputValidityState>;

  /** Emitted when the input receives focus */
  @Event() ixFocus!: EventEmitter<void>;

  /** Emitted when the input loses focus */
  @Event() ixBlur!: EventEmitter<void>;

  /**
   * Emitted when the date/time value changes via user interaction.
   *
   * Fires in two scenarios:
   * - When the input loses focus (blur) and the value has changed
   * - When the picker closes after the value was changed in it, or on
   *   Confirm when `requireConfirmation` is enabled
   *
   * Does NOT fire when:
   * - The picker is opened/closed without changing the value
   * - The input is blurred without modifying the value
   * - The value is changed programmatically via the value property
   *
   * @breaking-change 6.0.0 Emitted once when the picker closes, or on Confirm with `requireConfirmation`
   */
  @Event() ixChange!: EventEmitter<string | undefined>;

  @State() isInputInvalid: boolean = false;

  @State() isInvalid: boolean = false;

  @State() isValid: boolean = false;

  @State() isInfo: boolean = false;

  @State() isWarning: boolean = false;

  private readonly slotStartRef = makeRef<HTMLDivElement>();
  private readonly slotEndRef = makeRef<HTMLDivElement>();
  private readonly inputElementRef = makeRef<HTMLInputElement>();
  private readonly dropdownElementRef = makeRef<HTMLIxDropdownElement>();
  private readonly datetimePickerRef = makeRef<HTMLIxDatetimePickerElement>();

  @State() show: boolean = false;

  @State() from?: string | null = null;

  @State() time?: string | null = null;

  @State() inputText = '';

  private readonly dateDisplayFormat = new DateDisplayFormat(this);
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

  @Watch('value')
  watchValuePropHandler(newValue: string) {
    this.onInput(newValue);

    // Keep the text while the user is typing it, otherwise it would be
    // reformatted on every keystroke
    if (!this.dateDisplayFormat.isTypedValue(this.value)) {
      this.syncInputText();
    }
  }

  @Watch('minTime')
  watchMinTimePropHandler() {
    this.revalidateCurrentValue();
  }

  @Watch('maxTime')
  watchMaxTimePropHandler() {
    this.revalidateCurrentValue();
  }

  private get dateOnlyFormat(): string {
    return getLuxonDateOnlyFormatMask(this.format);
  }

  private get timeOnlyFormat(): string {
    return getLuxonTimeFormatMask(this.format);
  }

  private syncInputText() {
    this.inputText = this.dateDisplayFormat.toText();
  }

  private onTextInput(text: string) {
    this.inputText = text;
    this.onInput(this.dateDisplayFormat.toValue(text));
  }

  private syncPickerState() {
    if (!this.value) {
      this.from = null;
      this.time = null;
      return;
    }

    const dateTime = this.dateDisplayFormat.parseValue(this.value);

    if (dateTime.isValid) {
      this.from = formatWithLocale(dateTime, this.dateOnlyFormat, this.locale);
      this.time = formatWithLocale(dateTime, this.timeOnlyFormat, this.locale);
    } else {
      this.from = null;
      this.time = null;
    }
  }

  async onInput(value: string | undefined) {
    this.value = value;
    if (this.validateValue(value)) {
      this.valueChange.emit(value);
    }
  }

  /**
   * Updates the validation state, picker state and form value for `value`.
   * Returns `false` if `value` cannot be validated without `format`.
   */
  private validateValue(value: string | undefined): boolean {
    if (!value) {
      this.isInputInvalid = false;
      this.invalidReason = undefined;
      this.from = null;
      this.time = null;
      this.emitValidityStateChangeIfChanged();
      this.formInternals.setFormValue(null);
      return true;
    }

    if (!this.format) {
      return false;
    }

    const dateTime = this.dateDisplayFormat.parseValue(value);

    const validationResult = this.computeConstraintValidation(dateTime);

    this.isInputInvalid = validationResult.isInvalid;
    this.invalidReason = validationResult.reason;

    if (dateTime.isValid) {
      this.from = formatWithLocale(dateTime, this.dateOnlyFormat, this.locale);
      this.time = formatWithLocale(dateTime, this.timeOnlyFormat, this.locale);
    } else {
      this.from = null;
      this.time = null;
    }

    if (this.isInputInvalid) {
      this.formInternals.setFormValue(null);
    } else {
      this.formInternals.setFormValue(value);
    }

    this.emitValidityStateChangeIfChanged();
    return true;
  }

  private parseConstraintDate(
    dateString: string | undefined,
    boundary: 'start' | 'end'
  ): DateTime | null {
    if (!dateString) {
      return null;
    }

    const localeOpts = { locale: this.locale };

    let parsed = DateTime.fromFormat(dateString, this.format, localeOpts);

    if (!parsed.isValid) {
      parsed = DateTime.fromFormat(dateString, this.dateOnlyFormat, localeOpts);
    }

    if (!parsed.isValid) {
      const datePrefixFormat = getLuxonDatePrefixWithLiteralMask(this.format);
      if (datePrefixFormat) {
        parsed = DateTime.fromFormat(dateString, datePrefixFormat, localeOpts);
      }
    }

    if (!parsed.isValid) {
      return null;
    }

    return boundary === 'start' ? parsed.startOf('day') : parsed.endOf('day');
  }

  private formatPickerConstraintDate(
    dateString: string | undefined
  ): string | undefined {
    // Reformatting can lose the century or use digits Luxon cannot parse back,
    // so keep a bound the picker can already read
    if (
      dateString &&
      DateTime.fromFormat(dateString, this.dateOnlyFormat, {
        locale: this.locale,
      }).isValid
    ) {
      return dateString;
    }

    const parsed = this.parseConstraintDate(dateString, 'start');
    return parsed
      ? formatWithLocale(parsed, this.dateOnlyFormat, this.locale)
      : undefined;
  }

  private validateConstraints(
    dateTime: DateTime,
    minDateTime: DateTime | null,
    maxDateTime: DateTime | null,
    minTime: string | undefined,
    maxTime: string | undefined
  ): { isInvalid: boolean; reason: string | undefined } {
    const isFormatInvalid = !dateTime.isValid;
    const isBeforeMin = !!(
      minDateTime?.isValid &&
      dateTime.isValid &&
      dateTime < minDateTime
    );
    const isAfterMax = !!(
      maxDateTime?.isValid &&
      dateTime.isValid &&
      dateTime > maxDateTime
    );
    const isOutsideTimeWindow =
      dateTime.isValid &&
      !isTimeWithinConstraints(
        dateTime,
        minTime,
        maxTime,
        this.timeOnlyFormat,
        this.locale
      );

    const isInvalid =
      isFormatInvalid || isBeforeMin || isAfterMax || isOutsideTimeWindow;

    let reason: string | undefined;
    if (isBeforeMin) {
      reason = 'rangeUnderflow';
    } else if (isAfterMax) {
      reason = 'rangeOverflow';
    } else if (isOutsideTimeWindow) {
      reason = 'customError';
    } else if (isFormatInvalid) {
      reason = dateTime.invalidReason || undefined;
    }

    return { isInvalid, reason };
  }

  private computeConstraintValidation(dateTime: DateTime): {
    isInvalid: boolean;
    reason: string | undefined;
  } {
    const minDateTime = this.parseConstraintDate(this.minDate, 'start');
    const maxDateTime = this.parseConstraintDate(this.maxDate, 'end');
    const { minTime, maxTime } = getTimeConstraintsOnDay(
      { minTime: this.minTime, maxTime: this.maxTime },
      dateTime,
      minDateTime,
      maxDateTime
    );
    return this.validateConstraints(
      dateTime,
      minDateTime,
      maxDateTime,
      minTime,
      maxTime
    );
  }

  private revalidateCurrentValue() {
    if (!this.value || !this.format) {
      return;
    }

    const dateTime = this.dateDisplayFormat.parseValue(this.value);
    if (!dateTime.isValid) {
      return;
    }

    const validationResult = this.computeConstraintValidation(dateTime);

    this.isInputInvalid = validationResult.isInvalid;
    this.invalidReason = validationResult.reason;
    this.emitValidityStateChangeIfChanged();
  }

  private handleInputKeyDown(event: KeyboardEvent) {
    handleSubmitOnEnterKeydown(
      event,
      this.suppressSubmitOnEnter,
      this.formInternals.form
    );
  }

  private initPickerValues() {
    this.syncPickerState();

    // If no value is set, initialize picker to current datetime for better UX
    // (shows current time scrolled into view, but nothing is selected until user clicks)
    if (!this.value) {
      const now = DateTime.now();
      if (now.isValid) {
        this.from = formatWithLocale(now, this.dateOnlyFormat, this.locale);
        this.time = formatWithLocale(now, this.timeOnlyFormat, this.locale);
      }
    }
  }

  onCalendarClick(event: Event) {
    handleIconClick(
      event,
      this.show,
      () => this.openDropdown(),
      this.inputElementRef
    );
  }

  private async openDropdown() {
    this.initPickerValues();
    return openDropdownUtil(this.dropdownElementRef);
  }

  private async closeDropdown() {
    return closeDropdownUtil(this.dropdownElementRef);
  }

  updateFormInternalValue(value: string | undefined): void {
    if (value) {
      this.formInternals.setFormValue(value);
    } else {
      this.formInternals.setFormValue(null);
    }
  }

  /**
   * Returns whether the input has a value.
   * @internal
   */
  @Method()
  hasValidValue(): Promise<boolean> {
    return Promise.resolve(!!this.value);
  }

  /**
   * Returns the associated HTML form element.
   * @internal
   */
  @Method()
  getAssociatedFormElement(): Promise<HTMLFormElement | null> {
    return Promise.resolve(this.formInternals.form);
  }

  /**
   * Get the native input element
   * @internal
   */
  @Method()
  getNativeInputElement(): Promise<HTMLInputElement> {
    return this.inputElementRef.waitForCurrent();
  }

  /**
   * Focus the native input element
   * @internal
   */
  @Method()
  async focusInput(): Promise<void> {
    return (await this.getNativeInputElement()).focus();
  }

  /**
   * Returns whether the input field has been touched.
   * @internal
   */
  @Method()
  isTouched(): Promise<boolean> {
    return Promise.resolve(this.touched);
  }

  /**
   * Returns the validity state of the input.
   * @internal
   */
  @Method()
  getValidityState(): Promise<ValidityState> {
    return Promise.resolve(
      createValidityState(this.isInputInvalid, !!this.required, this.value)
    );
  }

  @Watch('isInputInvalid')
  async onInputValidationChange() {
    const { isInvalid, isInvalidByRequired } = checkFieldClasses(
      this.hostElement
    );
    this.isInvalid = isInvalid || isInvalidByRequired || this.showInputInvalid;

    const state = await this.getValidityState();
    const validityState: DateTimeInputValidityState = {
      valid: state.valid,
      valueMissing: state.valueMissing,
      rangeUnderflow: this.invalidReason === 'rangeUnderflow',
      rangeOverflow: this.invalidReason === 'rangeOverflow',
      typeMismatch: !!(
        this.invalidReason &&
        this.invalidReason !== 'rangeUnderflow' &&
        this.invalidReason !== 'rangeOverflow'
      ),
      customError: state.customError,
      badInput: state.badInput,
      patternMismatch: false,
      stepMismatch: state.stepMismatch,
      tooLong: state.tooLong,
      tooShort: state.tooShort,
      invalidReason: this.invalidReason,
    };
    this.validityStateChange.emit(validityState);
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

  private onInputBlur() {
    onInputBlurWithChange(this, this.inputElementRef.current, this.value);
    this.touched = true;
    this.emitValidityStateChangeIfChanged();

    if (!this.isInputInvalid) {
      this.syncInputText();
    }
  }

  private emitValidityStateChangeIfChanged() {
    return emitPickerValidityState(this);
  }

  private emitChange(value: string | undefined) {
    if (this.initialValue !== value) {
      this.ixChange.emit(value);
      this.initialValue = value;
    }
  }

  override connectedCallback(): void {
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
    this.onInput(this.value);

    this.checkClassList();
    this.updateFormInternalValue(this.value);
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
    this.classObserver?.destroy();
    this.disposableChangesAndVisibilityObservers?.();
  }

  private checkClassList() {
    this.isInvalid = this.hostElement.classList.contains('ix-invalid');
  }

  private readonly handleDateSelect = (event: CustomEvent) => {
    event.stopPropagation();
    const { from, time } = event.detail;

    // Without requireConfirmation the value was already applied on change
    if (this.requireConfirmation && !this.applyPickerDateTime(from, time)) {
      return;
    }

    this.closeDropdown();
  };

  /**
   * Applies every picker change while `requireConfirmation` is disabled.
   * `ixChange` follows when the dropdown closes, like a native change event.
   */
  private readonly handlePickerChange = async (event: CustomEvent) => {
    event.stopPropagation();
    if (this.requireConfirmation) {
      return;
    }

    const selection =
      await this.datetimePickerRef.current?.getCurrentSelection();

    this.applyPickerDateTime(selection?.from, selection?.time, false);
  };

  /** Returns whether the date and time were complete and valid. */
  private applyPickerDateTime(
    from?: string,
    time?: string,
    emitChange = true
  ): boolean {
    if (!from || !time) {
      return false;
    }

    const dateOnly = DateTime.fromFormat(from, this.dateOnlyFormat, {
      locale: this.locale,
    });
    const timeOnly = DateTime.fromFormat(time, this.timeOnlyFormat, {
      locale: this.locale,
    });

    if (!dateOnly.isValid || !timeOnly.isValid) {
      return false;
    }

    const dateTimeCombined = dateOnly.set({
      hour: timeOnly.hour,
      minute: timeOnly.minute,
      second: timeOnly.second,
      millisecond: timeOnly.millisecond,
    });

    const displayValue = formatWithLocale(
      dateTimeCombined,
      this.format,
      this.locale
    );
    this.onInput(displayValue);
    if (emitChange) {
      this.emitChange(displayValue);
    }

    return true;
  }

  getPickerElement(): MakeRef<HTMLIxDropdownElement> | null {
    return this.dropdownElementRef;
  }

  private renderInput() {
    return (
      <div class="input-wrapper">
        <SlotStart
          slotStartRef={this.slotStartRef}
          onSlotChange={() => this.updatePaddings()}
        ></SlotStart>
        <input
          autoComplete="off"
          class={{
            'is-invalid': this.showInputInvalid,
          }}
          disabled={this.disabled}
          name={this.name}
          placeholder={this.placeholder}
          readonly={this.readonly}
          ref={this.inputElementRef}
          required={this.required}
          style={{
            textAlign: this.textAlignment,
          }}
          type="text"
          value={this.inputText}
          onBlur={() => this.inputBlur.onBlur()}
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
          onInput={(event) => {
            const target = event.target as HTMLInputElement;
            this.onTextInput(target.value);
          }}
          onKeyDown={(event) => this.handleInputKeyDown(event)}
        ></input>
        <SlotEnd
          slotEndRef={this.slotEndRef}
          onSlotChange={() => this.updatePaddings()}
        >
          <ix-icon-button
            aria-label={this.ariaLabelCalendarButton}
            aria-expanded={a11yBoolean(this.show)}
            tabindex={-1}
            class={{ 'calendar-hidden': this.disabled || this.readonly }}
            variant="subtle-tertiary"
            icon={iconCalendar}
            size="16"
            // Keep focus in the field, opening the picker does not leave it
            onMouseDown={(event) => event.preventDefault()}
            onClick={(event) => this.onCalendarClick(event)}
          ></ix-icon-button>
        </SlotEnd>
      </div>
    );
  }

  override render() {
    const invalidText = getValidationText(
      this.isInputInvalid,
      this.invalidText,
      this.i18nErrorDateTimeUnparsable
    );

    return (
      <Host
        class={{
          disabled: this.disabled,
          readonly: this.readonly,
          active: this.show,
        }}
      >
        <ix-field-wrapper
          controlRef={this.inputElementRef}
          helperText={this.helperText}
          infoText={this.infoText}
          invalidText={invalidText}
          isInfo={this.isInfo}
          isInvalid={this.isInvalid}
          isValid={this.isValid}
          isWarning={this.isWarning}
          label={this.label}
          required={this.required}
          showTextAsTooltip={this.showTextAsTooltip}
          validText={this.validText}
          warningText={this.warningText}
        >
          {this.renderInput()}
        </ix-field-wrapper>
        <ix-dropdown
          class="datetime-dropdown"
          closeBehavior="outside"
          data-testid="datetime-dropdown"
          enableTopLayer={this.enableTopLayer}
          ref={this.dropdownElementRef}
          show={this.show}
          suppressOverflowBehavior
          trigger={this.inputElementRef.waitForCurrent()}
          onShowChanged={(event) => {
            this.show = event.detail;

            if (!this.show) {
              this.datetimePickerRef.current?.discardPendingSelection();
              this.emitChange(this.value);
              this.inputBlur.onPickerClosed();
            }
          }}
          focusTrapOptions={{
            targetElement: this.datetimePickerRef,
            trapFocusInShadowDom: true,
          }}
          callbackFocusElement={async () => {
            const datetimePicker = this.datetimePickerRef.current;
            if (datetimePicker) {
              const datePickerElement =
                await datetimePicker.getDatepickerElement();
              datePickerElement?.focusActiveDay();
            }
            return true;
          }}
          keyboardActivationKeys={['ArrowUp', 'ArrowDown']}
        >
          <ix-datetime-picker
            ariaLabelNextMonthButton={this.ariaLabelNextMonthButton}
            ariaLabelPreviousMonthButton={this.ariaLabelPreviousMonthButton}
            dateFormat={this.dateOnlyFormat}
            embedded
            from={this.from ?? ''}
            i18nDone={this.i18nDone}
            i18nConfirm={this.i18nConfirm}
            i18nCancel={this.i18nCancel}
            requireConfirmation={this.requireConfirmation}
            i18nTime={this.i18nTime}
            locale={this.locale}
            maxDate={this.formatPickerConstraintDate(this.maxDate)}
            maxTime={this.maxTime}
            minDate={this.formatPickerConstraintDate(this.minDate)}
            minTime={this.minTime}
            ref={this.datetimePickerRef}
            showWeekNumbers={this.showWeekNumbers}
            singleSelection
            time={this.time ?? ''}
            timeFormat={this.timeOnlyFormat}
            weekStartIndex={this.weekStartIndex}
            onDateSelect={this.handleDateSelect}
            onDateChange={this.handlePickerChange}
            onTimeChange={this.handlePickerChange}
            onDateCancel={(event) => {
              event.stopPropagation();
              this.closeDropdown();
            }}
          ></ix-datetime-picker>
        </ix-dropdown>
      </Host>
    );
  }
}
