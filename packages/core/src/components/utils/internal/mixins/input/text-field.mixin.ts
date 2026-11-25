/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { Method, MixedInCtor, State } from '@stencil/core';
import { IxHostElement, StencilLifecycle } from '../../component';
import { revalidate } from '../../../input';
import {
  checkInternalValidity,
  NativeValidityHost,
  resetInputValidation,
  revalidateAfterPropChange,
} from '../../../../input/input.util';

export type NativeTextControl = HTMLInputElement | HTMLTextAreaElement;

/** Read access to the `makeRef` of the native control */
export type NativeTextControlRef = Readonly<{
  current: NativeTextControl | null;
  waitForCurrent(): Promise<NativeTextControl>;
}>;

let textFieldControlIds = 0;

/** Members a component using `TextFieldMixin` has to declare */
export interface TextFieldHost {
  formInternals: ElementInternals;
  required: boolean;
  value?: unknown;
  validityStateChange: NativeValidityHost['validityStateChange'];
  readonly inputRef: NativeTextControlRef;
}

export interface TextFieldMixinContract {
  isInvalid: boolean;
  isValid: boolean;
  isInfo: boolean;
  isWarning: boolean;
  isInvalidByRequired: boolean;
  touched: boolean;
  readonly controlId: string;
  focusInput(): Promise<void>;
  isTouched(): Promise<boolean>;
  getAssociatedFormElement(): Promise<HTMLFormElement | null>;
}

/**
 * Shared state and lifecycle of the text-like form fields (`ix-input`,
 * `ix-number-input`, `ix-textarea`).
 *
 * Owns the validation state, the touched state, the revalidation after
 * rendering and the value independent parts of `clear()` and the native value
 * sync. Value typed members (`value`, events, documented public methods) stay
 * in the components to keep their typings and docs.
 *
 * The component still has to apply `@HookValidationLifecycle` itself.
 */
export const TextFieldMixin = <B extends MixedInCtor<StencilLifecycle>>(
  Base: B
) => {
  // Members the component has to provide, merged into the class type
  interface TextFieldMixinCtor extends TextFieldHost {}

  class TextFieldMixinCtor
    extends Base
    implements TextFieldMixinContract, NativeValidityHost
  {
    // Narrows the optional `hostElement` of `StencilLifecycle`
    declare hostElement: IxHostElement;

    @State() isInvalid = false;
    @State() isValid = false;
    @State() isInfo = false;
    @State() isWarning = false;
    @State() isInvalidByRequired = false;

    /** Set on blur, reset by `clear()`; gates the native validity feedback */
    touched = false;

    readonly controlId = `ix-text-field-control-${textFieldControlIds++}`;

    /** `required` of the last render, detects changes after rendering */
    renderedRequired?: boolean;

    override componentDidRender(): void {
      super.componentDidRender?.();

      // Native validity reflects a changed `required` only after rendering
      const requiredChanged =
        this.renderedRequired !== undefined &&
        this.renderedRequired !== this.required;
      this.renderedRequired = this.required;

      if (requiredChanged) {
        void revalidateAfterPropChange(
          this,
          this.inputRef.current,
          this.touched
        );
        return;
      }

      void revalidate(this);
    }

    /**
     * Focuses the input field
     */
    @Method()
    async focusInput(): Promise<void> {
      return (await this.inputRef.waitForCurrent()).focus();
    }

    /** @internal */
    @Method()
    async getAssociatedFormElement(): Promise<HTMLFormElement | null> {
      return this.formInternals.form;
    }

    /**
     * Returns whether the field has been touched.
     * @internal
     */
    @Method()
    isTouched(): Promise<boolean> {
      return Promise.resolve(this.touched);
    }

    /** Backs the documented `getValidityState()` of each component */
    async getNativeValidityState(): Promise<ValidityState> {
      return (await this.inputRef.waitForCurrent()).validity;
    }

    /**
     * Shared part of `clear()`: resets the touched and validation state, then
     * lets the component apply and emit its empty value.
     */
    async clearField(applyEmptyValue: () => void): Promise<void> {
      const control = await this.inputRef.waitForCurrent();
      this.touched = false;
      resetInputValidation(this, control);
      applyEmptyValue();
    }

    /**
     * Once touched, writes `formValue` to the native control (unless it
     * already represents the value) and re-checks the native validity.
     */
    syncTouchedNativeValue(
      formValue: string,
      isInSync: (nativeValue: string) => boolean = (nativeValue) =>
        nativeValue === formValue
    ): void {
      const control = this.inputRef.current;
      if (!control || !this.touched) {
        return;
      }

      if (!isInSync(control.value)) {
        control.value = formValue;
      }
      void checkInternalValidity(this, control);
    }
  }

  return TextFieldMixinCtor;
};
