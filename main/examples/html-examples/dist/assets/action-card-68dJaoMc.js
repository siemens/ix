import "./global-D7sFH9G8.js";
import { a as addIcons } from "./ix-icon.entry-BL9if1I8.js";
import { A as iconRefresh } from "./index-MpHERktc.js";
import "./init-CZ_m5-uE.js";
import "./index-CgUi6DzV--8les_FB.js";
import "./preload-helper-UZRgTS1n.js";
import "./index-DCCkv1ZQ-BfReosSr.js";
addIcons({
  iconRefresh
});
(async () => {
  await window.customElements.whenDefined("ix-action-card");
  const pushCardElement = document.querySelector("ix-action-card");
  pushCardElement.addEventListener("click", console.log);
})();
