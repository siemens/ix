/*
 * SPDX-FileCopyrightText: 2023 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {
  iconChevronDownSmall,
  iconChevronUpSmall,
} from '@siemens/ix-icons/icons';
import {
  Component,
  Element,
  h,
  Host,
  Mixin,
  Prop,
  State,
  Event,
  EventEmitter,
  Method,
} from '@stencil/core';
import type { NavigationBoundaryHandler } from '../dropdown/dropdown-focus';
import { AlignedPlacement } from '../dropdown/placement';
import {
  A11yAttributeName,
  A11yAttributes,
  a11yAttributes,
  a11yBoolean,
  a11yHostAttributes,
  forceTabIndex,
} from '../utils/a11y';
import { makeRef } from '../utils/make-ref';
import type { DropdownButtonVariant } from './dropdown-button.types';
import { DefaultMixins } from '../utils/internal/component';
import {
  AriaActiveDescendantMixinContract,
  AriaActiveDescendantMixin,
} from '../utils/internal/mixins/accessibility/aria-activedescendant.mixin';
import {
  ComponentIdMixin,
  ComponentIdMixinContract,
} from '../utils/internal/mixins/id.mixin';
import { closestPassShadow } from '../utils/shadow-dom';

// ID references from the host cannot resolve inside the shadow root, so they
// are forwarded to the trigger as element references
const ID_REFERENCE_PROPERTIES = {
  'aria-controls': 'ariaControlsElements',
  'aria-describedby': 'ariaDescribedByElements',
  'aria-details': 'ariaDetailsElements',
  'aria-errormessage': 'ariaErrorMessageElements',
  'aria-flowto': 'ariaFlowToElements',
  'aria-labelledby': 'ariaLabelledByElements',
  'aria-owns': 'ariaOwnsElements',
} as const;

type IdReferenceAttribute = keyof typeof ID_REFERENCE_PROPERTIES;

// Managed by the component, or apply to the whole widget and stay on the host
const IGNORED_FORWARDED_ATTRIBUTES: A11yAttributeName[] = [
  'role',
  'aria-activedescendant',
  'aria-atomic',
  'aria-busy',
  'aria-disabled',
  'aria-expanded',
  'aria-haspopup',
  'aria-hidden',
  'aria-live',
  'aria-relevant',
];

const isIdReferenceAttribute = (
  attribute: string
): attribute is IdReferenceAttribute => attribute in ID_REFERENCE_PROPERTIES;

/**
 * Button that opens an attached dropdown menu.
 *
 * @documentation https://ix.siemens.io/docs/components/dropdown-button/guide.md
 * @figma-main-component-id 294:1198
 *
 * @slot button-label - Custom button label.
 * @slot - Dropdown content.
 */
