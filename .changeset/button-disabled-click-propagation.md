---
'@siemens/ix': patch
---

A click on a disabled or loading `ix-button`, `ix-icon-button`, `ix-toggle-button` or `ix-icon-toggle-button` no longer invokes bubble-phase click handlers on the button or its ancestors. Open dropdowns and popovers are now also closed when clicking a disabled button outside of them.

Fixes #3028
