---
'@siemens/ix': patch
---

Form controls such as `ix-input` nested in an `ix-menu-item` now keep their own keyboard behavior, in `ix-menu` as well as in the items of an `ix-menu-category` (expanded inline or opened as a dropdown in the collapsed menu). <kbd>Arrow Up</kbd>, <kbd>Arrow Down</kbd>, <kbd>Home</kbd>, <kbd>End</kbd> and <kbd>Tab</kbd> in the control no longer move focus to another menu item, and <kbd>Space</kbd> no longer follows the `href` of the surrounding menu item. The same applies to controls nested in `ix-dropdown` items. With `navigation-mode="roving-tabindex"`, <kbd>Tab</kbd> moves between the nested controls and closes the dropdown once focus leaves it. Keyboard navigation still applies when the item itself has focus.

Fixes #3050
