/*
 * SPDX-FileCopyrightText: 2024 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { Component, Host, Prop, State, h, Element, Mixin } from '@stencil/core';
import {
  FieldWrapperPropsMixin,
  getFieldWrapperProps,
} from '../utils/internal/mixins/input/field-wrapper-props.mixin';
import {
  FieldWrapperInterface,
  HookValidationLifecycle,
  IxFormValidationState,
  ValidationResults,
} from '../utils/input';
import { IxComponentInterface } from '../utils/internal';

/**
 * Wrapper that adds label, helper text, and validation handling around custom form controls.
 *
 * @documentation https://ix.siemens.io/docs/components/custom-field/guide.md
 * @figma-main-component-id 159477:16761
 *
 * @slot - Custom form field content.
 */
@Component({
  tag: 'ix-custom-field',
  styleUrl: 'custom-field.scss',
  shadow: true,
})
export class CustomField
  extends Mixin(FieldWrapperPropsMixin)
  implements FieldWrapperInterface, IxFormValidationState, IxComponentInterface
{
  @Element() override hostElement!: HTMLIxCustomFieldElement;
  /**
   * A value is required or must be checked for the form to be submittable
   */
  @Prop() required: boolean = false;

  @State() isInvalid = false;
  @State() isValid = false;
  @State() isInfo = false;
  @State() isWarning = false;

  @HookValidationLifecycle({
    includeChildren: true,
  })
  updateValidationState({
    isInvalid,
    isValid,
    isInfo,
    isWarning,
  }: ValidationResults) {
    this.isInvalid = isInvalid;
    this.isValid = isValid;
    this.isInfo = isInfo;
    this.isWarning = isWarning;
  }

  override render() {
    return (
      <Host>
        <ix-field-wrapper
          {...getFieldWrapperProps(this)}
          required={this.required}
        >
          <slot></slot>
        </ix-field-wrapper>
      </Host>
    );
  }
}
