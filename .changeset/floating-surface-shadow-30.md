---
'@siemens/ix': patch
'@siemens/ix-aggrid': patch
---

Floating surfaces (dropdown, tooltip, popover, toast, standalone date-time card, About & news, and floating pane) now use `--si-sys-color-effects-shadow-30` instead of `-40`, in line with the SI Theme 6 elevation spec. Modal and list drag preview stay on `-40`. The popover spike shadow now comes from `--ix-popover--box-shadow`, so it matches the popover in every theme, including dark. `--ix-popover--elevation-filter` is removed and has no effect anymore; to change the spike shadow, override `--ix-popover--box-shadow` instead.

In the AG Grid theme, menus and tooltips now use `--si-sys-color-effects-shadow-30` as well.
