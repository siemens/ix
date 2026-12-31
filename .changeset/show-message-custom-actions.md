---
'@siemens/ix': patch
---

`showMessage` now handles the `button-primary` and `button-secondary` action types. Before this fix, these buttons had no click handler, so the message could not be closed with them. `button-primary` renders a primary button that closes the message, and `button-secondary` renders a secondary button that dismisses it. Both report their `actionId` and `payload`.
