---
'@siemens/ix': patch
---

Remove `position: relative` from the `ix-typography` and `ix-card-title` hosts so their text no longer blocks a stretched link's overlay from receiving clicks, for example in a card. Fixes #3047.
