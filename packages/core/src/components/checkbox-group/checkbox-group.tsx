import {
  Component,
  Element,
  Host,
  Method,
  Prop,
  State,
  h,
  Mixin,
} from '@stencil/core';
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
import { makeRef } from '../utils/make-ref';

/**
 * Groups related checkboxes together.
 *
 * @documentation https://ix.siemens.io/docs/components/checkbox/guide.md
 * @figma-main-component-id 84992:87199
 *
 * @form-ready
 *
 * @slot - Checkbox components.
 */
@Component({
  tag: 'ix-checkbox-group',
  styleUrl: 'checkbox-group.scss',
  shadow: true,
})
export class CheckboxGroup
  extends Mixin(FieldWrapperPropsMixin)
  implements FieldWrapperInterface, IxFormValidationState, IxComponentInterface
{
  @Element() override hostElement!: HTMLIxCheckboxGroupElement;

  /**
   * Alignment of the checkboxes in the group
   */
  @Prop() direction: 'row' | 'column' = 'column';

  /**
   * @internal
   */
  @Prop() required = false;

  @State() isInvalid = false;
  @State() isInfo = false;
  @State() isValid = false;
  @State() isWarning = false;

  private touched = false;
  private readonly groupRef = makeRef<HTMLElement>();

  get checkboxElements(): HTMLIxCheckboxElement[] {
    return Array.from(this.hostElement.querySelectorAll('ix-checkbox'));
  }

  private readonly observer = new MutationObserver(() => {
    this.checkForRequiredCheckbox();
  });

  private checkForRequiredCheckbox() {
    this.required = this.checkboxElements.some((checkbox) => checkbox.required);
  }

  override connectedCallback(): void {
    this.observer.observe(this.hostElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['checked', 'required'],
    });
  }

  override componentWillLoad(): void | Promise<void> {
    this.checkForRequiredCheckbox();
  }

  override disconnectedCallback(): void {
    if (this.observer) {
      this.observer.disconnect();
    }
  }

  @HookValidationLifecycle({
    includeChildren: true,
  })
  onClassFieldUpdate({
    isInvalid,
    isInvalidByRequired,
    isInfo,
    isValid,
    isWarning,
  }: ValidationResults) {
    this.isInvalid = isInvalid || isInvalidByRequired;
    this.isInfo = isInfo;
    this.isValid = isValid;
    this.isWarning = isWarning;
  }

  /**
   * @internal
   */
  @Method()
  isTouched(): Promise<boolean> {
    return Promise.resolve(this.touched);
  }

  /**
   * @internal
   */
  @Method()
  hasValidValue(): Promise<boolean> {
    return Promise.resolve(
      this.checkboxElements.some((checkbox) => checkbox.checked)
    );
  }

  override render() {
    return (
      <Host ref={this.groupRef} onIxBlur={() => (this.touched = true)}>
        <ix-field-wrapper
          {...getFieldWrapperProps(this)}
          controlRef={this.groupRef}
        >
          <div
            class={{
              'checkbox-container': true,
              'row-layout': this.direction === 'row',
            }}
          >
            <slot></slot>
          </div>
        </ix-field-wrapper>
      </Host>
    );
  }
}
