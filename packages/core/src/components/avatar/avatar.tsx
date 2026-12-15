/*
 * SPDX-FileCopyrightText: 2023 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {
  Component,
  Element,
  Fragment,
  h,
  Host,
  Prop,
  readTask,
  State,
  Mixin,
  Build,
} from '@stencil/core';
import { BaseButton } from '../button/base-button';
import { a11yBoolean, type A11yAttributes } from '../utils/a11y';
import {
  AriaRoutingMixin,
  fieldAriaPolicy,
} from '../utils/internal/mixins/accessibility/aria-routing.mixin';
import { makeRef } from '../utils/make-ref';
import { closestElement, hasSlottedElements } from '../utils/shadow-dom';
import {
  FocusProxy,
  PROXY_LISTITEM_ID_SUFFIX,
  updateFocusProxyList,
} from '../utils/focus/focus-proxy';
import { DefaultMixins } from '../utils/internal/component';
import {
  ComponentIdMixin,
  ComponentIdMixinContract,
} from '../utils/internal/mixins/id.mixin';
import {
  AriaActiveDescendantMixin,
  AriaActiveDescendantMixinContract,
} from '../utils/internal/mixins/accessibility/aria-activedescendant.mixin';

function DefaultAvatar(
  props: Readonly<{ initials?: string; ariaLabel?: string }>
) {
  const { initials } = props;

  if (initials) {
    return (
      <div class={'avatar-initials'}>
        <ix-typography format="body-lg">{initials}</ix-typography>
      </div>
    );
  }

  return (
    <svg
      class={'avatar-image'}
      xmlns="http://www.w3.org/2000/svg"
      width="32"
      height="32"
      viewBox="0 0 32 32"
      aria-label={props.ariaLabel}
    >
      <g fill="none" fill-rule="evenodd">
        <path
          id="avatar-path-background"
          d="M16 0C7.163 0 0 7.163 0 16s7.163 16 16 16 16-7.163
          16-16c0-4.243-1.686-8.313-4.686-11.314C24.314 1.686 20.244 0 16 0z"
        />
        <path
          id="avatar-path-person"
          d="M17.897 17.91c3.8-.018 7.358 1.875 9.485 5.046-2.417 3.999-6.734 6.434-11.382
        6.42-4.648.014-8.965-2.421-11.382-6.42 2.127-3.171 5.685-5.064
        9.485-5.045h3.794zM15.821 2.129c3.682 0 6.667 2.984 6.667 6.666 0 3.682-2.985
        6.667-6.667 6.667s-6.667-2.985-6.667-6.667 2.985-6.666 6.667-6.666z"
        />
      </g>
    </svg>
  );
}

function AvatarImage(
  props: Readonly<{
    image?: string;
    initials?: string;
    ariaLabel?: string;
    controlRef?: (element?: HTMLElement) => void;
    attributes?: A11yAttributes;
  }>
) {
  return (
    <div
      class="avatar"
      ref={props.controlRef}
      role={props.controlRef ? 'img' : undefined}
      {...props.attributes}
    >
      {props.image ? (
        <img
          src={props.image}
          class="avatar-image"
          alt={props.ariaLabel ?? ''}
          aria-label={props.ariaLabel}
        ></img>
      ) : (
        <DefaultAvatar initials={props.initials} ariaLabel={props.ariaLabel} />
      )}
    </div>
  );
}

function UserInfo(
  props: Readonly<{
    image?: string;
    initials?: string;
    userName: string;
    extra?: string;
    ariaLabel?: string;
  }>
) {
  return (
    <Fragment>
      <div class="user-info" onClick={(event) => event.preventDefault()}>
        <AvatarImage
          image={props.image}
          initials={props.initials}
          ariaLabel={props.ariaLabel}
        />
        <div class="user">
          <div class="username">{props.userName}</div>
          {props.extra && (
            <ix-typography class="extra" text-color={'secondary'}>
              {props.extra}
            </ix-typography>
          )}
        </div>
      </div>
    </Fragment>
  );
}

/**
 * Displays a user's profile image, initials, or a placeholder icon.
 *
 * @documentation https://ix.siemens.io/docs/components/avatar/guide.md
 * @figma-main-component-id 308:1151
 *
 * @slot - Dropdown content displayed below the avatar.
 */
