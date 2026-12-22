import "./global-DbSWw3lb.js";
import "./init-BN3Fhv5x.js";
import "./index-CgUi6DzV-C0wtr6n9.js";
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
