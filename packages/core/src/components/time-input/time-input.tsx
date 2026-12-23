/*
 * SPDX-FileCopyrightText: 2025 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { iconClock } from '@siemens/ix-icons/icons';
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
import { IxTimePickerCustomEvent } from '../../components';
import { SlotEnd, SlotStart } from '../input/input.fc';
import {
  DisposableChangesAndVisibilityObservers,
  PickerValidityStateTracker,
  addDisposableChangesAndVisibilityObservers,
  adjustPaddingForStartAndEnd,
  createPickerValidityStateTracker,
  emitPickerValidityState,
  handleSubmitOnEnterKeydown,
  onEnterKeyChangeEmit,
  onInputBlurWithChange,
} from '../input/input.util';
import { isTimeWithinConstraints } from '../time-picker/time-picker-constraints';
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
import { DefaultMixins, isServer } from '../utils/internal/component';
import {
  AriaRoutingMixin,
  fieldAriaPolicy,
} from '../utils/internal/mixins/accessibility/aria-routing.mixin';
import {
  InputPickerMixin,
  InputPickerMixinContract,
} from '../utils/internal/mixins/input/input-picker.mixin';
import { parseWithLocale } from '../utils/datetime/date-time-locale';
import { MakeRef, makeRef } from '../utils/make-ref';
import { requestAnimationFrameNoNgZone } from '../utils/requestAnimationFrame';
import type { TimeInputValidityState } from './time-input.types';
import { a11yBoolean, forceTabIndex } from '../utils/a11y';

/**
 * Text input for entering and validating a time value.
 *
 * @documentation https://ix.siemens.io/docs/components/input-time/guide.md
 * @figma-main-component-id 68801:5742
 * @form-ready
 * @slot start - Element will be displayed at the start of the input
 * @slot end - Element will be displayed at the end of the input
 */
