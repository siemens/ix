import "./global-21Pd6H38.js";
import { t as toast } from "./index-DwaXOvph.js";
import "./init-CAD0zjWb.js";
import "./index-CgUi6DzV-BTstXKL9.js";
import "./preload-helper-UZRgTS1n.js";
import "./modal-CT9wuOLE-HnuYCO1-.js";
import "./typed-event-CWshStHZ-DBYwEilm.js";
import "./animation-C2bTHF7D-HeOCyL6m.js";
import "./index-CZ_u3Y0s-B1dE3kOK.js";
import "./index-DCCkv1ZQ-BfReosSr.js";
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
document.getElementById("installButton").addEventListener("click", async () => {
  const steps = 3;
  const installToast = await toast({
    title: "Installing package",
    message: `Step 1 of ${steps}`,
    autoClose: false
  });
  for (let step = 2; step <= steps; step++) {
    await wait(1e3);
    await installToast.update({ message: `Step ${step} of ${steps}` });
  }
  await wait(1e3);
  await installToast.update({
    title: "Package installed",
    message: "The package is ready to use.",
    type: "success",
    autoClose: true,
    autoCloseDelay: 3e3
  });
});
document.getElementById("connectionButton").addEventListener("click", async () => {
  const connectionToast = await toast({
    title: "Connection lost",
    message: "Trying to reconnect...",
    type: "warning",
    autoClose: false
  });
  await wait(3e3);
  await connectionToast.update({
    title: "Connection restored",
    message: "You are back online.",
    type: "success",
    autoClose: true
  });
});
