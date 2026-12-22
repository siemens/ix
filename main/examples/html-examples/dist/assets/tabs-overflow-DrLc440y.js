import "./global-DbSWw3lb.js";
/* empty css              */
import "./init-BN3Fhv5x.js";
import "./index-CgUi6DzV-C0wtr6n9.js";
import "./preload-helper-UZRgTS1n.js";
import "./index-DCCkv1ZQ-BfReosSr.js";
await globalThis.customElements.whenDefined("ix-tabs");
const container = document.querySelector(".tabs");
const tabs = container.querySelector("ix-tabs");
const updateVisibleContent = (tabKey) => {
  const contentList = container.querySelectorAll("[data-tab-content]");
  contentList.forEach((content) => {
    content.classList.toggle(
      "show",
      content.dataset.tabContent === tabKey
    );
  });
};
updateVisibleContent(tabs.activeTabKey);
tabs.addEventListener("tabChange", (event) => {
  updateVisibleContent(event.detail);
});
