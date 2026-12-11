import type { ArtworkPreset } from '../types/studio';

export const ARTWORK_PRESETS: ArtworkPreset[] = [
  {
    id: 'snowy-village-globe',
    title: '雪夜童话小镇',
    subtitle: '多层纸雕与月夜驯鹿',
    styleTag: '极光雪村',
    accentColor: '#7CE3DC',
    atmosphere: 'aurora',
    dataUrl: '/artworks/snowy-village-globe.webp',
  },
  {
    id: 'cozy-ginger-cat',
    title: '暖炉红围巾橘猫',
    subtitle: '毛绒羊毛毡治愈系圣诞',
    styleTag: '奶油橘猫',
    accentColor: '#E89149',
    atmosphere: 'cafe',
    dataUrl: '/artworks/cozy-ginger-cat.webp',
  },
  {
    id: 'winter-cocoa-table',
    title: '冬日热可可姜饼',
    subtitle: '烛光暖意油画静物',
    styleTag: '热可可市集',
    accentColor: '#D8A24E',
    atmosphere: 'market',
    dataUrl: '/artworks/winter-cocoa-table.webp',
  },
  {
    id: 'storefront-window',
    title: '圣诞橱窗纸雕',
    subtitle: '立体微缩雪夜甜品屋',
    styleTag: '酒红橱窗',
    accentColor: '#D4AF6A',
    atmosphere: 'velvet',
    dataUrl: '/artworks/storefront-window.webp',
  },
  {
    id: 'nordic-starry-arch',
    title: '北境星夜拱窗',
    subtitle: '冷压棉纸与金色白鹿',
    styleTag: '北境白鹿',
    accentColor: '#A6C8FF',
    atmosphere: 'aurora',
    dataUrl: '/artworks/nordic-starry-arch.webp',
  },
  {
    id: 'pine-gold-tree',
    title: '冷压棉纸金箔树',
    subtitle: '高定压纹与丝绒蝴蝶结',
    styleTag: '棉纸金树',
    accentColor: '#C89B45',
    atmosphere: 'cafe',
    dataUrl: '/artworks/pine-gold-tree.webp',
  },
];

export function getArtworkById(id: string): ArtworkPreset {
  return ARTWORK_PRESETS.find((item) => item.id === id) ?? ARTWORK_PRESETS[0];
}
