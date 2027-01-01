import {
  mdiArrowDown,
  mdiArrowTopRight,
  mdiArrowUp,
  mdiBlur,
  mdiCameraOutline,
  mdiCheck,
  mdiCircleOutline,
  mdiClose,
  mdiCodeTags,
  mdiContentCopy,
  mdiContentCut,
  mdiContentPaste,
  mdiContentSaveOutline,
  mdiCrop,
  mdiDeleteOutline,
  mdiDeleteSweepOutline,
  mdiDotsHorizontal,
  mdiDotsVertical,
  mdiDownload,
  mdiDraw,
  mdiEmoticonHappyOutline,
  mdiEraser,
  mdiFilePdfBox,
  mdiFitToScreenOutline,
  mdiFolderOpenOutline,
  mdiFormatColorHighlight,
  mdiFormatTitle,
  mdiFormatVerticalAlignBottom,
  mdiFormatVerticalAlignTop,
  mdiFountainPenTip,
  mdiGrid,
  mdiHandBackRightOutline,
  mdiHelpCircleOutline,
  mdiImagePlusOutline,
  mdiLasso,
  mdiLayersOutline,
  mdiLeadPencil,
  mdiLightbulbOnOutline,
  mdiNavigationVariantOutline,
  mdiMinus,
  mdiMinusThick,
  mdiMonitorScreenshot,
  mdiNotePlusOutline,
  mdiNumeric1BoxOutline,
  mdiPaletteOutline,
  mdiPlus,
  mdiRectangleOutline,
  mdiRedo,
  mdiRestart,
  mdiRotateLeft,
  mdiRotateRight,
  mdiRoundedCorner,
  mdiShareVariantOutline,
  mdiStickerOutline,
  mdiTranslate,
  mdiTune,
  mdiUndo,
  mdiUpload,
  mdiWaterOpacity
} from '@mdi/js';

/**
 * Official Material Design Icons (@mdi/js) bundled locally for offline-first WebApp & PWA support.
 */
export type IconName =
  | 'upload'
  | 'note_add'
  | 'crop'
  | 'cut'
  | 'near_me'
  | 'lasso_select'
  | 'layers'
  | 'north_east'
  | 'rectangle'
  | 'title'
  | 'looks_one'
  | 'mood'
  | 'add_photo_alternate'
  | 'draw'
  | 'fountain_pen'
  | 'pencil'
  | 'sticker'
  | 'water_drop'
  | 'ink_eraser'
  | 'undo'
  | 'redo'
  | 'delete'
  | 'share'
  | 'help'
  | 'more_horiz'
  | 'more_vert'
  | 'add'
  | 'remove'
  | 'grid_on'
  | 'blur_on'
  | 'circle'
  | 'rotate_left'
  | 'rotate_right'
  | 'restart_alt'
  | 'check'
  | 'content_copy'
  | 'content_paste'
  | 'download'
  | 'code'
  | 'delete_sweep'
  | 'border_color'
  | 'rounded_corner'
  | 'horizontal_rule'
  | 'highlight'
  | 'save'
  | 'folder_open'
  | 'fit_screen'
  | 'translate'
  | 'picture_as_pdf'
  | 'vertical_align_top'
  | 'vertical_align_bottom'
  | 'arrow_upward'
  | 'arrow_downward'
  | 'monitor_screenshot'
  | 'photo_camera'
  | 'palette'
  | 'tune'
  | 'close'
  | 'pan_tool';

const ICON_PATHS: Record<IconName, string> = {
  upload: mdiUpload,
  note_add: mdiNotePlusOutline,
  crop: mdiCrop,
  cut: mdiContentCut,
  near_me: mdiNavigationVariantOutline,
  lasso_select: mdiLasso,
  layers: mdiLayersOutline,
  north_east: mdiArrowTopRight,
  rectangle: mdiRectangleOutline,
  title: mdiFormatTitle,
  looks_one: mdiNumeric1BoxOutline,
  mood: mdiEmoticonHappyOutline,
  add_photo_alternate: mdiImagePlusOutline,
  draw: mdiDraw,
  fountain_pen: mdiFountainPenTip,
  pencil: mdiLeadPencil,
  sticker: mdiStickerOutline,
  water_drop: mdiWaterOpacity,
  ink_eraser: mdiEraser,
  undo: mdiUndo,
  redo: mdiRedo,
  delete: mdiDeleteOutline,
  share: mdiShareVariantOutline,
  help: mdiHelpCircleOutline,
  more_horiz: mdiDotsHorizontal,
  more_vert: mdiDotsVertical,
  add: mdiPlus,
  remove: mdiMinus,
  grid_on: mdiGrid,
  blur_on: mdiBlur,
  circle: mdiCircleOutline,
  rotate_left: mdiRotateLeft,
  rotate_right: mdiRotateRight,
  restart_alt: mdiRestart,
  check: mdiCheck,
  content_copy: mdiContentCopy,
  content_paste: mdiContentPaste,
  download: mdiDownload,
  code: mdiCodeTags,
  delete_sweep: mdiDeleteSweepOutline,
  border_color: mdiFormatColorHighlight,
  rounded_corner: mdiRoundedCorner,
  horizontal_rule: mdiMinusThick,
  highlight: mdiLightbulbOnOutline,
  save: mdiContentSaveOutline,
  folder_open: mdiFolderOpenOutline,
  fit_screen: mdiFitToScreenOutline,
  translate: mdiTranslate,
  picture_as_pdf: mdiFilePdfBox,
  vertical_align_top: mdiFormatVerticalAlignTop,
  vertical_align_bottom: mdiFormatVerticalAlignBottom,
  arrow_upward: mdiArrowUp,
  arrow_downward: mdiArrowDown,
  monitor_screenshot: mdiMonitorScreenshot,
  photo_camera: mdiCameraOutline,
  palette: mdiPaletteOutline,
  tune: mdiTune,
  close: mdiClose,
  pan_tool: mdiHandBackRightOutline
};

const ICON_TRANSFORMS: Partial<Record<IconName, string>> = {
  near_me: 'translate(24 0) scale(-1 1)'
};

export function renderIcon(name: IconName, size = 20): string {
  const path = ICON_PATHS[name];
  const transform = ICON_TRANSFORMS[name];
  const transformAttr = transform ? ` transform="${transform}"` : '';
  return `<span class="md-icon" style="width:${size}px;height:${size}px;" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="${path}"${transformAttr}/></svg></span>`;
}

export function getAvailableIcons(): IconName[] {
  return Object.keys(ICON_PATHS) as IconName[];
}
