---
'@siemens/ix': patch
---

Improve `ix-workflow-steps` accessibility and interaction:

- Steps announce their position and status (e.g. "Step 2 of 6, Open"), translatable via new `i18n*` properties.
- Clickable steps are buttons with a pointer cursor; disabled steps are not focusable.
- Non-clickable workflows are exposed as a read-only list.
- A clicked step stays selected when other properties change.

Fixes #3566
