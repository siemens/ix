/*
 * SPDX-FileCopyrightText: 2024 Siemens AG
 *
 * SPDX-License-Identifier: MIT
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { NgModule, provideZonelessChangeDetection } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';

import { IxModule } from '@siemens/ix-angular';
import { AgGridModule } from 'ag-grid-angular';
import { NgxEchartsModule } from 'ngx-echarts';

import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import * as echarts from 'echarts';
import AboutAndLegal from '../preview-examples/about-and-legal';
import AboutAndLegalLegacy from '../preview-examples/about-and-legal-legacy';
import ActionCard from '../preview-examples/action-card';
import AddIcons from '../preview-examples/add-icons';
import AgGrid from '../preview-examples/aggrid';
import AgGridStriped from '../preview-examples/aggrid-striped';
import ApplicationExample from '../preview-examples/application';
import ApplicationAdvancedExample from '../preview-examples/application-advanced';
import ApplicationAppSwitchExample from '../preview-examples/application-app-switch';
import ApplicationBreakpointExample from '../preview-examples/application-breakpoints';
import ApplicationHeaderExample from '../preview-examples/application-header';
import Avatar from '../preview-examples/avatar';
import Badge from '../preview-examples/badge';
import BadgeCounter from '../preview-examples/badge-counter';
import BadgeDot from '../preview-examples/badge-dot';
import BadgeLabel from '../preview-examples/badge-label';
import BadgeStatusIcon from '../preview-examples/badge-status-icon';
import AvatarImage from '../preview-examples/avatar-image';
import AvatarInitials from '../preview-examples/avatar-initials';
import Blind from '../preview-examples/blind';
import BlindHeaderActions from '../preview-examples/blind-header-actions';
import BlindVariants from '../preview-examples/blind-variants';
import Breadcrumb from '../preview-examples/breadcrumb';
import BreadcrumbNextItems from '../preview-examples/breadcrumb-next-items';
import BreadcrumbTruncate from '../preview-examples/breadcrumb-truncate';
import ButtonTertiary from '../preview-examples/button-tertiary';
import ButtonSubtlePrimary from '../preview-examples/button-subtle-primary';
import ButtonSubtleTertiary from '../preview-examples/button-subtle-tertiary';
import ButtonSubtleSecondary from '../preview-examples/button-subtle-secondary';
import ButtonGroup from '../preview-examples/button-group';
import ButtonLoading from '../preview-examples/button-loading';
import ButtonSecondary from '../preview-examples/button-secondary';
import ButtonTextIcon from '../preview-examples/button-text-icon';
import ButtonWithIcon from '../preview-examples/button-with-icon';
import ButtonWithLink from '../preview-examples/button-with-link';
import Buttons from '../preview-examples/buttons';
import ButtonDangerPrimary from '../preview-examples/button-danger-primary';
import ButtonDangerSecondary from '../preview-examples/button-danger-secondary';
import ButtonDangerTertiary from '../preview-examples/button-danger-tertiary';
import Card from '../preview-examples/card';
import CardList from '../preview-examples/card-list';
import CategoryFilter from '../preview-examples/category-filter';
import CategoryFilterSuggestions from '../preview-examples/category-filter-suggestions';
import Chat from '../preview-examples/chat';
import ChatAiMessage from '../preview-examples/chat-ai-message';
import ChatInput from '../preview-examples/chat-input';
import ChatUserMessage from '../preview-examples/chat-user-message';
import Checkbox from '../preview-examples/checkbox';
import CheckboxIndeterminate from '../preview-examples/checkbox-indeterminate';
import Chip from '../preview-examples/chip';
import ContentExample from '../preview-examples/content';
import ContentHeader from '../preview-examples/content-header';
import ContentHeaderNoBack from '../preview-examples/content-header-no-back';
import ContentHeaderTextOverflow from '../preview-examples/content-header-text-overflow';
import ContentHeaderWithSlot from '../preview-examples/content-header-with-slot';
import CustomField from '../preview-examples/custom-field';
import CustomFieldValidation from '../preview-examples/custom-field-validation';
import DateDropdown from '../preview-examples/date-dropdown';
import DateDropdownPresets from '../preview-examples/date-dropdown-presets';
import DateDropdownDisplayFormat from '../preview-examples/date-dropdown-display-format';
import DateDropdownRequireConfirmation from '../preview-examples/date-dropdown-require-confirmation';
import DateRange from '../preview-examples/date-range';
import DatetimeRange from '../preview-examples/datetime-range';
import DateInput from '../preview-examples/date-input';
import DateInputDisabled from '../preview-examples/date-input-disabled';
import DateInputLabel from '../preview-examples/date-input-label';
import DateInputReadonly from '../preview-examples/date-input-readonly';
import DateInputDisplayFormat from '../preview-examples/date-input-display-format';
import DateInputRequireConfirmation from '../preview-examples/date-input-require-confirmation';
import DateInputValidation from '../preview-examples/date-input-validation';
import DateInputWithSlots from '../preview-examples/date-input-with-slots';
import DatePickerRequireConfirmation from '../preview-examples/date-picker-require-confirmation';
import Datepicker from '../preview-examples/datepicker';
import DatepickerLocale from '../preview-examples/datepicker-locale';
import DatepickerRange from '../preview-examples/datepicker-range';
import Datetimepicker from '../preview-examples/datetimepicker';
import DatetimepickerLocale from '../preview-examples/datetimepicker-locale';
import DatetimeInput from '../preview-examples/datetime-input';
import DatetimeInputDisabled from '../preview-examples/datetime-input-disabled';
import DatetimeInputLabel from '../preview-examples/datetime-input-label';
import DatetimeInputMinMaxDate from '../preview-examples/datetime-input-min-max-date';
import DatetimeInputReadonly from '../preview-examples/datetime-input-readonly';
import DatetimeInputDisplayFormat from '../preview-examples/datetime-input-display-format';
import DatetimeInputRequireConfirmation from '../preview-examples/datetime-input-require-confirmation';
import DatetimeInputValidation from '../preview-examples/datetime-input-validation';
import DatetimeInputWithSlots from '../preview-examples/datetime-input-with-slots';
import DatetimePickerRequireConfirmation from '../preview-examples/datetime-picker-require-confirmation';
import Divider from '../preview-examples/divider';
import Dropdown from '../preview-examples/dropdown';
import DropdownButton from '../preview-examples/dropdown-button';
import DropdownButtonIcon from '../preview-examples/dropdown-button-icon';
import DropdownIcon from '../preview-examples/dropdown-icon';
import DropdownQuickActions from '../preview-examples/dropdown-quick-actions';
import DropdownRovingTabindex from '../preview-examples/dropdown-roving-tabindex';
import DropdownSubmenu from '../preview-examples/dropdown-submenu';
import Echarts from '../preview-examples/echarts';
import EchartsBarHorizontalStacked from '../preview-examples/echarts-bar-horizontal-stacked';
import EchartsBarSimple from '../preview-examples/echarts-bar-simple';
import EchartsCircle from '../preview-examples/echarts-circle';
import EchartsEmptyState from '../preview-examples/echarts-empty-state';
import EchartsGauge from '../preview-examples/echarts-gauge';
import EchartsLineAdvanced from '../preview-examples/echarts-line-advanced';
import EchartsLineMultipleYAxis from '../preview-examples/echarts-line-multiple-y-axis';
import EchartsLineSimple from '../preview-examples/echarts-line-simple';
import EchartsPie from '../preview-examples/echarts-pie';
import EchartsProgressArc from '../preview-examples/echarts-progress-arc';
import EchartsProgressCircle from '../preview-examples/echarts-progress-circle';
import EchartsSpecial3d from '../preview-examples/echarts-special-3d';
import EchartsSpecialToolbox from '../preview-examples/echarts-special-toolbox';
import EchartsSpecialZoom from '../preview-examples/echarts-special-zoom';
import EmptyState from '../preview-examples/empty-state';
import EmptyStateCompact from '../preview-examples/empty-state-compact';
import EmptyStateCompactBreak from '../preview-examples/empty-state-compact-break';
import InfoPage from '../preview-examples/info-page';
import InfoPageIllustration from '../preview-examples/info-page-illustration';
import InlineNotification from '../preview-examples/inline-notification';
import InlineNotificationVariants from '../preview-examples/inline-notification-variants';
import InlineNotificationSizes from '../preview-examples/inline-notification-sizes';
import InlineNotificationActions from '../preview-examples/inline-notification-actions';
import InlineNotificationDismissible from '../preview-examples/inline-notification-dismissible';
import InlineNotificationCustomMessage from '../preview-examples/inline-notification-custom-message';
import EventList from '../preview-examples/event-list';
import EventListCompact from '../preview-examples/event-list-compact';
import EventListCustomItemHeight from '../preview-examples/event-list-custom-item-height';
import EventListFilled from '../preview-examples/event-list-filled';
import EventListSelected from '../preview-examples/event-list-selected';
import ExpandingSearch from '../preview-examples/expanding-search';
import FlipTile from '../preview-examples/flip-tile';
import FormCheckbox from '../preview-examples/form-checkbox';
import FormCheckboxDisabled from '../preview-examples/form-checkbox-disabled';
import FormCheckboxGroup from '../preview-examples/form-checkbox-group';
import FormCheckboxGroupIndeterminate from '../preview-examples/form-checkbox-group-indeterminate';
import FormCheckboxValidation from '../preview-examples/form-checkbox-validation';
import FormLayoutAuto from '../preview-examples/form-layout-auto';
import FormLayoutGrid from '../preview-examples/form-layout-grid';
import FormValidation from '../preview-examples/form-validation';
import GenericListActionOnHover from '../preview-examples/generic-list-action-on-hover';
import GenericListAdditionalOptions from '../preview-examples/generic-list-additional-options';
import GenericListBasic from '../preview-examples/generic-list-basic';
import GenericListCustomContent from '../preview-examples/generic-list-custom-content';
import GenericListDraggable from '../preview-examples/generic-list-draggable';
import GenericListNotificationIcon from '../preview-examples/generic-list-notification-icon';
import GenericListUsers from '../preview-examples/generic-list-users';
import GenericListVariants from '../preview-examples/generic-list-variants';
import Grid from '../preview-examples/grid';
import GridPadding from '../preview-examples/grid-padding';
import GridSize from '../preview-examples/grid-size';
import Group from '../preview-examples/group';
import GroupContextMenu from '../preview-examples/group-context-menu';
import GroupCustomEntry from '../preview-examples/group-custom-entry';
import GroupHeaderSuppressed from '../preview-examples/group-header-suppressed';
import HtmlTable from '../preview-examples/html-table';
import HtmlTableStriped from '../preview-examples/html-table-striped';
import IconToggleButtonTertiary from '../preview-examples/icon-toggle-button-tertiary';
import IconToggleButtonSubtleTertiary from '../preview-examples/icon-toggle-button-subtle-tertiary';
import IconToggleButtonSecondary from '../preview-examples/icon-toggle-button-secondary';
import IconToggleButtonSubtleSecondary from '../preview-examples/icon-toggle-button-subtle-secondary';
import IconToggleButtonSubtlePrimary from '../preview-examples/icon-toggle-button-subtle-primary';
import Input from '../preview-examples/input';
import InputDisabled from '../preview-examples/input-disabled';
import InputFormValidation from '../preview-examples/input-form-validation';
import InputLabel from '../preview-examples/input-label';
import InputLegacy from '../preview-examples/input-legacy';
import InputLegacyDisabled from '../preview-examples/input-legacy-disabled';
import InputLegacyReadonly from '../preview-examples/input-legacy-readonly';
import InputPattern from '../preview-examples/input-pattern';
import InputReadonly from '../preview-examples/input-readonly';
import InputTypes from '../preview-examples/input-types';
import InputValidation from '../preview-examples/input-validation';
import InputWithSlots from '../preview-examples/input-with-slots';
import KeyValue from '../preview-examples/key-value';
import KeyValueList from '../preview-examples/key-value-list';
import KeyValueListStriped from '../preview-examples/key-value-list-striped';
import KeyValueListWithCustomValue from '../preview-examples/key-value-list-with-custom-value';
import KeyValueListWithIcon from '../preview-examples/key-value-list-with-icon';
import KeyValueListWithoutDivider from '../preview-examples/key-value-list-without-divider';
import KeyValueWithCustomValue from '../preview-examples/key-value-with-custom-value';
import KeyValueWithIcon from '../preview-examples/key-value-with-icon';
import KeyValueWithLabelLeft from '../preview-examples/key-value-with-label-left';
import Kpi from '../preview-examples/kpi';
import LayoutAuto from '../preview-examples/layout-auto';
import LayoutAutoCustom from '../preview-examples/layout-auto-custom';
import LinkButton from '../preview-examples/link-button';
import LinkButtonDisabled from '../preview-examples/link-button-disabled';
import LinkButtonInternal from '../preview-examples/link-button-internal';
import LinkButtonExternal from '../preview-examples/link-button-external';
import LinkButtonFile from '../preview-examples/link-button-file';
import LinkButtonAction from '../preview-examples/link-button-action';
import Loading from '../preview-examples/loading';
import MenuCategory from '../preview-examples/menu-category';
import MenuWithBottomTabs from '../preview-examples/menu-with-bottom-tabs';
import Message from '../preview-examples/message';
import MessageBar from '../preview-examples/message-bar';
import MessageBarRemoval from '../preview-examples/message-bar-removal';
import ModalByInstance from '../preview-examples/modal-by-instance';
import ModalByInstanceContent from '../preview-examples/modal-by-instance-content';
import ModalByTemplate from '../preview-examples/modal-by-template';
import ModalClose from '../preview-examples/modal-close';
import ModalFormIxButtonSubmit from '../preview-examples/modal-form-ix-button-submit';
import ModalNonBlocking, {
  ModalNonBlockingContent,
} from '../preview-examples/modal-non-blocking';
import ModalSizes from '../preview-examples/modal-sizes';
import NumberInput from '../preview-examples/number-input';
import NumberInputDisabled from '../preview-examples/number-input-disabled';
import NumberInputLabel from '../preview-examples/number-input-label';
import NumberInputReadonly from '../preview-examples/number-input-readonly';
import NumberInputStepperButton from '../preview-examples/number-input-stepper-button';
import NumberInputValidation from '../preview-examples/number-input-validation';
import NumberInputWithSlots from '../preview-examples/number-input-with-slots';
import Pagination from '../preview-examples/pagination';
import PaginationAdvanced from '../preview-examples/pagination-advanced';
import Pane from '../preview-examples/pane';
import PaneLayout from '../preview-examples/pane-layout';
import Pill from '../preview-examples/pill';
import PillVariants from '../preview-examples/pill-variants';
import Popover from '../preview-examples/popover';
import PopoverNews from '../preview-examples/popover-news';
import ProgressIndicator from '../preview-examples/progress-indicator';
import ProgressIndicatorCircular from '../preview-examples/progress-indicator-circular';
import ProgressIndicatorCircularSizes from '../preview-examples/progress-indicator-circular-sizes';
import ProgressIndicatorCircularStatus from '../preview-examples/progress-indicator-circular-status';
import ProgressIndicatorLinearSizes from '../preview-examples/progress-indicator-linear-sizes';
import ProgressIndicatorLinearStatus from '../preview-examples/progress-indicator-linear-status';
import PushCard from '../preview-examples/push-card';
import Radio from '../preview-examples/radio';
import Radiobutton from '../preview-examples/radio-button';
import RadioDisabled from '../preview-examples/radio-disabled';
import RadioGroup from '../preview-examples/radio-group';
import RadioValidation from '../preview-examples/radio-validation';
import RangeField from '../preview-examples/range-field';
import Select from '../preview-examples/select';
import SelectEditable from '../preview-examples/select-editable';
import SelectMultiple from '../preview-examples/select-multiple';
import SelectNgModel from '../preview-examples/select-ng-model';
import SelectValidation from '../preview-examples/select-validation';
import Settings from '../preview-examples/settings';
import SettingsLegacy from '../preview-examples/settings-legacy';
import Slider from '../preview-examples/slider';
import SliderError from '../preview-examples/slider-error';
import SliderMarker from '../preview-examples/slider-marker';
import SliderTrace from '../preview-examples/slider-trace';
import SliderValidation from '../preview-examples/slider-validation';
import Spinner from '../preview-examples/spinner';
import SpinnerLarge from '../preview-examples/spinner-large';
import SplitButton from '../preview-examples/split-button';
import SplitButtonIcons from '../preview-examples/split-button-icons';
import Tabs from '../preview-examples/tabs';
import TabsOverflow from '../preview-examples/tabs-overflow';
import TabsRounded from '../preview-examples/tabs-rounded';
import Textarea from '../preview-examples/textarea';
import TextareaDisabled from '../preview-examples/textarea-disabled';
import TextareaLegacy from '../preview-examples/textarea-legacy';
import TextareaLegacyDisabled from '../preview-examples/textarea-legacy-disabled';
import TextareaLegacyReadonly from '../preview-examples/textarea-legacy-readonly';
import TextareaReadonly from '../preview-examples/textarea-readonly';
import TextareaRowsCols from '../preview-examples/textarea-rows-cols';
import TextareaValidation from '../preview-examples/textarea-validation';
import ThemeSwitcher from '../preview-examples/theme-switcher';
import Tile from '../preview-examples/tile';
import TimeInput from '../preview-examples/time-input';
import TimeRange from '../preview-examples/time-range';
import Timepicker from '../preview-examples/timepicker';
import TimepickerMinMaxTime from '../preview-examples/timepicker-min-max-time';
import Toast from '../preview-examples/toast';
import ToastCustom from '../preview-examples/toast-custom';
import ToastPosition from '../preview-examples/toast-position';
import ToastUpdate from '../preview-examples/toast-update';
import Toggle from '../preview-examples/toggle';
import ToggleButtonPrimary from '../preview-examples/toggle-button-primary';
import ToggleButtonTertiary from '../preview-examples/toggle-button-tertiary';
import ToggleButtonSubtleTertiary from '../preview-examples/toggle-button-subtle-tertiary';
import ToggleButtonSecondary from '../preview-examples/toggle-button-secondary';
import ToggleButtonSubtleSecondary from '../preview-examples/toggle-button-subtle-secondary';
import ToggleButtonSubtlePrimary from '../preview-examples/toggle-button-subtle-primary';
import ToggleChecked from '../preview-examples/toggle-checked';
import ToggleCustomLabel from '../preview-examples/toggle-custom-label';
import ToggleDisabled from '../preview-examples/toggle-disabled';
import ToggleIndeterminate from '../preview-examples/toggle-indeterminate';
import ToggleNgModel from '../preview-examples/toggle-ng-model';
import Tooltip from '../preview-examples/tooltip';
import TooltipWithIcon from '../preview-examples/tooltip-with-icon';
import Tree from '../preview-examples/tree';
import TreeCustom from '../preview-examples/tree-custom';
import Upload from '../preview-examples/upload';
import Validation from '../preview-examples/validation';
import ValidationSelect from '../preview-examples/validation-select';
import VerticalTabs from '../preview-examples/vertical-tabs';
import VerticalTabsWithAvatar from '../preview-examples/vertical-tabs-with-avatar';
import Workflow from '../preview-examples/workflow';
import WorkflowVertical from '../preview-examples/workflow-vertical';

@NgModule({
  declarations: [
    FormLayoutGrid,
    FormLayoutAuto,
    FormValidation,
    InputFormValidation,
    AppComponent,
    AboutAndLegal,
    AboutAndLegalLegacy,
    ActionCard,
    AddIcons,
    AgGrid,
    AgGridStriped,
    ApplicationExample,
    ApplicationAdvancedExample,
    ApplicationBreakpointExample,
    ApplicationAppSwitchExample,
    ApplicationHeaderExample,
    AvatarImage,
    AvatarInitials,
    Avatar,
    Badge,
    BadgeCounter,
    BadgeDot,
    BadgeLabel,
    BadgeStatusIcon,
    BlindHeaderActions,
    BlindVariants,
    Blind,
    BreadcrumbNextItems,
    BreadcrumbTruncate,
    Breadcrumb,
    ButtonTertiary,
    ButtonSubtleTertiary,
    ButtonSubtleSecondary,
    ButtonSubtlePrimary,
    ButtonGroup,
    ButtonLoading,
    ButtonSecondary,
    ButtonTextIcon,
    ButtonWithIcon,
    ButtonWithLink,
    Buttons,
    ButtonDangerPrimary,
    ButtonDangerSecondary,
    ButtonDangerTertiary,
    Card,
    CardList,
    CategoryFilterSuggestions,
    CategoryFilter,
    Chat,
    ChatAiMessage,
    ChatInput,
    ChatUserMessage,
    CheckboxIndeterminate,
    Checkbox,
    Chip,
    CustomField,
    CustomFieldValidation,
    DateDropdown,
    DateDropdownPresets,
    DateDropdownDisplayFormat,
    DateDropdownRequireConfirmation,
    DateRange,
    DatetimeRange,
    DateInput,
    DateInputDisabled,
    DateInputLabel,
    DateInputReadonly,
    DateInputDisplayFormat,
    DateInputRequireConfirmation,
    DateInputValidation,
    DateInputWithSlots,
    DatePickerRequireConfirmation,
    ContentExample,
    ContentHeader,
    ContentHeaderNoBack,
    ContentHeaderTextOverflow,
    ContentHeaderWithSlot,
    DatepickerRange,
    Datepicker,
    DatepickerLocale,
    Datetimepicker,
    DatetimepickerLocale,
    DatetimeInput,
    DatetimeInputDisabled,
    DatetimeInputLabel,
    DatetimeInputMinMaxDate,
    DatetimeInputReadonly,
    DatetimeInputDisplayFormat,
    DatetimeInputRequireConfirmation,
    DatetimeInputValidation,
    DatetimeInputWithSlots,
    DatetimePickerRequireConfirmation,
    Divider,
    DropdownButtonIcon,
    DropdownButton,
    DropdownIcon,
    DropdownQuickActions,
    DropdownRovingTabindex,
    DropdownSubmenu,
    Dropdown,
    Echarts,
    EchartsSpecial3d,
    EchartsBarSimple,
    EchartsBarHorizontalStacked,
    EchartsCircle,
    EchartsEmptyState,
    EchartsGauge,
    EchartsLineAdvanced,
    EchartsLineMultipleYAxis,
    EchartsLineSimple,
    EchartsPie,
    EchartsSpecialToolbox,
    EchartsProgressArc,
    EchartsProgressCircle,
    EchartsSpecialZoom,
    EmptyStateCompactBreak,
    EmptyStateCompact,
    EmptyState,
    InfoPage,
    InfoPageIllustration,
    InlineNotification,
    InlineNotificationVariants,
    InlineNotificationSizes,
    InlineNotificationActions,
    InlineNotificationDismissible,
    InlineNotificationCustomMessage,
    EventListCompact,
    EventListCustomItemHeight,
    EventListFilled,
    EventListSelected,
    EventList,
    ExpandingSearch,
    FlipTile,
    GenericListActionOnHover,
    GenericListAdditionalOptions,
    GenericListBasic,
    GenericListCustomContent,
    GenericListDraggable,
    GenericListNotificationIcon,
    GenericListUsers,
    GenericListVariants,
    FormCheckbox,
    FormCheckboxDisabled,
    FormCheckboxValidation,
    FormCheckboxGroup,
    FormCheckboxGroupIndeterminate,
    GridPadding,
    GridSize,
    Grid,
    GroupContextMenu,
    GroupCustomEntry,
    GroupHeaderSuppressed,
    Group,
    HtmlTable,
    HtmlTableStriped,
    IconToggleButtonTertiary,
    IconToggleButtonSubtleTertiary,
    IconToggleButtonSubtleSecondary,
    IconToggleButtonSubtlePrimary,
    IconToggleButtonSecondary,
    InputLegacyDisabled,
    InputLegacyReadonly,
    InputLegacy,
    KeyValueListStriped,
    KeyValueListWithCustomValue,
    KeyValueListWithIcon,
    KeyValueListWithoutDivider,
    KeyValueList,
    KeyValueWithCustomValue,
    KeyValueWithIcon,
    KeyValueWithLabelLeft,
    KeyValue,
    Kpi,
    LinkButtonDisabled,
    LinkButton,
    LinkButtonInternal,
    LinkButtonExternal,
    LinkButtonFile,
    LinkButtonAction,
    Loading,
    MenuCategory,
    MenuWithBottomTabs,
    Message,
    MessageBar,
    MessageBarRemoval,
    ModalByInstanceContent,
    ModalByInstance,
    ModalByTemplate,
    ModalClose,
    ModalFormIxButtonSubmit,
    ModalNonBlockingContent,
    ModalNonBlocking,
    ModalSizes,
    PaginationAdvanced,
    Pagination,
    Pane,
    PaneLayout,
    Pill,
    PillVariants,
    Popover,
    PopoverNews,
    Radiobutton,
    Radio,
    RadioDisabled,
    RadioGroup,
    RadioValidation,
    RangeField,
    PushCard,
    SelectEditable,
    SelectMultiple,
    SelectNgModel,
    SelectValidation,
    Select,
    Settings,
    SettingsLegacy,
    SliderError,
    SliderMarker,
    SliderTrace,
    SliderValidation,
    Slider,
    SpinnerLarge,
    Spinner,
    SplitButtonIcons,
    SplitButton,
    TabsRounded,
    Tabs,
    TabsOverflow,
    TextareaLegacyDisabled,
    Textarea,
    TextareaDisabled,
    TextareaReadonly,
    TextareaRowsCols,
    TextareaValidation,
    Input,
    InputDisabled,
    InputLabel,
    InputReadonly,
    InputTypes,
    InputValidation,
    InputWithSlots,
    InputPattern,
    TextareaLegacyReadonly,
    TextareaLegacy,
    ThemeSwitcher,
    Tile,
    TimeInput,
    TimeRange,
    Timepicker,
    TimepickerMinMaxTime,
    ToastCustom,
    ToastPosition,
    ToastUpdate,
    Toast,
    ToggleButtonTertiary,
    ToggleButtonSubtleTertiary,
    ToggleButtonPrimary,
    ToggleButtonSubtleSecondary,
    ToggleButtonSubtlePrimary,
    ToggleButtonSecondary,
    ToggleChecked,
    ToggleCustomLabel,
    ToggleDisabled,
    ToggleIndeterminate,
    ToggleNgModel,
    Toggle,
    Tooltip,
    TooltipWithIcon,
    TreeCustom,
    Tree,
    Upload,
    Validation,
    VerticalTabsWithAvatar,
    VerticalTabs,
    WorkflowVertical,
    NumberInput,
    NumberInputDisabled,
    NumberInputLabel,
    NumberInputReadonly,
    NumberInputStepperButton,
    NumberInputValidation,
    NumberInputWithSlots,
    ValidationSelect,
    LayoutAuto,
    LayoutAutoCustom,
    Workflow,
    ProgressIndicator,
    ProgressIndicatorLinearSizes,
    ProgressIndicatorLinearStatus,
    ProgressIndicatorCircularSizes,
    ProgressIndicatorCircularStatus,
    ProgressIndicatorCircular,
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    IxModule.forRoot(),
    AgGridModule,
    FormsModule,
    ReactiveFormsModule,
    NgxEchartsModule.forRoot({
      echarts,
    }),
  ],
  providers: [provideZonelessChangeDetection()],
  bootstrap: [AppComponent],
})
export class AppModule {}