@Component({
  tag: 'ix-dropdown-button',
  styleUrl: 'dropdown-button.scss',
  shadow: {
    delegatesFocus: true,
  },
})
export class DropdownButton
  extends Mixin(...DefaultMixins, ComponentIdMixin, AriaActiveDescendantMixin)
  implements AriaActiveDescendantMixinContract, ComponentIdMixinContract
{
  @Element() override hostElement!: HTMLIxDropdownButtonElement;

  /**
   * Button variant
   */
  @Prop() variant: DropdownButtonVariant = 'primary';

  /**
   * Disable button
   */
  @Prop({ reflect: true }) disabled = false;

  /**
   * Set label text.
   * An empty or omitted label renders an icon-only trigger.
   * Set to `null` to keep the standard trigger layout for custom `button-label` slot content.
   */
  @Prop() label?: string | null;

  /**
   * Button icon
   */
  @Prop() icon?: string;

  /**
   * Controls if the dropdown will be closed in response to a click event depending on the position of the event relative to the dropdown.
   */
  @Prop() closeBehavior: 'inside' | 'outside' | 'both' | boolean = 'both';

  /**
   * Placement of the dropdown
   */
  @Prop() placement?: AlignedPlacement;

  /**
   * ARIA label for the dropdown button.
   * A non-empty `aria-label` on the host takes precedence.
   * Both are applied to the internal trigger button, which is the interactive control.
   */
  @Prop() ariaLabelDropdownButton?: string;

  /**
   * If true, the dropdown will try to focus checked items first when opened via keyboard, otherwise it will always focus the first focusable item.
   *
   * @since 5.0.0
   */
  @Prop() focusCheckedItem: boolean = false;

  /**
   * Controls how keyboard navigation moves focus between dropdown items.
   *
   * - `active-descendant`: DOM focus stays on the dropdown button while a visual
   *   focus indicator moves between the items, exposed via `aria-activedescendant`.
   * - `roving-tabindex`: real DOM focus is moved to each item using a roving
   *   `tabindex` (`0` for the active item, `-1` for the others). No
   *   `aria-activedescendant` is used because the focused item is announced
   *   directly.
   *
   * @since 5.2.0
   */
  @Prop() navigationMode: 'active-descendant' | 'roving-tabindex' =
    'active-descendant';

  /**
   * Enable Popover API rendering for dropdown.
   *
   * @default false
   */
  @Prop() enableTopLayer: boolean = false;

  /**
   * Resolves the item to activate when arrow keys move past the first or last
   * item, instead of wrapping around.
   *
   * @internal
   */
  @Prop() navigationBoundaryHandler?: NavigationBoundaryHandler;

  /**
   * Suppress the use of the aria-activedescendant attribute and related focus proxy functionality.
   *
   * @internal
   * */
  @Prop() override suppressAriaActiveDescendant = false;

  /**
   * Fire event before visibility of dropdown has changed, preventing event will cancel showing dropdown
   */
  @Event() showChange!: EventEmitter<boolean>;

  /**
   * Fire event after visibility of dropdown has changed
   */
  @Event() showChanged!: EventEmitter<boolean>;

  @State() dropdownShow = false;

  @State() private inheritAriaAttributes: A11yAttributes = {};
  @State() private hostAriaLabel?: string;
  @State() private buttonLabelSlotText?: string;
  private hostAriaObserver?: MutationObserver;
  private buttonLabelObserver?: MutationObserver;

  private dropdownButtonId = this.getHostElementId();

  private readonly triggerRef = makeRef<HTMLButtonElement>();
  private readonly dropdownRef = makeRef<HTMLIxDropdownElement>();

  private hostContext?: {
    breadcrumb: boolean;
    datePicker: boolean;
    splitButton: boolean;
    tabs: boolean;
  };

  private getTextLabel() {
    if (typeof this.label !== 'string') {
      return undefined;
    }
    return this.label.trim() || undefined;
  }

  private isIconOnly() {
    return this.label !== null && this.getTextLabel() === undefined;
  }

  private getButtonLabelSlotText(nodes: Node[] = []) {
    const slottedNodes =
      nodes.length > 0
        ? nodes
        : Array.from(this.hostElement.children).filter(
            (element) => element.getAttribute('slot') === 'button-label'
          );
    const text = slottedNodes
      .map((node) => node.textContent)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    return text || undefined;
  }

  private readonly onDropdownShowChanged = (event: CustomEvent<boolean>) => {
    if (this.disabled && event.detail) {
      return;
    }
    this.dropdownShow = event.detail;
  };

  override connectedCallback(): void {
    if (super.connectedCallback) {
      super.connectedCallback();
    }

    this.readHostAriaAttributes();
    this.buttonLabelSlotText = this.getButtonLabelSlotText();

    if (typeof MutationObserver === 'undefined') {
      return;
    }

    this.hostAriaObserver ??= new MutationObserver(() =>
      this.readHostAriaAttributes()
    );
    this.hostAriaObserver.observe(this.hostElement, {
      attributes: true,
      attributeFilter: a11yAttributes,
    });

    this.buttonLabelObserver ??= new MutationObserver(() => {
      this.buttonLabelSlotText = this.getButtonLabelSlotText();
    });
    this.buttonLabelObserver.observe(this.hostElement, {
      attributes: true,
      attributeFilter: ['slot'],
      characterData: true,
      childList: true,
      subtree: true,
    });
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.hostAriaObserver?.disconnect();
    this.buttonLabelObserver?.disconnect();
  }

  /**
   * The host is not the interactive control, so its ARIA attributes are
   * mirrored to the trigger. They stay on the host so removals are observable.
   */
  private readHostAriaAttributes() {
    const attributes: A11yAttributes = a11yHostAttributes(
      this.hostElement,
      IGNORED_FORWARDED_ATTRIBUTES,
      false
    );
    const ariaLabel = attributes['aria-label'];
    delete attributes['aria-label'];

    this.hostAriaLabel = ariaLabel?.trim() ? ariaLabel : undefined;
    this.inheritAriaAttributes = attributes;
  }

  private readonly appliedIdReferences = new Set<IdReferenceAttribute>();

  private getTriggerReferences() {
    return this.triggerRef.current as unknown as Record<
      string,
      Element[] | null
    > | null;
  }

  // Runs before render, so a default attribute rendered afterwards is kept
  private clearRemovedIdReferences() {
    const trigger = this.getTriggerReferences();
    this.appliedIdReferences.forEach((attribute) => {
      if (!this.inheritAriaAttributes[attribute] && trigger) {
        trigger[ID_REFERENCE_PROPERTIES[attribute]] = null;
        this.appliedIdReferences.delete(attribute);
      }
    });
  }

  private applyIdReferences() {
    const trigger = this.getTriggerReferences();
    if (!trigger) {
      return;
    }

    const root = this.hostElement.getRootNode() as Document | ShadowRoot;
    (Object.keys(ID_REFERENCE_PROPERTIES) as IdReferenceAttribute[]).forEach(
      (attribute) => {
        const property = ID_REFERENCE_PROPERTIES[attribute];
        const ids = this.inheritAriaAttributes[attribute];
        if (!ids || !(property in HTMLElement.prototype)) {
          return;
        }

        trigger[property] = ids
          .split(/\s+/)
          .map((id) => root.getElementById(id))
          .filter((element): element is HTMLElement => element !== null);
        this.appliedIdReferences.add(attribute);
      }
    );
  }

  private getLabelAriaLabel() {
    const configuredAriaLabel =
      typeof this.ariaLabelDropdownButton === 'string'
        ? this.ariaLabelDropdownButton.trim() || undefined
        : undefined;
    return (
      configuredAriaLabel ||
      this.getTextLabel() ||
      (this.label === null ? this.buttonLabelSlotText : undefined)
    );
  }

  private getFallbackAriaLabel() {
    return (
      this.getLabelAriaLabel() ||
      (this.dropdownShow ? 'Close dropdown' : 'Open dropdown')
    );
  }

  private getMenuAriaLabel() {
    return this.hostAriaLabel || this.getLabelAriaLabel() || 'Menu';
  }

  private getAriaLabel() {
    return this.hostAriaLabel !== undefined
      ? this.hostAriaLabel
      : this.getFallbackAriaLabel();
  }

  override componentDidRender(): void {
    this.applyIdReferences();
  }

  override componentWillRender(): Promise<void> | void {
    this.clearRemovedIdReferences();
    this.hostContext = {
      breadcrumb: !!closestPassShadow(this.hostElement, 'ix-breadcrumb'),
      datePicker: !!closestPassShadow(this.hostElement, 'ix-date-picker'),
      splitButton: !!closestPassShadow(this.hostElement, 'ix-split-button'),
      tabs: !!closestPassShadow(this.hostElement, 'ix-tabs'),
    };
  }

  override getControllingAriaElement():
    | Promise<HTMLElement>
    | HTMLElement
    | null {
    return this.triggerRef.current;
  }

  override isAriaActiveDescendantActive(): boolean {
    return (
      !this.suppressAriaActiveDescendant &&
      this.dropdownShow &&
      this.navigationMode !== 'roving-tabindex'
    );
  }

  override getAriaActiveDescendantProxyItemId(): string | boolean {
    return false;
  }

  /**@internal */
  @Method()
  async getDropdownReference(): Promise<HTMLIxDropdownElement> {
    return this.dropdownRef.waitForCurrent();
  }

  /**
   * Interactive trigger button that holds focus and the ARIA state.
   *
   * @internal
   */
  @Method()
  async getTriggerElement(): Promise<HTMLButtonElement> {
    return this.triggerRef.waitForCurrent();
  }

  override render() {
    const isIconOnly = this.isIconOnly();
    const ariaLabel = this.getAriaLabel();

    const forwardedAttributes = Object.fromEntries(
      Object.entries(this.inheritAriaAttributes).filter(
        ([attribute]) => !isIdReferenceAttribute(attribute)
      )
    );
    const ariaAttributes: Record<string, string> = {
      ...forwardedAttributes,
      'aria-label': ariaLabel,
      'aria-haspopup': 'true',
      'aria-expanded': a11yBoolean(this.dropdownShow),
    };

    if (!this.inheritAriaAttributes['aria-controls']) {
      ariaAttributes['aria-controls'] =
        `dropdown-button-menu-${this.dropdownButtonId}`;
    }

    const commonProperties = {
      id: `dropdown-button-${this.dropdownButtonId}`,
      disabled: this.disabled,
      variant: this.variant,
    };

    const hideChevron =
      this.hostContext?.breadcrumb ||
      this.hostContext?.datePicker ||
      this.hostContext?.splitButton ||
      this.hostContext?.tabs;

    return (
      <Host
        class={{
          disabled: this.disabled,
          'icon-only': isIconOnly,
          'host-context-breadcrumb': !!this.hostContext?.breadcrumb,
          'host-context-date-picker': !!this.hostContext?.datePicker,
          'host-context-tabs': !!this.hostContext?.tabs,
        }}
      >
        <div class="dropdown-button">
          {!isIconOnly ? (
            <ix-button
              {...commonProperties}
              class={{
                'internal-button': true,
                active: this.dropdownShow,
              }}
              alignment="start"
              aria-hidden="true"
              inert={true}
              ref={(ref) => forceTabIndex(ref, -1)}
            >
              <div class={'content'}>
                {this.icon ? (
                  <ix-icon
                    aria-hidden="true"
                    name={this.icon}
                    class={'dropdown-icon'}
                  ></ix-icon>
                ) : null}
                <div class={'button-label'}>{this.label}</div>
                <slot name="button-label"></slot>
                {!hideChevron && (
                  <ix-icon
                    aria-hidden="true"
                    name={
                      this.dropdownShow
                        ? iconChevronUpSmall
                        : iconChevronDownSmall
                    }
                    class={'dropdown-chevron'}
                  ></ix-icon>
                )}
              </div>
            </ix-button>
          ) : (
            <div>
              <ix-icon-button
                {...commonProperties}
                class={{ active: this.dropdownShow }}
                icon={this.icon}
                dropdownIndicator={!hideChevron}
                aria-hidden="true"
                inert={true}
                ref={(ref) => forceTabIndex(ref, -1)}
              ></ix-icon-button>
            </div>
          )}
          <button
            type="button"
            class="trigger"
            ref={this.triggerRef}
            disabled={this.disabled}
            // Referenced elements may render after this component
            onFocus={() => this.applyIdReferences()}
            {...ariaAttributes}
          ></button>
        </div>

        <ix-dropdown
          role="menu"
          ref={this.dropdownRef}
          id={`dropdown-button-menu-${this.dropdownButtonId}`}
          aria-label={this.getMenuAriaLabel()}
          trigger={this.triggerRef.waitForCurrent()}
          triggerHost={this.hostElement}
          placement={this.placement}
          closeBehavior={this.closeBehavior}
          enableTopLayer={this.enableTopLayer}
          disableFocusTrap={true}
          focusCheckedItem={this.focusCheckedItem}
          navigationMode={this.navigationMode}
          navigationBoundaryHandler={this.navigationBoundaryHandler}
          onShowChanged={(event) => this.onDropdownShowChanged(event)}
          onScroll={(event) => {
            // Need to dispatch the event again to handle infinite scroll of ix-date-picker,
            // as the scroll event does not bubble beyond the shadow root
            const scrollEvent = new CustomEvent('scroll', {
              bubbles: event.bubbles,
              cancelable: event.cancelable,
              detail: event.detail,
            });
            this.hostElement.dispatchEvent(scrollEvent);
          }}
        >
          <slot></slot>
        </ix-dropdown>
      </Host>
    );
  }
}
