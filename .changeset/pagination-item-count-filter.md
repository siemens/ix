---
'@siemens/ix': patch
---

**ix-pagination**: Typing in the item count select of an `advanced` pagination now filters the options. `ix-select-item` hides itself when filtered out, also when it is rendered inside another component's shadow root, where the global `[hidden]` style does not apply.

Fixes #3095
