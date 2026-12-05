---
'@siemens/ix': patch
---

A click on a disabled or loading `ix-button` no longer reaches click handlers on the button or its parent elements, matching the behavior of a native `<button disabled>`.

Fixes #3028
