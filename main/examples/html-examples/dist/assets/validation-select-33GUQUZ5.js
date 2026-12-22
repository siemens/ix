import "./global-kEzz_-Nx.js";
import "./init-BV2WBabT.js";
import "./index-CgUi6DzV-CjinZRDx.js";
import "./preload-helper-UZRgTS1n.js";
import "./index-DCCkv1ZQ-BfReosSr.js";
const form = document.querySelector("form");
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(form);
  for (const [key, value] of formData.entries()) {
    console.log(`${key}: ${value}`);
  }
});
