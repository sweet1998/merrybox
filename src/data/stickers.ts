import type { OccasionId, StickerPreset } from '../types/studio';

function svgSticker(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

const NY_SHEEP_SVG = svgSticker(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <defs>
    <radialGradient id="wool" cx="45%" cy="35%" r="65%">
      <stop offset="0%" stop-color="#FFFDF8"/>
      <stop offset="100%" stop-color="#F2E4CC"/>
    </radialGradient>
  </defs>
  <circle cx="60" cy="64" r="34" fill="url(#wool)" stroke="#D9A84E" stroke-width="3"/>
  <circle cx="38" cy="48" r="15" fill="url(#wool)"/>
  <circle cx="60" cy="36" r="17" fill="url(#wool)"/>
  <circle cx="82" cy="48" r="15" fill="url(#wool)"/>
  <circle cx="36" cy="70" r="14" fill="url(#wool)"/>
  <circle cx="84" cy="70" r="14" fill="url(#wool)"/>
  <path d="M35 50 C22 44 20 58 32 62" fill="#F2C8A8" stroke="#C98D68" stroke-width="2.5"/>
  <path d="M85 50 C98 44 100 58 88 62" fill="#F2C8A8" stroke="#C98D68" stroke-width="2.5"/>
  <ellipse cx="60" cy="66" rx="22" ry="20" fill="#FFE6D0"/>
  <circle cx="51" cy="63" r="3.2" fill="#3B1E14"/>
  <circle cx="69" cy="63" r="3.2" fill="#3B1E14"/>
  <circle cx="44" cy="69" r="4" fill="#F4938E" opacity="0.65"/>
  <circle cx="76" cy="69" r="4" fill="#F4938E" opacity="0.65"/>
  <path d="M55 72 Q60 77 65 72" fill="none" stroke="#8C3325" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M40 84 Q60 94 80 84 L77 95 Q60 103 43 95 Z" fill="#C82622" stroke="#F4CF7B" stroke-width="2"/>
  <circle cx="60" cy="91" r="5" fill="#F6D172" stroke="#9E2018" stroke-width="1.5"/>
</svg>
`);

const NY_FU_SVG = svgSticker(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <g transform="rotate(45 60 60)">
    <rect x="20" y="20" width="80" height="80" rx="10" fill="#B81E1C" stroke="#F6D17A" stroke-width="4.5"/>
    <rect x="27" y="27" width="66" height="66" rx="6" fill="none" stroke="#F6D17A" stroke-width="1.8" opacity="0.8"/>
  </g>
  <text x="60" y="75" text-anchor="middle" font-size="46" font-weight="700" fill="#FCE29C" font-family="Songti SC, Noto Serif SC, serif">福</text>
</svg>
`);

const NY_LANTERN_SVG = svgSticker(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <line x1="60" y1="8" x2="60" y2="24" stroke="#F5CE74" stroke-width="3.5"/>
  <rect x="44" y="22" width="32" height="9" rx="4" fill="#E8B854" stroke="#8C1A16" stroke-width="2"/>
  <ellipse cx="60" cy="57" rx="34" ry="28" fill="#D42822" stroke="#F6D27C" stroke-width="3"/>
  <ellipse cx="60" cy="57" rx="18" ry="27" fill="none" stroke="#F6D27C" stroke-width="2" opacity="0.75"/>
  <line x1="60" y1="29" x2="60" y2="85" stroke="#F6D27C" stroke-width="2" opacity="0.75"/>
  <rect x="46" y="83" width="28" height="8" rx="4" fill="#E8B854" stroke="#8C1A16" stroke-width="2"/>
  <line x1="54" y1="91" x2="51" y2="111" stroke="#E03B2E" stroke-width="3" stroke-linecap="round"/>
  <line x1="60" y1="91" x2="60" y2="113" stroke="#F5CE74" stroke-width="3" stroke-linecap="round"/>
  <line x1="66" y1="91" x2="69" y2="111" stroke="#E03B2E" stroke-width="3" stroke-linecap="round"/>
</svg>
`);

const NY_INGOT_SVG = svgSticker(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <defs>
    <linearGradient id="goldBar" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFF0AE"/>
      <stop offset="50%" stop-color="#E8B548"/>
      <stop offset="100%" stop-color="#BA7E1E"/>
    </linearGradient>
  </defs>
  <ellipse cx="60" cy="52" rx="22" ry="16" fill="#FFE694" stroke="#B87A1A" stroke-width="2.5"/>
  <path d="M16 54 Q60 72 104 54 L94 84 Q60 98 26 84 Z" fill="url(#goldBar)" stroke="#9C6410" stroke-width="3" stroke-linejoin="round"/>
  <path d="M26 59 Q60 74 94 59" fill="none" stroke="#FFF6CC" stroke-width="2.5" opacity="0.8"/>
  <path d="M88 24 L91 31 L98 34 L91 37 L88 44 L85 37 L78 34 L85 31 Z" fill="#FFF2B8"/>
</svg>
`);

const NY_FIREWORK_SVG = svgSticker(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <g stroke-linecap="round">
    <line x1="60" y1="14" x2="60" y2="38" stroke="#FFE28C" stroke-width="4"/>
    <line x1="60" y1="82" x2="60" y2="106" stroke="#FF8A65" stroke-width="4"/>
    <line x1="14" y1="60" x2="38" y2="60" stroke="#FFE28C" stroke-width="4"/>
    <line x1="82" y1="60" x2="106" y2="60" stroke="#FF8A65" stroke-width="4"/>
    <line x1="27" y1="27" x2="44" y2="44" stroke="#FF9B6A" stroke-width="4"/>
    <line x1="76" y1="76" x2="93" y2="93" stroke="#FFE28C" stroke-width="4"/>
    <line x1="93" y1="27" x2="76" y2="44" stroke="#FFE28C" stroke-width="4"/>
    <line x1="44" y1="76" x2="27" y2="93" stroke="#FF9B6A" stroke-width="4"/>
  </g>
  <circle cx="60" cy="60" r="10" fill="#FFF3C2"/>
  <circle cx="60" cy="14" r="4" fill="#FFF3C2"/>
  <circle cx="93" cy="27" r="4" fill="#FFE28C"/>
  <circle cx="27" cy="93" r="4" fill="#FF8A65"/>
</svg>
`);

const BD_CAKE_SVG = svgSticker(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <path d="M60 15 Q68 25 60 33 Q52 25 60 15 Z" fill="#FFD166"/>
  <rect x="56" y="32" width="8" height="20" rx="3" fill="#F27D98"/>
  <rect x="26" y="52" width="68" height="44" rx="10" fill="#FFF4E6" stroke="#E0A588" stroke-width="3"/>
  <path d="M26 65 Q37 76 48 65 Q60 76 72 65 Q83 76 94 65 L94 56 Q94 52 88 52 L32 52 Q26 52 26 56 Z" fill="#F7A1B5"/>
  <circle cx="42" cy="52" r="6" fill="#E03E52"/>
  <circle cx="78" cy="52" r="6" fill="#E03E52"/>
  <rect x="18" y="95" width="84" height="8" rx="4" fill="#E8C27A"/>
</svg>
`);

const BD_CROWN_SVG = svgSticker(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <defs>
    <linearGradient id="cr" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#FFF0B8"/>
      <stop offset="100%" stop-color="#DFAA48"/>
    </linearGradient>
  </defs>
  <path d="M20 84 L16 42 L42 60 L60 30 L78 60 L104 42 L100 84 Z" fill="url(#cr)" stroke="#B07A22" stroke-width="3.2" stroke-linejoin="round"/>
  <rect x="20" y="82" width="80" height="12" rx="6" fill="#F4C76E" stroke="#B07A22" stroke-width="2.5"/>
  <circle cx="60" cy="27" r="6" fill="#F27D98" stroke="#FFF4D4" stroke-width="2"/>
  <circle cx="16" cy="39" r="5" fill="#FFF4D4"/>
  <circle cx="104" cy="39" r="5" fill="#FFF4D4"/>
</svg>
`);

const BD_BALLOONS_SVG = svgSticker(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <path d="M40 72 Q38 92 52 108" fill="none" stroke="#C89B78" stroke-width="2"/>
  <path d="M78 74 Q82 94 64 108" fill="none" stroke="#C89B78" stroke-width="2"/>
  <path d="M60 66 Q60 88 58 108" fill="none" stroke="#C89B78" stroke-width="2"/>
  <ellipse cx="40" cy="48" rx="18" ry="23" fill="#F6A2B8" stroke="#D46684" stroke-width="2"/>
  <ellipse cx="78" cy="50" rx="18" ry="23" fill="#FAD88C" stroke="#CFA044" stroke-width="2"/>
  <ellipse cx="60" cy="40" rx="20" ry="25" fill="#FFF6EC" stroke="#E0B696" stroke-width="2"/>
  <ellipse cx="53" cy="32" rx="4" ry="7" fill="#FFFFFF" opacity="0.8"/>
</svg>
`);

const BD_GIFT_SVG = svgSticker(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <rect x="24" y="48" width="72" height="52" rx="9" fill="#FAD4DF" stroke="#D46888" stroke-width="3"/>
  <rect x="20" y="38" width="80" height="16" rx="6" fill="#F49EB6" stroke="#C85878" stroke-width="3"/>
  <rect x="53" y="38" width="14" height="62" fill="#F5CB70"/>
  <path d="M60 38 C46 18 30 24 38 38 Z" fill="#F5CB70" stroke="#C28E28" stroke-width="2"/>
  <path d="M60 38 C74 18 90 24 82 38 Z" fill="#F5CB70" stroke="#C28E28" stroke-width="2"/>
</svg>
`);

const BD_SPARKLES_SVG = svgSticker(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <path d="M56 18 L63 45 L90 52 L63 59 L56 86 L49 59 L22 52 L49 45 Z" fill="#FFE094" stroke="#D49A34" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M88 70 L91 81 L102 84 L91 87 L88 98 L85 87 L74 84 L85 81 Z" fill="#F493AE"/>
  <path d="M30 78 L32 85 L39 87 L32 89 L30 96 L28 89 L21 87 L28 85 Z" fill="#A6D4FF"/>
</svg>
`);

export const STICKER_PRESETS: StickerPreset[] = [
  // Christmas
  { id: 'santa-hat', occasionId: 'christmas', name: '绒面圣诞帽', dataUrl: '/stickers/santa-hat.png' },
  { id: 'velvet-bow', occasionId: 'christmas', name: '丝绒蝴蝶结', dataUrl: '/stickers/velvet-bow.png' },
  { id: 'holly-berry', occasionId: 'christmas', name: '冬青红果', dataUrl: '/stickers/holly-berry.png' },
  { id: 'gold-snowflake', occasionId: 'christmas', name: '金箔雪花', dataUrl: '/stickers/gold-snowflake.png' },
  { id: 'gingerbread', occasionId: 'christmas', name: '糖霜姜饼人', dataUrl: '/stickers/gingerbread.png' },
  { id: 'jingle-bells', occasionId: 'christmas', name: '古铜双铃铛', dataUrl: '/stickers/jingle-bells.png' },
  // 2027 Year of the Sheep (New Year)
  { id: 'ny-sheep', occasionId: 'newyear', name: '吉羊报喜', dataUrl: NY_SHEEP_SVG },
  { id: 'ny-fu', occasionId: 'newyear', name: '烫金福字', dataUrl: NY_FU_SVG },
  { id: 'ny-lantern', occasionId: 'newyear', name: '红丝灯笼', dataUrl: NY_LANTERN_SVG },
  { id: 'ny-ingot', occasionId: 'newyear', name: '祥云元宝', dataUrl: NY_INGOT_SVG },
  { id: 'ny-firework', occasionId: 'newyear', name: '金色烟花', dataUrl: NY_FIREWORK_SVG },
  // Birthday
  { id: 'bd-cake', occasionId: 'birthday', name: '草莓蛋糕', dataUrl: BD_CAKE_SVG },
  { id: 'bd-crown', occasionId: 'birthday', name: '寿星皇冠', dataUrl: BD_CROWN_SVG },
  { id: 'bd-balloons', occasionId: 'birthday', name: '派对气球', dataUrl: BD_BALLOONS_SVG },
  { id: 'bd-gift', occasionId: 'birthday', name: '丝带礼盒', dataUrl: BD_GIFT_SVG },
  { id: 'bd-sparkles', occasionId: 'birthday', name: '许愿星光', dataUrl: BD_SPARKLES_SVG },
];

export function getStickersForOccasion(occasionId: OccasionId): StickerPreset[] {
  return STICKER_PRESETS.filter((s) => s.occasionId === occasionId);
}

export function getStickerById(id: string): StickerPreset | undefined {
  return STICKER_PRESETS.find((s) => s.id === id);
}
