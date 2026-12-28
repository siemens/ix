# @siemens/ix-angular

## 6.2.0

### Minor Changes

- [#3105](https://github.com/siemens/ix/pull/3105) [`f6417ae`](https://github.com/siemens/ix/commit/f6417ae6e2205a718a91325d4caa3c86fa812aa8) Thanks [@dmytro-halimov](https://github.com/dmytro-halimov)! - Add `update()` to the result of `toast()`, `showToast()` and `ToastService.show()`. It changes the title, message, type, icon or auto-close behavior of an open toast in place, so progress and state changes no longer need to close the toast and show a new one. The toast keeps its position and screen readers hear the change once instead of a new alert.

  Only the settings that are passed change; passing a setting as `undefined` resets it to its default. Passing `autoClose` or `autoCloseDelay` restarts the auto-close countdown (`autoClose: false` stops it), while content-only updates leave the countdown untouched. React accepts React nodes and Angular accepts a `TemplateRef` as the updated message.

  Changing `autoCloseDelay` on an `ix-toast` while it counts down now restarts the countdown with the new delay instead of closing the toast early. Closing a toast while it fades out after auto-close no longer fires `onClose` twice.

  If you create your own objects typed as `ShowToastResult` (for example test mocks), add an `update` method to them.

  Fixes [#3045](https://github.com/siemens/ix/issues/3045)

### Patch Changes

- Updated dependencies [[`7bfdf31`](https://github.com/siemens/ix/commit/7bfdf31464db4592232aec201eeeaf8846c6ba1f), [`b11a961`](https://github.com/siemens/ix/commit/b11a961623ed69f2da32f41573e5907787742c38), [`49d6855`](https://github.com/siemens/ix/commit/49d6855b15e6a771831f514591bb01398f37a1e9), [`5a27d8a`](https://github.com/siemens/ix/commit/5a27d8a086b972392a835494b90c4a65287c20f6), [`b7be4d8`](https://github.com/siemens/ix/commit/b7be4d8be883e39f5a750df759bc8689e9352c31), [`8e5e13a`](https://github.com/siemens/ix/commit/8e5e13a9948a522bf68717bf52f236a52b776f8f), [`f9a1d0c`](https://github.com/siemens/ix/commit/f9a1d0cffb1f8635d7b49afc5cf1f65f61b10e1f), [`45d328c`](https://github.com/siemens/ix/commit/45d328c248557da18ed5e9e2bcd9bdf6c200ff7e), [`91f7131`](https://github.com/siemens/ix/commit/91f71314f1589af6e0d340dcb3f635f52f04b187), [`d45585e`](https://github.com/siemens/ix/commit/d45585ec2d0cd065af85c4e5ecc6186384d3db54), [`f6417ae`](https://github.com/siemens/ix/commit/f6417ae6e2205a718a91325d4caa3c86fa812aa8), [`ef083d5`](https://github.com/siemens/ix/commit/ef083d5bd5382a323ed02c971a6f75e38640a24d), [`7ba5bd7`](https://github.com/siemens/ix/commit/7ba5bd7233c4f3db7e213dccd7e35eb18316403c)]:
  - @siemens/ix@6.2.0

## 6.1.0

### Patch Changes

- Updated dependencies [[`18e4408`](https://github.com/siemens/ix/commit/18e44082079c968fd0c6871bb5f6796449366fe2), [`3959eed`](https://github.com/siemens/ix/commit/3959eed659729a4bdf2a8145eb8fcb56ca58aeef), [`abcde8f`](https://github.com/siemens/ix/commit/abcde8f3d25b17e59cdf934517ee15c058ba52b7), [`9d38399`](https://github.com/siemens/ix/commit/9d38399e396e6eca174ea5cb00cfa41099fde9f4), [`aa3e7ec`](https://github.com/siemens/ix/commit/aa3e7ec760f4cd9510a165e485f325bb8defef8d), [`0a24ef5`](https://github.com/siemens/ix/commit/0a24ef55f6868bac37beda816a161b9c5a9e8e40), [`9d76027`](https://github.com/siemens/ix/commit/9d7602746080b5968914d21e550e2713972c6c71), [`18aa5c3`](https://github.com/siemens/ix/commit/18aa5c3a3a0db47b85586132c77ea00c181cfe9b), [`10ed590`](https://github.com/siemens/ix/commit/10ed590ae970e6ac4791343d8d67e1e153c7d99b), [`32de485`](https://github.com/siemens/ix/commit/32de485947b794a58c28351a787252f5decb01f8)]:
  - @siemens/ix@6.1.0

## 6.0.0

### Major Changes

- [#2889](https://github.com/siemens/ix/pull/2889) [`7fbcc8b`](https://github.com/siemens/ix/commit/7fbcc8be52b4f197b929f197c7597c57f161dcd8) Thanks [@danielleroux](https://github.com/danielleroux)! - Require Angular 21.2.25 (Angular v21 LTS) or newer. The `@angular/core` and `@angular/forms` peer dependencies are now `>=21.2.25`. Update your application to Angular 21 before upgrading. The wrapper supports both zone-based and zoneless applications. See `BREAKING_CHANGES/v6.md` for migration steps.

  Reference: https://angular.dev/reference/releases#actively-supported-versions

- [#2702](https://github.com/siemens/ix/pull/2702) [`e77e890`](https://github.com/siemens/ix/commit/e77e890634212507a5bd94cc600937b525896e00) Thanks [@dmytro-halimov](https://github.com/dmytro-halimov)! - **Breaking change:** `ix-content-header` titles and subtitles now wrap by default. Set `textOverflow="ellipsis"` to preserve the previous single-line ellipsis behavior without native tooltips.

- [#2935](https://github.com/siemens/ix/pull/2935) [`bb908ba`](https://github.com/siemens/ix/commit/bb908ba9378e0b93629e55ceb3ae54f69780fea2) Thanks [@alexkaduk](https://github.com/alexkaduk)! - Migrate **showMessage** helpers to the shared status set. Rename `info` → `information`; add `danger`, `caution`, and `critical`. `warning` now denotes the new warning status (previous yellow meaning moves to `caution`). `error` and `question` stay. See `BREAKING_CHANGES/v6.md`.

- [#2942](https://github.com/siemens/ix/pull/2942) [`b83b5d1`](https://github.com/siemens/ix/commit/b83b5d1924e55cdeeae9f7d8a2769a2a8d994188) Thanks [@JonaMaiss](https://github.com/JonaMaiss)! - Rename the `ix-empty-state` property `subHeader` to `description`.

- [#3024](https://github.com/siemens/ix/pull/3024) [`48a4f19`](https://github.com/siemens/ix/commit/48a4f19e1e9de78e5821d0e467677301cd5d9476) Thanks [@danielleroux](https://github.com/danielleroux)! - Require `@siemens/ix-icons@^4.0.0` as peer dependency. Version 3.x uses the legacy color-token lookup and can render incorrect icon colors.

  With `@siemens/ix-icons@4.0.0`, the default `size` of **ix-icon** changes from **24** to **20**. Icons without an explicit `size` now render a 20px glyph. Set `size="24"` where the previous size must remain. See `BREAKING_CHANGES/v6.md` (**Changed the default icon size to 20px**) for migration guidance.

### Minor Changes

- [#2777](https://github.com/siemens/ix/pull/2777) [`e7c2fd0`](https://github.com/siemens/ix/commit/e7c2fd0da802c604a798f47f5078a026612f0f48) Thanks [@mistrykaran91](https://github.com/mistrykaran91)! - Add the `ix-info-page` component for displaying informational page states, including Angular, React, and Vue framework wrappers.

- [#2724](https://github.com/siemens/ix/pull/2724) [`1930e9a`](https://github.com/siemens/ix/commit/1930e9a23c396335da335527e84e724cf96d17c8) Thanks [@lzeiml](https://github.com/lzeiml)! - Add `ix-list` and `ix-list-item` for keyboard-navigable lists with standard or custom item content, opt-in primary item activation, controlled checkbox selection, configurable variants, dividers and spacing, trailing actions that can appear on hover or focus, and opt-in pointer and keyboard reordering with dynamic or separator feedback, customizable localized announcements, and order-change notifications.
  Add `ix-list-item-separator` as a standalone full-width list separator that uses the same divider style as `ix-list-item` and participates in spacing configured by `ix-list item-gap`.

- [#2536](https://github.com/siemens/ix/pull/2536) [`9d0c1d0`](https://github.com/siemens/ix/commit/9d0c1d0e2a2a8e876ae0c3c749fd08d9a08468a4) Thanks [@1307-Dev](https://github.com/1307-Dev)! - Expose `clear()` on input, number-input, textarea, and date-input, and `getValidityState()` on number-input and textarea in both NgModule and standalone components.

  Calling `clear()` also marks the bound Angular form control as untouched. Required validation feedback stays hidden until the field is touched again, without removing validators or resetting dirty state.

- [#2928](https://github.com/siemens/ix/pull/2928) [`d5af053`](https://github.com/siemens/ix/commit/d5af053caad6ddc6747ac71d30cc72eb4ad96b30) Thanks [@JonaMaiss](https://github.com/JonaMaiss)! - Add a `secondary-actions` slot to `ix-content-header` for buttons that collapse into an accessible vertical overflow menu on small screens or when the actions do not fit their container. Default-slot actions remain visible and wrap instead of extending outside the header. Use `ariaLabelMoreActions`, also exposed by the Angular, React, and Vue wrappers, to localize the overflow trigger.

  Keep CSS-hidden secondary actions out of the menu, including after browser resizing when the application uses a forced breakpoint. Reserve space for the title when collapsing actions, and support the overflow trigger in custom-element builds used by React and standalone Angular.

  Fixes [#2125](https://github.com/siemens/ix/issues/2125).

- [#2897](https://github.com/siemens/ix/pull/2897) [`73433d9`](https://github.com/siemens/ix/commit/73433d93d6524f4ec89ecca261643f7a7fd1c700) Thanks [@benjgil](https://github.com/benjgil)! - Add support for showing `ix-dropdown` at an absolute viewport position, independent of an anchor or trigger element. This enables use cases such as context menus that open at the location of a right-click.

  - New `anchorPosition` property (`{ x: number; y: number }`) positions the dropdown at absolute viewport coordinates (e.g. `clientX`/`clientY` of a `contextmenu` event).
  - New `showAt(x, y)` method opens the dropdown at the given absolute viewport coordinates, or moves it if it is already open. The position applies until the dropdown is hidden and does not change `anchorPosition`.
  - When opened via `showAt`, or at `anchorPosition` without a trigger, focus moves into the dropdown, the active item is exposed to assistive technologies, and focus returns to the previously focused element when the dropdown closes.
  - `aria-modal` is no longer set on dropdowns with a non-dialog role (e.g. `role="menu"`), where it is not a valid ARIA attribute.

  Fixes [#2578](https://github.com/siemens/ix/issues/2578)

- [#2876](https://github.com/siemens/ix/pull/2876) [`17b4642`](https://github.com/siemens/ix/commit/17b4642c49271303b6278ed6bd87a8ba7d327527) Thanks [@JonaMaiss](https://github.com/JonaMaiss)! - Allow replacing the accessible labels of pagination jump buttons with `ariaLabelJumpBackward` and `ariaLabelJumpForward` in core and framework wrappers. By default, the labels announce each button's calculated destination page.

- [#2876](https://github.com/siemens/ix/pull/2876) [`17b4642`](https://github.com/siemens/ix/commit/17b4642c49271303b6278ed6bd87a8ba7d327527) Thanks [@JonaMaiss](https://github.com/JonaMaiss)! - Allow translating the `ix-pagination` navigation landmark's accessible name with `i18nPagination`, defaulting to "Pagination".

- [#2959](https://github.com/siemens/ix/pull/2959) [`fc86102`](https://github.com/siemens/ix/commit/fc86102bfa46cdf9797c72e68d661b82208f7736) Thanks [@benjgil](https://github.com/benjgil)! - Document `showDelay` and `hideDelay` on `ix-tooltip` as public properties. Use them to set the delay in milliseconds before the tooltip is shown (default `0`) or hidden (default `50`). Interactive tooltips hide after `150` ms unless `hideDelay` is set.

  Pressing Escape now closes the tooltip immediately, regardless of `hideDelay`.

### Patch Changes

- [#2885](https://github.com/siemens/ix/pull/2885) [`d57a2a6`](https://github.com/siemens/ix/commit/d57a2a60a2082c4ceeba5fd62420cd3afad1ea17) Thanks [@danielleroux](https://github.com/danielleroux)! - Update `@stencil/core` to 4.45.2 and the Stencil output targets (`@stencil/react-output-target` 1.6.5, `@stencil/vue-output-target` 0.14.6, `@stencil/angular-output-target` 1.5.2). The optional `@stencil/core` peer dependency of `@siemens/ix` is now `^4.45.2`.

  Fixes [#2867](https://github.com/siemens/ix/issues/2867)

- Updated dependencies [[`17b4642`](https://github.com/siemens/ix/commit/17b4642c49271303b6278ed6bd87a8ba7d327527), [`e7c2fd0`](https://github.com/siemens/ix/commit/e7c2fd0da802c604a798f47f5078a026612f0f48), [`1930e9a`](https://github.com/siemens/ix/commit/1930e9a23c396335da335527e84e724cf96d17c8), [`68f2ef9`](https://github.com/siemens/ix/commit/68f2ef9ccea3dc312f7f38f39ae1db5470e7e370), [`c7890d9`](https://github.com/siemens/ix/commit/c7890d9e32af0ac0b2c10b451f6f9b87d8040620), [`9c7ddbc`](https://github.com/siemens/ix/commit/9c7ddbc1367a033ad9aff676f97196fac7f4b9b1), [`efb652d`](https://github.com/siemens/ix/commit/efb652de09862f3e402ad5762204faa0d0ef4635), [`b00e2bb`](https://github.com/siemens/ix/commit/b00e2bbf18514a6ca74686608d3e8fd6b444b5af), [`9bb7575`](https://github.com/siemens/ix/commit/9bb75757fa8095db40bf7d289c1995986f16f4a1), [`8a75467`](https://github.com/siemens/ix/commit/8a754674ddabc649ddcfebf137e4651998c86790), [`0c95210`](https://github.com/siemens/ix/commit/0c952102075ef40aa5768488efe0198af143719a), [`c69a0da`](https://github.com/siemens/ix/commit/c69a0da722a5eb29f8f1a4e68e59144a074803e2), [`962cdb7`](https://github.com/siemens/ix/commit/962cdb71eae348ee5a03aae4b15da25f1e231703), [`5cd7ea1`](https://github.com/siemens/ix/commit/5cd7ea101ae6aeb22decd7f3e1c89fc2414ecd8c), [`b6f1f2c`](https://github.com/siemens/ix/commit/b6f1f2c123f25822a136fbd3ef2f055bcd68d7fd), [`1930e9a`](https://github.com/siemens/ix/commit/1930e9a23c396335da335527e84e724cf96d17c8), [`b8aee2a`](https://github.com/siemens/ix/commit/b8aee2aa829d9dd524b3aa5efeb52c90f1159c14), [`3717df6`](https://github.com/siemens/ix/commit/3717df6dc06c908b28fbfc79f869ebcbd3777fcc), [`f975855`](https://github.com/siemens/ix/commit/f97585574568226935ed9d407153ec55b9ac3b92), [`58bc8c8`](https://github.com/siemens/ix/commit/58bc8c8ea057ce26f4a9c08dec27ee199f7ec2dd), [`ce2dd7e`](https://github.com/siemens/ix/commit/ce2dd7e3018a060eed86a0fa8112b1effa4f3250), [`a0eedb2`](https://github.com/siemens/ix/commit/a0eedb23edfab98bd9137364ba759239a5811db1), [`0928730`](https://github.com/siemens/ix/commit/0928730ad06882f92d66f71c72cfb580c7b8407a), [`e77e890`](https://github.com/siemens/ix/commit/e77e890634212507a5bd94cc600937b525896e00), [`d5af053`](https://github.com/siemens/ix/commit/d5af053caad6ddc6747ac71d30cc72eb4ad96b30), [`426ac7f`](https://github.com/siemens/ix/commit/426ac7f9b48d2b4ed808a7f3b43d7a558be82f5a), [`e76709a`](https://github.com/siemens/ix/commit/e76709a110f3bbd5e7e3e2f162dea5b60c710c8e), [`91d39af`](https://github.com/siemens/ix/commit/91d39afd72f93ed0e50bf0871f66ff487ef4f4da), [`f5c7d14`](https://github.com/siemens/ix/commit/f5c7d141a208cfa328fa1efe3c35d8d23b0fdfc0), [`91d39af`](https://github.com/siemens/ix/commit/91d39afd72f93ed0e50bf0871f66ff487ef4f4da), [`91d39af`](https://github.com/siemens/ix/commit/91d39afd72f93ed0e50bf0871f66ff487ef4f4da), [`bd56270`](https://github.com/siemens/ix/commit/bd5627058a9fbb07c736711f06c5e45ea012ff2d), [`7468dd0`](https://github.com/siemens/ix/commit/7468dd0aeb9d13787370437f1a41147cafc218da), [`47dea5b`](https://github.com/siemens/ix/commit/47dea5b1fd9ca216959dbf5c9fe0d66c90fe5006), [`68f2ef9`](https://github.com/siemens/ix/commit/68f2ef9ccea3dc312f7f38f39ae1db5470e7e370), [`73433d9`](https://github.com/siemens/ix/commit/73433d93d6524f4ec89ecca261643f7a7fd1c700), [`97af7a2`](https://github.com/siemens/ix/commit/97af7a2eb4b0e41401a9abd4f288248e671171fc), [`1702b90`](https://github.com/siemens/ix/commit/1702b903929aec84f496385f605494bc3c3e8f3f), [`51962f5`](https://github.com/siemens/ix/commit/51962f5d1bfc882caf0b33e8ad0e75e56ee6da69), [`78f3c14`](https://github.com/siemens/ix/commit/78f3c14d68a791ee3726d52d3a61255bfdaa9918), [`e05e18e`](https://github.com/siemens/ix/commit/e05e18e9a7f70491e2e98db0aabf459bc0fd86bb), [`e05e18e`](https://github.com/siemens/ix/commit/e05e18e9a7f70491e2e98db0aabf459bc0fd86bb), [`e05e18e`](https://github.com/siemens/ix/commit/e05e18e9a7f70491e2e98db0aabf459bc0fd86bb), [`bb908ba`](https://github.com/siemens/ix/commit/bb908ba9378e0b93629e55ceb3ae54f69780fea2), [`480951b`](https://github.com/siemens/ix/commit/480951bcc2e46f2e8cbfc6e9b2566217b5a5af6b), [`4f7aff2`](https://github.com/siemens/ix/commit/4f7aff26e7a6a2b168fc1d54d3a7e4850d7a9fc3), [`e3ee093`](https://github.com/siemens/ix/commit/e3ee093feba15203eea470ebfd9921547ca82ef7), [`62ca76d`](https://github.com/siemens/ix/commit/62ca76dede1f035fc89ec7c623710069123865ff), [`bc724cb`](https://github.com/siemens/ix/commit/bc724cbddcbd2fbf233baa89161e4d805cceffa4), [`38713c8`](https://github.com/siemens/ix/commit/38713c8b0d37723b590237364f8e22ed3b3627cb), [`cc5ef38`](https://github.com/siemens/ix/commit/cc5ef38c84e3878203255065f02cfa616c34b299), [`950d343`](https://github.com/siemens/ix/commit/950d3436eca7720c79187a40ec298641ace1b546), [`b1328b2`](https://github.com/siemens/ix/commit/b1328b2955992c42f2dcb588ce74c2109255315d), [`b83b5d1`](https://github.com/siemens/ix/commit/b83b5d1924e55cdeeae9f7d8a2769a2a8d994188), [`44462e1`](https://github.com/siemens/ix/commit/44462e151da95e11348b7a784754b2a8255e523a), [`3ea6e6b`](https://github.com/siemens/ix/commit/3ea6e6b30879063f792fd54a99e3256b2278443b), [`322fbff`](https://github.com/siemens/ix/commit/322fbffcc453c89bb5fbc51662122ee5288ce89e), [`b3a9375`](https://github.com/siemens/ix/commit/b3a9375e036f342081948b0e3ef85caa5111b607), [`9f7b9c3`](https://github.com/siemens/ix/commit/9f7b9c3300ebe7acb5ac301ee4a91110c0d8171b), [`9f7b9c3`](https://github.com/siemens/ix/commit/9f7b9c3300ebe7acb5ac301ee4a91110c0d8171b), [`7349a55`](https://github.com/siemens/ix/commit/7349a55a54bc8d21a6c2bdfb9d17c0ff7e2b02ce), [`7468dd0`](https://github.com/siemens/ix/commit/7468dd0aeb9d13787370437f1a41147cafc218da), [`08d9f79`](https://github.com/siemens/ix/commit/08d9f790435242a2a33f564f8afdc5bb11952bed), [`aa7ce43`](https://github.com/siemens/ix/commit/aa7ce43d0a2f4a61479d8b6c6e742efe713bab80), [`ff1a2a0`](https://github.com/siemens/ix/commit/ff1a2a076b4d28ba7af5dfa9e55c257cde8b52b5), [`3fcaced`](https://github.com/siemens/ix/commit/3fcaced4ecc8063aa9e239a0238f7d3b8ad3d75a), [`7468dd0`](https://github.com/siemens/ix/commit/7468dd0aeb9d13787370437f1a41147cafc218da), [`28053ca`](https://github.com/siemens/ix/commit/28053ca0422153e7072dd6624f9faae43fd14e9a), [`51962f5`](https://github.com/siemens/ix/commit/51962f5d1bfc882caf0b33e8ad0e75e56ee6da69), [`f2be7e5`](https://github.com/siemens/ix/commit/f2be7e509066d20ad9b89db44d9cc5721ee8216e), [`5b30214`](https://github.com/siemens/ix/commit/5b30214fcc2ea9f8374d3aa5f0a9e58b5dafacaf), [`3b713f4`](https://github.com/siemens/ix/commit/3b713f4bf179a765fe4b0a097add3c9baaab2a8c), [`0928730`](https://github.com/siemens/ix/commit/0928730ad06882f92d66f71c72cfb580c7b8407a), [`3b9e2a6`](https://github.com/siemens/ix/commit/3b9e2a60d1c0b47b9897a765d9c06eeeafec7f1e), [`3b9e2a6`](https://github.com/siemens/ix/commit/3b9e2a60d1c0b47b9897a765d9c06eeeafec7f1e), [`3b9e2a6`](https://github.com/siemens/ix/commit/3b9e2a60d1c0b47b9897a765d9c06eeeafec7f1e), [`3b9e2a6`](https://github.com/siemens/ix/commit/3b9e2a60d1c0b47b9897a765d9c06eeeafec7f1e), [`8434d9f`](https://github.com/siemens/ix/commit/8434d9f4fc83fe1d01cc4d8aaa9666e0f8802425), [`29d417b`](https://github.com/siemens/ix/commit/29d417bebda6db70e4cde24b22212293d59494df), [`4aee443`](https://github.com/siemens/ix/commit/4aee443a11a8e9ea68ad8ed7e5b0cac747d8fec6), [`9d0c1d0`](https://github.com/siemens/ix/commit/9d0c1d0e2a2a8e876ae0c3c749fd08d9a08468a4), [`48a4f19`](https://github.com/siemens/ix/commit/48a4f19e1e9de78e5821d0e467677301cd5d9476), [`fd08b38`](https://github.com/siemens/ix/commit/fd08b3849c3ae99be5a194d7f8cad17147618b84), [`b250d4e`](https://github.com/siemens/ix/commit/b250d4e0ec1f5cf825cba027c71335886c9e6170), [`6e70154`](https://github.com/siemens/ix/commit/6e70154400167da79357056fee9e3b5b2880c67c), [`f975855`](https://github.com/siemens/ix/commit/f97585574568226935ed9d407153ec55b9ac3b92), [`94b305c`](https://github.com/siemens/ix/commit/94b305cc433bb369731b77a5a8c0146ede150f22), [`c2291f4`](https://github.com/siemens/ix/commit/c2291f456369500c7581431a1c5b5bf7378e702c), [`68f2ef9`](https://github.com/siemens/ix/commit/68f2ef9ccea3dc312f7f38f39ae1db5470e7e370), [`693d2da`](https://github.com/siemens/ix/commit/693d2da28249df7e86de12afbd7dd822104d9edc), [`68f2ef9`](https://github.com/siemens/ix/commit/68f2ef9ccea3dc312f7f38f39ae1db5470e7e370), [`5e45a40`](https://github.com/siemens/ix/commit/5e45a40fcc3abf82d58ae552fecb0b9a7ba39aae), [`17b4642`](https://github.com/siemens/ix/commit/17b4642c49271303b6278ed6bd87a8ba7d327527), [`17b4642`](https://github.com/siemens/ix/commit/17b4642c49271303b6278ed6bd87a8ba7d327527), [`c5e625b`](https://github.com/siemens/ix/commit/c5e625b398b16cba8c457976273e04a0fdcf7ca9), [`b5fe02b`](https://github.com/siemens/ix/commit/b5fe02bff5e0293ae724526486c01615f0a178d6), [`bcd17fc`](https://github.com/siemens/ix/commit/bcd17fcba1499663610c08d1dff08c6423e8e1f4), [`0928730`](https://github.com/siemens/ix/commit/0928730ad06882f92d66f71c72cfb580c7b8407a), [`4430515`](https://github.com/siemens/ix/commit/44305157a8fe4bfd460ee1656570d56d73faaa5c), [`0928730`](https://github.com/siemens/ix/commit/0928730ad06882f92d66f71c72cfb580c7b8407a), [`15ca1a7`](https://github.com/siemens/ix/commit/15ca1a7510166e4064d54b32f4fe2862918faa2e), [`0928730`](https://github.com/siemens/ix/commit/0928730ad06882f92d66f71c72cfb580c7b8407a), [`0928730`](https://github.com/siemens/ix/commit/0928730ad06882f92d66f71c72cfb580c7b8407a), [`7707d6b`](https://github.com/siemens/ix/commit/7707d6b3606ad0187a4381375e787aca12127d58), [`68f2ef9`](https://github.com/siemens/ix/commit/68f2ef9ccea3dc312f7f38f39ae1db5470e7e370), [`89355c9`](https://github.com/siemens/ix/commit/89355c93141d83a0d3712f2eccade06acc2e07b5), [`d2bee1f`](https://github.com/siemens/ix/commit/d2bee1fb2fdf0a39c4fe843f09ab973da1748faf), [`f11edbc`](https://github.com/siemens/ix/commit/f11edbc8072684df0e127acd93c511892428ca9e), [`68f2ef9`](https://github.com/siemens/ix/commit/68f2ef9ccea3dc312f7f38f39ae1db5470e7e370), [`25097d9`](https://github.com/siemens/ix/commit/25097d958e662245c0bec130a2d915a9b38628cb), [`68f2ef9`](https://github.com/siemens/ix/commit/68f2ef9ccea3dc312f7f38f39ae1db5470e7e370), [`f1b2368`](https://github.com/siemens/ix/commit/f1b2368b3eb5bbe2353811ee4ea6684ae5f34e47), [`44462e1`](https://github.com/siemens/ix/commit/44462e151da95e11348b7a784754b2a8255e523a), [`7f7b6cc`](https://github.com/siemens/ix/commit/7f7b6ccd97f282b90345e99628d1321356efa644), [`64018f4`](https://github.com/siemens/ix/commit/64018f49843e4eb8e8744a4b7f392c52a90e6708), [`fc86102`](https://github.com/siemens/ix/commit/fc86102bfa46cdf9797c72e68d661b82208f7736), [`68f2ef9`](https://github.com/siemens/ix/commit/68f2ef9ccea3dc312f7f38f39ae1db5470e7e370), [`68f2ef9`](https://github.com/siemens/ix/commit/68f2ef9ccea3dc312f7f38f39ae1db5470e7e370), [`e5fe894`](https://github.com/siemens/ix/commit/e5fe894b98284be1227fba8fa47fab2652ed095d), [`d57a2a6`](https://github.com/siemens/ix/commit/d57a2a60a2082c4ceeba5fd62420cd3afad1ea17), [`3c5c73c`](https://github.com/siemens/ix/commit/3c5c73c5aa9866e26c944fd915d2022dbf74f79c)]:
  - @siemens/ix@6.0.0

## 5.2.1

### Patch Changes

- Updated dependencies [[`5d02ab3`](https://github.com/siemens/ix/commit/5d02ab3c3eea160d19037a5759729311e1252b7a), [`e360630`](https://github.com/siemens/ix/commit/e36063060e068961793f91b38c33cfbcfa93e9c8), [`b911a9c`](https://github.com/siemens/ix/commit/b911a9c5f1633c4042b20f2d01415517e4c54a08), [`717182a`](https://github.com/siemens/ix/commit/717182a683d9ec7c97fc27b795e7b4ef46c3355d), [`008bc32`](https://github.com/siemens/ix/commit/008bc3230884845eb37d30ae887824d4ab79cf0a), [`ebeb523`](https://github.com/siemens/ix/commit/ebeb523a3bd0908afd152be31a925a61e887600e)]:
  - @siemens/ix@5.2.1

## 5.2.0

### Minor Changes

- [#2645](https://github.com/siemens/ix/pull/2645) [`09fa2b6`](https://github.com/siemens/ix/commit/09fa2b60e98b7bca57355f70267d0a8cd8e2dbe8) Thanks [@alexkaduk](https://github.com/alexkaduk)! - Introduces `ix-badge` for overlay count and status indicators on anchors or as standalone badges, with semantic variants, outline mode, position/offset, optional attention animation, and standalone `tooltipText` support.

### Patch Changes

- [#2613](https://github.com/siemens/ix/pull/2613) [`8e7565b`](https://github.com/siemens/ix/commit/8e7565b144c127d0c5cb1b9e038d43a5eab56ee3) Thanks [@lakshmi-priya-b](https://github.com/lakshmi-priya-b)! - Add keyboard navigation for "Show all" and "Show more" cards in **ix-card-list**.

- [#2698](https://github.com/siemens/ix/pull/2698) [`38b9440`](https://github.com/siemens/ix/commit/38b9440c04d0995d2446fd6d843156d4f1c8c68b) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - Update ix-icons peer dependency to V3.5.0.

- Updated dependencies [[`697b49f`](https://github.com/siemens/ix/commit/697b49fc3cd3db4029d346c8db71156c58a798c2), [`697b49f`](https://github.com/siemens/ix/commit/697b49fc3cd3db4029d346c8db71156c58a798c2), [`70e1c5c`](https://github.com/siemens/ix/commit/70e1c5cf686f8999a1de1ee8a91ba2bc1f9a9c86), [`70e1c5c`](https://github.com/siemens/ix/commit/70e1c5cf686f8999a1de1ee8a91ba2bc1f9a9c86), [`70e1c5c`](https://github.com/siemens/ix/commit/70e1c5cf686f8999a1de1ee8a91ba2bc1f9a9c86), [`8e7565b`](https://github.com/siemens/ix/commit/8e7565b144c127d0c5cb1b9e038d43a5eab56ee3), [`5c43ed5`](https://github.com/siemens/ix/commit/5c43ed51616a11dcf15519e7a5b16e05ec26cbb0), [`a14ae0a`](https://github.com/siemens/ix/commit/a14ae0ab7dccdcfa16b28a0bbf7b7c5dfb76d252), [`1ef341b`](https://github.com/siemens/ix/commit/1ef341b2e6258240fadf4699b2fa3e3dd8435703), [`38b9440`](https://github.com/siemens/ix/commit/38b9440c04d0995d2446fd6d843156d4f1c8c68b), [`09fa2b6`](https://github.com/siemens/ix/commit/09fa2b60e98b7bca57355f70267d0a8cd8e2dbe8), [`81e7e24`](https://github.com/siemens/ix/commit/81e7e24b6edf434f374447f0efe17dfad0f239e2), [`aea81f5`](https://github.com/siemens/ix/commit/aea81f579131e02bdf7e5cfb3f2e300321e3f965)]:
  - @siemens/ix@5.2.0

## 5.1.1

### Patch Changes

- Updated dependencies [[`1eee43f`](https://github.com/siemens/ix/commit/1eee43f4abb64db905bca3254dc1965b13c6d067), [`31aec70`](https://github.com/siemens/ix/commit/31aec70c834f616fe99d68422dc96206b57ffe54)]:
  - @siemens/ix@5.1.1

## 5.1.0

### Patch Changes

- [#2586](https://github.com/siemens/ix/pull/2586) [`74d6524`](https://github.com/siemens/ix/commit/74d652426bfdbb188d8460dc025a352b67f99506) Thanks [@GayatriK2002](https://github.com/GayatriK2002)! - Disabled buttons are now correctly inaccessible, preventing unintended interactions.

- [#2621](https://github.com/siemens/ix/pull/2621) [`e80978e`](https://github.com/siemens/ix/commit/e80978e4adf8c20185e8b216308daf5bbb238f79) Thanks [@dmytro-halimov](https://github.com/dmytro-halimov)! - Fix modal closing race condition where `close()` or `dismiss()` called before modal element initialization would silently fail. Pending actions are now queued and executed once the modal element is set.

  Fixes [#2595](https://github.com/siemens/ix/issues/2595)

- [#2618](https://github.com/siemens/ix/pull/2618) [`d9fe735`](https://github.com/siemens/ix/commit/d9fe735dbc430d94ae63ad427710dfb484f502f3) Thanks [@danielleroux](https://github.com/danielleroux)! - Fix `ix-select` so the hidden focus proxy no longer creates an unnecessary dropdown scrollbar when the select is rendered lower in the viewport.

  Fixes [#2615](https://github.com/siemens/ix/issues/2615)

- [#2575](https://github.com/siemens/ix/pull/2575) [`1342470`](https://github.com/siemens/ix/commit/1342470aed386d0ca9a28d85c0064b12be54b66c) Thanks [@danielleroux](https://github.com/danielleroux)! - Update stencil and stencil output target to latest version

- [#2640](https://github.com/siemens/ix/pull/2640) [`eb3dca6`](https://github.com/siemens/ix/commit/eb3dca64a6e81db6c07a12c01267a6e713d92302) Thanks [@NiklasHae](https://github.com/NiklasHae)! - Replaced deprecated ComponentFactoryResolver API. Fixes [#2608](https://github.com/siemens/ix/issues/2608)

- Updated dependencies [[`a16ab0a`](https://github.com/siemens/ix/commit/a16ab0a66673340870cd66e2b394a0225dfd73e1), [`5ad2fc5`](https://github.com/siemens/ix/commit/5ad2fc5cf44056c28c1deea56aa8e974c79ef39f), [`d1c6895`](https://github.com/siemens/ix/commit/d1c68956f67726af2d2d59adafd1d82a233f60be), [`7c34939`](https://github.com/siemens/ix/commit/7c34939c4589d31ee51cf0564ff59bdc08121426), [`74d6524`](https://github.com/siemens/ix/commit/74d652426bfdbb188d8460dc025a352b67f99506), [`0648d8d`](https://github.com/siemens/ix/commit/0648d8dac0ca906892786503f2bba60ad2c6a37b), [`7a6cb52`](https://github.com/siemens/ix/commit/7a6cb52cbaf17997e482e5e2e14dd2d7485bf039), [`d9fe735`](https://github.com/siemens/ix/commit/d9fe735dbc430d94ae63ad427710dfb484f502f3), [`e727b72`](https://github.com/siemens/ix/commit/e727b72162027a8278dd518cebd952e9edd2ea93), [`1342470`](https://github.com/siemens/ix/commit/1342470aed386d0ca9a28d85c0064b12be54b66c), [`33c0eb9`](https://github.com/siemens/ix/commit/33c0eb9616610a62af194b5fba0eebdb4d26efe5), [`94017ad`](https://github.com/siemens/ix/commit/94017adda0e5a2d14c36c03d624d8e20f921dde8), [`3244cb6`](https://github.com/siemens/ix/commit/3244cb6f6444b7b1714f014d7fb1bac5b1f6741a), [`5f2fa82`](https://github.com/siemens/ix/commit/5f2fa82dba306886452dc0428fcfb83b94306fa4), [`6fed3ff`](https://github.com/siemens/ix/commit/6fed3ff443c38408735a46d165005d3932c74661), [`6fed3ff`](https://github.com/siemens/ix/commit/6fed3ff443c38408735a46d165005d3932c74661), [`a2f425c`](https://github.com/siemens/ix/commit/a2f425c4fa4d7eb4f47d11b2bdc760d287ef464d), [`ffd8c48`](https://github.com/siemens/ix/commit/ffd8c48a597aab7a5bb1a79cf92f5e84953510c9), [`64e649a`](https://github.com/siemens/ix/commit/64e649a2954aea5d694f6631c8e45a20bcc57c75), [`47d93f3`](https://github.com/siemens/ix/commit/47d93f33213ee841f181283fec99decd0b1f8a0a), [`f66d556`](https://github.com/siemens/ix/commit/f66d556d359719455765b66a603e4ab664b44ac2)]:
  - @siemens/ix@5.1.0

## 5.0.0

### Major Changes

- [#2514](https://github.com/siemens/ix/pull/2514) [`73a2ed3`](https://github.com/siemens/ix/commit/73a2ed3ef3f29a31391ff4ac858a66e77f9fac28) Thanks [@dmytro-halimov](https://github.com/dmytro-halimov)! - **Breaking (v5):** Remove the **`placement`** property (and **`placement`** attribute) from **`ix-split-button`**. It was not wired to the internal dropdown, so it had no effect; removing it only drops a misleading no-op from the public API. See **`BREAKING_CHANGES/v5.md`**.

- [#2524](https://github.com/siemens/ix/pull/2524) [`f2c8b83`](https://github.com/siemens/ix/commit/f2c8b83475c078575b2d47f465e10307b68b108f) Thanks [@danielleroux](https://github.com/danielleroux)! - Require `breadcrumbKey` on `ix-breadcrumb-item`, change `ix-breadcrumb` `nextItems` entries from strings to `{ label, breadcrumbKey }` objects, and export the shared `BreadcrumbClick` payload type so breadcrumb click events expose stable item keys.

  This change was necessary to identify breadcrumb items in a stable way, as their labels may not be unique and can change over time. The `breadcrumbKey` provides a consistent identifier for each breadcrumb item, allowing for more reliable event handling and state management in applications using the breadcrumb component.

- [#2268](https://github.com/siemens/ix/pull/2268) [`c81324b`](https://github.com/siemens/ix/commit/c81324b9b27320bd355c880a1ccffc82732f26a3) Thanks [@danielleroux](https://github.com/danielleroux)! - Update `ix-date-dropdown` quick date selection from a list to a picker, with quick date options displayed on the left side.

  Removed attributes:

  - `ariaLabelDropdownButton`: Provided `aria-label` will be passthrough the component shadow-dom to the actual button
  - `customRangeDisabled` (also contain removal of `i18nCustomItem`): Removed because `ix-date-dropdown` will be a picker with quick selection on the left side.

- [#2516](https://github.com/siemens/ix/pull/2516) [`91f811a`](https://github.com/siemens/ix/commit/91f811af47662c550a2f23e29b5280db49869039) Thanks [@alexkaduk](https://github.com/alexkaduk)! - **ix-chip:** Status-filled hover/active colors and padding use design tokens; custom-color chips keep the overlay behavior.
  **ix-chip:** Add `ariaLabelIcon`, forward host ARIA to the main control, optional host `role="group"`, a native close button, and tooltip labeling; React, Angular, and Vue expose `ariaLabelIcon`.

- [#2508](https://github.com/siemens/ix/pull/2508) [`cdae15b`](https://github.com/siemens/ix/commit/cdae15b5baef1824d68e57f96370e6b31c767417) Thanks [@alexkaduk](https://github.com/alexkaduk)! - **`ix-time-picker`:** optional **`minTime`** and **`maxTime`** constrain selectable values (same string shape as **`format`** / **`time`**). Values outside the inclusive range are disabled in the picker rings.

  **Breaking (v5):** the hour column header **attribute** is renamed from **`i18n-column-header`** to **`i18n-hour-column-header`**. The **`i18nHourColumnHeader`** property is unchanged—update static HTML or attribute-based markup. Migration: **`BREAKING_CHANGES/v5.md`**.

- [#2525](https://github.com/siemens/ix/pull/2525) [`7042a10`](https://github.com/siemens/ix/commit/7042a1021a4499c38f4a66aac9e5f32e9431062c) Thanks [@danielleroux](https://github.com/danielleroux)! - Update the required @siemens/ix-icons peer dependency to ^3.4.0. This is a breaking change that requires consumers to update their @siemens/ix-icons dependency to version 3.4.0 or higher.

- [#2268](https://github.com/siemens/ix/pull/2268) [`c81324b`](https://github.com/siemens/ix/commit/c81324b9b27320bd355c880a1ccffc82732f26a3) Thanks [@danielleroux](https://github.com/danielleroux)! - **Refactor keyboard navigation for dropdown-related components**

  Refactors keyboard navigation to align with W3C accessibility patterns for dropdown-related components, significantly improving accessibility and user experience:

  ## Component Changes

  ### Date Picker

  - Added comprehensive keyboard navigation support:
    - `Home`/`End`: Navigate to first/last day of week
    - `PageUp`/`PageDown`: Navigate to previous/next month
    - `Shift+PageUp`/`Shift+PageDown`: Navigate to previous/next year
    - `ArrowLeft`/`ArrowRight`/`ArrowUp`/`ArrowDown`: Navigate between days
    - `Enter`/`Space`: Select focused day
    - `Escape`: Close picker
  - Replaced manual year/month dropdown with accessible `ix-dropdown-button` components
  - Implemented visual focus mode with `aria-activedescendant` for embedded pickers
  - Added infinite scrolling for year selection with IntersectionObserver
  - Improved ARIA labels: `ariaLabelMonthSelection` and `ariaLabelYearSelection` props
  - Calendar days now have proper `role="button"` and descriptive `aria-label` attributes

  ### Date Input

  - Implemented `aria-activedescendant` pattern for combobox interaction
  - Added keyboard forwarding to embedded date picker
  - `ArrowDown` opens picker and activates keyboard navigation
  - `Escape` closes picker and returns focus to input
  - Focus management improved with `delegatesFocus` shadow DOM option

  ### Date Dropdown

  - Enhanced focus handling with `onFocusout` to close dropdown when focus leaves
  - Auto-focus date picker when opened via keyboard
  - Added `suppressOverflowBehavior` to prevent unwanted repositioning

  ### Dropdown & Dropdown Button

  - New props: `disableFocusHandling`, `disableFocusTrap`
  - New events: `showChange` (preventable), `showChanged` (post-change)
  - Improved focus proxy for dropdown items with proper `role="menuitem"`
  - Better keyboard navigation with arrow keys, Home, End, Enter, Escape

  ### Breadcrumb

  - Complete refactor using `ix-dropdown-button` for previous/next items
  - Added `role="navigation"` and `role="listitem"` for proper semantics
  - Improved ARIA labels (default: "Show previous breadcrumb items")
  - Each breadcrumb item now has `aria-current="page"` for the current page
  - Keyboard navigation now works consistently across all breadcrumb dropdowns

  ### Avatar

  - Implemented focus proxy pattern for dropdown menu items
  - Added `aria-activedescendant` support
  - Button now has `role="combobox"` with proper `aria-controls` and `aria-expanded`
  - Menu items properly labeled with `role="menuitem"`

  ### Button

  - Added `.ix-focused` class for programmatic focus indication
  - Fixed focus-visible styles to work consistently
  - Disabled buttons now have `tabindex="-1"`

  ### Application Header

  - Added `role="banner"` for proper landmark semantics
  - Fixed overflow context menu visibility logic for small viewports

  ## Breaking Changes

  - `ix-breadcrumb-item`: `ariaLabelButton` prop deprecated in favor of direct `aria-label` attribute
  - Date picker month/year selection UI completely redesigned (visual breaking change)
  - Internal structure for all `ix-dropdown` related components are changed

- [#2503](https://github.com/siemens/ix/pull/2503) [`8c7fb12`](https://github.com/siemens/ix/commit/8c7fb12c2e5abfde5474146004cef16de0fa0e08) Thanks [@danielleroux](https://github.com/danielleroux)! - **Update `ix-menu-about` and `ix-menu-settings` for key-based tabs and slotted `ix-tabs` opt-in**

  `ix-menu-about` and `ix-menu-settings` keep their legacy `ix-menu-about-item` / `ix-menu-settings-item` rendering by default. To switch to slotted `ix-tabs` / `ix-tab-item` markup, set the new `suppressLegacyTabs` prop on the parent menu component. `ix-menu-about-news` still uses `activeAboutTabKey` instead of `aboutItemLabel`.

  ### Breaking Changes

  #### ix-menu-about / ix-menu-settings

  - The slotted `ix-tabs` integration path uses the new `suppressLegacyTabs` prop on the parent menu component.
  - `ix-menu-about` renamed `activeTabLabel` to `activeTabKey` for legacy item-based integrations.

  #### ix-menu-about-item / ix-menu-settings-item

  - `tabKey` is now required when using legacy item-based integrations.
  - `ix-menu-about-item` changed from `shadow: true` to `shadow: false`.

  #### ix-menu-about-news

  - New `activeAboutTabKey` prop replaces `aboutItemLabel` as the condition for showing the "Show more" footer button.
  - The `aboutItemLabel` prop no longer controls footer visibility. Use `activeAboutTabKey` instead.

  ### Migration

  Use the existing `ix-tabs` pattern in your application (`ix-menu-about` / `ix-menu-settings`), and show the matching slotted content based on the active tab key. Set `suppressLegacyTabs` on the `ix-menu-about` / `ix-menu-settings` and `active-tab-key` on the nested `ix-tabs`, not on `ix-menu-about` or `ix-menu-settings`.

  ```html
  <!-- Slotted ix-tabs path -->
  <ix-menu-about suppress-legacy-tabs>
    <ix-tabs active-tab-key="tab-1">
      <ix-tab-item tab-key="tab-1">Tab 1</ix-tab-item>
      <ix-tab-item tab-key="tab-2">Tab 2</ix-tab-item>
    </ix-tabs>
    <!-- render the matching content in the slot using the active tab key -->
  </ix-menu-about>
  ```

  ```html
  <!-- Legacy item-based path -->
  <ix-menu-about active-tab-key="tab-1">
    <ix-menu-about-item tab-key="tab-1" label="Tab 1"
      >Content 1</ix-menu-about-item
    >
    <ix-menu-about-item tab-key="tab-2" label="Tab 2"
      >Content 2</ix-menu-about-item
    >
  </ix-menu-about>
  ```

  ```html
  <!-- Legacy item-based path -->
  <ix-menu-settings active-tab-key="tab-1">
    <ix-menu-settings-item tab-key="tab-1" label="Tab 1"
      >Content 1</ix-menu-settings-item
    >
  </ix-menu-settings>
  ```

- [#2541](https://github.com/siemens/ix/pull/2541) [`130df33`](https://github.com/siemens/ix/commit/130df33a9215ddf6cd8e1f6807ef58cff6a02351) Thanks [@danielleroux](https://github.com/danielleroux)! - **Breaking (v5):** `LoadingService.showModalLoading()` now returns a `Promise<ModalLoadingContext>`. Await the call before using `update()` or `finish()` on the returned loading context.

- [#2471](https://github.com/siemens/ix/pull/2471) [`e324caa`](https://github.com/siemens/ix/commit/e324caa330a2e99d34f309402ccd68d39156dc93) Thanks [@alexkaduk](https://github.com/alexkaduk)! - Add **non-blocking** dialog mode to **ix-modal** with **`isNonBlocking`** and **`ModalConfig.isNonBlocking`**: opens with **`dialog.show()`** so the page stays interactive (no lightbox or focus trap; **`aria-modal`** is false). After open, **`showModal()`** schedules initial focus on the first light-DOM match for **`[autofocus]`** or **`[auto-focus]`** (with **`focusVisible: true`**).

  **Breaking (v5):** Remove **`disableEscapeClose`**. Escape and **`cancel`** always go through **`dismissModal()`**; use **`beforeDismiss`** to veto dismissal (e.g. replace **`disableEscapeClose`** with **`beforeDismiss: () => false`**). **`showModalLoading`** is updated accordingly; **`closeModal`** from **`finish()`** is unchanged.

- [#2465](https://github.com/siemens/ix/pull/2465) [`7406be7`](https://github.com/siemens/ix/commit/7406be793067b6e8b4365d2c365d6d2785a99b46) Thanks [@danielleroux](https://github.com/danielleroux)! - Remove legacy accessible-name properties from button components. Set the native `aria-label` attribute on the host element instead; it is applied to the inner interactive surface.

  - **ix-button**: `ariaLabelButton` (**aria-label-button**)
  - **ix-icon-button**: `a11yLabel` (**a11y-label**)
  - **ix-toggle-button**: `ariaLabelButton` (**aria-label-button**)
  - **ix-icon-toggle-button**: `ariaLabelIconButton` (**aria-label-icon-button**)

  See [Breaking changes v5](../BREAKING_CHANGES/v5.md) for migration examples.

- [#2475](https://github.com/siemens/ix/pull/2475) [`834bbbf`](https://github.com/siemens/ix/commit/834bbbf8cc30d75c5d3fdf3cf91e93a7498150a0) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - **`ix-card-list` breaking change:** selecting the show-all button or show-more card now reveals all hidden cards by default and toggles back to the hidden-overflow state from the show-less button. To keep the previous event-only behavior, call `preventDefault()` on the cancelable `showAllClick` or `showMoreCardClick` event.

  Fixes #1367 and Fixes #2353

- [#2548](https://github.com/siemens/ix/pull/2548) [`3ece658`](https://github.com/siemens/ix/commit/3ece658f4328b91f649a4dc06857358d9fd07144) Thanks [@alexkaduk](https://github.com/alexkaduk)! - Remove pre-v5 deprecated components, properties, and the `showModalLoading` string overload.

  **Removed components:** `ix-input-group` (use `ix-input`); `ix-validation-tooltip` (use built-in validation on `ix-input` / `ix-select`); `ix-drawer` (use `ix-pane`).

  **Removed properties:** `ariaLabelMenuExpandIconButton` on `ix-application-header`; `a11yLabel` on `ix-avatar`; `ariaLabelButton` on `ix-breadcrumb-item`; `ariaLabelChevronDownIconButton` on `ix-select`; `error` on `ix-slider` (use `class="ix-invalid"` and `invalid-text` instead).

  **Removed util overload:** `showModalLoading(message: string)` — use `showModalLoading({ message: '...' })` instead.

  See `BREAKING_CHANGES/v5.md` (section **Removed deprecated components and APIs**) for migration details.

- [#2538](https://github.com/siemens/ix/pull/2538) [`909bb6a`](https://github.com/siemens/ix/commit/909bb6a13107e8d438ed879bf7735941ce44f99d) Thanks [@alexkaduk](https://github.com/alexkaduk)! - Remove no-op **`ModalConfig`** fields **`container`**, **`keyboard`**, and **`title`** from the **`showModal`** API. They had no effect in v4; delete them from config objects.

  See [Breaking changes v5](../BREAKING_CHANGES/v5.md) (**ModalConfig**: removed no-op options) for migration.

- [#2465](https://github.com/siemens/ix/pull/2465) [`7406be7`](https://github.com/siemens/ix/commit/7406be793067b6e8b4365d2c365d6d2785a99b46) Thanks [@danielleroux](https://github.com/danielleroux)! - Remove unused **i18n-expand-sidebar** property from **ix-menu**

### Minor Changes

- [#2279](https://github.com/siemens/ix/pull/2279) [`40cfbe0`](https://github.com/siemens/ix/commit/40cfbe0b2ca2b6a0cc6059ce4d2b58fb20a5c72a) Thanks [@varun-srinivasa](https://github.com/varun-srinivasa)! - Add disabled-state support for **ix-tree-item**, including the exposed **disabled** property and corresponding tree item state handling.
  Improve **ix-tree** and **ix-tree-item** accessibility by updating ARIA roles and positional attributes.

  Fixes #2091

- [#2521](https://github.com/siemens/ix/pull/2521) [`36ce453`](https://github.com/siemens/ix/commit/36ce453749a78c9df2078cefc840d4dc1dfb8a5b) Thanks [@alexkaduk](https://github.com/alexkaduk)! - **`ix-datetime-input`:** Add **`minTime`** and **`maxTime`** so the combined date-time field can constrain the time portion.

- [#2458](https://github.com/siemens/ix/pull/2458) [`a6a5309`](https://github.com/siemens/ix/commit/a6a530950acd733b2a07a602ecdbabf120719449) Thanks [@danielleroux](https://github.com/danielleroux)! - `ix-dropdown` now observes the visibility of the trigger element in the viewport while the dropdown is open. If the trigger element scrolls outside the visible viewport, the dropdown will automatically close to prevent it from remaining visible in an unexpected screen position. To keep the dropdown open regardless of trigger visibility, set `suppressTriggerVisibilityCheck` to `true`.

- [#2437](https://github.com/siemens/ix/pull/2437) [`4161ab9`](https://github.com/siemens/ix/commit/4161ab9e7188ce96991b0922999867d0f550005a) Thanks [@danielleroux](https://github.com/danielleroux)! - Add new component `ix-range-field` which can currently display range related inputs. Supported components: `ix-date-input`, `ix-time-input` and `ix-datetime-input`.

- [#2478](https://github.com/siemens/ix/pull/2478) [`4231d51`](https://github.com/siemens/ix/commit/4231d51264e66629a704b93b46e58e5bac4b7810) Thanks [@khathija-ahamadi](https://github.com/khathija-ahamadi)! - Support directory upload in **ix-upload**.

  Fixes #2053
  Fixes #2354

### Patch Changes

- [#2268](https://github.com/siemens/ix/pull/2268) [`c81324b`](https://github.com/siemens/ix/commit/c81324b9b27320bd355c880a1ccffc82732f26a3) Thanks [@danielleroux](https://github.com/danielleroux)! - Hide the overflow context menu in `ix-application-header` when switching from a small to a medium or large viewport.

- [#2465](https://github.com/siemens/ix/pull/2465) [`7406be7`](https://github.com/siemens/ix/commit/7406be793067b6e8b4365d2c365d6d2785a99b46) Thanks [@danielleroux](https://github.com/danielleroux)! - Set predefined `aria-label` and `aria-pressed` attributes to the `ix-menu` expand button

- [#2268](https://github.com/siemens/ix/pull/2268) [`c81324b`](https://github.com/siemens/ix/commit/c81324b9b27320bd355c880a1ccffc82732f26a3) Thanks [@danielleroux](https://github.com/danielleroux)! - Prevent _ix-group_ from crashing during construction

- Updated dependencies [[`8378937`](https://github.com/siemens/ix/commit/8378937cd0bfe0dab0e98e7460a277fe275c5d51), [`8765757`](https://github.com/siemens/ix/commit/8765757dd53c958ea0e1a481acb499cfee2e3eae), [`73a2ed3`](https://github.com/siemens/ix/commit/73a2ed3ef3f29a31391ff4ac858a66e77f9fac28), [`ce6cd94`](https://github.com/siemens/ix/commit/ce6cd949652759897f15dea38be7cf3a28aa0841), [`d10b03c`](https://github.com/siemens/ix/commit/d10b03c34b2ac1c100bdff9523ae53ff4db3cecc), [`f2c8b83`](https://github.com/siemens/ix/commit/f2c8b83475c078575b2d47f465e10307b68b108f), [`c97d897`](https://github.com/siemens/ix/commit/c97d8973556588498aa4e56e1f75a8e57a4efd5c), [`c81324b`](https://github.com/siemens/ix/commit/c81324b9b27320bd355c880a1ccffc82732f26a3), [`40cfbe0`](https://github.com/siemens/ix/commit/40cfbe0b2ca2b6a0cc6059ce4d2b58fb20a5c72a), [`1333ad8`](https://github.com/siemens/ix/commit/1333ad838050601fd87de4c2c81c291e42c9ceea), [`91f811a`](https://github.com/siemens/ix/commit/91f811af47662c550a2f23e29b5280db49869039), [`60a9728`](https://github.com/siemens/ix/commit/60a97283b68c3505950fe7760d53f6380d0f64c4), [`fdb15b2`](https://github.com/siemens/ix/commit/fdb15b26af22ab06a5a2166e60c88dc5a726fe5b), [`3e90786`](https://github.com/siemens/ix/commit/3e90786b75a84cfb554221049cc99674ef43fc70), [`3964a2a`](https://github.com/siemens/ix/commit/3964a2af37422056acfcd40bfde31ebe5f0235ad), [`f9e3802`](https://github.com/siemens/ix/commit/f9e3802332deeff4a4f89872440e690fefdf1f77), [`cbb0716`](https://github.com/siemens/ix/commit/cbb07167624b78e7c471825ad334a9c019b0d351), [`c81324b`](https://github.com/siemens/ix/commit/c81324b9b27320bd355c880a1ccffc82732f26a3), [`7406be7`](https://github.com/siemens/ix/commit/7406be793067b6e8b4365d2c365d6d2785a99b46), [`2ec2c70`](https://github.com/siemens/ix/commit/2ec2c7081e9757b79f21a3ece47074149c5af6de), [`4d35515`](https://github.com/siemens/ix/commit/4d3551582390ca15a0e523a9258c6766de678896), [`36ce453`](https://github.com/siemens/ix/commit/36ce453749a78c9df2078cefc840d4dc1dfb8a5b), [`cdae15b`](https://github.com/siemens/ix/commit/cdae15b5baef1824d68e57f96370e6b31c767417), [`ba15b50`](https://github.com/siemens/ix/commit/ba15b505cf4dcb1086794d15e235690fdd7ca51a), [`64e6cfe`](https://github.com/siemens/ix/commit/64e6cfe19ce0c1b4350492cbdd15c2e96ea64795), [`7042a10`](https://github.com/siemens/ix/commit/7042a1021a4499c38f4a66aac9e5f32e9431062c), [`b00da1c`](https://github.com/siemens/ix/commit/b00da1c87f93c86a6c60f40d2ae7952d345ab8d0), [`653f136`](https://github.com/siemens/ix/commit/653f13653a332aad0107e29de1b26d0cc2bc8784), [`4643a65`](https://github.com/siemens/ix/commit/4643a65f65a463e535daf799f65f7a6cc423e11d), [`5f141c1`](https://github.com/siemens/ix/commit/5f141c1a8774a0a190f8a51fc23dd8e1a0eabd08), [`a6a5309`](https://github.com/siemens/ix/commit/a6a530950acd733b2a07a602ecdbabf120719449), [`c81324b`](https://github.com/siemens/ix/commit/c81324b9b27320bd355c880a1ccffc82732f26a3), [`8c7fb12`](https://github.com/siemens/ix/commit/8c7fb12c2e5abfde5474146004cef16de0fa0e08), [`4161ab9`](https://github.com/siemens/ix/commit/4161ab9e7188ce96991b0922999867d0f550005a), [`130df33`](https://github.com/siemens/ix/commit/130df33a9215ddf6cd8e1f6807ef58cff6a02351), [`130df33`](https://github.com/siemens/ix/commit/130df33a9215ddf6cd8e1f6807ef58cff6a02351), [`e324caa`](https://github.com/siemens/ix/commit/e324caa330a2e99d34f309402ccd68d39156dc93), [`4231d51`](https://github.com/siemens/ix/commit/4231d51264e66629a704b93b46e58e5bac4b7810), [`7406be7`](https://github.com/siemens/ix/commit/7406be793067b6e8b4365d2c365d6d2785a99b46), [`834bbbf`](https://github.com/siemens/ix/commit/834bbbf8cc30d75c5d3fdf3cf91e93a7498150a0), [`f4f8921`](https://github.com/siemens/ix/commit/f4f89214d5e0065248d1610a3bb7837c74417610), [`8c7fb12`](https://github.com/siemens/ix/commit/8c7fb12c2e5abfde5474146004cef16de0fa0e08), [`3ece658`](https://github.com/siemens/ix/commit/3ece658f4328b91f649a4dc06857358d9fd07144), [`909bb6a`](https://github.com/siemens/ix/commit/909bb6a13107e8d438ed879bf7735941ce44f99d), [`7406be7`](https://github.com/siemens/ix/commit/7406be793067b6e8b4365d2c365d6d2785a99b46), [`f9e3802`](https://github.com/siemens/ix/commit/f9e3802332deeff4a4f89872440e690fefdf1f77), [`b5e7384`](https://github.com/siemens/ix/commit/b5e7384ddb2a085f3730d657d5ff867e5603fb46), [`c81324b`](https://github.com/siemens/ix/commit/c81324b9b27320bd355c880a1ccffc82732f26a3), [`130df33`](https://github.com/siemens/ix/commit/130df33a9215ddf6cd8e1f6807ef58cff6a02351), [`22699fa`](https://github.com/siemens/ix/commit/22699fa8d411239fe14f067d21ff6b1c08dd0355)]:
  - @siemens/ix@5.0.0

## 4.4.0

### Minor Changes

- [#2453](https://github.com/siemens/ix/pull/2453) [`a88927f`](https://github.com/siemens/ix/commit/a88927faf284034ff2a7135528476cc29e837a59) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - Add option _centered_ to **ix-modal-loading**.

- [#2364](https://github.com/siemens/ix/pull/2364) [`fb7e38d`](https://github.com/siemens/ix/commit/fb7e38df37cbe16f37a4f0e70f14eaccb32c05ff) Thanks [@varun-srinivasa](https://github.com/varun-srinivasa)! - Add property **itemCountOptions** to \*\*ix-pagination.

  Fixes #2103

- [#2352](https://github.com/siemens/ix/pull/2352) [`ba790a6`](https://github.com/siemens/ix/commit/ba790a66c4e7bb135e440aa11b312b69fccefde9) Thanks [@danielleroux](https://github.com/danielleroux)! - If an icon is provided via import like `<IxIcon name={iconDocument}></IxIcon>` the fallback will now be resolved. Works only if https://github.com/siemens/ix-icons/pull/112 is merged and released

### Patch Changes

- [#2355](https://github.com/siemens/ix/pull/2355) [`6868d5b`](https://github.com/siemens/ix/commit/6868d5b35885923045c1b83bded5574a97b2e69e) Thanks [@1307-Dev](https://github.com/1307-Dev)! - Add change event to **ix-input**, **ix-date-input** and **ix-time-input**.

  Fixes #1811

- [#2406](https://github.com/siemens/ix/pull/2406) [`e81d0ad`](https://github.com/siemens/ix/commit/e81d0ad84fba8c706236b97fa2670bb9f7925710) Thanks [@GayatriK2002](https://github.com/GayatriK2002)! - Export **IxTimeValueAccessorDirective**.

- [#2434](https://github.com/siemens/ix/pull/2434) [`420de9b`](https://github.com/siemens/ix/commit/420de9b579b3cb7c2345e75e7339bcfc95c13b0f) Thanks [@danielleroux](https://github.com/danielleroux)! - Update color tokens from input elements

- Updated dependencies [[`f41cc19`](https://github.com/siemens/ix/commit/f41cc1961434dfafe5a6b418e561683c4a5317fe), [`b0f7e21`](https://github.com/siemens/ix/commit/b0f7e2110a436a5467426417c0aacbc7bc37a90b), [`a88927f`](https://github.com/siemens/ix/commit/a88927faf284034ff2a7135528476cc29e837a59), [`a66629c`](https://github.com/siemens/ix/commit/a66629c5bd7ba377db9996ceb2bccd930c1df777), [`07501d6`](https://github.com/siemens/ix/commit/07501d6fb131bd228eadb865c4bd56149edb6e17), [`fb7e38d`](https://github.com/siemens/ix/commit/fb7e38df37cbe16f37a4f0e70f14eaccb32c05ff), [`1ab8b30`](https://github.com/siemens/ix/commit/1ab8b3083c3b78d535b77082ea64571da3b102d5), [`ba790a6`](https://github.com/siemens/ix/commit/ba790a66c4e7bb135e440aa11b312b69fccefde9), [`6868d5b`](https://github.com/siemens/ix/commit/6868d5b35885923045c1b83bded5574a97b2e69e), [`aec1cad`](https://github.com/siemens/ix/commit/aec1cad39c63e703bb19030f751d3054e370f02c), [`72ef7ef`](https://github.com/siemens/ix/commit/72ef7ef34a5b716a2a827dd49e7357af3a92da30), [`a5f8477`](https://github.com/siemens/ix/commit/a5f84772b3055503205547cdf04e3bb2484c70d0), [`b38ca0a`](https://github.com/siemens/ix/commit/b38ca0a2548c189cd27c34beb9261b193de08af0), [`80cf574`](https://github.com/siemens/ix/commit/80cf5743952a01713ed51e8244ec5e504491b559), [`420de9b`](https://github.com/siemens/ix/commit/420de9b579b3cb7c2345e75e7339bcfc95c13b0f), [`c4c70a9`](https://github.com/siemens/ix/commit/c4c70a9d9f52f150a8b727f845b7aabf297e2939), [`a35d9b7`](https://github.com/siemens/ix/commit/a35d9b78409a0927193f4277f35b03490dd0d3d4), [`3551db0`](https://github.com/siemens/ix/commit/3551db057e91abe2d5dac1db83034a654e0a062b), [`d980365`](https://github.com/siemens/ix/commit/d9803655eae044f15c67520cffb797f217fa02aa), [`ed5ef88`](https://github.com/siemens/ix/commit/ed5ef889b0fe6e5e253692722644da69df0bd8a4), [`6741f86`](https://github.com/siemens/ix/commit/6741f866aea666cfd63d63f9f642c6cd7efd6e39), [`aec1cad`](https://github.com/siemens/ix/commit/aec1cad39c63e703bb19030f751d3054e370f02c), [`0933909`](https://github.com/siemens/ix/commit/09339098ba688b625034c30dc7318c7f3c5ed353), [`22b09ee`](https://github.com/siemens/ix/commit/22b09eea166e81751f7886dcaf4624037ca846e1), [`ef0c635`](https://github.com/siemens/ix/commit/ef0c635c9f4def8e350caaf0fa9bac84cdba3a61), [`ab2099e`](https://github.com/siemens/ix/commit/ab2099e468dfb70e7d4b640fcf631496acd5ee1d)]:
  - @siemens/ix@4.4.0

## 4.3.0

### Minor Changes

- [#2341](https://github.com/siemens/ix/pull/2341) [`0299abd`](https://github.com/siemens/ix/commit/0299abd202dcbdfb8b9483015ae8548fb7a21372) Thanks [@alexkaduk](https://github.com/alexkaduk)! - **feat(dropdown): add enableTopLayer prop for Popover API rendering**

  Introduces a new `enableTopLayer` prop for `ix-dropdown` and all consuming components to enable rendering in the browser's top layer using the Popover API. This resolves z-index and stacking context issues, particularly with AG Grid and other complex layouts.

- [#2280](https://github.com/siemens/ix/pull/2280) [`9842b69`](https://github.com/siemens/ix/commit/9842b690e3a56a585436d493dfe085ee7ded6e64) Thanks [@1307-Dev](https://github.com/1307-Dev)! - Add property `passive` to **ix-card**, **ix-action-card**, and **ix-push-card** allowing to suppress mouse states.

- [#2287](https://github.com/siemens/ix/pull/2287) [`fb0edfd`](https://github.com/siemens/ix/commit/fb0edfde119ae83bcb0acb6af641a7e24401b7fc) Thanks [@alexkaduk](https://github.com/alexkaduk)! - Improved accessibility for the following components: `ix-menu`, `ix-menu-item`, `ix-menu-settings`, `ix-menu-about`, `ix-menu-expand-icon`, and `ix-icon-button`.

  **API changes:**

  - `ix-menu-settings`: Added `ariaLabelCloseButton` prop (default: "Close Settings")
  - `ix-menu-about`: Added `ariaLabelCloseButton` prop (default: "Close About")

  **Deprecations (will be removed in 5.0.0):**

  - `ix-menu`: `i18nExpandSidebar` prop
  - `ix-application-header`: `ariaLabelMenuExpandIconButton` prop

- [#2051](https://github.com/siemens/ix/pull/2051) [`3c937af`](https://github.com/siemens/ix/commit/3c937afc722fa2d09e6c8e43756c8e7a15391448) Thanks [@1307-Dev](https://github.com/1307-Dev)! - `ix-slider` is now `form-ready`

### Patch Changes

- [#2337](https://github.com/siemens/ix/pull/2337) [`8a1de8b`](https://github.com/siemens/ix/commit/8a1de8b1c0142d8c3a162b740e40d68301330768) Thanks [@lakshmi-priya-b](https://github.com/lakshmi-priya-b)! - Add properties **tooltipText** and **ariaLabelTooltip** to **ix-menu-avatar**.

- [#2373](https://github.com/siemens/ix/pull/2373) [`3d0bbb9`](https://github.com/siemens/ix/commit/3d0bbb976b23db3b50721f198109be0a2c9aef42) Thanks [@danielleroux](https://github.com/danielleroux)! - Remove blur effect from modal backdrop

- Updated dependencies [[`0299abd`](https://github.com/siemens/ix/commit/0299abd202dcbdfb8b9483015ae8548fb7a21372), [`1340274`](https://github.com/siemens/ix/commit/1340274534b269f89151452ab48093b5800951ad), [`605ef5b`](https://github.com/siemens/ix/commit/605ef5b30a4cae9d6091cae48504fa42ba69f9ff), [`8a1de8b`](https://github.com/siemens/ix/commit/8a1de8b1c0142d8c3a162b740e40d68301330768), [`9842b69`](https://github.com/siemens/ix/commit/9842b690e3a56a585436d493dfe085ee7ded6e64), [`04279c1`](https://github.com/siemens/ix/commit/04279c1a2bb3c92344c0958731d1f061faff6af6), [`fb0edfd`](https://github.com/siemens/ix/commit/fb0edfde119ae83bcb0acb6af641a7e24401b7fc), [`79eed16`](https://github.com/siemens/ix/commit/79eed1645d0f9e23203b26c81e81dc21c818bde3), [`00366ae`](https://github.com/siemens/ix/commit/00366ae3fd06d74a6af7a037728de9b60694d80f), [`0847ca9`](https://github.com/siemens/ix/commit/0847ca9ca8d258ffd64657bd823fbb90cf44f250), [`dcc06b0`](https://github.com/siemens/ix/commit/dcc06b0f924f468ae4341f729062408b6689093b), [`07e1ad1`](https://github.com/siemens/ix/commit/07e1ad1954afb98479441c90167787535e5c432e), [`3c937af`](https://github.com/siemens/ix/commit/3c937afc722fa2d09e6c8e43756c8e7a15391448), [`3d0bbb9`](https://github.com/siemens/ix/commit/3d0bbb976b23db3b50721f198109be0a2c9aef42), [`f7345bd`](https://github.com/siemens/ix/commit/f7345bde3489d6eea36aa7d85b7fba6f2ee0092e), [`ca01772`](https://github.com/siemens/ix/commit/ca01772b9f6cb83b84e5ebccbdf740ca3920727b), [`828110e`](https://github.com/siemens/ix/commit/828110eadd0658df444405fd9eb7f89bc7fa7aef), [`089f850`](https://github.com/siemens/ix/commit/089f85033cad045dc55133577073ab58c074f4b4), [`d2a0d17`](https://github.com/siemens/ix/commit/d2a0d17153c5c62cbee4e6a483076c9fad990984)]:
  - @siemens/ix@4.3.0

## 4.2.0

### Minor Changes

- [#2267](https://github.com/siemens/ix/pull/2267) [`4b76803`](https://github.com/siemens/ix/commit/4b76803a0e2f2d2a6dae58b2502e3fa12e10fc46) Thanks [@lzeiml](https://github.com/lzeiml)! - Framework specific functions/services for modals and messages have been added to **ix-angular**, **ix-react** and **ix-vue**.

  - `MessageService` has been added to **ix-angular** and **ix-angular/standalone**. This service can be used to show messages using the `showMessage` function and different pre defined messages using the functions `info`, `warning`, `error`, `success` and `question`.
  - `LoadingService` has been added to **ix-angular** and **ix-angular/standalone**. This service can be used to display the loading modal using `showModalLoading`.
  - `showModalLoading` utility function has been added to **ix-react** and **ix-vue**.
  - `showMessage`, `showMessage.info`, `showMessage.warning`, `showMessage.error`, `showMessage.success`, `showMessage.question` utility functions have been added to **ix-react** and **ix-vue**.

### Patch Changes

- [#2267](https://github.com/siemens/ix/pull/2267) [`4b76803`](https://github.com/siemens/ix/commit/4b76803a0e2f2d2a6dae58b2502e3fa12e10fc46) Thanks [@lzeiml](https://github.com/lzeiml)! - An issue for `ModalService` and `ToastService` in **ix-angular/standalone** has been fixed and can now be injected correctly.

  Fixes #2060

- [#2267](https://github.com/siemens/ix/pull/2267) [`4b76803`](https://github.com/siemens/ix/commit/4b76803a0e2f2d2a6dae58b2502e3fa12e10fc46) Thanks [@lzeiml](https://github.com/lzeiml)! - `defineCustomElement` is now called for modal related functions in **ix-angular/standalone**, fixing production builds. Fixes #2263, make sure to swap to the ModalService from **ix-angular/standalone** instead of **ix-angular** for this fix.

- [#2283](https://github.com/siemens/ix/pull/2283) [`052bf07`](https://github.com/siemens/ix/commit/052bf075e250e3d6c8ea194dc1048fa1892b8e9c) Thanks [@alexkaduk](https://github.com/alexkaduk)! - Fixed an issue where **ix-tree** with a custom `renderItem` function would throw a runtime error ("TypeError: this.renderItem is not a function")

  Fixes #2274

- Updated dependencies [[`3cb0ab3`](https://github.com/siemens/ix/commit/3cb0ab37db2d75dac634e44ca1dfe16652836829), [`9cb98da`](https://github.com/siemens/ix/commit/9cb98da8dcf6f1a30a22bfc66f36a818904290c3), [`4dbed06`](https://github.com/siemens/ix/commit/4dbed06e2ace5396754eb88ac7bbe57802bdea7d)]:
  - @siemens/ix@4.2.0

## 4.1.0

### Minor Changes

- [#2213](https://github.com/siemens/ix/pull/2213) [`18969f0`](https://github.com/siemens/ix/commit/18969f056eb088f7ef92ae85a2150ee4036d3628) Thanks [@GayatriK2002](https://github.com/GayatriK2002)! - Correct non numeric page value or page value beyond the range of _ix-pagination_. Closes #2144

- [#2081](https://github.com/siemens/ix/pull/2081) [`1623c19`](https://github.com/siemens/ix/commit/1623c196cde78f8357b2060d28d8658ec4330b56) Thanks [@1307-Dev](https://github.com/1307-Dev)! - Added support for implicit form submission when pressing Enter in `ix-input`, `ix-number-input`, `ix-date-input` and `ix-time-input` forms

- [#2048](https://github.com/siemens/ix/pull/2048) [`0a23b64`](https://github.com/siemens/ix/commit/0a23b640efc3fc6f10921f29b51d9a1e5a48391e) Thanks [@varun-srinivasa](https://github.com/varun-srinivasa)! - Allow to individually disable button and dropdown button in **ix-split-button**s.

- [#2062](https://github.com/siemens/ix/pull/2062) [`95523d3`](https://github.com/siemens/ix/commit/95523d3f0db649e66ddc504b8a06d9ed039fe446) Thanks [@lzeiml](https://github.com/lzeiml)! - Add support for numbers in scientific notation (e.g. 1E-2) for **ix-number-input**.

- [#2159](https://github.com/siemens/ix/pull/2159) [`6c74fdd`](https://github.com/siemens/ix/commit/6c74fdd90debee27309bb0168f42fe17c94a7717) Thanks [@1307-Dev](https://github.com/1307-Dev)! - Add dismissModal function to allow programmatic closing of **ix-modal**s.

- [#2062](https://github.com/siemens/ix/pull/2062) [`95523d3`](https://github.com/siemens/ix/commit/95523d3f0db649e66ddc504b8a06d9ed039fe446) Thanks [@lzeiml](https://github.com/lzeiml)! - Add temporary property `allowEmptyValueChange` to **ix-number-input**. Setting this property enables `valueChange` to emit null values.

  Fixes #1968.

- [#1979](https://github.com/siemens/ix/pull/1979) [`73ebf49`](https://github.com/siemens/ix/commit/73ebf49f5d99b32e21545e544b89da23c54f33d2) Thanks [@hawacodes](https://github.com/hawacodes)! - `ix-select` automatically showing an 'All' chip when all items are selected in multiple mode and `collapse-multiple-selection=true` is provided

### Patch Changes

- [#2181](https://github.com/siemens/ix/pull/2181) [`1e58f0e`](https://github.com/siemens/ix/commit/1e58f0ecfae98125ff442e921132c846f0c2646f) Thanks [@GayatriK2002](https://github.com/GayatriK2002)! - add `text-alignment` property to input components

- [#2208](https://github.com/siemens/ix/pull/2208) [`36b7634`](https://github.com/siemens/ix/commit/36b7634766b3bfbe41220636f62b1cb80742844f) Thanks [@lakshmi-priya-b](https://github.com/lakshmi-priya-b)! - Prevent emitting validityStateChange event if now actual validity is changed. Closes #2095

- Updated dependencies [[`6a075cd`](https://github.com/siemens/ix/commit/6a075cd5f33da7dc6d1cbc9ef93f1c8b07a8fa92), [`18969f0`](https://github.com/siemens/ix/commit/18969f056eb088f7ef92ae85a2150ee4036d3628), [`1623c19`](https://github.com/siemens/ix/commit/1623c196cde78f8357b2060d28d8658ec4330b56), [`1e58f0e`](https://github.com/siemens/ix/commit/1e58f0ecfae98125ff442e921132c846f0c2646f), [`0a23b64`](https://github.com/siemens/ix/commit/0a23b640efc3fc6f10921f29b51d9a1e5a48391e), [`a56c2e1`](https://github.com/siemens/ix/commit/a56c2e14820f288625c9253895ceb21ec3f29ccb), [`95523d3`](https://github.com/siemens/ix/commit/95523d3f0db649e66ddc504b8a06d9ed039fe446), [`6bee493`](https://github.com/siemens/ix/commit/6bee4933f7ef777c3aa8db0c724185be57763e32), [`7c571f0`](https://github.com/siemens/ix/commit/7c571f064c7c04359f9cc67be6e3d39c144a5580), [`36b7634`](https://github.com/siemens/ix/commit/36b7634766b3bfbe41220636f62b1cb80742844f), [`d9268c2`](https://github.com/siemens/ix/commit/d9268c24431fb7bf84041b7ae83b10c2abcab2dd), [`9954ba9`](https://github.com/siemens/ix/commit/9954ba9f0e0ec12d58c76f628c3ee5e5170d21b8), [`6fb28fa`](https://github.com/siemens/ix/commit/6fb28faee5266639d04b215305716e6191e87de7), [`eb33537`](https://github.com/siemens/ix/commit/eb335371e8969318d379c1ea0891b9aba39a4a1c), [`95523d3`](https://github.com/siemens/ix/commit/95523d3f0db649e66ddc504b8a06d9ed039fe446), [`73ebf49`](https://github.com/siemens/ix/commit/73ebf49f5d99b32e21545e544b89da23c54f33d2), [`1cbe35f`](https://github.com/siemens/ix/commit/1cbe35f290d8e746b9900fdcf9b7b0bd05d850d3)]:
  - @siemens/ix@4.1.0

## 4.0.0

### Major Changes

- [#2166](https://github.com/siemens/ix/pull/2166) [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - Renamed property `showItemCount` to `hideItemCount` and changed default value from `true` to `false` in **ix-pagination**.

- [#2239](https://github.com/siemens/ix/pull/2239) [`e5642cb2e159ef989728ad7494048da771c45bb4`](https://github.com/siemens/ix/commit/e5642cb2e159ef989728ad7494048da771c45bb4) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - Remove `ix-basic-navigation` and `ix-map-navigation`

- [#2166](https://github.com/siemens/ix/pull/2166) [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - Renamed property `dismissible` to `persistent` and changed default value from `true` to `false` in **ix-message-bar**.

- [#2042](https://github.com/siemens/ix/pull/2042) [`74377310d673af2219ae3ea2291e98f8b30fce2f`](https://github.com/siemens/ix/commit/74377310d673af2219ae3ea2291e98f8b30fce2f) Thanks [@danielleroux](https://github.com/danielleroux)! - Require peerDependencies to angular to be >= 20

- [#2166](https://github.com/siemens/ix/pull/2166) [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - Renamed `customRangeAllowed` to `customRangeDisabled` and changed default value from `true` to `false` in **ix-date-dropdown**.

- [#2166](https://github.com/siemens/ix/pull/2166) [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - Renamed property `autoClose` to `preventAutoClose` and changed the default value from `true` to `false` in **ix-toast**.

- [#2077](https://github.com/siemens/ix/pull/2077) [`092d491c8dbcba62bade8bc4a3d1e6d4ea6eccad`](https://github.com/siemens/ix/commit/092d491c8dbcba62bade8bc4a3d1e6d4ea6eccad) Thanks [@lzeiml](https://github.com/lzeiml)! - Fixed an issue that caused the content-area in **ix-application** to grow beyond screen width for wide content. For more information check out BREAKING_CHANGES.md

  Added text truncation with ellipsis and a title tooltip to `header-title` and `header-subtitle` in **ix-content-header**.

  Fixes #2010

- [#2166](https://github.com/siemens/ix/pull/2166) [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - Renamed property `collapsed` to `expanded` and event `collapsedChanged` to `expandedChanged`. The `expanded` property's default value is now `false` in **ix-group**.

- [#2166](https://github.com/siemens/ix/pull/2166) [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - Renamed `focusable` to `disabled` and changed default value from `true` to `false` in **ix-group-item**.

- [#2166](https://github.com/siemens/ix/pull/2166) [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - Renamed `showLogoutButton` to `hideLogoutButton` and changed default value from `true` to `false` in **ix-menu-avatar**.

- [#2166](https://github.com/siemens/ix/pull/2166) [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - The deprecated Angular-specific theme switcher service has been removed. Use the theme switcher from `@siemens/ix` instead of the Angular-specific service.

- [#2160](https://github.com/siemens/ix/pull/2160) [`7b016f7a85df558c3042d58a88093ecc55cf85be`](https://github.com/siemens/ix/commit/7b016f7a85df558c3042d58a88093ecc55cf85be) Thanks [@danielleroux](https://github.com/danielleroux)! - Rename attribute names for all `i18n-*` properties.

  New name:
  From `i-1-8-n-my-attribute` to `i18n-my-attribute`.

  Components:

  - `ix-card-list`
  - `ix-category-filter`
  - `ix-datetime-picker`
  - `ix-menu`
  - `ix-menu-about-news`
  - `ix-menu-avatar`
  - `ix-pagination`
  - `ix-select`
  - `ix-update`

- [#2166](https://github.com/siemens/ix/pull/2166) [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - Removed deprecated type value `danger` in **ix-message-bar**.

- [#2166](https://github.com/siemens/ix/pull/2166) [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - Renamed property `range` to `singleSelection` and changed default value from `true` to `false`in **ix-date-picker** and **ix-datetime-picker**.

- [#2166](https://github.com/siemens/ix/pull/2166) [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - Removed unused **ix-menu** property `enableSettings`.

- [#2166](https://github.com/siemens/ix/pull/2166) [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - Changed default value of property `animated` from `true` to `false` in **ix-event-list**.

- [#2166](https://github.com/siemens/ix/pull/2166) [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - Renamed `active` to `inactive` and changed default value from `true` to `false` in **ix-chip**.

- [#2166](https://github.com/siemens/ix/pull/2166) [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - The deprecated properties `showHour`, `showMinutes`, and `showSeconds` have been removed from
  **ix-time-picker** and **ix-datetime-picker**.
  These properties had no effect on the components. Their functionality is already covered by other properties like `time` and `format`.

- [#2166](https://github.com/siemens/ix/pull/2166) [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - Renamed property `collapse` to `expanded` and changed default value from `true` to `false` in **ix-push-card**.

- [#2166](https://github.com/siemens/ix/pull/2166) [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - Renamed property `repeatCategories` to `uniqueCategories` and changed default value from `true` to `false` in **ix-category-filter**.

- [#2166](https://github.com/siemens/ix/pull/2166) [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - Renamed property `ghost` to `subtle` and changed default value from `true` to `false` in **ix-breadcrumb**.

- [#2166](https://github.com/siemens/ix/pull/2166) [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - Multiple **ix-modal** boolean properties have been renamed:

  `animation` -> `disableAnimation`
  `backdrop` -> `hideBackdrop`
  `closeOnEscape` -> `disableEscapeClose`

  All used to have a default value of `true`. They all default to `false` now.

- [#2155](https://github.com/siemens/ix/pull/2155) [`cd14905100a62b9e8ee2eb7e1f357e49e4e4f519`](https://github.com/siemens/ix/commit/cd14905100a62b9e8ee2eb7e1f357e49e4e4f519) Thanks [@danielleroux](https://github.com/danielleroux)! - Introduced new `variant` for **ix-flip-tile**

  BREAKING-CHANGES:

  - Rename `state`to `variant`
  - Rename `FlipTileState` to `FlipTileVariant` and renamed type member `none` to `outline`.

- [#2166](https://github.com/siemens/ix/pull/2166) [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - Renamed property `standaloneAppearance` to `embedded` and changed default value from `true` to `false` in **ix-time-picker**.

- [#2166](https://github.com/siemens/ix/pull/2166) [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - Multiple **ix-breadcrumb-item** properties have been renamed:

  `ghost` -> `subtle`
  `visible` -> `invisible`
  `showChevron` -> `hideChevron`

  All used to have a default value of `true`. They all default to `false` now.

### Minor Changes

- [#2075](https://github.com/siemens/ix/pull/2075) [`ac23f9ea035f8758b0a8076775ce8b6452f71926`](https://github.com/siemens/ix/commit/ac23f9ea035f8758b0a8076775ce8b6452f71926) Thanks [@danielleroux](https://github.com/danielleroux)! - All components with animations respects the **prefers-reduced-motion** feature and avoid any animation

- [#2245](https://github.com/siemens/ix/pull/2245) [`8952a1828ba059175226fb71dfe0a9900c5ad851`](https://github.com/siemens/ix/commit/8952a1828ba059175226fb71dfe0a9900c5ad851) Thanks [@alexkaduk](https://github.com/alexkaduk)! - Improve `ix-radio-group` and `ix-radio` to be aligned with w3c pattern

- [#2155](https://github.com/siemens/ix/pull/2155) [`d6faa3105d70647b1d8f71731c661a8dc29e1b98`](https://github.com/siemens/ix/commit/d6faa3105d70647b1d8f71731c661a8dc29e1b98) Thanks [@danielleroux](https://github.com/danielleroux)! - Introduced new `variant` for **ix-card-accordion**

- [#2111](https://github.com/siemens/ix/pull/2111) [`ffa50a961498753dde31ba9e77953d966fdcca4d`](https://github.com/siemens/ix/commit/ffa50a961498753dde31ba9e77953d966fdcca4d) Thanks [@danielleroux](https://github.com/danielleroux)! - **ix-pane** improvements:

  - add `header` slot to additional content inside the header like ix-pills
  - `closeOnClickOutside` property to close pane if user clicked outside of an pane

- [#2057](https://github.com/siemens/ix/pull/2057) [`5bd1466e8bd0516b4f28b5bfc0e21752c2e959d4`](https://github.com/siemens/ix/commit/5bd1466e8bd0516b4f28b5bfc0e21752c2e959d4) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - Add option `icon-right` to **ix-button** and **ix-toggle-button**

- [#2068](https://github.com/siemens/ix/pull/2068) [`12951cce1836ec91e784a133cbfdb861c8d2e564`](https://github.com/siemens/ix/commit/12951cce1836ec91e784a133cbfdb861c8d2e564) Thanks [@danielleroux](https://github.com/danielleroux)! - Added new `properties` to **ix-application-header**

  - `nameSuffix` text to show next to the application name
  - `companyLogo` an alternative to logo slot just for an image path
  - `companyAlt` alt property to company logo `img` tag
  - `appIcon` image path for the app icon
  - `appIconAlt` alt property of the app icon `img` tag
  - `hideBottomBorder` disable button border to create an extended header

  Added new `slot` to **ix-application-header**

  - `secondary` Additional slot to render content. Similar to the default slot the content will be hidden on smaller screens.

  Align basic styling of **ix-application-header** e.g. gaps and margins

- [#2155](https://github.com/siemens/ix/pull/2155) [`ff575ce5521c0aebcce0c817020121b7d81c4978`](https://github.com/siemens/ix/commit/ff575ce5521c0aebcce0c817020121b7d81c4978) Thanks [@danielleroux](https://github.com/danielleroux)! - Add `outline` and `filled` to **ix-event-list-item**

- [#2069](https://github.com/siemens/ix/pull/2069) [`62ef59c6b042f87b1e17c22ec55c5b7131692930`](https://github.com/siemens/ix/commit/62ef59c6b042f87b1e17c22ec55c5b7131692930) Thanks [@danielleroux](https://github.com/danielleroux)! - Add `tooltipText` to **ix-menu-item** and **ix-menu-category**

- [#2115](https://github.com/siemens/ix/pull/2115) [`b5c479fc224b1a02b431b7f4cb5b82e7b8d608bd`](https://github.com/siemens/ix/commit/b5c479fc224b1a02b431b7f4cb5b82e7b8d608bd) Thanks [@philSixZero](https://github.com/philSixZero)! - The **ix-buttpm** component now renders as an anchor (<a>) tag when an href property is provided

  - New properties `target` and `rel` were added to support enhanced link behavior
  - Related components (**ix-breadcrumb-item**, **ix-menu-item**) were updated to support the `href` property

  Fixes #2011

- [#2058](https://github.com/siemens/ix/pull/2058) [`f620eb52672cb5208fa971dc4db2861d6ca455d8`](https://github.com/siemens/ix/commit/f620eb52672cb5208fa971dc4db2861d6ca455d8) Thanks [@1307-Dev](https://github.com/1307-Dev)! - Add methods **pause** and **resume** to the `ix-toast`.
  Which make it possible to pause/resume the logic of the autoClose feature.

### Patch Changes

- [#2106](https://github.com/siemens/ix/pull/2106) [`d25492c57edb9e7f60c970cb26de4d5b8bdf8ee8`](https://github.com/siemens/ix/commit/d25492c57edb9e7f60c970cb26de4d5b8bdf8ee8) Thanks [@lzeiml](https://github.com/lzeiml)! - - Fixed validation logic incorrectly treating 0 as an invalid value due to falsy evaluation

  - Fixed invalid-text not displaying when native HTML5 validation fails (e.g., min/max constraints)

  Fixes #2061

- [#2168](https://github.com/siemens/ix/pull/2168) [`39425cad90443e258d43f4b35291877de2590dac`](https://github.com/siemens/ix/commit/39425cad90443e258d43f4b35291877de2590dac) Thanks [@varun-srinivasa](https://github.com/varun-srinivasa)! - Fixed a bug where the **ix-modal** was shown outside the viewport if the user has scrolled down on the page.
  Closes #2083

- [#2143](https://github.com/siemens/ix/pull/2143) [`ac68db8e038872fb4249fa755d5d5f78b4a6d532`](https://github.com/siemens/ix/commit/ac68db8e038872fb4249fa755d5d5f78b4a6d532) Thanks [@lzeiml](https://github.com/lzeiml)! - - Improved documentation for `locale` property in date-picker and date-input components
  - Added missing `hideHeader` property to time-input
  - Added missing return types for methods in date-picker and time-picker
- Updated dependencies [[`121ccb7418926b4577dd790c22fe8581d5f7f08c`](https://github.com/siemens/ix/commit/121ccb7418926b4577dd790c22fe8581d5f7f08c), [`00d7577e103ecc6f921677e3b66b0361dd055239`](https://github.com/siemens/ix/commit/00d7577e103ecc6f921677e3b66b0361dd055239), [`ac23f9ea035f8758b0a8076775ce8b6452f71926`](https://github.com/siemens/ix/commit/ac23f9ea035f8758b0a8076775ce8b6452f71926), [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840), [`e5642cb2e159ef989728ad7494048da771c45bb4`](https://github.com/siemens/ix/commit/e5642cb2e159ef989728ad7494048da771c45bb4), [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840), [`802a4ea2d9ae775e93a73ae51337c8374edfecf3`](https://github.com/siemens/ix/commit/802a4ea2d9ae775e93a73ae51337c8374edfecf3), [`071d3bf69ab5229f6b937ebfcc9cb6e6b688d022`](https://github.com/siemens/ix/commit/071d3bf69ab5229f6b937ebfcc9cb6e6b688d022), [`cf50694a7c4ae6287d5deb286a3ffc53c072cd22`](https://github.com/siemens/ix/commit/cf50694a7c4ae6287d5deb286a3ffc53c072cd22), [`8952a1828ba059175226fb71dfe0a9900c5ad851`](https://github.com/siemens/ix/commit/8952a1828ba059175226fb71dfe0a9900c5ad851), [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840), [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840), [`092d491c8dbcba62bade8bc4a3d1e6d4ea6eccad`](https://github.com/siemens/ix/commit/092d491c8dbcba62bade8bc4a3d1e6d4ea6eccad), [`d6faa3105d70647b1d8f71731c661a8dc29e1b98`](https://github.com/siemens/ix/commit/d6faa3105d70647b1d8f71731c661a8dc29e1b98), [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840), [`113c45e102e0d2cb856701402ce255f5c972752a`](https://github.com/siemens/ix/commit/113c45e102e0d2cb856701402ce255f5c972752a), [`b19621236813a58bec015aed094e1dfeb8b957df`](https://github.com/siemens/ix/commit/b19621236813a58bec015aed094e1dfeb8b957df), [`dfb056a6355b2e13bcba23ecf17217fad1d7d8b9`](https://github.com/siemens/ix/commit/dfb056a6355b2e13bcba23ecf17217fad1d7d8b9), [`ffa50a961498753dde31ba9e77953d966fdcca4d`](https://github.com/siemens/ix/commit/ffa50a961498753dde31ba9e77953d966fdcca4d), [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840), [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840), [`5bd1466e8bd0516b4f28b5bfc0e21752c2e959d4`](https://github.com/siemens/ix/commit/5bd1466e8bd0516b4f28b5bfc0e21752c2e959d4), [`12951cce1836ec91e784a133cbfdb861c8d2e564`](https://github.com/siemens/ix/commit/12951cce1836ec91e784a133cbfdb861c8d2e564), [`d25492c57edb9e7f60c970cb26de4d5b8bdf8ee8`](https://github.com/siemens/ix/commit/d25492c57edb9e7f60c970cb26de4d5b8bdf8ee8), [`db2bbf5e55d5f7aca2c9e255dae917b746048d09`](https://github.com/siemens/ix/commit/db2bbf5e55d5f7aca2c9e255dae917b746048d09), [`ace22d0fd9a126891ef2f6ad60c35751488b81a1`](https://github.com/siemens/ix/commit/ace22d0fd9a126891ef2f6ad60c35751488b81a1), [`071d3bf69ab5229f6b937ebfcc9cb6e6b688d022`](https://github.com/siemens/ix/commit/071d3bf69ab5229f6b937ebfcc9cb6e6b688d022), [`7b016f7a85df558c3042d58a88093ecc55cf85be`](https://github.com/siemens/ix/commit/7b016f7a85df558c3042d58a88093ecc55cf85be), [`aecc8b764bbea9bdc3c9358981201a813074eb48`](https://github.com/siemens/ix/commit/aecc8b764bbea9bdc3c9358981201a813074eb48), [`39425cad90443e258d43f4b35291877de2590dac`](https://github.com/siemens/ix/commit/39425cad90443e258d43f4b35291877de2590dac), [`a2f040aaf72b90ba230daf747092d1844d7aff6a`](https://github.com/siemens/ix/commit/a2f040aaf72b90ba230daf747092d1844d7aff6a), [`2fca705485f72455cde6c99fa8d3578cee7bb7c3`](https://github.com/siemens/ix/commit/2fca705485f72455cde6c99fa8d3578cee7bb7c3), [`ac68db8e038872fb4249fa755d5d5f78b4a6d532`](https://github.com/siemens/ix/commit/ac68db8e038872fb4249fa755d5d5f78b4a6d532), [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840), [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840), [`cd31b3cae80618364395e3ce88dd4f0b69b9b0c6`](https://github.com/siemens/ix/commit/cd31b3cae80618364395e3ce88dd4f0b69b9b0c6), [`5bd1466e8bd0516b4f28b5bfc0e21752c2e959d4`](https://github.com/siemens/ix/commit/5bd1466e8bd0516b4f28b5bfc0e21752c2e959d4), [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840), [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840), [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840), [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840), [`4151d42ccd0a80932593796fb3586c0534faaaaf`](https://github.com/siemens/ix/commit/4151d42ccd0a80932593796fb3586c0534faaaaf), [`f678f19ca6b259ba3d66c49ce53270815b937895`](https://github.com/siemens/ix/commit/f678f19ca6b259ba3d66c49ce53270815b937895), [`ff575ce5521c0aebcce0c817020121b7d81c4978`](https://github.com/siemens/ix/commit/ff575ce5521c0aebcce0c817020121b7d81c4978), [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840), [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840), [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840), [`294dbe56899a9f63582af324d4f9b9efd8c5805b`](https://github.com/siemens/ix/commit/294dbe56899a9f63582af324d4f9b9efd8c5805b), [`1a2eb220d5fe513b3eda2c880d744d2fa1d44ed9`](https://github.com/siemens/ix/commit/1a2eb220d5fe513b3eda2c880d744d2fa1d44ed9), [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840), [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840), [`9b1d1ceb9fc17cd956d60a5e0bf02fb8a1482a06`](https://github.com/siemens/ix/commit/9b1d1ceb9fc17cd956d60a5e0bf02fb8a1482a06), [`4e278da029b79548fd97840bd0d89e79b1614a7e`](https://github.com/siemens/ix/commit/4e278da029b79548fd97840bd0d89e79b1614a7e), [`62ef59c6b042f87b1e17c22ec55c5b7131692930`](https://github.com/siemens/ix/commit/62ef59c6b042f87b1e17c22ec55c5b7131692930), [`0387086225eb438def5ff7b4956025afd34c7e18`](https://github.com/siemens/ix/commit/0387086225eb438def5ff7b4956025afd34c7e18), [`cd14905100a62b9e8ee2eb7e1f357e49e4e4f519`](https://github.com/siemens/ix/commit/cd14905100a62b9e8ee2eb7e1f357e49e4e4f519), [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840), [`2617f86ed1d368fe3d309487ef531df20174c840`](https://github.com/siemens/ix/commit/2617f86ed1d368fe3d309487ef531df20174c840), [`b5c479fc224b1a02b431b7f4cb5b82e7b8d608bd`](https://github.com/siemens/ix/commit/b5c479fc224b1a02b431b7f4cb5b82e7b8d608bd), [`f620eb52672cb5208fa971dc4db2861d6ca455d8`](https://github.com/siemens/ix/commit/f620eb52672cb5208fa971dc4db2861d6ca455d8)]:
  - @siemens/ix@4.0.0

## 3.2.0

### Minor Changes

- [#1986](https://github.com/siemens/ix/pull/1986) [`e44cb4912b89ab91c6ace605ff939dd4121f0a7f`](https://github.com/siemens/ix/commit/e44cb4912b89ab91c6ace605ff939dd4121f0a7f) Thanks [@lzeiml](https://github.com/lzeiml)! - Added properties to set aria-labels for the following components:

  - ix-action-card
  - ix-avatar
  - ix-breadcrumb-item
  - ix-button
  - ix-card-accordion
  - ix-card-list
  - ix-category-filter
  - ix-chip
  - ix-date-input
  - ix-date-picker
  - ix-datetime-picker
  - ix-drawer
  - ix-dropdown-button
  - ix-dropdown-item
  - ix-empty-state
  - ix-event-list-item
  - ix-expanding-search
  - ix-filter-chip
  - ix-group-item
  - ix-icon-toggle-button
  - ix-key-value
  - ix-kpi
  - ix-link-button
  - ix-map-navigation-overlay
  - ix-modal-header
  - ix-pagination
  - ix-pane
  - ix-pill
  - ix-select
  - ix-split-button
  - ix-tabs
  - ix-toast
  - ix-toggle-button
  - ix-tree-item

- [#1864](https://github.com/siemens/ix/pull/1864) [`4077296037dd7889ddeb175559aca11f93a33312`](https://github.com/siemens/ix/commit/4077296037dd7889ddeb175559aca11f93a33312) Thanks [@GayatriK2002](https://github.com/GayatriK2002)! - Add option for action button slot to **ix-toast**

- [#1877](https://github.com/siemens/ix/pull/1877) [`813b9cea25e8f6d948a992f9145254bf7045adf0`](https://github.com/siemens/ix/commit/813b9cea25e8f6d948a992f9145254bf7045adf0) Thanks [@GayatriK2002](https://github.com/GayatriK2002)! - Add `centerContent` property to `ix-chip`.

  Fixes #1854

- [#1853](https://github.com/siemens/ix/pull/1853) [`b67d0122acdf2f4f7df1f8d85bbd5a3fafe38624`](https://github.com/siemens/ix/commit/b67d0122acdf2f4f7df1f8d85bbd5a3fafe38624) Thanks [@lzeiml](https://github.com/lzeiml)! - Rework `ix-time-picker` according to new design

  The ix-time-picker has been reworked to a new design and now uses different columns with selectable numbers to select the time. Milliseconds can now be selected as well.
  There are also new interval properties to control which numbers are displayed for hours, minutes, seconds and milliseconds.
  Additionally the displayed columns are now determined by the used format, making the showHour, showMinutes, showSeconds properties deprecated and will be removed with 4.0.0.
  The numbers for hours, minutes, etc. can also be selected by tabbing onto the first number, and then using arrow keys and Enter to select the desired time.

  Add new `ix-time-input` component

  The time-input component has been added as well, combining an input field and the new ix-time-picker, similar to the ix-date-input.

- [#2002](https://github.com/siemens/ix/pull/2002) [`963502f6fe2e5194c34f4c8780820f30b581b7de`](https://github.com/siemens/ix/commit/963502f6fe2e5194c34f4c8780820f30b581b7de) Thanks [@lzeiml](https://github.com/lzeiml)! - The following properties have been added to ix-date-input: minDate, maxDate, weekStartIndex. Fixes #1965

### Patch Changes

- [#1993](https://github.com/siemens/ix/pull/1993) [`b519b420fd3ca5de9c73c227ce78431b520ec4a6`](https://github.com/siemens/ix/commit/b519b420fd3ca5de9c73c227ce78431b520ec4a6) Thanks [@AndreasBerliner](https://github.com/AndreasBerliner)! - Improve jsdocs for **ix-date-picker** to better describe `locale` property

- [#2008](https://github.com/siemens/ix/pull/2008) [`da6d384abc27cdfe4acac1f29e36af49bcf97f4d`](https://github.com/siemens/ix/commit/da6d384abc27cdfe4acac1f29e36af49bcf97f4d) Thanks [@danielleroux](https://github.com/danielleroux)! - Ensure ix-icon custom component is defined during library usage

  Fixes #2003

- [#1933](https://github.com/siemens/ix/pull/1933) [`7a8d7b72c00a1b303006531965233c794c9f1bcb`](https://github.com/siemens/ix/commit/7a8d7b72c00a1b303006531965233c794c9f1bcb) Thanks [@Nadim901](https://github.com/Nadim901)! - Keep **radio-value-accessor** in sync with form control.

- Updated dependencies [[`e8e660fd56af649eace36a313b33cda8ebb69469`](https://github.com/siemens/ix/commit/e8e660fd56af649eace36a313b33cda8ebb69469), [`ecbbd0a7435722731337b3da6cb83bb2d40654aa`](https://github.com/siemens/ix/commit/ecbbd0a7435722731337b3da6cb83bb2d40654aa), [`76016130da552410c00e0a0ea0c3bc58a015c132`](https://github.com/siemens/ix/commit/76016130da552410c00e0a0ea0c3bc58a015c132), [`455933edb3f3b9d8145ea4f58007fe815f46f841`](https://github.com/siemens/ix/commit/455933edb3f3b9d8145ea4f58007fe815f46f841), [`6b9a8fc5922f936a96e3f09e8ea11e0720aa5383`](https://github.com/siemens/ix/commit/6b9a8fc5922f936a96e3f09e8ea11e0720aa5383), [`1d273b149630b4f80ebe370963df4269ab813e4f`](https://github.com/siemens/ix/commit/1d273b149630b4f80ebe370963df4269ab813e4f), [`6642dbb398850508497bd96e00e19fd4da3aa616`](https://github.com/siemens/ix/commit/6642dbb398850508497bd96e00e19fd4da3aa616), [`6f12a6a14ebd090c979b5c5a7b30b27ef40a0e95`](https://github.com/siemens/ix/commit/6f12a6a14ebd090c979b5c5a7b30b27ef40a0e95), [`39c9694bd3cd5864e127a8628e49c895add5da62`](https://github.com/siemens/ix/commit/39c9694bd3cd5864e127a8628e49c895add5da62), [`f892591ef14286ed7876ca0b071a8fd35de79bbf`](https://github.com/siemens/ix/commit/f892591ef14286ed7876ca0b071a8fd35de79bbf), [`3f0d55ae2f195e6c86a73c409ea28976dc3f2961`](https://github.com/siemens/ix/commit/3f0d55ae2f195e6c86a73c409ea28976dc3f2961), [`3d953256650eaa541dfbb93ec5e98a48212d97ad`](https://github.com/siemens/ix/commit/3d953256650eaa541dfbb93ec5e98a48212d97ad), [`4d4e5672137dc5b803d267e0564bb5944f4d9ae2`](https://github.com/siemens/ix/commit/4d4e5672137dc5b803d267e0564bb5944f4d9ae2), [`d346cc2d69596c0a72e7ef77b64097d8500a999c`](https://github.com/siemens/ix/commit/d346cc2d69596c0a72e7ef77b64097d8500a999c), [`e44cb4912b89ab91c6ace605ff939dd4121f0a7f`](https://github.com/siemens/ix/commit/e44cb4912b89ab91c6ace605ff939dd4121f0a7f), [`4077296037dd7889ddeb175559aca11f93a33312`](https://github.com/siemens/ix/commit/4077296037dd7889ddeb175559aca11f93a33312), [`152d7af26f90e2f489d4bae99c60369449b910db`](https://github.com/siemens/ix/commit/152d7af26f90e2f489d4bae99c60369449b910db), [`9776d7fb0cc5bb3b9afb4982cbceb00a8c638549`](https://github.com/siemens/ix/commit/9776d7fb0cc5bb3b9afb4982cbceb00a8c638549), [`813b9cea25e8f6d948a992f9145254bf7045adf0`](https://github.com/siemens/ix/commit/813b9cea25e8f6d948a992f9145254bf7045adf0), [`a3ac05becce0e245f0397a8f6b9789176b7728e6`](https://github.com/siemens/ix/commit/a3ac05becce0e245f0397a8f6b9789176b7728e6), [`b67d0122acdf2f4f7df1f8d85bbd5a3fafe38624`](https://github.com/siemens/ix/commit/b67d0122acdf2f4f7df1f8d85bbd5a3fafe38624), [`2496426f26665cd848a66bc69395a7d0261fa5a5`](https://github.com/siemens/ix/commit/2496426f26665cd848a66bc69395a7d0261fa5a5), [`b519b420fd3ca5de9c73c227ce78431b520ec4a6`](https://github.com/siemens/ix/commit/b519b420fd3ca5de9c73c227ce78431b520ec4a6), [`023cad0595fb3b110de2f62d982c32275b4aaea6`](https://github.com/siemens/ix/commit/023cad0595fb3b110de2f62d982c32275b4aaea6), [`963502f6fe2e5194c34f4c8780820f30b581b7de`](https://github.com/siemens/ix/commit/963502f6fe2e5194c34f4c8780820f30b581b7de), [`b630ffefe83f20c458bbef88d21918479e1ae540`](https://github.com/siemens/ix/commit/b630ffefe83f20c458bbef88d21918479e1ae540), [`1055e0127f0e25a654f5a7d69e5db102340a3a83`](https://github.com/siemens/ix/commit/1055e0127f0e25a654f5a7d69e5db102340a3a83)]:
  - @siemens/ix@3.2.0

## 3.1.1

### Patch Changes

- [`139f1136e105df4e4a6f9965ca4237352f0111a1`](https://github.com/siemens/ix/commit/139f1136e105df4e4a6f9965ca4237352f0111a1) Thanks [@danielleroux](https://github.com/danielleroux)! - Fix broken build output

## 3.1.0

### Minor Changes

- [#1793](https://github.com/siemens/ix/pull/1793) [`826c656ab14e4e67aad0edf4e5dbacdb6add4e23`](https://github.com/siemens/ix/commit/826c656ab14e4e67aad0edf4e5dbacdb6add4e23) Thanks [@GayatriK2002](https://github.com/GayatriK2002)! - Add `form` attribute to `ix-button` to support automatic form submit.

  Fixes #1653

- [#1856](https://github.com/siemens/ix/pull/1856) [`3a3814be041ac02df2ba4225d64b00b5ab5feb09`](https://github.com/siemens/ix/commit/3a3814be041ac02df2ba4225d64b00b5ab5feb09) Thanks [@AndreasBerliner](https://github.com/AndreasBerliner)! - Add oval attribute to **ix-icon-toggle-button**.

### Patch Changes

- [#1921](https://github.com/siemens/ix/pull/1921) [`c3f909ebba8cf0b277416f65a958418f1e1c1418`](https://github.com/siemens/ix/commit/c3f909ebba8cf0b277416f65a958418f1e1c1418) Thanks [@danielleroux](https://github.com/danielleroux)! - Fix an issue where the **ix-toast** component gets removed after tree-shaking during a production build.

- [#1921](https://github.com/siemens/ix/pull/1921) [`c3f909ebba8cf0b277416f65a958418f1e1c1418`](https://github.com/siemens/ix/commit/c3f909ebba8cf0b277416f65a958418f1e1c1418) Thanks [@danielleroux](https://github.com/danielleroux)! - Fix an issue where the **ix-modal** component gets removed after tree-shaking during a production build.

  Fixes #1911

- Updated dependencies [[`826c656ab14e4e67aad0edf4e5dbacdb6add4e23`](https://github.com/siemens/ix/commit/826c656ab14e4e67aad0edf4e5dbacdb6add4e23), [`634fa40faac751464a5da789adf0614e323236f9`](https://github.com/siemens/ix/commit/634fa40faac751464a5da789adf0614e323236f9), [`1da72685f28e77b457386d8df3caaaa7302a28c7`](https://github.com/siemens/ix/commit/1da72685f28e77b457386d8df3caaaa7302a28c7), [`3aaaadbeb2c735d0e242be7f9a777437edfcbe2b`](https://github.com/siemens/ix/commit/3aaaadbeb2c735d0e242be7f9a777437edfcbe2b), [`9346254f83af3316950a3681557939e74ba399e6`](https://github.com/siemens/ix/commit/9346254f83af3316950a3681557939e74ba399e6), [`ec011a4b76b25916c04e918e20b448c2f87978f5`](https://github.com/siemens/ix/commit/ec011a4b76b25916c04e918e20b448c2f87978f5), [`3a3814be041ac02df2ba4225d64b00b5ab5feb09`](https://github.com/siemens/ix/commit/3a3814be041ac02df2ba4225d64b00b5ab5feb09), [`f99ca055f217ef87a10047ea3b48f4ecc1e2522b`](https://github.com/siemens/ix/commit/f99ca055f217ef87a10047ea3b48f4ecc1e2522b), [`f1ea5f5c142311fc815adc3ac786e1c65f2498ad`](https://github.com/siemens/ix/commit/f1ea5f5c142311fc815adc3ac786e1c65f2498ad), [`3c2a336ed03a0766fcc909a1b0cdfdc9026d00f4`](https://github.com/siemens/ix/commit/3c2a336ed03a0766fcc909a1b0cdfdc9026d00f4)]:
  - @siemens/ix@3.1.0

## 3.0.0

### Major Changes

- [#1581](https://github.com/siemens/ix/pull/1581) [`7eb4d5147056e1e3252e387e5a718df7e593909e`](https://github.com/siemens/ix/commit/7eb4d5147056e1e3252e387e5a718df7e593909e) Thanks [@matthiashader](https://github.com/matthiashader)! - Component Updates and Enhancements

  New Variants for Card Components:

  - **ix-action-card**, **ix-card**, and **ix-push-card**:
    - The `insight` and `notification` variants have been **replaced by** `outline` and `filled`.

  Property Updates:

  - **ix-chip**:
    - The `color` property has been **replaced by** `chipColor`.
  - **ix-event-list**:
    - The `color` attribute has been **replaced by** `itemColor`.
  - **ix-icon-button**:
    - The `color` attribute has been **replaced by** `iconColor`.
    - Size `32` has been removed.
  - **ix-pill**:
    - The `color` attribute has been **replaced by** `pillColor`.
  - **ix-typography**:
    - The `color` attribute has been **replaced by** `textColor`.
  - **ix-select**:
    - The `selectedIndices` attribute has been **replaced by** `value`.
    - The `itemSelectionChange` event has been **replaced by** `valueChange`.
  - **ix-select-item**:
    - The type of the `value` property type has been updated to `string`.

  Date and Time Picker Enhancements:

  - **ix-date-picker**:
    - Removed attributes: `individual` and `eventDelimiter`.
    - The `textSelectedDate` property has been **replaced by** `i18nDone`.
    - The `done` event has been **replaced by** `dateSelect`.
  - **ix-datetime-picker**:
    - The `textSelectedDate` property has been **replaced by** `i18nDone`.
    - The `done` event has been **replaced by** `dateSelect`.
    - Removed the `eventDelimiter` property.
  - **ix-time-picker**:
    - Removed attributes: `individual` and `showTimeReference`.

  Removed Features:

  - **ix-menu**:
    - Removed the `maxVisibleMenuItems` attribute.
  - **ix-menu-item**:
    - The `tabIcon` attribute has been removed and replaced with `icon`.

  Other Changes:

  - **ix-modal**:
    - The `keyboard` attribute has been **replaced by** `closeOnEscape`.

- [#1325](https://github.com/siemens/ix/pull/1325) [`71411db86c37d5cd0f5f71c4059322ea5e9d6f2d`](https://github.com/siemens/ix/commit/71411db86c37d5cd0f5f71c4059322ea5e9d6f2d) Thanks [@danielleroux](https://github.com/danielleroux)! - feat(angular): change angular compiler version to v17

- [#1238](https://github.com/siemens/ix/pull/1238) [`8803f3185b8a183926576d9f28894f9e1aa92ec3`](https://github.com/siemens/ix/commit/8803f3185b8a183926576d9f28894f9e1aa92ec3) Thanks [@danielleroux](https://github.com/danielleroux)! - feat: reduce bundle size in combination with icons

- [#1394](https://github.com/siemens/ix/pull/1394) [`24f3ad61ab275bf7c9bbd7e9ee84f6b4f7d3b5ff`](https://github.com/siemens/ix/commit/24f3ad61ab275bf7c9bbd7e9ee84f6b4f7d3b5ff) Thanks [@AndreasBerliner](https://github.com/AndreasBerliner)! - refactor: replace internal comments with annotations

- [#1805](https://github.com/siemens/ix/pull/1805) [`e638ef08fbe34ad0e1dc153cff5a136d69492cd0`](https://github.com/siemens/ix/commit/e638ef08fbe34ad0e1dc153cff5a136d69492cd0) Thanks [@danielleroux](https://github.com/danielleroux)! - feat(angular): change angular compiler version to v18

### Minor Changes

- [#1697](https://github.com/siemens/ix/pull/1697) [`9e13a08340efc9cb7dd1f0ef7d56481c8b5dcbbe`](https://github.com/siemens/ix/commit/9e13a08340efc9cb7dd1f0ef7d56481c8b5dcbbe) Thanks [@AndreasBerliner](https://github.com/AndreasBerliner)! - `ix-chip` and `ix-pill`: Add property `tooltip-text` to display an `ix-tooltip` with customizable text.

- [#1676](https://github.com/siemens/ix/pull/1676) [`4685dc2c2b0de0961b464d305f633e1115a5926a`](https://github.com/siemens/ix/commit/4685dc2c2b0de0961b464d305f633e1115a5926a) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - `ix-flip-tile`: Expsose `index` property to allow setting of displayed content and add `toggle` event.

- [#1325](https://github.com/siemens/ix/pull/1325) [`71411db86c37d5cd0f5f71c4059322ea5e9d6f2d`](https://github.com/siemens/ix/commit/71411db86c37d5cd0f5f71c4059322ea5e9d6f2d) Thanks [@danielleroux](https://github.com/danielleroux)! - feat(angular/standalone): add angular standalone components

- [#1688](https://github.com/siemens/ix/pull/1688) [`5a12c6ac20e80a77f9fd3ad9aaffd66468f72b40`](https://github.com/siemens/ix/commit/5a12c6ac20e80a77f9fd3ad9aaffd66468f72b40) Thanks [@matthiashader](https://github.com/matthiashader)! - `ix-message-bar`: Event `closedChange` can now be prevented via `event.preventDefault()`.
  An additional event is added to get notified after the close animation of the `ix-message-bar` is finished.

- [#1676](https://github.com/siemens/ix/pull/1676) [`4685dc2c2b0de0961b464d305f633e1115a5926a`](https://github.com/siemens/ix/commit/4685dc2c2b0de0961b464d305f633e1115a5926a) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - `ix-menu`: Add `openSettings` and `openAbout` events. Event `expandChange` can now be prevented via `event.preventDefault()`.

- [#1682](https://github.com/siemens/ix/pull/1682) [`f41b5d60299cb874cec9730394038dd4c2df8a60`](https://github.com/siemens/ix/commit/f41b5d60299cb874cec9730394038dd4c2df8a60) Thanks [@danielleroux](https://github.com/danielleroux)! - Add `suppressClassMapping` to value-accessors to prevent that the accessors automatically map `ng-`-classes to `ix-`-classes.

  If `[suppressClassMapping]="true"` you need to control the `ix-`-classes on your own.

  ```html
  <ix-input
    label="Name:"
    formControlName="name"
    [suppressClassMapping]="true"
    [class.ix-invalid]="!form.get('name')!.valid && form.get('name')!.touched"
    required
  >
  </ix-input>
  ```

  `value-accessor` ignores NgControls which are untouched but have `required=true` errors

  Fixes #1638 #1680

- [#1676](https://github.com/siemens/ix/pull/1676) [`4685dc2c2b0de0961b464d305f633e1115a5926a`](https://github.com/siemens/ix/commit/4685dc2c2b0de0961b464d305f633e1115a5926a) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - Add `tabChange` event to `ix-menu-settings` and `ix-menu-about`.

- [#1760](https://github.com/siemens/ix/pull/1760) [`ac163467de8fc4d943f5366415492a9a02748999`](https://github.com/siemens/ix/commit/ac163467de8fc4d943f5366415492a9a02748999) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - **ix-datetime-picker**: Time selection headline can now be translated via property `i18nTime`.

### Patch Changes

- Updated dependencies [[`40e8c510e15dba741601b3b19b6025c024e170ef`](https://github.com/siemens/ix/commit/40e8c510e15dba741601b3b19b6025c024e170ef), [`838c19239ac8a85e2d644696cc1fd3a67f5509d5`](https://github.com/siemens/ix/commit/838c19239ac8a85e2d644696cc1fd3a67f5509d5), [`7eb4d5147056e1e3252e387e5a718df7e593909e`](https://github.com/siemens/ix/commit/7eb4d5147056e1e3252e387e5a718df7e593909e), [`c7456367e276c31a9eb6c7cea8270857b5810360`](https://github.com/siemens/ix/commit/c7456367e276c31a9eb6c7cea8270857b5810360), [`e8bd3b6301d7553e6a02b79e2925aa0595b674ca`](https://github.com/siemens/ix/commit/e8bd3b6301d7553e6a02b79e2925aa0595b674ca), [`d0c4c9df8b269fc0206ffdce1c6c7ec4013028b6`](https://github.com/siemens/ix/commit/d0c4c9df8b269fc0206ffdce1c6c7ec4013028b6), [`aa63b4fd901bc50e98877826699412affa127ae7`](https://github.com/siemens/ix/commit/aa63b4fd901bc50e98877826699412affa127ae7), [`009519637b668f74f8abae7bd682c67045d2876f`](https://github.com/siemens/ix/commit/009519637b668f74f8abae7bd682c67045d2876f), [`9c4127cb14bd075c7e134e7c10673b51df2b993b`](https://github.com/siemens/ix/commit/9c4127cb14bd075c7e134e7c10673b51df2b993b), [`149dfbd6518e94da9e966d06ea2292c8e96772ce`](https://github.com/siemens/ix/commit/149dfbd6518e94da9e966d06ea2292c8e96772ce), [`2e2972260eafb1a87b84e5a705e3c932b15b8467`](https://github.com/siemens/ix/commit/2e2972260eafb1a87b84e5a705e3c932b15b8467), [`9e13a08340efc9cb7dd1f0ef7d56481c8b5dcbbe`](https://github.com/siemens/ix/commit/9e13a08340efc9cb7dd1f0ef7d56481c8b5dcbbe), [`e8049c9966e7d5019c8ed0ae0e6cf2597f81dce5`](https://github.com/siemens/ix/commit/e8049c9966e7d5019c8ed0ae0e6cf2597f81dce5), [`4685dc2c2b0de0961b464d305f633e1115a5926a`](https://github.com/siemens/ix/commit/4685dc2c2b0de0961b464d305f633e1115a5926a), [`278d51b7597afadd7fa765187e3cf9e8cd5385c6`](https://github.com/siemens/ix/commit/278d51b7597afadd7fa765187e3cf9e8cd5385c6), [`8803f3185b8a183926576d9f28894f9e1aa92ec3`](https://github.com/siemens/ix/commit/8803f3185b8a183926576d9f28894f9e1aa92ec3), [`74ddf7d9931d3e7d123d34f42718a47b98de42a9`](https://github.com/siemens/ix/commit/74ddf7d9931d3e7d123d34f42718a47b98de42a9), [`c7ce5be2cf5707b980d484e60dcc7dfa1814656b`](https://github.com/siemens/ix/commit/c7ce5be2cf5707b980d484e60dcc7dfa1814656b), [`ff816a840b609491e1a647d64f6bad489ad214f0`](https://github.com/siemens/ix/commit/ff816a840b609491e1a647d64f6bad489ad214f0), [`5b56d90813239cb34d28b4c20255392b9dd1d66f`](https://github.com/siemens/ix/commit/5b56d90813239cb34d28b4c20255392b9dd1d66f), [`8b757805d65f62e9296e6d1abd67a8f0b30099f3`](https://github.com/siemens/ix/commit/8b757805d65f62e9296e6d1abd67a8f0b30099f3), [`dd8b3eb28eb162f30c5fef27b369036b3bd6dd8b`](https://github.com/siemens/ix/commit/dd8b3eb28eb162f30c5fef27b369036b3bd6dd8b), [`96c8f78e4d3d4d304b1d5a41504d5b24401ea461`](https://github.com/siemens/ix/commit/96c8f78e4d3d4d304b1d5a41504d5b24401ea461), [`e4a8d713614c2a5f4850d26a81655756ad48e76d`](https://github.com/siemens/ix/commit/e4a8d713614c2a5f4850d26a81655756ad48e76d), [`8324312fa39abc53711850d4a94b765d994f15cd`](https://github.com/siemens/ix/commit/8324312fa39abc53711850d4a94b765d994f15cd), [`b66381a68f94df878605a290a52c84d31fa45bf1`](https://github.com/siemens/ix/commit/b66381a68f94df878605a290a52c84d31fa45bf1), [`f6fd42a74b42ff0f9f2ffd2b4c2a49fbb4402760`](https://github.com/siemens/ix/commit/f6fd42a74b42ff0f9f2ffd2b4c2a49fbb4402760), [`5cec43bb4c627642721d65bb60a3c00a94072c80`](https://github.com/siemens/ix/commit/5cec43bb4c627642721d65bb60a3c00a94072c80), [`3d62fffdc107bfc92b2ecad8437662dc7c03796f`](https://github.com/siemens/ix/commit/3d62fffdc107bfc92b2ecad8437662dc7c03796f), [`c9c5bf0451998ce94a57247b974e00176f294437`](https://github.com/siemens/ix/commit/c9c5bf0451998ce94a57247b974e00176f294437), [`23402fc1ab914b7b6ca73f938b12c66dd1fd5120`](https://github.com/siemens/ix/commit/23402fc1ab914b7b6ca73f938b12c66dd1fd5120), [`df00884a5b65c7047ddc3506b8eaac66819c4ceb`](https://github.com/siemens/ix/commit/df00884a5b65c7047ddc3506b8eaac66819c4ceb), [`00b3988f7955d97080653544daf94fbd215ca0fb`](https://github.com/siemens/ix/commit/00b3988f7955d97080653544daf94fbd215ca0fb), [`9c4127cb14bd075c7e134e7c10673b51df2b993b`](https://github.com/siemens/ix/commit/9c4127cb14bd075c7e134e7c10673b51df2b993b), [`9c4127cb14bd075c7e134e7c10673b51df2b993b`](https://github.com/siemens/ix/commit/9c4127cb14bd075c7e134e7c10673b51df2b993b), [`093c78352916a193e7f2cbfab692362c4ba0de9a`](https://github.com/siemens/ix/commit/093c78352916a193e7f2cbfab692362c4ba0de9a), [`bc33e84a3ad378470dbbdff8dd85877c21355bae`](https://github.com/siemens/ix/commit/bc33e84a3ad378470dbbdff8dd85877c21355bae), [`6c9a6c87cd31976a6341a3d5b038d2ff0b9a104d`](https://github.com/siemens/ix/commit/6c9a6c87cd31976a6341a3d5b038d2ff0b9a104d), [`9c4127cb14bd075c7e134e7c10673b51df2b993b`](https://github.com/siemens/ix/commit/9c4127cb14bd075c7e134e7c10673b51df2b993b), [`5a12c6ac20e80a77f9fd3ad9aaffd66468f72b40`](https://github.com/siemens/ix/commit/5a12c6ac20e80a77f9fd3ad9aaffd66468f72b40), [`699958d387c1044b50def5071369f27de49f56ef`](https://github.com/siemens/ix/commit/699958d387c1044b50def5071369f27de49f56ef), [`24f3ad61ab275bf7c9bbd7e9ee84f6b4f7d3b5ff`](https://github.com/siemens/ix/commit/24f3ad61ab275bf7c9bbd7e9ee84f6b4f7d3b5ff), [`f6fd42a74b42ff0f9f2ffd2b4c2a49fbb4402760`](https://github.com/siemens/ix/commit/f6fd42a74b42ff0f9f2ffd2b4c2a49fbb4402760), [`2d4e3b8cdb756dff44627941adfea6a0230ccf26`](https://github.com/siemens/ix/commit/2d4e3b8cdb756dff44627941adfea6a0230ccf26), [`4bdec91e4a837e487caa4a25407f24eb37616531`](https://github.com/siemens/ix/commit/4bdec91e4a837e487caa4a25407f24eb37616531), [`db785bb8a4cc0654104cb24d420b7a1e2d45fdba`](https://github.com/siemens/ix/commit/db785bb8a4cc0654104cb24d420b7a1e2d45fdba), [`b5e2da18f871d6189c064a72bd9b29a82d0685eb`](https://github.com/siemens/ix/commit/b5e2da18f871d6189c064a72bd9b29a82d0685eb), [`db785bb8a4cc0654104cb24d420b7a1e2d45fdba`](https://github.com/siemens/ix/commit/db785bb8a4cc0654104cb24d420b7a1e2d45fdba), [`4685dc2c2b0de0961b464d305f633e1115a5926a`](https://github.com/siemens/ix/commit/4685dc2c2b0de0961b464d305f633e1115a5926a), [`c448755f97b66af96cce435025dc1f37892e9eb8`](https://github.com/siemens/ix/commit/c448755f97b66af96cce435025dc1f37892e9eb8), [`b3846c925ec4f03fd5d26b0b66042185b766f099`](https://github.com/siemens/ix/commit/b3846c925ec4f03fd5d26b0b66042185b766f099), [`8726afc094adf2ddb4f8e927c6a42aa8dc0ed589`](https://github.com/siemens/ix/commit/8726afc094adf2ddb4f8e927c6a42aa8dc0ed589), [`30a98977feb83c7fb8ec8ca76a4b524042b2e5af`](https://github.com/siemens/ix/commit/30a98977feb83c7fb8ec8ca76a4b524042b2e5af), [`f41b5d60299cb874cec9730394038dd4c2df8a60`](https://github.com/siemens/ix/commit/f41b5d60299cb874cec9730394038dd4c2df8a60), [`5cec43bb4c627642721d65bb60a3c00a94072c80`](https://github.com/siemens/ix/commit/5cec43bb4c627642721d65bb60a3c00a94072c80), [`8002d9a68ef8a5279d43726ecad28e85ad0ac53a`](https://github.com/siemens/ix/commit/8002d9a68ef8a5279d43726ecad28e85ad0ac53a), [`699958d387c1044b50def5071369f27de49f56ef`](https://github.com/siemens/ix/commit/699958d387c1044b50def5071369f27de49f56ef), [`d20b43d5f5bd5291b5125b120d2bb2d72286acfd`](https://github.com/siemens/ix/commit/d20b43d5f5bd5291b5125b120d2bb2d72286acfd), [`4685dc2c2b0de0961b464d305f633e1115a5926a`](https://github.com/siemens/ix/commit/4685dc2c2b0de0961b464d305f633e1115a5926a), [`4685dc2c2b0de0961b464d305f633e1115a5926a`](https://github.com/siemens/ix/commit/4685dc2c2b0de0961b464d305f633e1115a5926a), [`e8f825f7f494c8cc05dcce075afcff77839f8096`](https://github.com/siemens/ix/commit/e8f825f7f494c8cc05dcce075afcff77839f8096), [`ac163467de8fc4d943f5366415492a9a02748999`](https://github.com/siemens/ix/commit/ac163467de8fc4d943f5366415492a9a02748999), [`dacbced83d226380c256d868620ee640996cf229`](https://github.com/siemens/ix/commit/dacbced83d226380c256d868620ee640996cf229), [`df65c4d5436bf97f08dc2ec2899e2556c4ad7eaa`](https://github.com/siemens/ix/commit/df65c4d5436bf97f08dc2ec2899e2556c4ad7eaa)]:
  - @siemens/ix@3.0.0

## 3.0.0-alpha.4

### Patch Changes

- Updated dependencies [[`40e8c510e15dba741601b3b19b6025c024e170ef`](https://github.com/siemens/ix/commit/40e8c510e15dba741601b3b19b6025c024e170ef), [`838c19239ac8a85e2d644696cc1fd3a67f5509d5`](https://github.com/siemens/ix/commit/838c19239ac8a85e2d644696cc1fd3a67f5509d5), [`d0c4c9df8b269fc0206ffdce1c6c7ec4013028b6`](https://github.com/siemens/ix/commit/d0c4c9df8b269fc0206ffdce1c6c7ec4013028b6), [`278d51b7597afadd7fa765187e3cf9e8cd5385c6`](https://github.com/siemens/ix/commit/278d51b7597afadd7fa765187e3cf9e8cd5385c6), [`ff816a840b609491e1a647d64f6bad489ad214f0`](https://github.com/siemens/ix/commit/ff816a840b609491e1a647d64f6bad489ad214f0), [`df00884a5b65c7047ddc3506b8eaac66819c4ceb`](https://github.com/siemens/ix/commit/df00884a5b65c7047ddc3506b8eaac66819c4ceb), [`bc33e84a3ad378470dbbdff8dd85877c21355bae`](https://github.com/siemens/ix/commit/bc33e84a3ad378470dbbdff8dd85877c21355bae), [`8002d9a68ef8a5279d43726ecad28e85ad0ac53a`](https://github.com/siemens/ix/commit/8002d9a68ef8a5279d43726ecad28e85ad0ac53a)]:
  - @siemens/ix@3.0.0-alpha.4

## 3.0.0-alpha.3

### Major Changes

- [#1805](https://github.com/siemens/ix/pull/1805) [`e638ef08fbe34ad0e1dc153cff5a136d69492cd0`](https://github.com/siemens/ix/commit/e638ef08fbe34ad0e1dc153cff5a136d69492cd0) Thanks [@danielleroux](https://github.com/danielleroux)! - feat(angular): change angular compiler version to v18

### Patch Changes

- Updated dependencies []:
  - @siemens/ix@3.0.0-alpha.3

## 3.0.0-alpha.2

### Patch Changes

- Updated dependencies [[`b66381a68f94df878605a290a52c84d31fa45bf1`](https://github.com/siemens/ix/commit/b66381a68f94df878605a290a52c84d31fa45bf1), [`23402fc1ab914b7b6ca73f938b12c66dd1fd5120`](https://github.com/siemens/ix/commit/23402fc1ab914b7b6ca73f938b12c66dd1fd5120)]:
  - @siemens/ix@3.0.0-alpha.2

## 3.0.0-alpha.1

### Patch Changes

- Updated dependencies [[`e8049c9966e7d5019c8ed0ae0e6cf2597f81dce5`](https://github.com/siemens/ix/commit/e8049c9966e7d5019c8ed0ae0e6cf2597f81dce5), [`8324312fa39abc53711850d4a94b765d994f15cd`](https://github.com/siemens/ix/commit/8324312fa39abc53711850d4a94b765d994f15cd), [`c448755f97b66af96cce435025dc1f37892e9eb8`](https://github.com/siemens/ix/commit/c448755f97b66af96cce435025dc1f37892e9eb8), [`30a98977feb83c7fb8ec8ca76a4b524042b2e5af`](https://github.com/siemens/ix/commit/30a98977feb83c7fb8ec8ca76a4b524042b2e5af), [`df65c4d5436bf97f08dc2ec2899e2556c4ad7eaa`](https://github.com/siemens/ix/commit/df65c4d5436bf97f08dc2ec2899e2556c4ad7eaa)]:
  - @siemens/ix@3.0.0-alpha.1

## 3.0.0-alpha.0

### Major Changes

- [#1581](https://github.com/siemens/ix/pull/1581) [`7eb4d5147056e1e3252e387e5a718df7e593909e`](https://github.com/siemens/ix/commit/7eb4d5147056e1e3252e387e5a718df7e593909e) Thanks [@matthiashader](https://github.com/matthiashader)! - Component Updates and Enhancements

  New Variants for Card Components:

  - **ix-action-card**, **ix-card**, and **ix-push-card**:
    - The `insight` and `notification` variants have been **replaced by** `outline` and `filled`.

  Property Updates:

  - **ix-chip**:
    - The `color` property has been **replaced by** `chipColor`.
  - **ix-event-list**:
    - The `color` attribute has been **replaced by** `itemColor`.
  - **ix-icon-button**:
    - The `color` attribute has been **replaced by** `iconColor`.
    - Size `32` has been removed.
  - **ix-pill**:
    - The `color` attribute has been **replaced by** `pillColor`.
  - **ix-typography**:
    - The `color` attribute has been **replaced by** `textColor`.
  - **ix-select**:
    - The `selectedIndices` attribute has been **replaced by** `value`.
    - The `itemSelectionChange` event has been **replaced by** `valueChange`.
  - **ix-select-item**:
    - The type of the `value` property type has been updated to `string`.

  Date and Time Picker Enhancements:

  - **ix-date-picker**:
    - Removed attributes: `individual` and `eventDelimiter`.
    - The `textSelectedDate` property has been **replaced by** `i18nDone`.
    - The `done` event has been **replaced by** `dateSelect`.
  - **ix-datetime-picker**:
    - The `textSelectedDate` property has been **replaced by** `i18nDone`.
    - The `done` event has been **replaced by** `dateSelect`.
    - Removed the `eventDelimiter` property.
  - **ix-time-picker**:
    - Removed attributes: `individual` and `showTimeReference`.

  Removed Features:

  - **ix-menu**:
    - Removed the `maxVisibleMenuItems` attribute.
  - **ix-menu-item**:
    - The `tabIcon` attribute has been removed and replaced with `icon`.

  Other Changes:

  - **ix-modal**:
    - The `keyboard` attribute has been **replaced by** `closeOnEscape`.

- [#1325](https://github.com/siemens/ix/pull/1325) [`71411db86c37d5cd0f5f71c4059322ea5e9d6f2d`](https://github.com/siemens/ix/commit/71411db86c37d5cd0f5f71c4059322ea5e9d6f2d) Thanks [@danielleroux](https://github.com/danielleroux)! - feat(angular): change angular compiler version to v17

- [#1238](https://github.com/siemens/ix/pull/1238) [`8803f3185b8a183926576d9f28894f9e1aa92ec3`](https://github.com/siemens/ix/commit/8803f3185b8a183926576d9f28894f9e1aa92ec3) Thanks [@danielleroux](https://github.com/danielleroux)! - feat: reduce bundle size in combination with icons

- [#1394](https://github.com/siemens/ix/pull/1394) [`24f3ad61ab275bf7c9bbd7e9ee84f6b4f7d3b5ff`](https://github.com/siemens/ix/commit/24f3ad61ab275bf7c9bbd7e9ee84f6b4f7d3b5ff) Thanks [@AndreasBerliner](https://github.com/AndreasBerliner)! - refactor: replace internal comments with annotations

### Minor Changes

- [#1697](https://github.com/siemens/ix/pull/1697) [`9e13a08340efc9cb7dd1f0ef7d56481c8b5dcbbe`](https://github.com/siemens/ix/commit/9e13a08340efc9cb7dd1f0ef7d56481c8b5dcbbe) Thanks [@AndreasBerliner](https://github.com/AndreasBerliner)! - `ix-chip` and `ix-pill`: Add property `tooltip-text` to display an `ix-tooltip` with customizable text.

- [#1676](https://github.com/siemens/ix/pull/1676) [`4685dc2c2b0de0961b464d305f633e1115a5926a`](https://github.com/siemens/ix/commit/4685dc2c2b0de0961b464d305f633e1115a5926a) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - `ix-flip-tile`: Expsose `index` property to allow setting of displayed content and add `toggle` event.

- [#1325](https://github.com/siemens/ix/pull/1325) [`71411db86c37d5cd0f5f71c4059322ea5e9d6f2d`](https://github.com/siemens/ix/commit/71411db86c37d5cd0f5f71c4059322ea5e9d6f2d) Thanks [@danielleroux](https://github.com/danielleroux)! - feat(angular/standalone): add angular standalone components

- [#1688](https://github.com/siemens/ix/pull/1688) [`5a12c6ac20e80a77f9fd3ad9aaffd66468f72b40`](https://github.com/siemens/ix/commit/5a12c6ac20e80a77f9fd3ad9aaffd66468f72b40) Thanks [@matthiashader](https://github.com/matthiashader)! - `ix-message-bar`: Event `closedChange` can now be prevented via `event.preventDefault()`.
  An additional event is added to get notified after the close animation of the `ix-message-bar` is finished.

- [#1676](https://github.com/siemens/ix/pull/1676) [`4685dc2c2b0de0961b464d305f633e1115a5926a`](https://github.com/siemens/ix/commit/4685dc2c2b0de0961b464d305f633e1115a5926a) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - `ix-menu`: Add `openSettings` and `openAbout` events. Event `expandChange` can now be prevented via `event.preventDefault()`.

- [#1682](https://github.com/siemens/ix/pull/1682) [`f41b5d60299cb874cec9730394038dd4c2df8a60`](https://github.com/siemens/ix/commit/f41b5d60299cb874cec9730394038dd4c2df8a60) Thanks [@danielleroux](https://github.com/danielleroux)! - Add `suppressClassMapping` to value-accessors to prevent that the accessors automatically map `ng-`-classes to `ix-`-classes.

  If `[suppressClassMapping]="true"` you need to control the `ix-`-classes on your own.

  ```html
  <ix-input
    label="Name:"
    formControlName="name"
    [suppressClassMapping]="true"
    [class.ix-invalid]="!form.get('name')!.valid && form.get('name')!.touched"
    required
  >
  </ix-input>
  ```

  `value-accessor` ignores NgControls which are untouched but have `required=true` errors

  Fixes #1638 #1680

- [#1676](https://github.com/siemens/ix/pull/1676) [`4685dc2c2b0de0961b464d305f633e1115a5926a`](https://github.com/siemens/ix/commit/4685dc2c2b0de0961b464d305f633e1115a5926a) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - Add `tabChange` event to `ix-menu-settings` and `ix-menu-about`.

- [#1760](https://github.com/siemens/ix/pull/1760) [`ac163467de8fc4d943f5366415492a9a02748999`](https://github.com/siemens/ix/commit/ac163467de8fc4d943f5366415492a9a02748999) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - **ix-datetime-picker**: Time selection headline can now be translated via property `i18nTime`.

### Patch Changes

- Updated dependencies [[`7eb4d5147056e1e3252e387e5a718df7e593909e`](https://github.com/siemens/ix/commit/7eb4d5147056e1e3252e387e5a718df7e593909e), [`e8bd3b6301d7553e6a02b79e2925aa0595b674ca`](https://github.com/siemens/ix/commit/e8bd3b6301d7553e6a02b79e2925aa0595b674ca), [`aa63b4fd901bc50e98877826699412affa127ae7`](https://github.com/siemens/ix/commit/aa63b4fd901bc50e98877826699412affa127ae7), [`149dfbd6518e94da9e966d06ea2292c8e96772ce`](https://github.com/siemens/ix/commit/149dfbd6518e94da9e966d06ea2292c8e96772ce), [`2e2972260eafb1a87b84e5a705e3c932b15b8467`](https://github.com/siemens/ix/commit/2e2972260eafb1a87b84e5a705e3c932b15b8467), [`9e13a08340efc9cb7dd1f0ef7d56481c8b5dcbbe`](https://github.com/siemens/ix/commit/9e13a08340efc9cb7dd1f0ef7d56481c8b5dcbbe), [`4685dc2c2b0de0961b464d305f633e1115a5926a`](https://github.com/siemens/ix/commit/4685dc2c2b0de0961b464d305f633e1115a5926a), [`8803f3185b8a183926576d9f28894f9e1aa92ec3`](https://github.com/siemens/ix/commit/8803f3185b8a183926576d9f28894f9e1aa92ec3), [`5b56d90813239cb34d28b4c20255392b9dd1d66f`](https://github.com/siemens/ix/commit/5b56d90813239cb34d28b4c20255392b9dd1d66f), [`8b757805d65f62e9296e6d1abd67a8f0b30099f3`](https://github.com/siemens/ix/commit/8b757805d65f62e9296e6d1abd67a8f0b30099f3), [`dd8b3eb28eb162f30c5fef27b369036b3bd6dd8b`](https://github.com/siemens/ix/commit/dd8b3eb28eb162f30c5fef27b369036b3bd6dd8b), [`96c8f78e4d3d4d304b1d5a41504d5b24401ea461`](https://github.com/siemens/ix/commit/96c8f78e4d3d4d304b1d5a41504d5b24401ea461), [`f6fd42a74b42ff0f9f2ffd2b4c2a49fbb4402760`](https://github.com/siemens/ix/commit/f6fd42a74b42ff0f9f2ffd2b4c2a49fbb4402760), [`3d62fffdc107bfc92b2ecad8437662dc7c03796f`](https://github.com/siemens/ix/commit/3d62fffdc107bfc92b2ecad8437662dc7c03796f), [`c9c5bf0451998ce94a57247b974e00176f294437`](https://github.com/siemens/ix/commit/c9c5bf0451998ce94a57247b974e00176f294437), [`093c78352916a193e7f2cbfab692362c4ba0de9a`](https://github.com/siemens/ix/commit/093c78352916a193e7f2cbfab692362c4ba0de9a), [`5a12c6ac20e80a77f9fd3ad9aaffd66468f72b40`](https://github.com/siemens/ix/commit/5a12c6ac20e80a77f9fd3ad9aaffd66468f72b40), [`699958d387c1044b50def5071369f27de49f56ef`](https://github.com/siemens/ix/commit/699958d387c1044b50def5071369f27de49f56ef), [`24f3ad61ab275bf7c9bbd7e9ee84f6b4f7d3b5ff`](https://github.com/siemens/ix/commit/24f3ad61ab275bf7c9bbd7e9ee84f6b4f7d3b5ff), [`f6fd42a74b42ff0f9f2ffd2b4c2a49fbb4402760`](https://github.com/siemens/ix/commit/f6fd42a74b42ff0f9f2ffd2b4c2a49fbb4402760), [`2d4e3b8cdb756dff44627941adfea6a0230ccf26`](https://github.com/siemens/ix/commit/2d4e3b8cdb756dff44627941adfea6a0230ccf26), [`4bdec91e4a837e487caa4a25407f24eb37616531`](https://github.com/siemens/ix/commit/4bdec91e4a837e487caa4a25407f24eb37616531), [`db785bb8a4cc0654104cb24d420b7a1e2d45fdba`](https://github.com/siemens/ix/commit/db785bb8a4cc0654104cb24d420b7a1e2d45fdba), [`b5e2da18f871d6189c064a72bd9b29a82d0685eb`](https://github.com/siemens/ix/commit/b5e2da18f871d6189c064a72bd9b29a82d0685eb), [`db785bb8a4cc0654104cb24d420b7a1e2d45fdba`](https://github.com/siemens/ix/commit/db785bb8a4cc0654104cb24d420b7a1e2d45fdba), [`4685dc2c2b0de0961b464d305f633e1115a5926a`](https://github.com/siemens/ix/commit/4685dc2c2b0de0961b464d305f633e1115a5926a), [`b3846c925ec4f03fd5d26b0b66042185b766f099`](https://github.com/siemens/ix/commit/b3846c925ec4f03fd5d26b0b66042185b766f099), [`8726afc094adf2ddb4f8e927c6a42aa8dc0ed589`](https://github.com/siemens/ix/commit/8726afc094adf2ddb4f8e927c6a42aa8dc0ed589), [`f41b5d60299cb874cec9730394038dd4c2df8a60`](https://github.com/siemens/ix/commit/f41b5d60299cb874cec9730394038dd4c2df8a60), [`699958d387c1044b50def5071369f27de49f56ef`](https://github.com/siemens/ix/commit/699958d387c1044b50def5071369f27de49f56ef), [`d20b43d5f5bd5291b5125b120d2bb2d72286acfd`](https://github.com/siemens/ix/commit/d20b43d5f5bd5291b5125b120d2bb2d72286acfd), [`4685dc2c2b0de0961b464d305f633e1115a5926a`](https://github.com/siemens/ix/commit/4685dc2c2b0de0961b464d305f633e1115a5926a), [`4685dc2c2b0de0961b464d305f633e1115a5926a`](https://github.com/siemens/ix/commit/4685dc2c2b0de0961b464d305f633e1115a5926a), [`e8f825f7f494c8cc05dcce075afcff77839f8096`](https://github.com/siemens/ix/commit/e8f825f7f494c8cc05dcce075afcff77839f8096), [`ac163467de8fc4d943f5366415492a9a02748999`](https://github.com/siemens/ix/commit/ac163467de8fc4d943f5366415492a9a02748999), [`dacbced83d226380c256d868620ee640996cf229`](https://github.com/siemens/ix/commit/dacbced83d226380c256d868620ee640996cf229)]:
  - @siemens/ix@3.0.0-alpha.0

## 2.7.0

### Minor Changes

- [#1654](https://github.com/siemens/ix/pull/1654) [`07c9f3d66e`](https://github.com/siemens/ix/commit/07c9f3d66e33ee2770dceaf0046fbdb52f882543) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - Add openAppSwitch event to **ix-application-header** and **ix-menu**.

- [#1669](https://github.com/siemens/ix/pull/1669) [`6ce292968e`](https://github.com/siemens/ix/commit/6ce292968ed808e06cde79d459ee8b45a4edc6e4) Thanks [@AndreasBerliner](https://github.com/AndreasBerliner)! - Prevent `ix-select` list items to expand beyond screen width and add properties: dropdown-width + dropdown-max-width

- [#1635](https://github.com/siemens/ix/pull/1635) [`9a5fff63e6`](https://github.com/siemens/ix/commit/9a5fff63e6230a95ce6f6abfe39c1256fb26b515) Thanks [@matthiashader](https://github.com/matthiashader)! - Add additional button properties to **ix-date-dropdown** and **ix-expanding-search**.

### Patch Changes

- [#1665](https://github.com/siemens/ix/pull/1665) [`72dd729926`](https://github.com/siemens/ix/commit/72dd729926578f6f9b78f2268a315b6e7d0d12cc) Thanks [@danielleroux](https://github.com/danielleroux)! - Prevent `value-accessor` from removing validation classes if component is not controlled by NgControl

- Updated dependencies [[`9b91179825`](https://github.com/siemens/ix/commit/9b911798254f74ea16ecb5144bc2a1dc3f4f80ce), [`d28d62160e`](https://github.com/siemens/ix/commit/d28d62160e69388089dec58040c915ca69749462), [`1625ddc001`](https://github.com/siemens/ix/commit/1625ddc001b451069a200da171fd1df92846c3a6), [`07c9f3d66e`](https://github.com/siemens/ix/commit/07c9f3d66e33ee2770dceaf0046fbdb52f882543), [`3f5d0a4f39`](https://github.com/siemens/ix/commit/3f5d0a4f39c589408f8f352a3c9ec039f42190b9), [`89801b1149`](https://github.com/siemens/ix/commit/89801b1149b18c580a4fee6563638a8883fad2d1), [`e2316d8b6d`](https://github.com/siemens/ix/commit/e2316d8b6d514217b97790f9a86bd1bbf30e7f44), [`4558698209`](https://github.com/siemens/ix/commit/455869820982501461b3d75c3f87fbdcf81fab01), [`0234ccf941`](https://github.com/siemens/ix/commit/0234ccf9419cd6fee18690106405da26d4e50bb6), [`6ce292968e`](https://github.com/siemens/ix/commit/6ce292968ed808e06cde79d459ee8b45a4edc6e4), [`72dd729926`](https://github.com/siemens/ix/commit/72dd729926578f6f9b78f2268a315b6e7d0d12cc), [`f3c8ab8b01`](https://github.com/siemens/ix/commit/f3c8ab8b01d6bbdf075f19e998f2aa33bde1d68a), [`9a5fff63e6`](https://github.com/siemens/ix/commit/9a5fff63e6230a95ce6f6abfe39c1256fb26b515), [`e263955649`](https://github.com/siemens/ix/commit/e263955649d8377ec592e81dfca1387e04936d94)]:
  - @siemens/ix@2.7.0

## 2.6.1

### Patch Changes

- [#1589](https://github.com/siemens/ix/pull/1589) [`ce681e2baf`](https://github.com/siemens/ix/commit/ce681e2baf0954c8d3479453cff8b1c858272360) Thanks [@Johanneslueke](https://github.com/Johanneslueke)! - Use `ix-number-input` selector in text-value-accessor for **ix-number-input**

- Updated dependencies [[`0e173504ea`](https://github.com/siemens/ix/commit/0e173504ea5a73f2822c7a322d7a23a9ddfd1fa1), [`0e173504ea`](https://github.com/siemens/ix/commit/0e173504ea5a73f2822c7a322d7a23a9ddfd1fa1), [`57586a7fd1`](https://github.com/siemens/ix/commit/57586a7fd1766d0b8bef04d7c0e32f348775b977), [`77f76febbc`](https://github.com/siemens/ix/commit/77f76febbc00df91a3d27f43845f2cfadd9234ac), [`0fe4d521ed`](https://github.com/siemens/ix/commit/0fe4d521ed0c269e63136d31d17a21022866988c), [`0e173504ea`](https://github.com/siemens/ix/commit/0e173504ea5a73f2822c7a322d7a23a9ddfd1fa1), [`1c65a17d69`](https://github.com/siemens/ix/commit/1c65a17d6911e5be72e7612e87d0b7fbeeeacc73), [`0e173504ea`](https://github.com/siemens/ix/commit/0e173504ea5a73f2822c7a322d7a23a9ddfd1fa1)]:
  - @siemens/ix@2.6.1

## 2.6.0

### Minor Changes

- [#1549](https://github.com/siemens/ix/pull/1549) [`a5e217270f`](https://github.com/siemens/ix/commit/a5e217270f3181569f2eb21a3b25a0c075d8afc8) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - feat(core/date-dropdown|date-picker|datetime-picker): add missing properties to picker components

- [#1497](https://github.com/siemens/ix/pull/1497) [`eb97f91e9d`](https://github.com/siemens/ix/commit/eb97f91e9d6c945b0a1b6e22581aa8223309d164) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - feat(core): improve component a11y

- [#1562](https://github.com/siemens/ix/pull/1562) [`70ea07da0c`](https://github.com/siemens/ix/commit/70ea07da0c582c7eff87e161e455434c54f23140) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - Add filter cleared event to ix-categroy-filter.

- [#1318](https://github.com/siemens/ix/pull/1318) [`f5af78e208`](https://github.com/siemens/ix/commit/f5af78e20804ca0f737eb5ca2fbc5e54bfc8c1c3) Thanks [@danielleroux](https://github.com/danielleroux)! - Introduce several new input components:

  - `ix-input` for text based inputs
  - `ix-number-input` for number based inputs with optional stepper buttons
  - `ix-date-input` which shows a date picker within a dropdown
  - `ix-textarea` for larger text inputs
  - `ix-radio` and `ix-radio-group`
  - `ix-checkbox`
  - `ix-custom-field` to wrap custom components

  Introduce a new layout component `ix-layout-auto` to make it easier to create a typical input forms.

  Enhanced the compatibility with Forms for the following components:

  - `ix-select`
  - `ix-toggle`

  > _Deprecation:_
  >
  > Native css stylings for `input` and `textarea` (e.g `input[type="checkbox"]` and `input[type="radio"]`) are deprecated and will be removed in upcoming major release.

- [#1563](https://github.com/siemens/ix/pull/1563) [`d6da6adfd6`](https://github.com/siemens/ix/commit/d6da6adfd654f5a17180befbdae0e8f20a63fd80) Thanks [@matthiashader](https://github.com/matthiashader)! - Update expandedChange event to trigger only on user interactions and add unnamed default slot for ix-pane-layout content.

### Patch Changes

- Updated dependencies [[`3e2835ff8f`](https://github.com/siemens/ix/commit/3e2835ff8f4a66d6b36e1dcf4081ea6409f95e67), [`6041b3da11`](https://github.com/siemens/ix/commit/6041b3da1163463926ab204d7bad4064e9a2c279), [`d201c557e4`](https://github.com/siemens/ix/commit/d201c557e4f30a4e722d2d5d580133da6919cf71), [`7fe0136cad`](https://github.com/siemens/ix/commit/7fe0136cadbe3ea134c0f6f36c5e222fc49b2951), [`a5e217270f`](https://github.com/siemens/ix/commit/a5e217270f3181569f2eb21a3b25a0c075d8afc8), [`eb97f91e9d`](https://github.com/siemens/ix/commit/eb97f91e9d6c945b0a1b6e22581aa8223309d164), [`60760bcdb0`](https://github.com/siemens/ix/commit/60760bcdb0a2f91e2aed07bcb2f4848c8c96458f), [`d7e977759b`](https://github.com/siemens/ix/commit/d7e977759be79f73a4ab68f904e59941df493deb), [`cc6091fca5`](https://github.com/siemens/ix/commit/cc6091fca58700a8a09119d34a669ed5a654627f), [`ed676579f0`](https://github.com/siemens/ix/commit/ed676579f0cae3938e6c0d0d0f30249e0bee2d9e), [`720fb53c72`](https://github.com/siemens/ix/commit/720fb53c7250d0e5f91b5976d8b660a09bd678c1), [`70ea07da0c`](https://github.com/siemens/ix/commit/70ea07da0c582c7eff87e161e455434c54f23140), [`dc59d67a89`](https://github.com/siemens/ix/commit/dc59d67a89589ffc5442e2ded9004b6031a6bff2), [`d5affb02b3`](https://github.com/siemens/ix/commit/d5affb02b371e3541c546e272e2389b678630dd4), [`f5af78e208`](https://github.com/siemens/ix/commit/f5af78e20804ca0f737eb5ca2fbc5e54bfc8c1c3), [`ecf02d5bd5`](https://github.com/siemens/ix/commit/ecf02d5bd5d2e7131b3e24a490df7ee87527df6c), [`7347c40993`](https://github.com/siemens/ix/commit/7347c4099354ffd3c0c24c7826d63b012e7007ca), [`19b6842282`](https://github.com/siemens/ix/commit/19b68422829b72d2cfafdde18a7095b79918e660), [`f5af78e208`](https://github.com/siemens/ix/commit/f5af78e20804ca0f737eb5ca2fbc5e54bfc8c1c3), [`7f371654a5`](https://github.com/siemens/ix/commit/7f371654a5510bc525d88d05f1d116f117c050d1), [`f5af78e208`](https://github.com/siemens/ix/commit/f5af78e20804ca0f737eb5ca2fbc5e54bfc8c1c3), [`ff99d8cdef`](https://github.com/siemens/ix/commit/ff99d8cdef1052a3c0b7c2d6619de0a8cc50efd7), [`1a13a46096`](https://github.com/siemens/ix/commit/1a13a46096f35574e64aa24e67aec85a785cb42e), [`d6da6adfd6`](https://github.com/siemens/ix/commit/d6da6adfd654f5a17180befbdae0e8f20a63fd80), [`0b41424d95`](https://github.com/siemens/ix/commit/0b41424d951bd07c49b66b33fb151da85dd803e8), [`20553f5e63`](https://github.com/siemens/ix/commit/20553f5e63b88f09c30f07194e1d33e68e93535b), [`a0316f5994`](https://github.com/siemens/ix/commit/a0316f59944dc93e8bc1e0009e8a45c9ad4f275f), [`8e72ec818c`](https://github.com/siemens/ix/commit/8e72ec818cce3895b9410e6fcfe743498351b1ed), [`393b51d03b`](https://github.com/siemens/ix/commit/393b51d03b830d8fd5cb8e8cfdea6bcd85b571ef)]:
  - @siemens/ix@2.6.0

## 2.5.0

### Patch Changes

- Updated dependencies [[`a69f108ba8`](https://github.com/siemens/ix/commit/a69f108ba8676b5f4c6f0d3dc4cfa9d483c89f53), [`501cce588b`](https://github.com/siemens/ix/commit/501cce588b44881c934c45cdfa5795ebafcbb644), [`b4a306ef90`](https://github.com/siemens/ix/commit/b4a306ef909704cb3f0a5826b34aa52f0cbcb276), [`1b4da95e21`](https://github.com/siemens/ix/commit/1b4da95e21aea5a28ede042289e38dd88c79512f), [`c8b2d3caf2`](https://github.com/siemens/ix/commit/c8b2d3caf263982133af881e72bafca7cdb7dc38), [`5acd52a874`](https://github.com/siemens/ix/commit/5acd52a8741889af40ebde253ee35c6b5c8a1be6), [`c19a537552`](https://github.com/siemens/ix/commit/c19a5375524a9c29bc4380119f40d3d829c104ce), [`938ca56ca5`](https://github.com/siemens/ix/commit/938ca56ca58def8c96267db8044d2f44110cbf69), [`00c68b5af2`](https://github.com/siemens/ix/commit/00c68b5af2dfb7c9baa99bc1645124c30e9788e2), [`5343eed4ea`](https://github.com/siemens/ix/commit/5343eed4eab708148139036aab3f3b0e5699df39), [`2401b2ee27`](https://github.com/siemens/ix/commit/2401b2ee27d4975cbe77bab2c6300abc791f4310), [`69658147c8`](https://github.com/siemens/ix/commit/69658147c8e462504e6ec30790d44f60dfec97e1), [`34ddfd0410`](https://github.com/siemens/ix/commit/34ddfd041025b251451d46668bc733d84b176c14), [`da1f10e8ca`](https://github.com/siemens/ix/commit/da1f10e8ca6c639ff7e549454f5de4a76505204c), [`da1f10e8ca`](https://github.com/siemens/ix/commit/da1f10e8ca6c639ff7e549454f5de4a76505204c), [`f91b0a5bed`](https://github.com/siemens/ix/commit/f91b0a5bed9c41aa8a94c4142cc381592fa3b7ed)]:
  - @siemens/ix@2.5.0

## 2.4.1

### Patch Changes

- Updated dependencies [[`24a9514772`](https://github.com/siemens/ix/commit/24a951477268f25b68ac7acb97b9c7302692912f), [`97291dbd76`](https://github.com/siemens/ix/commit/97291dbd7694e1d5b4705e4b89a41c114acd1f20), [`55783f7a0d`](https://github.com/siemens/ix/commit/55783f7a0d812c69f3825d44244f2a96daca74e4), [`55783f7a0d`](https://github.com/siemens/ix/commit/55783f7a0d812c69f3825d44244f2a96daca74e4), [`1cfadcd3b2`](https://github.com/siemens/ix/commit/1cfadcd3b249d8e16d14121cdb87c2a6ff28e28a), [`6c8e3b789b`](https://github.com/siemens/ix/commit/6c8e3b789b026f0728bbe6dbb453984c1f9a2e24), [`c8580e421b`](https://github.com/siemens/ix/commit/c8580e421b70b56a8cafb55cc4de07802adae497), [`f57e82fcf3`](https://github.com/siemens/ix/commit/f57e82fcf3d643cb966db7da54508e0d622a0b86), [`a650347f34`](https://github.com/siemens/ix/commit/a650347f346d7b711142af8e7249a5abf1188c8b), [`bb1f9c3d4c`](https://github.com/siemens/ix/commit/bb1f9c3d4c606643263942c53dd58d07890bfa46)]:
  - @siemens/ix@2.4.1

## 2.4.0

### Patch Changes

- [#1335](https://github.com/siemens/ix/pull/1335) [`47d2fe98a3`](https://github.com/siemens/ix/commit/47d2fe98a318ed79f657bdc2e1803a044978b201) Thanks [@danielleroux](https://github.com/danielleroux)! - build: remove internal polyfills

- Updated dependencies [[`af16f8f7bf`](https://github.com/siemens/ix/commit/af16f8f7bfb98fe693bd09a71223e6e3450fb3f8), [`dff51d292c`](https://github.com/siemens/ix/commit/dff51d292ce64f2c4fc5c7461dd5fae0d6c2d961), [`6ab338a65d`](https://github.com/siemens/ix/commit/6ab338a65d6ce79672e0233cbfad41a3b3bb44d7), [`47d2fe98a3`](https://github.com/siemens/ix/commit/47d2fe98a318ed79f657bdc2e1803a044978b201)]:
  - @siemens/ix@2.4.0

## 2.3.0

### Patch Changes

- [#1281](https://github.com/siemens/ix/pull/1281) [`a8a2d55801`](https://github.com/siemens/ix/commit/a8a2d55801adc428b15f10ee81886bad8e3a9faa) Thanks [@matthiashader](https://github.com/matthiashader)! - fix(angular/modal): avoid overflow of modal content

- [#1292](https://github.com/siemens/ix/pull/1292) [`c1d4f7d6b9`](https://github.com/siemens/ix/commit/c1d4f7d6b977945ded8e2f718d7b6df1f71f0557) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - feat(core/split-button): add close behavior

- Updated dependencies [[`1db5a061f5`](https://github.com/siemens/ix/commit/1db5a061f56af548aedf5e86049a4e26ccd4f44d), [`c025a49c02`](https://github.com/siemens/ix/commit/c025a49c0216800274581ee67884e488c1bfdfce), [`f4eeebfd5e`](https://github.com/siemens/ix/commit/f4eeebfd5e5ad3a582b98816270ac9cf400d2933), [`b4b06a6b40`](https://github.com/siemens/ix/commit/b4b06a6b40a76e2749aad7134efeb53904b4dc8c), [`57fa02891e`](https://github.com/siemens/ix/commit/57fa02891e0d81a44a470a4e3c17fe116af36925), [`756bc424a8`](https://github.com/siemens/ix/commit/756bc424a8e0a1d26cb7058dfce5e5418e9ab569), [`9ee4aab8fa`](https://github.com/siemens/ix/commit/9ee4aab8faa483cd3e066c353bfc34527ad88aa3), [`4418b8cebd`](https://github.com/siemens/ix/commit/4418b8cebda2f7dd475cfaba72e2240137fa5973), [`90a7b71940`](https://github.com/siemens/ix/commit/90a7b719405df0885823836964a0db99966fe458), [`e74e830308`](https://github.com/siemens/ix/commit/e74e830308bca2dc532d6321e17acfa518d178d1), [`5eea8d18bf`](https://github.com/siemens/ix/commit/5eea8d18bfe80eaad111cb38b880f6a0a9cd0bd6), [`7f31b94599`](https://github.com/siemens/ix/commit/7f31b945994c6ca24550a2b7fac07d9a8db8fcb3), [`5b2df0c4d4`](https://github.com/siemens/ix/commit/5b2df0c4d4e35a7224ac70cef22a1b89fef4a222), [`bace31f8d5`](https://github.com/siemens/ix/commit/bace31f8d596ea00c75626110dbdf029c211fdbd), [`346fb9a2de`](https://github.com/siemens/ix/commit/346fb9a2dedf1f37d8c952b84567545b174eed10), [`70ec75b65d`](https://github.com/siemens/ix/commit/70ec75b65d3540dc6c9bd9369222a43ede81eac7), [`5149f1a535`](https://github.com/siemens/ix/commit/5149f1a535b041d469e23bd2221d12e4b639d73c), [`1a0175f11e`](https://github.com/siemens/ix/commit/1a0175f11e20afcd3e6d357a856c9c8764cfa390), [`a35859addc`](https://github.com/siemens/ix/commit/a35859addcccffd56bc5844f0455decbdbcc11d2), [`55d9fca5b4`](https://github.com/siemens/ix/commit/55d9fca5b41c1ae6fa257a4a1da69e4a0efaad34), [`bee3696005`](https://github.com/siemens/ix/commit/bee3696005a284707118d7e6e3155ede54886140), [`6118ff3e83`](https://github.com/siemens/ix/commit/6118ff3e834e4c148bb5616e7fa6c4d48b8b8801), [`fb48f05e57`](https://github.com/siemens/ix/commit/fb48f05e570e61a42ddd7cf3dae1eafafe236945), [`c1d4f7d6b9`](https://github.com/siemens/ix/commit/c1d4f7d6b977945ded8e2f718d7b6df1f71f0557), [`9e75d7bd2d`](https://github.com/siemens/ix/commit/9e75d7bd2df4222913a093d7f4e899e4dc5fcb43), [`544ceed834`](https://github.com/siemens/ix/commit/544ceed8349d94fe060dfcbd8d5f45526ec75dff)]:
  - @siemens/ix@2.3.0

## 2.2.1

### Patch Changes

- Updated dependencies [[`b38d2d3506`](https://github.com/siemens/ix/commit/b38d2d350656034ef1926fdcf5db2ca9d4251403), [`707252448c`](https://github.com/siemens/ix/commit/707252448c470b1cf8a78f696146fddd55050336)]:
  - @siemens/ix@2.2.1

## 2.2.0

### Minor Changes

- [#1197](https://github.com/siemens/ix/pull/1197) [`3cd3da9802`](https://github.com/siemens/ix/commit/3cd3da980276a1f5c324200a1194b5427c83007a) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - feat(core/card-list): make show all button optional

- [#1233](https://github.com/siemens/ix/pull/1233) [`830a65b7de`](https://github.com/siemens/ix/commit/830a65b7deb9013a6f1f1b4d288a4a49f625161e) Thanks [@nuke-ellington](https://github.com/nuke-ellington)! - feat(core/category-filter): make logical operator optional

- [#1200](https://github.com/siemens/ix/pull/1200) [`179ca17515`](https://github.com/siemens/ix/commit/179ca1751559b208f8215e237c3da030db3b6829) Thanks [@danielleroux](https://github.com/danielleroux)! - feat(core/menu-item): show tooltip on hover

### Patch Changes

- Updated dependencies [[`3cd3da9802`](https://github.com/siemens/ix/commit/3cd3da980276a1f5c324200a1194b5427c83007a), [`1d278044d3`](https://github.com/siemens/ix/commit/1d278044d30efdb12dc1f46187327e435d652a40), [`87f0e37224`](https://github.com/siemens/ix/commit/87f0e37224bbe9b41db9d81b24d95dfbe3f71187), [`5b4e96e295`](https://github.com/siemens/ix/commit/5b4e96e2954d9c690158b0acf1eb927ac79f24b9), [`b7a56fe19f`](https://github.com/siemens/ix/commit/b7a56fe19fdc0d0a233435561424ef96a5424c2c), [`d95d5e9d6a`](https://github.com/siemens/ix/commit/d95d5e9d6af4e2213ec258e04bd8eae01c40d9d2), [`34b50efa59`](https://github.com/siemens/ix/commit/34b50efa59dfd4dbd10262ae8866f10efd1800c8), [`f31adf04fd`](https://github.com/siemens/ix/commit/f31adf04fd9f400e5caa29a90e82e1fb32d00cc8), [`830a65b7de`](https://github.com/siemens/ix/commit/830a65b7deb9013a6f1f1b4d288a4a49f625161e), [`22b06f77d9`](https://github.com/siemens/ix/commit/22b06f77d9ff98ff96a90ca1d13b53523ac102d2), [`04b03d4d5d`](https://github.com/siemens/ix/commit/04b03d4d5dbef9256781b6d46e260847004e776a), [`5b51722f58`](https://github.com/siemens/ix/commit/5b51722f58a5de6a29696eb585c166d98ee9331b), [`99886e0a5f`](https://github.com/siemens/ix/commit/99886e0a5ff84391c9e99e07a30bd4999e894125), [`179ca17515`](https://github.com/siemens/ix/commit/179ca1751559b208f8215e237c3da030db3b6829), [`c87a28eede`](https://github.com/siemens/ix/commit/c87a28eede47152b5cb6b7529aa436966129e0b0), [`f5e4c832f9`](https://github.com/siemens/ix/commit/f5e4c832f900e28bf072ecc411560fad94174678), [`555a5a3bf1`](https://github.com/siemens/ix/commit/555a5a3bf18e8bfbbb7d14452974427f68e2cc67), [`3542def781`](https://github.com/siemens/ix/commit/3542def7819b68ad7c93155a078058d9dbfcc309), [`cb46c070a2`](https://github.com/siemens/ix/commit/cb46c070a299bde7e7d403b0d97fbb8bfd481591), [`4a8303f9f5`](https://github.com/siemens/ix/commit/4a8303f9f5a89fdbb017e1efddbf1bf15ea987f4), [`22a83d9196`](https://github.com/siemens/ix/commit/22a83d9196fc0537ee23db810e61f885689522c0), [`1876e96b6b`](https://github.com/siemens/ix/commit/1876e96b6b0acf8af8b001012dfb1a15550b3d8e), [`cba4a44cb0`](https://github.com/siemens/ix/commit/cba4a44cb00b701b2b03a012fd1bfff9891e4b3d)]:
  - @siemens/ix@2.2.0
