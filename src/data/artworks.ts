import type { ArtworkPreset, OccasionId } from '../types/studio';

export const ARTWORK_PRESETS: ArtworkPreset[] = [
  // 0..5 Christmas (keep indices stable for compact share links)
  {
    id: 'snowy-village-globe',
    occasionId: 'christmas',
    title: '雪夜童话小镇',
    subtitle: '多层纸雕与月夜驯鹿',
    styleTag: '极光雪村',
    accentColor: '#7CE3DC',
    atmosphere: 'aurora',
    dataUrl: '/artworks/snowy-village-globe.webp',
  },
  {
    id: 'cozy-ginger-cat',
    occasionId: 'christmas',
    title: '暖炉红围巾橘猫',
    subtitle: '毛绒羊毛毡治愈系圣诞',
    styleTag: '奶油橘猫',
    accentColor: '#E89149',
    atmosphere: 'cafe',
    dataUrl: '/artworks/cozy-ginger-cat.webp',
  },
  {
    id: 'winter-cocoa-table',
    occasionId: 'christmas',
    title: '冬日热可可姜饼',
    subtitle: '烛光暖意油画静物',
    styleTag: '热可可市集',
    accentColor: '#D8A24E',
    atmosphere: 'market',
    dataUrl: '/artworks/winter-cocoa-table.webp',
  },
  {
    id: 'storefront-window',
    occasionId: 'christmas',
    title: '圣诞橱窗纸雕',
    subtitle: '立体微缩雪夜甜品屋',
    styleTag: '酒红橱窗',
    accentColor: '#D4AF6A',
    atmosphere: 'velvet',
    dataUrl: '/artworks/storefront-window.webp',
  },
  {
    id: 'nordic-starry-arch',
    occasionId: 'christmas',
    title: '北境星夜拱窗',
    subtitle: '冷压棉纸与金色白鹿',
    styleTag: '北境白鹿',
    accentColor: '#A6C8FF',
    atmosphere: 'aurora',
    dataUrl: '/artworks/nordic-starry-arch.webp',
  },
  {
    id: 'pine-gold-tree',
    occasionId: 'christmas',
    title: '冷压棉纸金箔树',
    subtitle: '高定压纹与丝绒蝴蝶结',
    styleTag: '棉纸金树',
    accentColor: '#C89B45',
    atmosphere: 'cafe',
    dataUrl: '/artworks/pine-gold-tree.webp',
  },
  // 6..8 2027 Year of the Sheep (丁未羊年新年)
  {
    id: 'newyear-sheep-lantern',
    occasionId: 'newyear',
    title: '吉羊花灯庭院',
    subtitle: '2027 丁未羊年立体纸雕',
    styleTag: '吉羊花灯',
    accentColor: '#F4C768',
    atmosphere: 'newyear',
    dataUrl: '/artworks/newyear-sheep-lantern.svg',
  },
  {
    id: 'newyear-sheep-blossom',
    occasionId: 'newyear',
    title: '暖茶瓷羊梅韵',
    subtitle: '暖阳茶席与红梅吉羊',
    styleTag: '暖茶瓷羊',
    accentColor: '#E89149',
    atmosphere: 'cafe',
    dataUrl: '/artworks/newyear-sheep-blossom.jpg',
  },
  {
    id: 'newyear-sheep-fireworks',
    occasionId: 'newyear',
    title: '祥云金羊烟花',
    subtitle: '烟火璀璨迎 2027 羊年',
    styleTag: '祥云金羊',
    accentColor: '#FFD578',
    atmosphere: 'newyear',
    dataUrl: '/artworks/newyear-sheep-fireworks.svg',
  },
  // 9..11 Birthday (生日惊喜)
  {
    id: 'birthday-candle-cake',
    occasionId: 'birthday',
    title: '烛光草莓蛋糕',
    subtitle: '法式奶油玫瑰生辰礼赞',
    styleTag: '草莓蛋糕',
    accentColor: '#E46B84',
    atmosphere: 'birthday',
    dataUrl: '/artworks/birthday-candle-cake.svg',
  },
  {
    id: 'birthday-cat-party',
    occasionId: 'birthday',
    title: '奶油皇冠小猫',
    subtitle: '软萌寿星与许愿纸杯蛋糕',
    styleTag: '寿星小猫',
    accentColor: '#E89B5B',
    atmosphere: 'birthday',
    dataUrl: '/artworks/birthday-cat-party.svg',
  },
  {
    id: 'birthday-starlight-balloons',
    occasionId: 'birthday',
    title: '星夜许愿气球',
    subtitle: '暮色法式拱窗与星光气球',
    styleTag: '星夜气球',
    accentColor: '#E5A9C4',
    atmosphere: 'velvet',
    dataUrl: '/artworks/birthday-starlight-balloons.svg',
  },
];

export function getArtworksForOccasion(occasionId: OccasionId): ArtworkPreset[] {
  const filtered = ARTWORK_PRESETS.filter((item) => item.occasionId === occasionId);
  return filtered.length > 0 ? filtered : ARTWORK_PRESETS;
}

export function getArtworkById(id: string): ArtworkPreset {
  return ARTWORK_PRESETS.find((item) => item.id === id) ?? ARTWORK_PRESETS[0];
}
