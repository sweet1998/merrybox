import type { StickerPreset } from '../types/studio';

export const STICKER_PRESETS: StickerPreset[] = [
  {
    id: 'santa-hat',
    name: '绒面圣诞帽',
    dataUrl: '/stickers/santa-hat.png',
  },
  {
    id: 'velvet-bow',
    name: '丝绒蝴蝶结',
    dataUrl: '/stickers/velvet-bow.png',
  },
  {
    id: 'holly-berry',
    name: '冬青红果',
    dataUrl: '/stickers/holly-berry.png',
  },
  {
    id: 'gold-snowflake',
    name: '金箔雪花',
    dataUrl: '/stickers/gold-snowflake.png',
  },
  {
    id: 'gingerbread',
    name: '糖霜姜饼人',
    dataUrl: '/stickers/gingerbread.png',
  },
  {
    id: 'jingle-bells',
    name: '古铜双铃铛',
    dataUrl: '/stickers/jingle-bells.png',
  },
];

export function getStickerById(id: string): StickerPreset | undefined {
  return STICKER_PRESETS.find((s) => s.id === id);
}
