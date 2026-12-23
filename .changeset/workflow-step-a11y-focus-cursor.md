---
'@siemens/ix': patch
---

Improve `ix-workflow-steps` accessibility and interaction. Steps now announce their position and status (e.g. "Step 2 of 6, Open") instead of the meaningless "Circle" icon label; the text is translatable via the new `i18n*` properties, and a standalone `ix-workflow-step` announces its status. In a clickable workflow, steps are exposed as buttons (disabled steps as `aria-disabled`), are only focusable when not `disabled`, and show a pointer cursor. A non-clickable workflow is exposed as a read-only list instead of buttons. A step selected by click no longer jumps back to `selectedIndex` when other properties such as `vertical` or the labels change.

Fixes #3566
