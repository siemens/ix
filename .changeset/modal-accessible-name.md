---
'@siemens/ix': patch
---

**ix-modal**: The dialog now has an accessible name. The host `aria-label`, the host `aria-labelledby` (also via `showModal({ ariaLabelledby })`) and, by default, the `ix-modal-header` title are resolved and applied to the inner `<dialog>`.

Fixes #3035
