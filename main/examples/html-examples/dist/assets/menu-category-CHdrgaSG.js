import "./global-CCscD7iR.js";
import { a as addIcons } from "./ix-icon.entry-BL9if1I8.js";
import { g as iconRocket, H as iconGlobe, d as iconHome } from "./index-MpHERktc.js";
import "./init-BSU9Gbsb.js";
import "./index-CgUi6DzV-CgzmhGbW.js";
import "./preload-helper-UZRgTS1n.js";
import "./index-DCCkv1ZQ-BfReosSr.js";
addIcons({
  iconHome,
  iconGlobe,
  iconRocket
});
(async () => {
  await window.customElements.whenDefined("ix-application");
  const app = document.querySelector("ix-application");
  if (app) {
    app.breakpoints = ["md"];
  }
})();
