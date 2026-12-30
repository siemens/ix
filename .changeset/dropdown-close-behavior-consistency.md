---
'@siemens/ix': patch
---

Make `ix-dropdown` closing on item clicks consistent for nested dropdowns.

Clicking an item now closes its dropdown and passes the close up the submenu chain, as long as each parent closes on inside clicks (`close-behavior` `inside`, `both` or `true`). Previously, a click in a submenu was treated as an outside click for every other dropdown. Parents with `close-behavior="outside"` closed, and parents with `close-behavior="inside"` stayed open.

A dropdown that only contains another dropdown, rather than opening it as a submenu, now stays open when an item in the nested dropdown is clicked.
