import "./global-DbSWw3lb.js";
import { a as addIcons } from "./ix-icon.entry-BL9if1I8.js";
import { A as iconRefresh } from "./index-MpHERktc.js";
import "./init-BN3Fhv5x.js";
import "./index-CgUi6DzV-C0wtr6n9.js";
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
