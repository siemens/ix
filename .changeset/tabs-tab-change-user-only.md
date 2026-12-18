---
'@siemens/ix': patch
---

**ix-tabs**: `tabChange` is now emitted only when the user selects a tab (click, keyboard, or overflow menu). Setting `activeTabKey` programmatically selects the tab without emitting `tabChange`, and tabs rendered without a selection no longer auto-select the first tab when the user last interacted via keyboard. In that case, the first enabled tab remains reachable via Tab without being selected.

Fixes #3039
