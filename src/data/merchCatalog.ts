export type PhysicalMerchItemId = 'postcard' | 'keychain' | 'mug' | 'tote';

export interface PhysicalMerchCatalogItem {
  id: PhysicalMerchItemId;
  shortLabel: string;
  title: string;
  price: string;
  spec: string;
  badge: string;
}

export const PHYSICAL_MERCH_CATALOG: PhysicalMerchCatalogItem[] = [
  {
    id: 'postcard',
    shortLabel: '明信片',
    title: '棉卡明信片礼盒',
    price: '¥19.9',
    spec: '350g 进口棉卡 + 烫金信封',
    badge: '人气入门',
  },
  {
    id: 'keychain',
    shortLabel: '亚克力挂件',
    title: '晶透亚克力挂件',
    price: '¥24.9',
    spec: '双面高清夹层 · 挂钥匙/包包',
    badge: '随身留念',
  },
  {
    id: 'mug',
    shortLabel: '马克杯',
    title: '暖冬陶瓷马克杯',
    price: '¥39.9',
    spec: '350ml 骨瓷手感 · 高温烤花',
    badge: '送礼爆款',
  },
  {
    id: 'tote',
    shortLabel: '帆布袋',
    title: '棉麻手提帆布袋',
    price: '¥49.9',
    spec: '12 安加厚棉麻 · 日常通勤',
    badge: '实用质感',
  },
];

export function getMerchCatalogItem(id: PhysicalMerchItemId): PhysicalMerchCatalogItem {
  return PHYSICAL_MERCH_CATALOG.find((item) => item.id === id) ?? PHYSICAL_MERCH_CATALOG[0];
}
