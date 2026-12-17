import "./global-DJ0pexn5.js";
import { a as addIcons } from "./ix-icon.entry-BL9if1I8.js";
import { A as iconRefresh } from "./index-MpHERktc.js";
import "./init-g1GnZ228.js";
import "./index-CgUi6DzV-DWzcvKZP.js";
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
