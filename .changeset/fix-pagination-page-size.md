---
'@siemens/ix': patch
---

Fix the advanced pagination items-per-page control so pressing Enter or losing focus only applies values already present in the dropdown and otherwise restores the previous page size without adding an option. Pressing Escape discards unconfirmed input. Fixes #3095.