@Component({
  tag: 'ix-avatar',
  styleUrl: 'avatar.scss',
  shadow: true,
})
export class Avatar
  extends Mixin(
    ...DefaultMixins,
    ComponentIdMixin,
    AriaActiveDescendantMixin,
    AriaRoutingMixin
  )
  implements ComponentIdMixinContract, AriaActiveDescendantMixinContract
{
  @Element() override hostElement!: HTMLIxAvatarElement;

  /**
   * Display an avatar image
   *
   */
  @Prop() image?: string;

  /**
   * Display the initials of the user. Will be overwritten by image
   *
   */
  @Prop() initials?: string;

  /**
   * If set an info card displaying the username will be placed inside the dropdown.
   * Note: Only working if avatar is part of the ix-application-header
   */
  @Prop() username?: string;

  /**
   * Optional description text that will be displayed underneath the username.
   * Note: Only working if avatar is part of the ix-application-header
   */
  @Prop() extra?: string;

  /**
   * Text to display in a tooltip when hovering over the avatar
   */
  @Prop() tooltipText?: string;

  /**
   * aria-label for the tooltip
   */
  @Prop() ariaLabelTooltip?: string;

  @State() isClosestApplicationHeader = false;
  @State() dropdownShow = false;
  @State() hasSlottedElements = false;

  private slotElement?: HTMLSlotElement;
  private dropdownElement?: HTMLIxDropdownElement;

  private observeChildrenChange?: MutationObserver;

  private readonly tooltipRef = makeRef<HTMLIxTooltipElement>();
  override readonly ariaPolicy = {
    ...fieldAriaPolicy,
    relocate: fieldAriaPolicy.relocate.filter(
      (name) => name !== 'aria-controls' && name !== 'aria-activedescendant'
    ),
  };

  get items() {
    return Array.from(this.hostElement.querySelectorAll('ix-dropdown-item'));
  }

  override componentWillLoad() {
    const closest = closestElement('ix-application-header', this.hostElement);
    this.isClosestApplicationHeader = closest !== null;

    this.observeChildrenChange = new MutationObserver(() => {
      this.updateProxyList();
    });
    this.observeChildrenChange.observe(this.hostElement, {
      childList: true,
      subtree: true,
    });
  }

  override componentDidLoad(): void {
    this.updateProxyList();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.observeChildrenChange?.disconnect();
  }

  private async slottedChanged() {
    this.hasSlottedElements = hasSlottedElements(this.slotElement);
  }

  private resolveAvatarTrigger() {
    return new Promise<HTMLElement>((resolve, reject) => {
      readTask(() => {
        const button = this.hostElement.shadowRoot!.querySelector('button');
        if (button) {
          resolve(button);
        } else {
          reject(new Error('ix-avatar - trigger element not found'));
        }
      });
    });
  }

  private resolveTooltipTrigger() {
    // fallback to host element if component is used outside of the application header, and thus has no button element as trigger
    return this.resolveAvatarTrigger().catch(() => this.hostElement);
  }

  private onDropdownClick(event: MouseEvent) {
    if (event.target === this.dropdownElement) {
      event.preventDefault();
    }
  }

  override getControllingAriaElement():
    | Promise<HTMLElement>
    | HTMLElement
    | null {
    return this.hostElement.shadowRoot!.querySelector<HTMLElement>(
      `[aria-controls="${this.getHostElementId()}-proxy-listbox"]`
    );
  }

  override isAriaActiveDescendantActive(): boolean {
    return this.dropdownShow;
  }

  override getAriaActiveDescendantProxyItemId(): string | boolean {
    return PROXY_LISTITEM_ID_SUFFIX;
  }

  private updateProxyList() {
    const items = this.items;
    const proxyList = this.hostElement.shadowRoot!.querySelector(
      '.proxy-list'
    ) as HTMLUListElement | null;

    if (!proxyList) {
      Build.isDev &&
        console.warn('ix-avatar - focus proxy list element not found');
      return;
    }

    updateFocusProxyList(proxyList, items, (item, proxyElement) => {
      proxyElement.role = 'menuitem';
      proxyElement.innerText = item.label ?? item.textContent ?? '';
      proxyElement.ariaLabel =
        item.ariaLabel ?? item.label ?? item.textContent ?? '';
    });
  }

  override render() {
    const ariaLabel = this.routedAria['aria-label'];
    const standaloneImage =
      !this.isClosestApplicationHeader &&
      (ariaLabel !== undefined ||
        this.routedAria['aria-labelledby'] !== undefined ||
        !!this.username ||
        !!this.initials);

    const tooltipText = this.tooltipText || this.username;
    const ariaHidden = tooltipText === this.username;

    const Avatar = (
      <Fragment>
        <AvatarImage
          image={this.image}
          initials={this.initials}
          controlRef={standaloneImage ? this.ariaTarget : undefined}
          attributes={
            standaloneImage
              ? {
                  'aria-label': this.username || this.initials,
                  ...this.controlAria,
                }
              : undefined
          }
        />
        {!!tooltipText && (
          <ix-tooltip
            ref={this.tooltipRef}
            for={this.resolveTooltipTrigger()}
            aria-hidden={a11yBoolean(ariaHidden)}
            aria-label={this.ariaLabelTooltip}
          >
            {tooltipText}
          </ix-tooltip>
        )}
      </Fragment>
    );

    if (this.isClosestApplicationHeader) {
      return (
        <Host
          slot="ix-application-header-avatar"
          class={{ 'avatar-button': true, active: this.dropdownShow }}
        >
          <BaseButton
            controlRef={this.ariaTarget}
            disabled={false}
            iconOval={false}
            icon={undefined}
            iconOnly={false}
            loading={false}
            selected={false}
            type="button"
            variant="subtle-tertiary"
            extraClasses={{ active: this.dropdownShow }}
            ariaAttributes={{
              ...this.controlAria,
              'aria-label': ariaLabel || this.username,
              'aria-controls': `${this.getHostElementId()}-proxy-listbox`,
              'aria-expanded': a11yBoolean(this.dropdownShow),
              'aria-haspopup': 'menu',
            }}
          >
            {Avatar}
          </BaseButton>
          <ix-dropdown
            ref={(ref) => (this.dropdownElement = ref as HTMLIxDropdownElement)}
            trigger={this.resolveAvatarTrigger()}
            class="avatar-dropdown"
            onClick={(e) => this.onDropdownClick(e)}
            onShowChanged={(event) => {
              this.dropdownShow = event.detail;
              if (event.detail && this.tooltipRef.current) {
                this.tooltipRef.current.hideTooltip(0);
              }
            }}
            disableFocusTrap
            focusHost={this.hostElement}
          >
            <FocusProxy
              hostId={this.getHostElementId()}
              otherProps={{}}
            ></FocusProxy>
            {this.username && (
              <Fragment>
                <UserInfo
                  extra={this.extra}
                  image={this.image}
                  initials={this.initials}
                  userName={this.username}
                  ariaLabel={ariaLabel}
                />
                {this.hasSlottedElements && (
                  <ix-divider onClick={(e) => e.preventDefault()}></ix-divider>
                )}
              </Fragment>
            )}
            <slot
              onSlotchange={() => this.slottedChanged()}
              ref={(ref) => (this.slotElement = ref as HTMLSlotElement)}
            ></slot>
          </ix-dropdown>
        </Host>
      );
    }

    return <Host>{Avatar}</Host>;
  }
}
