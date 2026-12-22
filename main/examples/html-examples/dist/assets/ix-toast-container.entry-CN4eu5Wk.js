import { r as registerInstance, g as getElement, h, H as Host } from "./index-CgUi6DzV-DJIr1oz5.js";
import { T as TypedEvent } from "./typed-event-CWshStHZ-DBYwEilm.js";
import "./preload-helper-UZRgTS1n.js";
const toastContainerCss = () => `@charset "UTF-8";:host{--ix-toast-container--z-index:var(--theme-z-index-toast)}:host{--ix-toast-container--margin-block-end:var(--si-sys-sizing-spacing-y-60);--ix-toast-container-top-right--right:var(--si-sys-sizing-spacing-x-60);--ix-toast-container-top-right--top:var(--si-sys-sizing-spacing-y-90);--ix-toast-container-bottom-right--right:var(--si-sys-sizing-spacing-x-60);--ix-toast-container-bottom-right--bottom:var(--si-sys-sizing-spacing-y-90)}:host *,:host *::after,:host *::before{box-sizing:border-box}:host *{--ix-scrollbar-border:var(--si-sys-color-border-4);--ix-scrollbar-background:var(--si-sys-color-background-1)}:host *::-webkit-scrollbar-button{display:none}@-moz-document url-prefix(){:host *{scrollbar-color:var(--ix-scrollbar-border) var(--ix-scrollbar-background);scrollbar-width:thin}}:host *{}:host *::-webkit-scrollbar{width:8px;height:8px}:host *{}:host *::-webkit-scrollbar-track{border-radius:5px;background:var(--si-sys-color-background-1)}:host *::-webkit-scrollbar-track:hover{background:var(--si-sys-color-background-1)}:host *{}:host *::-webkit-scrollbar-thumb{border-radius:5px;background:var(--si-sys-color-border-4)}:host *{}:host *::-webkit-scrollbar-thumb:hover{background:var(--si-sys-color-border-2)}:host *::-webkit-scrollbar-corner{display:none}:host{display:block;position:fixed;z-index:var(--ix-toast-container--z-index)}:host ::slotted(*:not(:last-child)){margin-block-end:var(--ix-toast-container--margin-block-end)}:host(.toast-container--top-right){right:var(--ix-toast-container-top-right--right);top:var(--ix-toast-container-top-right--top)}:host(.toast-container--bottom-right){right:var(--ix-toast-container-bottom-right--right);bottom:var(--ix-toast-container-bottom-right--bottom)}`;
const DEFAULT_TOAST_TYPE = "information";
const DEFAULT_AUTO_CLOSE_DELAY = 5e3;
function setToastMessage(toast, message) {
  Array.from(toast.childNodes).filter((node) => !(node instanceof HTMLElement && node.slot === "action")).forEach((node) => node.remove());
  if (!message) {
    return;
  }
  if (typeof message === "string") {
    const text = document.createElement("span");
    text.innerText = message;
    toast.prepend(...Array.from(text.childNodes));
    return;
  }
  toast.prepend(message);
}
function applyToastConfig(toast, config) {
  if ("title" in config) {
    toast.toastTitle = config.title;
  }
  if ("type" in config) {
    toast.type = config.type ?? DEFAULT_TOAST_TYPE;
  }
  if ("autoClose" in config) {
    toast.preventAutoClose = config.autoClose === false;
  }
  if ("autoCloseDelay" in config) {
    toast.autoCloseDelay = config.autoCloseDelay ?? DEFAULT_AUTO_CLOSE_DELAY;
  }
  if ("icon" in config) {
    toast.icon = config.icon;
  }
  if ("iconColor" in config) {
    toast.iconColor = config.iconColor;
  }
  if ("hideIcon" in config) {
    toast.hideIcon = config.hideIcon ?? false;
  }
  if ("message" in config) {
    setToastMessage(toast, config.message);
  }
}
const ToastContainer = class {
  constructor(hostRef) {
    registerInstance(this, hostRef);
  }
  get hostElement() {
    return getElement(this);
  }
  /**
   * Position of the toast container. Determines where the toasts will be displayed on the screen.
   */
  position = "bottom-right";
  /**
   * Display a toast message
   * @param config
   */
  async showToast(config) {
    const toast = document.createElement("ix-toast");
    const onClose = new TypedEvent();
    let closed = false;
    function removeToast(result) {
      if (closed) {
        return;
      }
      closed = true;
      toast.remove();
      onClose.emit(result);
    }
    applyToastConfig(toast, {
      title: config.title,
      type: config.type,
      autoClose: config.autoClose,
      autoCloseDelay: config.autoCloseDelay,
      icon: config.icon,
      iconColor: config.iconColor,
      hideIcon: config.hideIcon,
      message: config.message
    });
    toast.addEventListener("closeToast", (event) => {
      const { detail } = event;
      removeToast(detail);
    });
    if (config.action && config.action instanceof HTMLElement) {
      config.action.slot = "action";
      toast.appendChild(config.action);
    }
    this.hostElement.appendChild(toast);
    return {
      onClose,
      close: (result) => {
        removeToast(result);
      },
      pause: () => {
        toast.pause();
      },
      resume: () => {
        toast.resume();
      },
      isPaused: () => {
        return toast.isPaused();
      },
      update: async (update) => {
        if (closed) {
          return;
        }
        applyToastConfig(toast, update);
        if ("autoClose" in update || "autoCloseDelay" in update) {
          await toast.restartAutoClose();
        }
      }
    };
  }
  render() {
    return h(Host, { key: "e0b9ee5334bd9fee0fde6de6f4cc1ac8bb0a220c", class: {
      "toast-container--bottom-right": this.position === "bottom-right",
      "toast-container--top-right": this.position === "top-right"
    } }, h("slot", { key: "3a686c2a0e8b1c7cd99df5c96d1443e1d0ba3bec" }));
  }
};
ToastContainer.style = toastContainerCss();
export {
  ToastContainer as ix_toast_container
};
