---
'@siemens/ix': minor
'@siemens/ix-angular': minor
'@siemens/ix-react': minor
'@siemens/ix-vue': minor
---

Add **ix-split-layout** component to arrange content in resizable sections. Use `orientation` (`horizontal`/`vertical`) to set the split direction and `variant` (`thumb`/`line`) to choose the splitter style. Sections can be resized by pointer and keyboard.

Add **ix-split-layout-pane** component to configure individual split layout sections: `size`, `min-size` and `max-size` accept any CSS length (e.g. `px`, `%`, `rem`), `disable-resizing` locks a pane, `collapsible`/`collapsed` let users collapse a pane by double-clicking or pressing Enter on the splitter, and `disable-scrolling` hides overflowing content. Panes emit `sizeChange` and `collapsedChange` events.

Add `resizable` property to **ix-pane** to let users resize expanded inline panes via a drag handle or keyboard.
