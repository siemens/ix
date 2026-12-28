import "./global-D7sFH9G8.js";
import "./init-CZ_m5-uE.js";
import "./index-CgUi6DzV--8les_FB.js";
import "./preload-helper-UZRgTS1n.js";
import "./index-DCCkv1ZQ-BfReosSr.js";
const items = [
  { text: "Text 1", color: "--si-sys-color-background-accent" },
  { text: "Text 2", color: "--si-sys-color-background-accent" },
  { text: "Text 3", color: "--si-sys-color-background-danger" },
  { text: "Text 4", color: "--si-sys-color-background-success" }
];
const eventList = document.getElementById("event-list");
if (eventList) {
  for (const item of items) {
    const listItem = document.createElement("ix-event-list-item");
    listItem.setAttribute("variant", "filled");
    listItem.setAttribute("item-color", item.color);
    listItem.textContent = item.text;
    eventList.appendChild(listItem);
  }
}
