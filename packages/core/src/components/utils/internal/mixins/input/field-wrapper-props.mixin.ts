/*
 * SPDX-FileCopyrightText: 2026 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { MixedInCtor, Prop } from '@stencil/core';
import type { StencilLifecycle } from '../../component';
import type {
  FieldWrapperInterface,
  IxFormValidationState,
} from '../../../input';

/**
 * Declares the texts a form field forwards to `ix-field-wrapper`, so every
 * field component exposes them with the same options and documentation.
 *
 * Use {@link getFieldWrapperProps} to forward them.
 */
export const FieldWrapperPropsMixin = <B extends MixedInCtor<StencilLifecycle>>(
  Base: B
) => {
  class FieldWrapperPropsMixinCtor
    extends Base
    implements FieldWrapperInterface
  {
    /**
     * Label of the field.
     */
    @Prop() label?: string;

    /**
     * Helper text displayed below the field.
     */
    @Prop() helperText?: string;

    /**
     * Info text displayed below the field.
     */
    @Prop() infoText?: string;

    /**
     * Warning text displayed below the field.
     */
    @Prop() warningText?: string;

    /**
     * Error text displayed below the field.
     */
    @Prop() invalidText?: string;

    /**
     * Valid text displayed below the field.
     */
    @Prop() validText?: string;

    /**
     * Show the helper, info, warning, error and valid text as a tooltip
     * instead of below the field.
     */
    @Prop() showTextAsTooltip?: boolean;
  }

  return FieldWrapperPropsMixinCtor;
};

/**
 * Props a form field forwards to `ix-field-wrapper`: the field texts and the
 * validation state. Spread first, so a component can still override single
 * props (e.g. a computed `invalidText`):
 *
 * `<ix-field-wrapper {...getFieldWrapperProps(this)} invalidText={text}>`
 */
export function getFieldWrapperProps(
  field: FieldWrapperInterface & IxFormValidationState
): FieldWrapperInterface & IxFormValidationState {
  return {
    label: field.label,
    helperText: field.helperText,
    infoText: field.infoText,
    warningText: field.warningText,
    invalidText: field.invalidText,
    validText: field.validText,
    showTextAsTooltip: field.showTextAsTooltip,
    isInvalid: field.isInvalid,
    isValid: field.isValid,
    isInfo: field.isInfo,
    isWarning: field.isWarning,
  };
}
