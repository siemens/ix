import { M as Mixin, r as registerInstance, g as getElement, h, H as Host, c as createEvent, a as readTask } from "./index-CgUi6DzV-DJIr1oz5.js";
import { a as a11yBoolean } from "./a11y-BNjz0EMu-m2WZLluz.js";
import { D as DefaultMixins, h as hasKeyboardMode } from "./component-CxWIPGez-55aCZ0ep.js";
import { m as makeRef } from "./make-ref-Djkc69iv-BpP6uHEs.js";
import { C as CHIP_VARIANTS } from "./chip.types-BdWkqvxV-CEnOtxPr.js";
import { G as iconClose, h as iconMoreMenu } from "./index-CZ_u3Y0s-B1dE3kOK.js";
import { C as ComponentIdMixin } from "./id.mixin-CUbYLenp-DR0VgaO1.js";
import { B as BaseTabMixin } from "./tab.mixin-BoblZX4j-DNI2Gjhq.js";
import { q as queryElements } from "./focus-utilities-6ZxKp7Jn-DqvT-65C.js";
import { I as InheritAriaAttributesMixin } from "./inherit-aria-attributes.mixin-BcEpX5GA-DOlf4rph.js";
import { r as requestAnimationFrameNoNgZone } from "./requestAnimationFrame-BEuV0Xpe-CBtvTq-Q.js";
import "./preload-helper-UZRgTS1n.js";
import "./condition-checks-B3dDrNFs-BiqvZF_l.js";
import "./shadow-dom-cGv1zHOb-DvI9lJZX.js";
const pillCss = () => `@charset "UTF-8";:host{--ix-chip--outline-color--focus:var(--si-sys-color-effects-focus);--ix-chip-close--color:var(--si-sys-color-text-primary);--ix-chip-icon--color--warning:var(--si-sys-color-text-warning);--ix-chip-icon--color--caution:var(--si-sys-color-text-caution);--ix-chip-icon--color--accent:var(--si-sys-color-text-accent);--ix-chip--background--danger:var(--si-sys-color-background-danger);--ix-chip--background--danger--hover:var(--si-sys-color-background-danger-hover);--ix-chip--background--danger--active:var(--si-sys-color-background-danger-active);--ix-chip--border-color--danger:var(--si-sys-color-background-danger);--ix-chip--color--danger:var(--si-sys-color-background-danger);--ix-chip--color--danger--contrast:var(--si-sys-color-text-on-danger);--ix-chip--background--critical:var(--si-sys-color-background-critical);--ix-chip--background--critical--hover:var(--si-sys-color-background-critical-hover);--ix-chip--background--critical--active:var(--si-sys-color-background-critical-active);--ix-chip--border-color--critical:var(--si-sys-color-background-critical);--ix-chip--color--critical:var(--si-sys-color-background-critical);--ix-chip--color--critical--contrast:var(--si-sys-color-text-on-critical);--ix-chip--background--caution:var(--si-sys-color-background-caution);--ix-chip--background--caution--hover:var(--si-sys-color-background-caution-hover);--ix-chip--background--caution--active:var(--si-sys-color-background-caution-active);--ix-chip--border-color--caution:var(--si-sys-color-background-caution);--ix-chip--color--caution--contrast:var(--si-sys-color-text-on-caution);--ix-chip--background--warning:var(--si-sys-color-background-warning);--ix-chip--background--warning--hover:var(--si-sys-color-background-warning-hover);--ix-chip--background--warning--active:var(--si-sys-color-background-warning-active);--ix-chip--border-color--warning:var(--si-sys-color-background-warning);--ix-chip--color--warning--contrast:var(--si-sys-color-text-on-warning);--ix-chip--background--information:var(--si-sys-color-background-information);--ix-chip--background--information--hover:var(--si-sys-color-background-information-hover);--ix-chip--background--information--active:var(--si-sys-color-background-information-active);--ix-chip--border-color--information:var(--si-sys-color-background-information);--ix-chip--color--information:var(--si-sys-color-background-information);--ix-chip--color--information--contrast:var(--si-sys-color-text-on-information);--ix-chip--background--neutral:var(--si-sys-color-background-neutral);--ix-chip--background--neutral--hover:var(--si-sys-color-background-neutral-hover);--ix-chip--background--neutral--active:var(--si-sys-color-background-neutral-active);--ix-chip--border-color--neutral:var(--si-sys-color-background-neutral);--ix-chip--color--neutral:var(--si-sys-color-background-neutral);--ix-chip--color--neutral--contrast:var(--si-sys-color-text-on-neutral);--ix-chip--background--success:var(--si-sys-color-background-success);--ix-chip--background--success--hover:var(--si-sys-color-background-success-hover);--ix-chip--background--success--active:var(--si-sys-color-background-success-active);--ix-chip--border-color--success:var(--si-sys-color-background-success);--ix-chip--color--success:var(--si-sys-color-background-success);--ix-chip--color--success--contrast:var(--si-sys-color-text-on-success);--ix-chip-close-button--background:rgba(0, 0, 0, 0);--ix-chip-close-button--background--active:var(--si-sys-color-background-selected);--ix-chip-close-button--background--hover:var(--si-sys-color-background-hover);--ix-chip--background--outline:var(--si-sys-color-background-accent-secondary);--ix-chip--background--outline--active:var(--si-sys-color-background-selected);--ix-chip--background--outline--hover:var(--si-sys-color-background-hover);--ix-chip--color--outline:var(--si-sys-color-text-primary);--ix-chip--background--accent:var(--si-sys-color-background-accent);--ix-chip--background--accent--active:var(--si-sys-color-background-accent-active);--ix-chip--background--accent--hover:var(--si-sys-color-background-accent-hover);--ix-chip--color--accent:var(--si-sys-color-text-on-accent);--ix-chip--background--accent--outline:var(--si-sys-color-background-accent-secondary);--ix-chip--background--accent--outline--active:var(--si-sys-color-background-accent-secondary-active);--ix-chip--background--accent--outline--hover:var(--si-sys-color-background-accent-secondary-hover);--ix-chip--border-color--accent--outline:var(--si-sys-color-border-accent);--ix-chip--border-color--accent--outline--active:var(--si-sys-color-border-accent-active);--ix-chip--border-color--accent--outline--hover:var(--si-sys-color-border-accent-hover);--ix-chip--color--accent--outline--active:var(--si-sys-color-border-accent-active);--ix-chip--color--accent--outline:var(--si-sys-color-text-primary);--ix-chip--color--accent--outline--hover:var(--si-sys-color-border-accent-hover)}:host{--ix-chip-attachment--border-radius:var(--si-sys-sizing-border-radius-xs);--ix-chip--outline-offset--focus:var(--si-sys-sizing-focus-ring-offset);--ix-chip--padding-inline:var(--si-sys-sizing-spacing-x-50);--ix-chip-container--padding:var(--si-sys-sizing-spacing-y-40);--ix-chip-container--height:var(--si-sys-sizing-size-80);--ix-chip-container--max-height:var(--si-sys-sizing-size-80);--ix-chip-with-icon--margin-right:var(--si-sys-sizing-spacing-x-20);--ix-chip-close-button-container--padding-left:var(--si-sys-sizing-spacing-x-40);--ix-chip-inactive--padding-right--outline:var(--si-sys-sizing-spacing-x-20);--ix-chip-close--size:max(var(--si-sys-sizing-size-70), var(--si-sys-sizing-icon-sm) + 2 * var(--si-sys-sizing-spacing-x-20));--ix-chip-close--inset:var(--si-sys-sizing-spacing-x-20);--ix-chip--height:max(var(--si-sys-sizing-size-80), var(--si-sys-sizing-icon-md) + 2 * var(--si-sys-sizing-spacing-x-30));--ix-chip--max-height:max(var(--si-sys-sizing-size-80), var(--si-sys-sizing-icon-md) + 2 * var(--si-sys-sizing-spacing-x-30));--ix-chip-wrap--min-height:max(var(--si-sys-sizing-size-80), var(--si-sys-sizing-icon-md) + 2 * var(--si-sys-sizing-spacing-x-30));--ix-chip-wrap--max-height:max(var(--si-sys-sizing-size-80), var(--si-sys-sizing-icon-md) + 2 * var(--si-sys-sizing-spacing-x-30));--ix-chip-main--padding-block:var(--si-sys-sizing-spacing-y-40);--ix-chip-main--padding-right--outline:var(--si-sys-sizing-spacing-x-30);--ix-chip--border-radius:var(--si-sys-sizing-border-radius-full);--ix-chip--border-width--focus:var(--si-sys-sizing-border-width-default);--ix-chip--outline-width--focus:var(--si-sys-sizing-focus-ring-width)}:host{--ix-pill--background--outline:var(--si-sys-color-background-accent-secondary)}:host{--ix-pill--height:max(var(--si-sys-sizing-size-60), var(--si-sys-sizing-size-60) + 1lh - 16px);--ix-pill--max-height:max(var(--si-sys-sizing-size-60), var(--si-sys-sizing-size-60) + 1lh - 16px);--ix-pill--padding-inline:var(--si-sys-sizing-spacing-x-40);--ix-pill-icon--padding-left--outline:var(--si-sys-sizing-spacing-x-40);--ix-pill-icon--padding-right--outline:var(--si-sys-sizing-spacing-x-40);--ix-pill-solid-icon--padding-left:var(--si-sys-sizing-spacing-x-40);--ix-pill-solid-icon--padding-right:var(--si-sys-sizing-spacing-x-40);--ix-pill-with-gap--gap:var(--si-sys-sizing-spacing-x-20)}:host{display:inline-block;position:relative;height:var(--ix-pill--height);max-height:var(--ix-pill--max-height)}:host *,:host *::after,:host *::before{box-sizing:border-box}:host *{--ix-scrollbar-border:var(--si-sys-color-border-4);--ix-scrollbar-background:var(--si-sys-color-background-1)}:host *::-webkit-scrollbar-button{display:none}@-moz-document url-prefix(){:host *{scrollbar-color:var(--ix-scrollbar-border) var(--ix-scrollbar-background);scrollbar-width:thin}}:host *{}:host *::-webkit-scrollbar{width:8px;height:8px}:host *{}:host *::-webkit-scrollbar-track{border-radius:5px;background:var(--si-sys-color-background-1)}:host *::-webkit-scrollbar-track:hover{background:var(--si-sys-color-background-1)}:host *{}:host *::-webkit-scrollbar-thumb{border-radius:5px;background:var(--si-sys-color-border-4)}:host *{}:host *::-webkit-scrollbar-thumb:hover{background:var(--si-sys-color-border-2)}:host *::-webkit-scrollbar-corner{display:none}.container{display:inline-flex;width:inherit;max-width:100%;box-sizing:border-box;position:relative;align-items:center;border-radius:var(--ix-chip--border-radius);padding:var(--ix-chip-container--padding);vertical-align:top;height:var(--ix-chip-container--height);max-height:var(--ix-chip-container--max-height);cursor:default}.container .content-wrapper{display:inline-flex;align-items:center;flex:1;min-width:0}.container .with-icon{margin-right:var(--ix-chip-with-icon--margin-right)}.container .close-button-container{display:inline-flex;margin-left:auto;padding-left:var(--ix-chip-close-button-container--padding-left)}.container .slot-container{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.container.centerContent .content-wrapper{justify-content:center;text-align:center}.container.outline{padding-left:calc(var(--ix-pill--padding-inline) - var(--ix-chip--border-width--focus))}.container.outline.icon.danger .with-icon{color:var(--ix-chip--color--danger)}.container.outline.icon.critical .with-icon{color:var(--ix-chip--color--critical)}.container.outline.icon.caution .with-icon{color:var(--ix-chip-icon--color--caution)}.container.outline.icon.warning .with-icon{color:var(--ix-chip-icon--color--warning)}.container.outline.icon.information .with-icon{color:var(--ix-chip--color--information)}.container.outline.icon.neutral .with-icon{color:var(--ix-chip--color--neutral)}.container.outline.icon.success .with-icon{color:var(--ix-chip--color--success)}.container.outline.closable:not(.inactive){padding-right:calc(var(--ix-chip-inactive--padding-right--outline) - var(--ix-chip--border-width--focus))}.container.outline.closable.inactive,.container.outline:not(.closable){padding-right:calc(var(--ix-pill--padding-inline) - var(--ix-chip--border-width--focus))}.container:not(.outline){padding-left:var(--ix-pill--padding-inline)}.container:not(.outline).closable:not(.inactive){padding-right:var(--ix-chip-inactive--padding-right--outline)}.container:not(.outline).closable.inactive,.container:not(.outline):not(.closable){padding-right:var(--ix-pill--padding-inline)}.container.accent{background-color:var(--ix-chip--background--accent);color:var(--ix-chip--color--accent)}.container.accent .close-button{color:var(--ix-chip--color--accent);--ix-icon-button--color:var(--ix-chip--color--accent);pointer-events:auto}.container.accent.outline{color:var(--ix-chip--color--outline);background-color:var(--ix-chip--background--accent--outline);border:solid var(--ix-chip--border-width--focus) var(--ix-chip--border-color--accent--outline)}.container.accent.outline .close-button{color:var(--ix-chip--color--outline);--ix-icon-button--color:var(--ix-chip--color--outline)}.container.accent.outline .with-icon{color:var(--ix-chip-icon--color--accent)}.container.outline{border-width:var(--ix-chip--border-width--focus);border-style:solid}.container.danger{color:var(--ix-chip--color--danger--contrast)}.container.danger:not(.outline){background-color:var(--ix-chip--background--danger)}.container.danger:not(.outline) .close-button{color:var(--ix-chip--color--danger--contrast);--ix-icon-button--color:var(--ix-chip--color--danger--contrast)}.container.danger.outline{color:var(--ix-chip--color--outline);background-color:var(--ix-chip--background--outline);border-color:var(--ix-chip--border-color--danger)}.container.critical{color:var(--ix-chip--color--critical--contrast)}.container.critical:not(.outline){background-color:var(--ix-chip--background--critical)}.container.critical:not(.outline) .close-button{color:var(--ix-chip--color--critical--contrast);--ix-icon-button--color:var(--ix-chip--color--critical--contrast)}.container.critical.outline{color:var(--ix-chip--color--outline);background-color:var(--ix-chip--background--outline);border-color:var(--ix-chip--border-color--critical)}.container.caution{color:var(--ix-chip--color--caution--contrast)}.container.caution:not(.outline){background-color:var(--ix-chip--background--caution)}.container.caution:not(.outline) .close-button{color:var(--ix-chip--color--caution--contrast);--ix-icon-button--color:var(--ix-chip--color--caution--contrast)}.container.caution.outline{color:var(--ix-chip--color--outline);background-color:var(--ix-chip--background--outline);border-color:var(--ix-chip--border-color--caution)}.container.warning{color:var(--ix-chip--color--warning--contrast)}.container.warning:not(.outline){background-color:var(--ix-chip--background--warning)}.container.warning:not(.outline) .close-button{color:var(--ix-chip--color--warning--contrast);--ix-icon-button--color:var(--ix-chip--color--warning--contrast)}.container.warning.outline{color:var(--ix-chip--color--outline);background-color:var(--ix-chip--background--outline);border-color:var(--ix-chip--border-color--warning)}.container.information{color:var(--ix-chip--color--information--contrast)}.container.information:not(.outline){background-color:var(--ix-chip--background--information)}.container.information:not(.outline) .close-button{color:var(--ix-chip--color--information--contrast);--ix-icon-button--color:var(--ix-chip--color--information--contrast)}.container.information.outline{color:var(--ix-chip--color--outline);background-color:var(--ix-chip--background--outline);border-color:var(--ix-chip--border-color--information)}.container.neutral{color:var(--ix-chip--color--neutral--contrast)}.container.neutral:not(.outline){background-color:var(--ix-chip--background--neutral)}.container.neutral:not(.outline) .close-button{color:var(--ix-chip--color--neutral--contrast);--ix-icon-button--color:var(--ix-chip--color--neutral--contrast)}.container.neutral.outline{color:var(--ix-chip--color--outline);background-color:var(--ix-chip--background--outline);border-color:var(--ix-chip--border-color--neutral)}.container.success{color:var(--ix-chip--color--success--contrast)}.container.success:not(.outline){background-color:var(--ix-chip--background--success)}.container.success:not(.outline) .close-button{color:var(--ix-chip--color--success--contrast);--ix-icon-button--color:var(--ix-chip--color--success--contrast)}.container.success.outline{color:var(--ix-chip--color--outline);background-color:var(--ix-chip--background--outline);border-color:var(--ix-chip--border-color--success)}:host .container{height:100%;max-height:100%;justify-content:center}:host .container .with-icon{margin-right:0}:host .container.outline{background-color:var(--ix-pill--background--outline)}:host .container.outline.icon{padding-left:var(--ix-pill-icon--padding-left--outline);padding-right:var(--ix-pill-icon--padding-right--outline)}:host .container:not(.outline).icon{padding-left:var(--ix-pill-solid-icon--padding-left);padding-right:var(--ix-pill-solid-icon--padding-right)}:host .with-gap{gap:var(--ix-pill-with-gap--gap)}:host(.align-left) .container{justify-content:flex-start}`;
const Pill = class extends Mixin(...DefaultMixins) {
  constructor(hostRef) {
    super();
    registerInstance(this, hostRef);
  }
  get hostElement() {
    return getElement(this);
  }
  /**
   * Pill variant.
   * Defaults to `accent`. When unset or set to an unknown value the pill falls back to `accent` styling.
   *
   * @breaking-change 6.0.0 Status variant values renamed and default changed from `primary` to `accent`
   */
  variant = "accent";
  /**
   * Show pill as outline
   */
  outline = false;
  /**
   * Show icon
   */
  icon;
  /**
   * ARIA label for the icon
   */
  ariaLabelIcon;
  /**
   * Custom color for pill. Only working for `variant='custom'`
   */
  background;
  /**
   * Custom font color for pill. Only working for `variant='custom'`
   */
  pillColor;
  /**
   * Align pill content left
   */
  alignLeft = false;
  /**
   * Display a tooltip. By default, no tooltip will be displayed.
   * Add the attribute to display the text content of the component as a tooltip or use a string to display a custom text.
   */
  tooltipText = false;
  iconOnly = false;
  containerElementRef = makeRef();
  componentWillLoad() {
    this.checkIfContentAvailable();
  }
  checkIfContentAvailable() {
    const hasChildren = this.hostElement.children.length > 0;
    const hasTextContent = !!this.hostElement.textContent;
    this.iconOnly = !hasChildren && !hasTextContent;
  }
  getTooltip() {
    if (!this.tooltipText && !this.hostElement.hasAttribute("tooltip-text")) {
      return null;
    }
    const text = typeof this.tooltipText === "string" && this.tooltipText.trim() ? this.tooltipText : this.hostElement.textContent?.trim();
    return h("ix-tooltip", { for: this.containerElementRef.waitForCurrent(), "aria-label": text || void 0 }, text);
  }
  resolveVariant() {
    return CHIP_VARIANTS.includes(this.variant) ? this.variant : "accent";
  }
  render() {
    const variant = this.resolveVariant();
    let customStyle = {};
    if (variant === "custom") {
      customStyle = {
        color: this.pillColor,
        [this.outline ? "borderColor" : "backgroundColor"]: this.background
      };
    }
    const hasAccessibleName = this.hostElement.hasAttribute("aria-label") || this.hostElement.hasAttribute("aria-labelledby");
    let hostRole = void 0;
    if (this.hostElement.hasAttribute("role")) {
      hostRole = this.hostElement.getAttribute("role") ?? void 0;
    } else if (hasAccessibleName) {
      hostRole = "group";
    }
    const iconIsDecorative = !this.ariaLabelIcon?.trim();
    return h(Host, { key: "5653f38773fc4edfb543b26f499e947030eeb1fe", style: variant === "custom" ? {
      "--ix-icon-button--color": this.pillColor
    } : {}, class: {
      "align-left": this.alignLeft
    }, role: hostRole }, h("div", { key: "4bb12b726b391e8cc0852c79635f21903788f825", ref: this.containerElementRef, style: { ...customStyle }, class: {
      container: true,
      outline: this.outline,
      inactive: false,
      danger: variant === "danger",
      warning: variant === "warning",
      caution: variant === "caution",
      information: variant === "information",
      accent: variant === "accent",
      critical: variant === "critical",
      success: variant === "success",
      neutral: variant === "neutral",
      custom: variant === "custom",
      closable: false,
      icon: !!this.icon,
      "with-gap": !this.iconOnly
    } }, this.icon && h("ix-icon", { key: "4506e6ddc9191c68e60db1e9ee88481df25ebdef", class: {
      "with-icon": true
    }, name: this.icon, size: "16", "aria-label": this.ariaLabelIcon, "aria-hidden": a11yBoolean(iconIsDecorative) }), h("span", { key: "9bbeabd74f0449ba9e55a9f893429c5855811cd3", class: "slot-container" }, h("ix-typography", { key: "106e651c5e0800b0bc1befbfd71dbdb112e3e991", format: "body" }, h("slot", { key: "7b84805bc9181008bbe6a42e59c6b81275a0263f", onSlotchange: () => this.checkIfContentAvailable() })))), this.getTooltip());
  }
};
Pill.style = pillCss();
const tabItemCss = () => `@charset "UTF-8";:host{--ix-tab-item-pill--background:var(--si-sys-color-background-0);--ix-tab-item--outline-color--focus:var(--si-sys-color-effects-focus);--ix-tab-item-pill--color--outline:var(--si-sys-color-text-primary);--ix-tab-item-animated-circle--background:var(--si-sys-color-background-1);--ix-tab-item-animated-circle--background--active:var(--si-sys-color-background-accent-secondary-active);--ix-tab-item-animated-circle--background--disabled:rgba(0, 0, 0, 0);--ix-tab-item-animated-circle--background--hover:var(--si-sys-color-background-accent-secondary-hover);--ix-tab-item-animated-circle--background--selected:rgba(0, 0, 0, 0);--ix-tab-item-animated-circle--border-color:rgba(0, 0, 0, 0);--ix-tab-item-animated-circle--border-color--disabled:rgba(0, 0, 0, 0);--ix-tab-item-animated-circle--border-color--selected:var(--si-sys-color-border-accent-active);--ix-tab-item-animated-icon--color:var(--si-sys-color-text-primary);--ix-tab-item-animated-icon--color--selected:var(--si-sys-color-text-accent-active);--ix-tab-item--background:rgba(0, 0, 0, 0);--ix-tab-item--background--active:var(--si-sys-color-background-accent-secondary-active);--ix-tab-item--background--disabled:rgba(0, 0, 0, 0);--ix-tab-item--background--hover:var(--si-sys-color-background-accent-secondary-hover);--ix-tab-item--background--selected:rgba(0, 0, 0, 0);--ix-tab-item--color:var(--si-sys-color-text-primary);--ix-tab-item--color--active:var(--si-sys-color-text-primary);--ix-tab-item--color--disabled:var(--si-sys-color-text-disabled);--ix-tab-item--color--hover:var(--si-sys-color-text-primary);--ix-tab-item--color--selected:var(--si-sys-color-text-accent-active);--ix-tab-item-indicator--background--disabled:var(--si-sys-color-border-3);--ix-tab-item-indicator--background--selected:var(--si-sys-color-border-accent-active);--ix-tab-item-pill--border-color:var(--si-sys-color-border-3);--ix-tab-item-pill--border-color--disabled:var(--si-sys-color-border-3);--ix-tab-item-pill--border-color--selected:var(--si-sys-color-border-accent-active)}:host{--ix-tab-item--font:var(--si-sys-typography-h5);--ix-tab-item-pill--font:var(--si-sys-typography-body-sm);--ix-tab-item--size:var(--si-sys-sizing-size-90);--ix-tab-item--min-height:var(--si-sys-sizing-size-90);--ix-tab-item--max-height:var(--si-sys-sizing-size-90);--ix-tab-item--padding:var(--si-sys-sizing-border-width-default) var(--si-sys-sizing-spacing-x-80);--ix-tab-item--gap:var(--si-sys-sizing-spacing-x-40);--ix-tab-item-circle--height:var(--si-sys-sizing-size-100);--ix-tab-item-circle--width:var(--si-sys-sizing-size-100);--ix-tab-item--height--rounded:var(--si-sys-sizing-size-110);--ix-tab-item-circle--min-height:var(--si-sys-sizing-size-110);--ix-tab-item-circle--max-height:calc(var(--si-sys-sizing-size-110) + var(--si-sys-sizing-spacing-y-40));--ix-tab-item-icon-only--padding:var(--si-sys-sizing-spacing-y-60);--ix-tab-item--height--small:var(--si-sys-sizing-size-80);--ix-tab-item--min-height--small:var(--si-sys-sizing-size-80);--ix-tab-item--max-height--small:var(--si-sys-sizing-size-80);--ix-tab-item--padding--small:var(--si-sys-sizing-spacing-y-60) var(--si-sys-sizing-spacing-x-60);--ix-tab-item-icon--padding:var(--si-sys-sizing-spacing-y-60) var(--si-sys-sizing-spacing-x-20);--ix-tab-item-circle--border-width:var(--si-sys-sizing-border-width-selected);--ix-tab-item-counter--height:max(16px, 1lh);--ix-tab-item-counter--border-width:var(--si-sys-sizing-border-width-default);--ix-tab-item-counter--border-radius:var(--si-sys-sizing-border-radius-full);--ix-tab-item-counter--bottom:var(--si-sys-sizing-spacing-y-30);--ix-tab-item-counter--padding-left:var(--si-sys-sizing-spacing-x-20);--ix-tab-item-counter--padding-right:var(--si-sys-sizing-spacing-x-20);--ix-tab-item-indicator--height:var(--si-sys-sizing-border-width-selected);--ix-tab-item--outline-width--focus:var(--si-sys-sizing-focus-ring-width);--ix-tab-item-circle--outline-offset--focus:var(--si-sys-sizing-focus-ring-offset)}:host{position:relative;display:flex;align-items:center;justify-content:center;font:var(--ix-tab-item--font);background-color:var(--ix-tab-item--background);color:var(--ix-tab-item--color);touch-action:none;height:var(--ix-tab-item--size);min-height:var(--ix-tab-item--min-height);max-height:var(--ix-tab-item--max-height);padding:var(--ix-tab-item--padding);gap:var(--ix-tab-item--gap)}:host *,:host *::after,:host *::before{box-sizing:border-box}:host *{--ix-scrollbar-border:var(--si-sys-color-border-4);--ix-scrollbar-background:var(--si-sys-color-background-1)}:host *::-webkit-scrollbar-button{display:none}@-moz-document url-prefix(){:host *{scrollbar-color:var(--ix-scrollbar-border) var(--ix-scrollbar-background);scrollbar-width:thin}}:host *{}:host *::-webkit-scrollbar{width:8px;height:8px}:host *{}:host *::-webkit-scrollbar-track{border-radius:5px;background:var(--si-sys-color-background-1)}:host *::-webkit-scrollbar-track:hover{background:var(--si-sys-color-background-1)}:host *{}:host *::-webkit-scrollbar-thumb{border-radius:5px;background:var(--si-sys-color-border-4)}:host *{}:host *::-webkit-scrollbar-thumb:hover{background:var(--si-sys-color-border-2)}:host *::-webkit-scrollbar-corner{display:none}:host .text{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}:host .text span,:host .text span::before{pointer-events:none}:host .text{vertical-align:middle}:host slot{white-space:nowrap}:host .circle{display:flex;justify-content:center;align-items:center;height:var(--ix-tab-item-circle--height);width:var(--ix-tab-item-circle--width);background-color:var(--ix-tab-item-animated-circle--background);border-radius:50%;border:var(--ix-tab-item-circle--border-width) solid var(--ix-tab-item-animated-circle--border-color);color:var(--ix-tab-item-animated-icon--color);cursor:pointer}:host .circle:hover{background-color:var(--ix-tab-item-animated-circle--background--hover)}:host .circle:active{background-color:var(--ix-tab-item-animated-circle--background--active)}:host .counter{position:absolute;z-index:1;height:var(--ix-tab-item-counter--height);width:auto;background-color:var(--ix-tab-item-pill--background);border:var(--ix-tab-item-counter--border-width) solid var(--ix-tab-item-pill--border-color);border-radius:var(--ix-tab-item-counter--border-radius);bottom:var(--ix-tab-item-counter--bottom);display:flex;justify-content:center;align-items:center;padding-left:var(--ix-tab-item-counter--padding-left);padding-right:var(--ix-tab-item-counter--padding-right);font:var(--ix-tab-item-pill--font);color:var(--ix-tab-item-pill--color--outline);cursor:pointer}:host .counter.selected{border-color:var(--ix-tab-item-pill--border-color--selected)}:host .counter.disabled{border-color:var(--ix-tab-item-pill--border-color--disabled);cursor:default}:host .hidden{display:none}:host(:not(.disabled)){cursor:pointer}:host(.circle){height:var(--ix-tab-item--height--rounded);min-height:var(--ix-tab-item-circle--min-height);max-height:var(--ix-tab-item-circle--max-height)}:host(.stretched){flex-basis:100%;width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}:host(.stretched) div{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}:host(.selected:not(.disabled)){background-color:var(--ix-tab-item--background--selected);color:var(--ix-tab-item--color--selected)}:host(.selected:not(.disabled))::after{content:"";position:absolute;left:0;width:100%;height:var(--ix-tab-item-indicator--height);background-color:var(--ix-tab-item-indicator--background--selected)}:host(.selected:not(.disabled)) .circle{background-color:var(--ix-tab-item-animated-circle--background--selected);color:var(--ix-tab-item-animated-icon--color--selected);border-color:var(--ix-tab-item-animated-circle--border-color--selected)}:host(.selected:not(.disabled)) .circle:hover{background-color:var(--ix-tab-item-animated-circle--background--selected)}:host(.selected.bottom:not(.disabled)){background-color:var(--ix-tab-item--background--selected);color:var(--ix-tab-item--color--selected)}:host(.selected.bottom:not(.disabled))::after{bottom:0px}:host(.selected.top:not(.disabled))::after{top:0px}:host(:hover:not(.circle):not(.disabled)){background-color:var(--ix-tab-item--background--hover);color:var(--ix-tab-item--color--hover)}:host(:active:not(.circle):not(.disabled)){background-color:var(--ix-tab-item--background--active);color:var(--ix-tab-item--color--active)}:host(.disabled){cursor:default;color:var(--ix-tab-item--color--disabled);background-color:var(--ix-tab-item--background--disabled);pointer-events:none}:host(.disabled)::after{background-color:var(--ix-tab-item-indicator--background--disabled)}:host(.disabled) .circle{background-color:var(--ix-tab-item-animated-circle--background--disabled);border-color:var(--ix-tab-item-animated-circle--border-color--disabled);cursor:default}:host(.icon-only){display:flex;justify-content:center;align-items:center;padding:var(--ix-tab-item-icon-only--padding)}:host(.small-tab){height:var(--ix-tab-item--height--small);min-height:var(--ix-tab-item--min-height--small);max-height:var(--ix-tab-item--max-height--small);padding:var(--ix-tab-item--padding--small)}:host(.small-tab.icon){padding:var(--ix-tab-item-icon--padding)}:host(:not(.circle):focus-visible){outline-offset:calc(var(--ix-tab-item--outline-width--focus) * -1);outline:var(--ix-tab-item--outline-width--focus) solid var(--ix-tab-item--outline-color--focus)}:host(.circle:focus-visible){outline:none}:host(.circle:focus-visible) .circle{outline-offset:var(--ix-tab-item-circle--outline-offset--focus);outline:var(--ix-tab-item--outline-width--focus) solid var(--ix-tab-item--outline-color--focus)}:host(.bottom)::before{content:"";position:absolute;background-color:var(--ix-tabs-indicator--background);width:100%;height:var(--ix-tabs-indicator--height);left:0;bottom:0}:host(.bottom)::after{content:"";position:absolute;background-color:var(--ix-tabs-indicator--background--selected);height:var(--ix-tabs-indicator--height);left:0;bottom:0}:host(.bottom)::before,:host(.bottom)::after{top:auto;bottom:0}:host(.top)::before{content:"";position:absolute;background-color:var(--ix-tabs-indicator--background);width:100%;height:var(--ix-tabs-indicator--height);left:0;bottom:0}:host(.top)::after{content:"";position:absolute;background-color:var(--ix-tabs-indicator--background--selected);height:var(--ix-tabs-indicator--height);left:0;bottom:0}:host(.top)::before,:host(.top)::after{top:0;bottom:auto}`;
const TabItem = class extends Mixin(...DefaultMixins, ComponentIdMixin, BaseTabMixin) {
  constructor(hostRef) {
    super();
    registerInstance(this, hostRef);
    this.tabClick = createEvent(this, "tabClick", 7);
    this.tabClose = createEvent(this, "tabClose", 7);
  }
  get hostElement() {
    return getElement(this);
  }
  /**
   * Set selected tab
   */
  selected = false;
  /**
   * Set disabled tab
   */
  disabled = false;
  /**
   * Set icon of the tab
   *
   * @since 5.0.0
   */
  icon;
  /**
   * Set counter value
   */
  counter;
  /**
   * If the tab can be closed
   *
   * @since 5.0.0
   */
  closable = false;
  /**
   * Tab label
   *
   * @since 5.0.0
   */
  label;
  /**
   * Aria label for the close button, important for accessibility
   *
   * @since 5.0.0
   */
  ariaLabelCloseButton = "Close tab";
  /** @internal */
  placement = "bottom";
  /** @internal */
  rounded = false;
  /** @internal */
  small = false;
  /** @internal */
  layout = "auto";
  /** @internal */
  iconOnly = false;
  /**
   * Emitted when the tab is clicked.
   */
  tabClick;
  /**
   * Emitted when the tab's close button is clicked.
   */
  tabClose;
  onTabSelect(event) {
    if (event.defaultPrevented) {
      return;
    }
    if (this.disabled) {
      event.preventDefault();
      return;
    }
    const clientEvent = this.tabClick.emit({
      tabKey: this.tabKey,
      nativeEvent: event
    });
    if (clientEvent.defaultPrevented) {
      event.stopPropagation();
    }
  }
  render() {
    let variant = "normal";
    const label = this.label || this.hostElement.textContent?.trim();
    if (this.rounded) {
      variant = "rounded";
    } else if (this.icon && (label === void 0 || label === "")) {
      variant = "icon-only";
    } else {
      variant = "normal";
    }
    return h(Host, { key: "2cf4df050aa0e86fa5b82b639f4af67cd1eabe17", id: this.getHostElementId(), role: "tab", "aria-selected": a11yBoolean(this.selected), tabIndex: this.selected && !this.disabled ? 0 : -1, class: {
      selected: this.selected,
      disabled: this.disabled,
      "small-tab": this.small,
      "icon-only": variant === "icon-only",
      stretched: this.layout === "stretched",
      bottom: this.placement === "bottom",
      top: this.placement === "top",
      circle: this.rounded
    }, onClick: (event) => this.onTabSelect(event), onKeyDown: (event) => {
      if (event.key === "Enter" || event.key === " ") {
        this.onTabSelect(event);
      }
      if (this.closable && event.key === "Delete") {
        event.preventDefault();
        this.tabClose.emit({
          tabKey: this.tabKey,
          nativeEvent: event
        });
      }
    } }, variant === "rounded" && h("div", { key: "8906954c92e04be2fab00ff111bf00b602266e52", class: {
      circle: true
    } }, this.icon && h("ix-icon", { key: "1e7012fe59f63deefd0c0c4841c34d20cc6b6b8f", name: this.icon, size: "32" }), h("slot", { key: "fe1aa7cab68a45e534f15e06af2ad9f262ef7064" })), this.icon && variant === "icon-only" && h("ix-icon", { key: "ef83eac549a3e84a72199db1d78dd89a11524b53", name: this.icon, class: "tab-icon" }), this.icon && variant === "normal" && h("ix-icon", { key: "4ea50567a163da0cb91021eeede5568f917e681e", name: this.icon, class: "tab-icon" }), variant === "normal" && h("div", { key: "22e461c25046e9234e3cfa7daea2938067c6eba6", class: {
      text: !!this.label,
      selected: this.selected,
      disabled: this.disabled
    } }, this.label, h("slot", { key: "71899ef82b57dfdb36cf7a1caaf1872cf78a73d1" })), variant === "rounded" && this.counter !== void 0 && h("div", { key: "56798930af894f7bc50b7d279681967aba50ed64", class: {
      counter: true,
      selected: this.selected,
      disabled: this.disabled
    } }, this.counter), this.counter && variant !== "rounded" && h("ix-pill", { key: "8d3a15e022948ddb8d42bdd711c1e70b26b3abb5", variant: "accent", outline: true, class: "tab-counter" }, this.counter), this.closable && variant !== "rounded" && h("ix-icon-button", { key: "db8dd8d3199645b38bf5bfc6b033b5dbdfc6b56e", "aria-label": this.ariaLabelCloseButton, class: "close-tab", size: "12", variant: "subtle-tertiary", icon: iconClose, onClick: (event) => {
      event.stopPropagation();
      event.preventDefault();
      this.tabClose.emit({
        tabKey: this.tabKey,
        nativeEvent: event
      });
    } }));
  }
};
TabItem.style = tabItemCss();
const tabSetCss = () => `@charset "UTF-8";:host *,:host *::after,:host *::before{box-sizing:border-box}:host *{--ix-scrollbar-border:var(--si-sys-color-border-4);--ix-scrollbar-background:var(--si-sys-color-background-1)}:host *::-webkit-scrollbar-button{display:none}@-moz-document url-prefix(){:host *{scrollbar-color:var(--ix-scrollbar-border) var(--ix-scrollbar-background);scrollbar-width:thin}}:host *{}:host *::-webkit-scrollbar{width:8px;height:8px}:host *{}:host *::-webkit-scrollbar-track{border-radius:5px;background:var(--si-sys-color-background-1)}:host *::-webkit-scrollbar-track:hover{background:var(--si-sys-color-background-1)}:host *{}:host *::-webkit-scrollbar-thumb{border-radius:5px;background:var(--si-sys-color-border-4)}:host *{}:host *::-webkit-scrollbar-thumb:hover{background:var(--si-sys-color-border-2)}:host *::-webkit-scrollbar-corner{display:none}`;
function setIdReference(element, attribute, target) {
  if (target?.id && target.getRootNode() === element.getRootNode()) {
    element.setAttribute(attribute, target.id);
  } else {
    element.removeAttribute(attribute);
  }
}
const TabSet = class {
  constructor(hostRef) {
    registerInstance(this, hostRef);
  }
  get hostElement() {
    return getElement(this);
  }
  get tabPanels() {
    return Array.from(queryElements(this.hostElement, "ix-tab-panel"));
  }
  get tabList() {
    return this.hostElement?.querySelector("ix-tabs");
  }
  get tabListItems() {
    if (!this.tabList) {
      return [];
    }
    return Array.from(this.tabList.querySelectorAll("ix-tab-item"));
  }
  panelsObserver;
  componentWillLoad() {
    this.panelsObserver = new MutationObserver(() => this.onPanelComponentsChange());
    this.panelsObserver.observe(this.hostElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["id", "tab-key"]
    });
    this.onPanelComponentsChange();
  }
  componentDidLoad() {
    this.onPanelComponentsChange();
  }
  disconnectedCallback() {
    this.panelsObserver?.disconnect();
  }
  onPanelComponentsChange() {
    const tabs = this.tabList;
    if (!tabs) {
      return;
    }
    const panels = this.tabPanels;
    const tabItems = this.tabListItems;
    tabItems.forEach((tab) => {
      const panel = panels.find((panel2) => panel2.tabKey === tab.tabKey);
      setIdReference(tab, "aria-controls", panel);
    });
    panels.forEach((panel) => {
      const tab = tabItems.find((tab2) => tab2.tabKey === panel.tabKey);
      setIdReference(panel, "aria-labelledby", tab);
    });
    if (tabs.activeTabKey) {
      this.checkPanelsVisibility();
    }
  }
  checkPanelsVisibility() {
    const tabs = this.tabList?.querySelectorAll("ix-tab-item");
    const panels = this.tabPanels;
    if (!tabs || !panels) {
      return;
    }
    panels.forEach((panel) => {
      panel.hidden = panel.tabKey === this.tabList?.activeTabKey ? false : true;
    });
  }
  render() {
    return h(Host, { key: "2048daf7c46307d199bc1133812cbc374a7e7eb8", onTabChange: () => this.checkPanelsVisibility() }, h("slot", { key: "86f28f8cfb2be5dd70362f5d9f578ca5662f45ab" }));
  }
};
TabSet.style = tabSetCss();
function emitEvent(action, emitter, rollback) {
  const result = action();
  const { defaultPrevented } = emitter.emit(result.new);
  if (defaultPrevented) {
    rollback(result.old);
  }
  return result;
}
const tabsCss = () => `@charset "UTF-8";:host{--ix-tabs--outline-color--focus:var(--si-sys-color-effects-focus);--ix-tabs-indicator--background:var(--si-sys-color-border-3);--ix-tabs-indicator--background--selected:var(--si-sys-color-border-accent-active)}:host{--ix-tabs--padding-right:calc(var(--si-sys-sizing-spacing-x-100) + var(--si-sys-sizing-spacing-x-20));--ix-tabs-overflow-shadow--fade-width:calc(var(--ix-tabs--padding-right) + var(--si-sys-sizing-border-width-default));--ix-tabs-indicator--height:var(--si-sys-sizing-border-width-default);--ix-tabs-context-menu--margin-right:var(--si-sys-sizing-spacing-x-40);--ix-tabs--outline-width--focus:var(--si-sys-sizing-focus-ring-width);--ix-tabs--outline-offset:calc(-1 * var(--ix-tabs--outline-width--focus))}:host{width:auto;display:flex;align-items:center;position:relative}:host *,:host *::after,:host *::before{box-sizing:border-box}:host *{--ix-scrollbar-border:var(--si-sys-color-border-4);--ix-scrollbar-background:var(--si-sys-color-background-1)}:host *::-webkit-scrollbar-button{display:none}@-moz-document url-prefix(){:host *{scrollbar-color:var(--ix-scrollbar-border) var(--ix-scrollbar-background);scrollbar-width:thin}}:host *{}:host *::-webkit-scrollbar{width:8px;height:8px}:host *{}:host *::-webkit-scrollbar-track{border-radius:5px;background:var(--si-sys-color-background-1)}:host *::-webkit-scrollbar-track:hover{background:var(--si-sys-color-background-1)}:host *{}:host *::-webkit-scrollbar-thumb{border-radius:5px;background:var(--si-sys-color-border-4)}:host *{}:host *::-webkit-scrollbar-thumb:hover{background:var(--si-sys-color-border-2)}:host *::-webkit-scrollbar-corner{display:none}:host .tabs-container{display:flex;flex-direction:row;position:relative;width:100%;justify-content:space-between;align-items:center}:host .tabs-container.top::before{content:"";position:absolute;background-color:var(--ix-tabs-indicator--background);width:100%;height:var(--ix-tabs-indicator--height);left:0;bottom:0}:host .tabs-container.top::after{content:"";position:absolute;background-color:var(--ix-tabs-indicator--background--selected);height:var(--ix-tabs-indicator--height);left:0;bottom:0}:host .tabs-container.top::before,:host .tabs-container.top::after{top:0;bottom:auto}:host .tabs-container.bottom::before{content:"";position:absolute;background-color:var(--ix-tabs-indicator--background);width:100%;height:var(--ix-tabs-indicator--height);left:0;bottom:0}:host .tabs-container.bottom::after{content:"";position:absolute;background-color:var(--ix-tabs-indicator--background--selected);height:var(--ix-tabs-indicator--height);left:0;bottom:0}:host .tabs-container.bottom::before,:host .tabs-container.bottom::after{top:auto;bottom:0}:host .tabs{position:relative;display:flex;flex-direction:row;flex-wrap:nowrap;overflow:auto;scroll-behavior:smooth;width:100%;touch-action:pan-y;scrollbar-width:none}:host .tabs::-webkit-scrollbar{display:none}:host .overflow-shadow .tabs:not(.tabs-stretched){padding-right:var(--ix-tabs--padding-right)}:host .tabs:focus-visible{outline-offset:var(--ix-tabs--outline-offset);outline:var(--ix-tabs--outline-width--focus) solid var(--ix-tabs--outline-color--focus)}:host .tabs-context-menu{margin-right:var(--ix-tabs-context-menu--margin-right)}:host .overflow-shadow-container{display:block;position:relative;height:100%;width:100%;pointer-events:all;overflow:auto}:host .overflow-shadow{-webkit-mask-image:linear-gradient(90deg, black calc(100% - var(--ix-tabs-overflow-shadow--fade-width)), transparent 100%);mask-image:linear-gradient(90deg, black calc(100% - var(--ix-tabs-overflow-shadow--fade-width)), transparent 100%)}:host .overflow-shadow:has(.tabs:focus-visible){-webkit-mask-image:none;mask-image:none}`;
const Tabs = class extends Mixin(...DefaultMixins, InheritAriaAttributesMixin) {
  constructor(hostRef) {
    super();
    registerInstance(this, hostRef);
    this.tabChange = createEvent(this, "tabChange", 7);
    this.tabClose = createEvent(this, "tabClose", 7);
  }
  get hostElement() {
    return getElement(this);
  }
  getIgnoredAriaAttributes() {
    return ["role"];
  }
  /**
   * Set tab items to small size
   */
  small = false;
  /**
   * Set rounded tabs
   */
  rounded = false;
  /**
   * Set layout width style
   */
  layout = "auto";
  /**
   * Set placement style
   */
  placement = "bottom";
  /**
   * Aria label for the overflow menu button.
   *
   * @since 5.0.0
   */
  ariaLabelMoreTabs = "Show all tabs";
  /**
   * Active tab key.
   *
   * @since 5.0.0
   */
  activeTabKey;
  /**
   * Keyboard interaction behavior:
   * automatic:  A tabs widget where tabs are automatically activated and their panel is displayed when they receive focus.
   * manual: A tabs widget where users activate a tab and display its panel by pressing Space or Enter.
   *
   * @since 5.0.0
   */
  keyboardNavigation = "automatic";
  /**
   * Tab selection event. Event detail contains the new active tab key.
   *
   * @since 5.0.0
   */
  tabChange;
  /**
   * Tab close event. Event detail contains the closed tab key.
   *
   * @since 5.0.0
   */
  tabClose;
  isTabsOverflow = false;
  overflowMenuItems = [];
  resizeObserver;
  itemsObserver;
  tabsContainerRef = makeRef();
  tabsRef = makeRef();
  get tabs() {
    return Array.from(this.hostElement.querySelectorAll("ix-tab-item"));
  }
  componentDidLoad() {
    this.itemsObserver = new MutationObserver(() => {
      if (this.activeTabKey !== void 0) {
        this.onActiveTabChange(this.activeTabKey, this.tabs.find((tab) => tab.selected)?.tabKey);
      }
      this.onComponentChildrenChange();
      requestAnimationFrameNoNgZone(() => this.onComponentResize());
    });
    this.itemsObserver.observe(this.hostElement, {
      childList: true,
      subtree: true,
      attributes: true,
      characterData: true
    });
    this.resizeObserver = new ResizeObserver(() => this.onComponentResize());
    this.resizeObserver.observe(this.hostElement);
    this.onComponentResize();
  }
  componentWillLoad() {
    super.componentWillLoad();
    this.onComponentChildrenChange();
    if (this.activeTabKey) {
      this.setTabActive(this.activeTabKey);
    }
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
    if (this.itemsObserver) {
      this.itemsObserver.disconnect();
    }
  }
  onActiveTabChange(tabKey, oldTabKey) {
    const tabs = this.tabs;
    const activeTab = tabs.find((tab) => tab.selected);
    if (activeTab?.tabKey === tabKey) {
      return;
    }
    if (tabKey !== void 0 && !tabs.some((tab) => tab.tabKey === tabKey && !tab.disabled)) {
      return;
    }
    this.emitTabChangeEvent(tabKey, oldTabKey);
  }
  setTabActive(tabKey) {
    const tabs = this.tabs;
    if (tabKey === void 0) {
      tabs.forEach((tab) => tab.selected = false);
      this.onComponentChildrenChange();
      this.activeTabKey = void 0;
      return;
    }
    const newTab = tabs.find((tab) => tab.tabKey === tabKey);
    if (!newTab) {
      return;
    }
    if (newTab.disabled) {
      return;
    }
    tabs.forEach((tab) => tab.selected = false);
    newTab.selected = true;
    this.onComponentChildrenChange();
    this.activeTabKey = newTab.tabKey;
    newTab.scrollIntoView({
      behavior: "smooth",
      block: "center",
      inline: "center"
    });
    return this.activeTabKey;
  }
  onComponentChildrenChange() {
    const tabItems = this.tabs;
    tabItems.forEach((tab) => {
      const propertiesToInherit = {
        layout: this.layout,
        small: this.small,
        rounded: this.rounded,
        placement: this.placement,
        iconOnly: tabItems.every((t) => !t.label && !!t.icon)
      };
      Object.assign(tab, propertiesToInherit);
    });
    this.overflowMenuItems = Array.from(tabItems).map((item) => ({
      tabKey: item.tabKey,
      label: item.label || item.textContent || "",
      icon: item.icon,
      disabled: item.disabled
    }));
    const isTabSelected = tabItems.some((tab) => tab.selected);
    if (!isTabSelected && tabItems.length > 0 && hasKeyboardMode()) {
      tabItems[0].focus();
      this.emitTabChangeEvent(tabItems[0].tabKey);
    }
  }
  onComponentResize() {
    const tabs = this.tabsRef.current;
    const tabsContainer = this.tabsContainerRef.current;
    if (!tabs || !tabsContainer) {
      return;
    }
    readTask(() => {
      const paddingRight = parseFloat(getComputedStyle(tabs).paddingRight) || 0;
      const contentWidth = tabs.scrollWidth - paddingRight;
      this.isTabsOverflow = contentWidth > tabsContainer.clientWidth + 1;
    });
  }
  onTabClick(event) {
    if (event.defaultPrevented) {
      return;
    }
    if (event.detail.tabKey === void 0) {
      return;
    }
    this.emitTabChangeEvent(event.detail.tabKey);
  }
  emitTabChangeEvent(tabKey, oldTabKey = this.activeTabKey) {
    emitEvent(() => {
      const newKey = this.setTabActive(tabKey);
      return {
        new: newKey,
        old: oldTabKey
      };
    }, this.tabChange, (oldKey) => this.setTabActive(oldKey));
  }
  onTabsNavigate(event) {
    if (event.target instanceof HTMLElement && event.target.getAttribute("role") === "tablist") {
      return;
    }
    const tabs = this.tabs.filter((tab) => !tab.disabled);
    let currentIndex = tabs.findIndex((tab) => tab.selected);
    if (this.keyboardNavigation === "manual") {
      currentIndex = tabs.findIndex((tab) => tab === document.activeElement);
    }
    const activeTab = (tab) => {
      tab.focus();
      if (this.keyboardNavigation === "automatic") {
        this.emitTabChangeEvent(tab.tabKey);
      }
    };
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      if (currentIndex === -1) {
        return;
      }
      const indexOffset = event.key === "ArrowRight" ? 1 : -1;
      const nextIndex = (currentIndex + indexOffset + tabs.length) % tabs.length;
      const nextTab = tabs[nextIndex];
      activeTab(nextTab);
    }
    if (event.key === "Home") {
      event.preventDefault();
      activeTab(tabs[0]);
    }
    if (event.key === "End") {
      event.preventDefault();
      activeTab(tabs[tabs.length - 1]);
    }
  }
  render() {
    return h(Host, { key: "53da85bbed5e4f4ef2b8b90cc495d90aea4297d4", onTabClick: (event) => this.onTabClick(event), class: {
      small: this.small
    } }, h("div", { key: "6baf2c055fbf10b49a67fc36ba36124491605aa8", ref: this.tabsContainerRef, class: {
      "tabs-container": true,
      top: this.placement === "top",
      bottom: this.placement === "bottom"
    } }, h("div", { key: "995cca816876fec5c8512f96083c44e795f3b813", class: {
      "overflow-shadow-container": true,
      "overflow-shadow": this.isTabsOverflow
    } }, h("div", { key: "7bf145b4387d0dd001b586a2064161d84f889fb5", role: "tablist", ...this.inheritAriaAttributes, ref: this.tabsRef, class: {
      tabs: true,
      "tabs-stretched": this.layout === "stretched"
    }, tabIndex: this.isTabsOverflow ? 0 : -1, onKeyDown: (event) => this.onTabsNavigate(event) }, h("slot", { key: "8a117059f438646b8e0a819ced8652c51e52eeed" }))), this.isTabsOverflow && this.layout !== "stretched" && h("ix-dropdown-button", { key: "9657a527b259c0d048a4ec4f77c1e1d76fc8ecca", ariaLabel: this.ariaLabelMoreTabs, icon: iconMoreMenu, class: {
      "tabs-context-menu": true
    }, variant: "subtle-tertiary" }, this.overflowMenuItems.map((item) => h("ix-dropdown-item", { key: item.tabKey, checked: item.tabKey === this.activeTabKey, icon: item.icon, label: item.label, disabled: item.disabled, onClick: () => this.activeTabKey = item.tabKey })))));
  }
  static get delegatesFocus() {
    return true;
  }
  static get watchers() {
    return {
      "activeTabKey": [{
        "onActiveTabChange": 0
      }]
    };
  }
};
Tabs.style = tabsCss();
export {
  Pill as ix_pill,
  TabItem as ix_tab_item,
  TabSet as ix_tab_set,
  Tabs as ix_tabs
};