@Component({
  tag: 'ix-time-input',
  styleUrl: 'time-input.scss',
  shadow: {
    delegatesFocus: true,
  },
  formAssociated: true,
})
export class TimeInput
  extends Mixin(...DefaultMixins, InputPickerMixin, AriaRoutingMixin)
  implements IxInputFieldComponent<string>, InputPickerMixinContract
{
  @Element() override hostElement!: HTMLIxTimeInputElement;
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
  @Prop({ reflect: true, mutable: true }) value: string = '';

  @Watch('value') watchValuePropHandler(newValue: string) {
    if (isServer) return;
    this.onInput(newValue);
  }

  /**
   * Format of time string.
   * See {@link https://moment.github.io/luxon/#/formatting?id=table-of-tokens} for all available tokens.
   */
  @Prop() format: string = 'TT';

  /**
   * Earliest selectable time (`format` tokens). Invalid non-empty values are ignored.
   *
   * @since 5.0.0
   */
  @Prop() minTime?: string;

  /**
   * Latest selectable time (`format` tokens). Invalid non-empty values are ignored.
   *
   * @since 5.0.0
   */
  @Prop() maxTime?: string;

  @Watch('minTime')
  watchMinTimePropHandler() {
    this.revalidateCurrentValue();
  }

  @Watch('maxTime')
  watchMaxTimePropHandler() {
    this.revalidateCurrentValue();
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
   * I18n string for the error message when the time is not parsable.
   */
  @Prop({ attribute: 'i18n-error-time-unparsable' }) i18nErrorTimeUnparsable =
    'Time is not valid';

  /**
   * Interval for hour selection.
   */
  @Prop() hourInterval: number = 1;

  /**
   * Interval for minute selection.
   */
  @Prop() minuteInterval: number = 1;

  /**
   * Interval for second selection.
   */
  @Prop() secondInterval: number = 1;

  /**
   * Interval for millisecond selection.
   */
  @Prop() millisecondInterval: number = 100;

  /**
   * Text of the time picker confirm button.
   */
  @Prop({ attribute: 'i18n-select-time' }) i18nSelectTime: string = 'Confirm';

  /**
   * Text for the time picker top label.
   */
  @Prop({ attribute: 'i18n-time' }) i18nTime: string = 'Time';

  /**
   * Text for the time picker hour column header.
   */
  @Prop({ attribute: 'i18n-hour-column-header' }) i18nHourColumnHeader: string =
    'hr';

  /**
   * Text for the time picker minute column header.
   */
  // eslint-disable-next-line @stencil-community/decorators-style
  @Prop({ attribute: 'i18n-minute-column-header' })
  i18nMinuteColumnHeader: string = 'min';

  /**
   * Text for the time picker second column header.
   */
  // eslint-disable-next-line @stencil-community/decorators-style
  @Prop({ attribute: 'i18n-second-column-header' })
  i18nSecondColumnHeader: string = 'sec';

  /**
   * Text for the time picker millisecond column header.
   */
  // eslint-disable-next-line @stencil-community/decorators-style
  @Prop({ attribute: 'i18n-millisecond-column-header' })
  i18nMillisecondColumnHeader: string = 'ms';

  /**
   * If false, pressing Enter will submit the form (if inside a form).
   * Set to true to suppress submit on Enter.
   */
  @Prop({ reflect: true }) suppressSubmitOnEnter: boolean = false;

  /**
   * Locale identifier (e.g. 'en' or 'de'). Passed to the embedded time picker for locale-aware parsing and formatting.
   *
   * @since 6.0.0
   */
  @Prop() locale?: string;

  @Watch('locale') watchLocalePropHandler() {
    this.onInput(this.value);
  }

  /**
   * Label for the AM button in 12-hour mode.
   *
   * @since 6.0.0
   */
  @Prop({ attribute: 'i18n-am' }) i18nAm: string = 'AM';

  /**
   * Label for the PM button in 12-hour mode.
   *
   * @since 6.0.0
   */
  @Prop({ attribute: 'i18n-pm' }) i18nPm: string = 'PM';

  /**
   * Hides the header of the picker.
   */
  @Prop() hideHeader: boolean = false;

  /**
   * Text alignment within the time input. 'start' aligns the text to the start of the input, 'end' aligns the text to the end of the input.
   */
  @Prop() textAlignment: 'start' | 'end' = 'start';

  /**
   * Enable Popover API rendering for dropdown.
   *
   * @default false
   */
  @Prop() enableTopLayer: boolean = false;

  /**
   * ARIA label for the time picker toggle button
   * Will be set as aria-label for the nested HTML button element
   *
   * @since 5.0.0
   */
  @Prop() ariaLabelTimeToggleButton?: string = 'Toggle time picker';

  /**
   * Text of the time picker cancel button. Cancel, pressing Escape or
   * clicking outside the dropdown discards the time picked in the dropdown.
   *
   * @since 6.0.0
   */
  @Prop({ attribute: 'i18n-cancel' }) i18nCancel: string = 'Cancel';

  /**
   * Value change event. Emitted when the input value changes.
   */
  @Event({ cancelable: false }) valueChange!: EventEmitter<string>;

  /**
   * Validation state change event. Emitted when the validation state changes.
   */
  @Event() validityStateChange!: EventEmitter<TimeInputValidityState>;

  /** @internal */
  @Event() ixFocus!: EventEmitter<void>;

  /** @internal */
  @Event() ixBlur!: EventEmitter<void>;

  /**
   * Change event. Emitted when the time input loses focus and the value has changed.
   */
  @Event() ixChange!: EventEmitter<string>;

  @State() show = false;
  @State() time: string | null = null;
  @State() isInputInvalid = false;
  @State() isInvalid = false;
  @State() isValid = false;
  @State() isInfo = false;
  @State() isWarning = false;
  @State() focus = false;

  private readonly slotStartRef = makeRef<HTMLDivElement>();
  private readonly slotEndRef = makeRef<HTMLDivElement>();

  private readonly timePickerRef = makeRef<HTMLIxTimePickerElement>();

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

  private handleInputKeyDown(event: KeyboardEvent) {
    if (event.key === 'ArrowDown') {
      this.show = true;
      requestAnimationFrameNoNgZone(() => {
        const focusableTimeButton =
          this.timePickerRef.current?.shadowRoot?.querySelector<HTMLElement>(
            'button[tabindex="0"]'
          );
        focusableTimeButton?.focus();
      });
    }
    onEnterKeyChangeEmit(event, this, this.value);

    handleSubmitOnEnterKeydown(
      event,
      this.suppressSubmitOnEnter,
      this.formInternals.form
    );
  }

  updateFormInternalValue(value: string): void {
    this.formInternals.setFormValue(value);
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
    if (!this.value) {
      const now = DateTime.now();
      if (now.isValid) {
        this.value = now.toFormat(this.format, { locale: this.locale });
      }
    }

    if (isServer) this.syncPickerTimeFromValue();
    else this.onInput(this.value);
    this.checkClassList();
    if (!isServer) this.updateFormInternalValue(this.value);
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

  private isWithinConfiguredBounds(parsed: DateTime): boolean {
    return isTimeWithinConstraints(
      parsed,
      this.minTime,
      this.maxTime,
      this.format,
      this.locale
    );
  }

  private syncPickerTimeFromValue(): void {
    const trimmed = this.value?.trim() ?? '';
    if (!trimmed) {
      this.time = null;
      return;
    }

    const parsed = parseWithLocale(trimmed, this.format, this.locale);
    if (!parsed.isValid) {
      this.time = null;
      return;
    }

    this.time = trimmed;
  }

  private validateNonEmptyValue(value: string): {
    isInputInvalid: boolean;
    invalidReason: string | undefined;
  } | null {
    if (!this.format) {
      return null;
    }

    const time = parseWithLocale(value, this.format, this.locale);
    if (time.isValid && this.isWithinConfiguredBounds(time)) {
      return {
        isInputInvalid: false,
        invalidReason: undefined,
      };
    }

    return {
      isInputInvalid: true,
      invalidReason: time.isValid
        ? 'customError'
        : (time.invalidReason ?? undefined),
    };
  }

  private revalidateCurrentValue() {
    if (!this.value) {
      return;
    }

    const validity = this.validateNonEmptyValue(this.value);
    if (!validity) {
      return;
    }

    this.isInputInvalid = validity.isInputInvalid;
    this.invalidReason = validity.invalidReason;
    this.emitValidityStateChangeIfChanged();
    this.syncPickerTimeFromValue();
  }

  async onInput(value: string) {
    this.value = value;
    if (!value) {
      this.isInputInvalid = false;
      this.invalidReason = undefined;
      this.emitValidityStateChangeIfChanged();
      this.updateFormInternalValue(value);
      this.valueChange.emit(value);
      this.syncPickerTimeFromValue();
      return;
    }

    const validity = this.validateNonEmptyValue(value);
    if (!validity) {
      this.syncPickerTimeFromValue();
      return;
    }

    this.isInputInvalid = validity.isInputInvalid;
    this.invalidReason = validity.invalidReason;

    this.emitValidityStateChangeIfChanged();
    this.updateFormInternalValue(value);
    this.valueChange.emit(value);
    this.syncPickerTimeFromValue();
  }

  onTimeIconClick(event: Event) {
    handleIconClick(
      event,
      this.show,
      () => this.openDropdown(),
      this.inputElementRef
    );
  }

  async openDropdown() {
    this.syncPickerTimeFromValue();

    return openDropdownUtil(this.dropdownElementRef);
  }

  async closeDropdown() {
    return closeDropdownUtil(this.dropdownElementRef);
  }

  private checkClassList() {
    this.isInvalid = this.hostElement.classList.contains('ix-invalid');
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
          style={{
            textAlign: this.textAlignment,
          }}
          disabled={this.disabled}
          readOnly={this.readonly}
          required={this.required}
          ref={this.inputElementRef}
          type="text"
          value={this.value}
          placeholder={this.placeholder}
          name={this.name}
          onInput={(event) => {
            const target = event.target as HTMLInputElement;
            this.onInput(target.value);
          }}
          onClick={(event) => {
            if (this.show) {
              event.stopPropagation();
              event.preventDefault();
            }
          }}
          onFocus={async () => {
            this.inputBlur.onFocus();
            this.initialValue = this.value;
            this.ixFocus.emit();
          }}
          onBlur={() => this.inputBlur.onBlur()}
          onKeyDown={(event) => this.handleInputKeyDown(event)}
        ></input>
        <SlotEnd
          slotEndRef={this.slotEndRef}
          onSlotChange={() => this.updatePaddings()}
        >
          <ix-icon-button
            tabindex={-1}
            ref={(ref) => forceTabIndex(ref, -1)}
            data-testid="open-time-picker"
            class={{ 'time-icon-hidden': this.disabled || this.readonly }}
            variant="subtle-tertiary"
            size="16"
            icon={iconClock}
            // Keep focus in the field, opening the picker does not leave it
            onMouseDown={(event) => event.preventDefault()}
            onClick={(event) => this.onTimeIconClick(event)}
            aria-label={this.ariaLabelTimeToggleButton}
            aria-expanded={a11yBoolean(this.show)}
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

  private onInputBlur() {
    onInputBlurWithChange(this, this.inputElementRef.current, this.value);
    this.touched = true;
    this.emitValidityStateChangeIfChanged();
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

  getPickerElement(): MakeRef<HTMLIxDropdownElement> | null {
    return this.dropdownElementRef;
  }

  override render() {
    const invalidText = getValidationText(
      this.isInputInvalid,
      this.invalidText,
      this.i18nErrorTimeUnparsable
    );

    return (
      <Host
        class={{
          disabled: this.disabled,
          readonly: this.readonly,
          active: this.show,
        }}
        onFocusout={() => {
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
          data-testid="time-dropdown"
          trigger={this.inputElementRef.waitForCurrent()}
          ref={this.dropdownElementRef}
          closeBehavior="outside"
          enableTopLayer={this.enableTopLayer}
          suppressOverflowBehavior
          show={this.show}
          onShowChanged={(event) => {
            this.show = event.detail;

            if (!this.show) {
              this.timePickerRef.current?.discardPendingSelection();
              this.inputBlur.onPickerClosed();
            }
          }}
          focusTrapOptions={{
            targetElement: this.timePickerRef,
            trapFocusInShadowDom: true,
          }}
        >
          <ix-time-picker
            ref={this.timePickerRef}
            format={this.format}
            locale={this.locale}
            time={this.time ?? ''}
            minTime={this.minTime}
            maxTime={this.maxTime}
            hourInterval={this.hourInterval}
            minuteInterval={this.minuteInterval}
            secondInterval={this.secondInterval}
            millisecondInterval={this.millisecondInterval}
            embedded
            hideHeader={this.hideHeader}
            i18nConfirm={this.i18nSelectTime}
            i18nCancel={this.i18nCancel}
            onTimeChange={(event) => event.stopPropagation()}
            onTimeCancel={(event: CustomEvent<void>) => {
              event.stopPropagation();
              this.closeDropdown();
            }}
            i18nHeader={this.i18nTime}
            i18nHourColumnHeader={this.i18nHourColumnHeader}
            i18nSecondColumnHeader={this.i18nSecondColumnHeader}
            i18nMinuteColumnHeader={this.i18nMinuteColumnHeader}
            i18nMillisecondColumnHeader={this.i18nMillisecondColumnHeader}
            i18nAm={this.i18nAm}
            i18nPm={this.i18nPm}
            onTimeSelect={(event: IxTimePickerCustomEvent<string>) => {
              event.stopPropagation();
              this.onInput(event.detail);
              if (this.initialValue !== event.detail) {
                this.ixChange.emit(event.detail);
                this.initialValue = event.detail;
              }
              this.closeDropdown();
            }}
          ></ix-time-picker>
        </ix-dropdown>
      </Host>
    );
  }
}
