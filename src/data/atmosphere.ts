import type { AtmosphereId, EnvelopeStyleId, OccasionId } from '../types/studio';
import { getArtworkById } from './artworks';

export const ATMOSPHERE_BG_COLOR: Record<AtmosphereId, string> = {
  aurora: '#0b1628',
  cafe: '#fbf3e4',
  market: '#0e1e18',
  velvet: '#1c1014',
  newyear: '#3a0b0e',
  birthday: '#fff3ec',
};

export function syncDocumentAtmosphereColor(atmosphere: AtmosphereId): void {
  if (typeof document === 'undefined') return;
  const color = ATMOSPHERE_BG_COLOR[atmosphere];
  document.documentElement.style.backgroundColor = color;
  document.body.style.backgroundColor = color;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', color);
  }
}

export function resolveAtmosphere(
  artworkSource: 'preset' | 'upload',
  presetId: string,
  occasionId?: OccasionId
): AtmosphereId {
  if (artworkSource === 'upload') {
    if (occasionId === 'newyear') return 'newyear';
    if (occasionId === 'birthday') return 'birthday';
    return 'market';
  }
  return getArtworkById(presetId).atmosphere;
}

export function defaultEnvelopeForAtmosphere(atmosphere: AtmosphereId): EnvelopeStyleId {
  if (atmosphere === 'aurora') return 'ice-aurora';
  if (atmosphere === 'cafe' || atmosphere === 'birthday') return 'ivory-crimson';
  if (atmosphere === 'velvet' || atmosphere === 'newyear') return 'burgundy-velvet';
  return 'pine-gold';
}

export interface AtmosphereUiTheme {
  id: AtmosphereId;
  name: string;
  isLight: boolean;
  stageClass: string;
  shellClass: string;
  dockClass: string;
  drawerClass: string;
  headingClass: string;
  subTextClass: string;
  mutedTextClass: string;
  glassPillInactive: string;
  glassPillActive: string;
  iconBtnClass: string;
  ctaButtonClass: string;
  secondaryButtonClass: string;
  accentBadgeClass: string;
  surfaceCardClass: string;
  inputClass: string;
  chipInactiveClass: string;
  chipActiveClass: string;
  accentBorderClass: string;
  sealAccentTextClass: string;
  rangeAccentClass: string;
}

export const ATMOSPHERE_UI: Record<AtmosphereId, AtmosphereUiTheme> = {
  aurora: {
    id: 'aurora',
    name: '极光冰雪水晶球',
    isLight: false,
    stageClass: 'stage-aurora text-[#F2F8FF]',
    shellClass:
      'bg-[#0B1728]/78 shadow-[0_28px_84px_rgba(2,10,24,0.68)] sm:border sm:border-[#A8D4FF]/25',
    dockClass: 'border-[#A8D4FF]/20 bg-[#0A1424]/88',
    drawerClass: 'border-[#A8D4FF]/30 bg-[#0E1C30] text-[#F2F8FF]',
    headingClass: 'text-[#EBF6FF]',
    subTextClass: 'text-[#C8DFF5]/80',
    mutedTextClass: 'text-[#9BBBE0]/65',
    glassPillInactive:
      'border border-[#A8D4FF]/20 bg-[#162842]/70 text-[#D4E8FF]/85 hover:bg-[#1E3556]/85',
    glassPillActive:
      'bg-gradient-to-r from-[#E6F4FF] to-[#CBE6FF] text-[#0B1B30] shadow-[0_6px_18px_rgba(166,216,255,0.28)]',
    iconBtnClass:
      'border-[#A8D4FF]/22 bg-[#162842]/65 text-[#DCEEFF] hover:bg-[#20385A]/80',
    ctaButtonClass:
      'bg-gradient-to-r from-[#3B7DD8] via-[#2B66BA] to-[#1E4F94] text-white ring-1 ring-[#B8E1FF]/55 shadow-[0_12px_28px_rgba(32,96,192,0.42)]',
    secondaryButtonClass:
      'border-[#A8D4FF]/35 bg-[#162A46]/80 text-[#E6F4FF] hover:bg-[#1F395E]',
    accentBadgeClass:
      'border-[#A8D4FF]/30 bg-[#3B7DD8]/25 text-[#D8EEFF]',
    surfaceCardClass: 'border-[#A8D4FF]/20 bg-[#13243C]/70 text-[#F2F8FF]',
    inputClass:
      'border-[#A8D4FF]/22 bg-[#091322]/70 text-[#F2F8FF] placeholder:text-[#9BBBE0]/45 focus:border-[#9CD4FF]',
    chipInactiveClass: 'bg-[#172B47]/80 text-[#CFE4FA]/80 hover:bg-[#1E375A]',
    chipActiveClass: 'bg-[#3B7DD8] text-white shadow-sm',
    accentBorderClass: 'border-[#7EC6FF]',
    sealAccentTextClass: 'text-[#BCE6FF]',
    rangeAccentClass: 'accent-[#5CA3FF]',
  },
  cafe: {
    id: 'cafe',
    name: '奶油焦糖咖啡馆',
    isLight: true,
    stageClass: 'stage-cafe text-[#2E2118]',
    shellClass:
      'bg-[#FFF9F0]/84 shadow-[0_28px_80px_rgba(92,62,28,0.16)] sm:border sm:border-[#D9B990]/45',
    dockClass: 'border-[#D9B990]/35 bg-[#FFF8EE]/92',
    drawerClass: 'border-[#D9B990]/45 bg-[#FBF3E6] text-[#2E2118]',
    headingClass: 'text-[#3B2618]',
    subTextClass: 'text-[#6E533E]',
    mutedTextClass: 'text-[#8B6F56]',
    glassPillInactive:
      'border border-[#D9B990]/45 bg-white/80 text-[#6B503B] hover:bg-white',
    glassPillActive:
      'bg-[#C83D38] text-[#FFFDF9] shadow-[0_6px_16px_rgba(200,61,56,0.28)]',
    iconBtnClass:
      'border-[#D9B990]/40 bg-white/85 text-[#5D432F] hover:bg-white',
    ctaButtonClass:
      'bg-gradient-to-r from-[#D1433E] to-[#B5312D] text-[#FFFDF9] ring-1 ring-[#F0C896]/60 shadow-[0_12px_26px_rgba(181,49,45,0.3)]',
    secondaryButtonClass:
      'border-[#D9B990]/55 bg-white/90 text-[#8F2D29] hover:bg-[#FFF5E8]',
    accentBadgeClass:
      'border-[#D9B990]/50 bg-[#D1433E]/10 text-[#A8322E]',
    surfaceCardClass: 'border-[#DFC6A6]/60 bg-white/80 text-[#2E2118]',
    inputClass:
      'border-[#DFC6A6] bg-[#FFFDF9] text-[#2E2118] placeholder:text-[#9E846C] focus:border-[#C83D38]',
    chipInactiveClass: 'bg-[#F2E5D2] text-[#6B503B] hover:bg-[#EAD8BF]',
    chipActiveClass: 'bg-[#C83D38] text-[#FFFDF9] shadow-sm',
    accentBorderClass: 'border-[#C83D38]',
    sealAccentTextClass: 'text-[#A8322E]',
    rangeAccentClass: 'accent-[#C83D38]',
  },
  market: {
    id: 'market',
    name: '复古胶片圣诞集市',
    isLight: false,
    stageClass: 'stage-market text-[#FBF4E6]',
    shellClass:
      'bg-[#0E1E18]/80 shadow-[0_28px_84px_rgba(4,12,9,0.72)] sm:border sm:border-[#E2C282]/28',
    dockClass: 'border-[#E2C282]/22 bg-[#0C1A15]/90',
    drawerClass: 'border-[#E2C282]/32 bg-[#12241D] text-[#FBF4E6]',
    headingClass: 'text-[#F8E7C2]',
    subTextClass: 'text-[#E5D7BD]/80',
    mutedTextClass: 'text-[#C8BA9F]/65',
    glassPillInactive:
      'border border-[#E2C282]/22 bg-[#152B22]/75 text-[#E8DAC0]/85 hover:bg-[#1C382D]',
    glassPillActive:
      'bg-[#F5EBD6] text-[#0F261E] shadow-[0_6px_18px_rgba(245,235,214,0.22)]',
    iconBtnClass:
      'border-[#E2C282]/25 bg-[#152B22]/75 text-[#F2DFB6] hover:bg-[#1E3B2F]',
    ctaButtonClass:
      'bg-gradient-to-r from-[#C43C32] to-[#9E2B24] text-[#FFF8EC] ring-1 ring-[#E8C98A]/55 shadow-[0_12px_28px_rgba(158,43,36,0.4)]',
    secondaryButtonClass:
      'border-[#E2C282]/40 bg-[#173026]/85 text-[#F6E4BE] hover:bg-[#204234]',
    accentBadgeClass:
      'border-[#E2C282]/35 bg-[#C43C32]/28 text-[#FCE6BE]',
    surfaceCardClass: 'border-[#E2C282]/22 bg-[#142921]/75 text-[#FBF4E6]',
    inputClass:
      'border-[#E2C282]/25 bg-[#0A1712]/75 text-[#FBF4E6] placeholder:text-[#C8BA9F]/45 focus:border-[#E8C98A]',
    chipInactiveClass: 'bg-[#193329]/85 text-[#E8DAC0]/80 hover:bg-[#224437]',
    chipActiveClass: 'bg-[#E2C282] text-[#0F261E] shadow-sm',
    accentBorderClass: 'border-[#E2C282]',
    sealAccentTextClass: 'text-[#F2D59B]',
    rangeAccentClass: 'accent-[#D8A84E]',
  },
  velvet: {
    id: 'velvet',
    name: '暖炉酒红丝绒夜',
    isLight: false,
    stageClass: 'stage-velvet text-[#FAF2E8]',
    shellClass:
      'bg-[#1A0E12]/80 shadow-[0_28px_84px_rgba(12,4,6,0.72)] sm:border sm:border-[#E8C98A]/26',
    dockClass: 'border-[#E8C98A]/20 bg-[#150B0E]/90',
    drawerClass: 'border-[#E8C98A]/32 bg-[#221217] text-[#FAF2E8]',
    headingClass: 'text-[#F7E5C4]',
    subTextClass: 'text-[#EBD8C3]/80',
    mutedTextClass: 'text-[#CBB59F]/65',
    glassPillInactive:
      'border border-[#E8C98A]/22 bg-[#29151B]/75 text-[#EEDEC8]/85 hover:bg-[#351C23]',
    glassPillActive:
      'bg-gradient-to-r from-[#F3D9A0] to-[#DFB96E] text-[#2B120C] shadow-[0_6px_18px_rgba(232,201,138,0.28)]',
    iconBtnClass:
      'border-[#E8C98A]/25 bg-[#29151B]/75 text-[#F4E1BC] hover:bg-[#381D25]',
    ctaButtonClass:
      'bg-gradient-to-r from-[#C63842] via-[#A6252F] to-[#841821] text-[#FFF6EA] ring-1 ring-[#E8C98A]/55 shadow-[0_12px_28px_rgba(166,37,47,0.45)]',
    secondaryButtonClass:
      'border-[#E8C98A]/38 bg-[#2B171D]/85 text-[#F6E4BE] hover:bg-[#381E26]',
    accentBadgeClass:
      'border-[#E8C98A]/35 bg-[#C63842]/28 text-[#FCE7CA]',
    surfaceCardClass: 'border-[#E8C98A]/22 bg-[#251319]/75 text-[#FAF2E8]',
    inputClass:
      'border-[#E8C98A]/25 bg-[#130A0D]/75 text-[#FAF2E8] placeholder:text-[#CBB59F]/45 focus:border-[#E8C98A]',
    chipInactiveClass: 'bg-[#2E181F]/85 text-[#EEDEC8]/80 hover:bg-[#3A1F28]',
    chipActiveClass: 'bg-[#E2C282] text-[#28110B] shadow-sm',
    accentBorderClass: 'border-[#E8C98A]',
    sealAccentTextClass: 'text-[#F4D99F]',
    rangeAccentClass: 'accent-[#E2B86A]',
  },
  newyear: {
    id: 'newyear',
    name: '2027 丁未羊年红金夜',
    isLight: false,
    stageClass: 'stage-newyear text-[#FFF6E6]',
    shellClass:
      'bg-[#380A0D]/82 shadow-[0_28px_84px_rgba(32,4,6,0.72)] sm:border sm:border-[#F5D284]/32',
    dockClass: 'border-[#F5D284]/25 bg-[#2B070A]/92',
    drawerClass: 'border-[#F5D284]/38 bg-[#3F0D11] text-[#FFF6E6]',
    headingClass: 'text-[#FFE9B8]',
    subTextClass: 'text-[#F7DFBE]/85',
    mutedTextClass: 'text-[#E3BE98]/72',
    glassPillInactive:
      'border border-[#F5D284]/28 bg-[#521216]/75 text-[#FFE8BE]/90 hover:bg-[#66181D]',
    glassPillActive:
      'bg-gradient-to-r from-[#FFE59E] to-[#E6B85C] text-[#3E0A0C] shadow-[0_6px_18px_rgba(246,204,114,0.34)]',
    iconBtnClass:
      'border-[#F5D284]/30 bg-[#521216]/75 text-[#FFE5A8] hover:bg-[#66181D]',
    ctaButtonClass:
      'bg-gradient-to-r from-[#DF3B2E] via-[#C4251C] to-[#9E1612] text-[#FFF9EC] ring-1 ring-[#F9D888]/65 shadow-[0_12px_28px_rgba(196,37,28,0.48)]',
    secondaryButtonClass:
      'border-[#F5D284]/45 bg-[#531317]/85 text-[#FFE8BC] hover:bg-[#6A1B20]',
    accentBadgeClass:
      'border-[#F5D284]/42 bg-[#E3A842]/24 text-[#FFE8B4]',
    surfaceCardClass: 'border-[#F5D284]/26 bg-[#491014]/76 text-[#FFF6E6]',
    inputClass:
      'border-[#F5D284]/30 bg-[#2A0709]/75 text-[#FFF6E6] placeholder:text-[#E3BE98]/50 focus:border-[#F9D888]',
    chipInactiveClass: 'bg-[#561519]/85 text-[#F7DFBE]/85 hover:bg-[#6A1B20]',
    chipActiveClass: 'bg-[#F0C76B] text-[#3B090B] shadow-sm',
    accentBorderClass: 'border-[#F5D284]',
    sealAccentTextClass: 'text-[#FFE096]',
    rangeAccentClass: 'accent-[#F0C76B]',
  },
  birthday: {
    id: 'birthday',
    name: '奶油蜜桃生日烛光',
    isLight: true,
    stageClass: 'stage-birthday text-[#3D1F2A]',
    shellClass:
      'bg-[#FFF8F4]/86 shadow-[0_28px_80px_rgba(156,74,98,0.16)] sm:border sm:border-[#EAB6C2]/50',
    dockClass: 'border-[#EAB6C2]/40 bg-[#FFF7F3]/92',
    drawerClass: 'border-[#EAB6C2]/55 bg-[#FFF5EF] text-[#3D1F2A]',
    headingClass: 'text-[#4C1E2E]',
    subTextClass: 'text-[#7C495B]',
    mutedTextClass: 'text-[#9B6B7C]',
    glassPillInactive:
      'border border-[#EAB6C2]/50 bg-white/85 text-[#753E51] hover:bg-white',
    glassPillActive:
      'bg-gradient-to-r from-[#E45B7B] to-[#CC4263] text-[#FFFDFD] shadow-[0_6px_16px_rgba(204,66,99,0.28)]',
    iconBtnClass:
      'border-[#EAB6C2]/48 bg-white/88 text-[#753E51] hover:bg-white',
    ctaButtonClass:
      'bg-gradient-to-r from-[#E8607E] via-[#D64869] to-[#BF3658] text-[#FFFDFD] ring-1 ring-[#FAD0A8]/65 shadow-[0_12px_26px_rgba(214,72,105,0.32)]',
    secondaryButtonClass:
      'border-[#EAB6C2]/60 bg-white/92 text-[#A83250] hover:bg-[#FFF0F3]',
    accentBadgeClass:
      'border-[#EAB6C2]/55 bg-[#E45B7B]/12 text-[#B83454]',
    surfaceCardClass: 'border-[#F0C7D0]/65 bg-white/84 text-[#3D1F2A]',
    inputClass:
      'border-[#EAB6C2] bg-[#FFFDFC] text-[#3D1F2A] placeholder:text-[#A87A8A] focus:border-[#D64869]',
    chipInactiveClass: 'bg-[#FBE7EC] text-[#753E51] hover:bg-[#F6D7DF]',
    chipActiveClass: 'bg-[#D64869] text-[#FFFDFD] shadow-sm',
    accentBorderClass: 'border-[#D64869]',
    sealAccentTextClass: 'text-[#C23B5B]',
    rangeAccentClass: 'accent-[#D64869]',
  },
};

export interface Atmosphere3DConfig {
  edgeColor: string;
  backCoverColor: string;
  foilColorDark: [number, number, number];
  foilColorMid: [number, number, number];
  foilColorHi: [number, number, number];
  fairyWireColor: string;
  fairyBulbColors: [string, string];
  fairyLightHex: string;
  envelopeBody: string;
  envelopeFlap: string;
  waxSealColor: string;
  bokehColors: string[];
  ambientColor: string;
  ambientIntensity: number;
  keyLightHex: string;
  keyLightIntensity: number;
  rimLightHex: string;
  rimLightIntensity: number;
  bounceLightHex: string;
}

export const ATMOSPHERE_3D: Record<AtmosphereId, Atmosphere3DConfig> = {
  aurora: {
    edgeColor: '#D8E6F5',
    backCoverColor: '#1A3552',
    foilColorDark: [0.58, 0.71, 0.86],
    foilColorMid: [0.84, 0.91, 0.98],
    foilColorHi: [0.98, 0.99, 1.0],
    fairyWireColor: '#D6E7FA',
    fairyBulbColors: ['#FFF5DC', '#BCE8FF'],
    fairyLightHex: '#CFE8FF',
    envelopeBody: '#89ABC7',
    envelopeFlap: '#6E93B3',
    waxSealColor: '#F2F7FC',
    bokehColors: ['#7CE3DC', '#A6C8FF', '#FFF6E0', '#C6D4FF'],
    ambientColor: '#E3F0FF',
    ambientIntensity: 1.38,
    keyLightHex: '#F3F8FF',
    keyLightIntensity: 1.55,
    rimLightHex: '#7CE3DC',
    rimLightIntensity: 0.95,
    bounceLightHex: '#A6C8FF',
  },
  cafe: {
    edgeColor: '#E2C185',
    backCoverColor: '#EFE3CE',
    foilColorDark: [0.68, 0.50, 0.24],
    foilColorMid: [0.90, 0.74, 0.45],
    foilColorHi: [1.0, 0.95, 0.80],
    fairyWireColor: '#D9B573',
    fairyBulbColors: ['#FFE09E', '#FFC870'],
    fairyLightHex: '#FFC46B',
    envelopeBody: '#D8B78E',
    envelopeFlap: '#F6ECDC',
    waxSealColor: '#C93B3B',
    bokehColors: ['#FFE2A8', '#F8C97E', '#FFF8EA', '#F5B58A'],
    ambientColor: '#FFF3DF',
    ambientIntensity: 1.52,
    keyLightHex: '#FFF6E3',
    keyLightIntensity: 1.48,
    rimLightHex: '#FFD59E',
    rimLightIntensity: 0.75,
    bounceLightHex: '#F5C982',
  },
  market: {
    edgeColor: '#DFBC78',
    backCoverColor: '#17382B',
    foilColorDark: [0.60, 0.45, 0.19],
    foilColorMid: [0.87, 0.71, 0.41],
    foilColorHi: [1.0, 0.93, 0.74],
    fairyWireColor: '#D4B06A',
    fairyBulbColors: ['#FFD685', '#FF8E6E'],
    fairyLightHex: '#FFB85C',
    envelopeBody: '#C8A679',
    envelopeFlap: '#1E4737',
    waxSealColor: '#CFA14F',
    bokehColors: ['#FFB95C', '#F6DA92', '#E86C58', '#FFF2D6'],
    ambientColor: '#FFEED4',
    ambientIntensity: 1.35,
    keyLightHex: '#FFF2DC',
    keyLightIntensity: 1.58,
    rimLightHex: '#FFB95C',
    rimLightIntensity: 0.85,
    bounceLightHex: '#E89B4E',
  },
  velvet: {
    edgeColor: '#E4C482',
    backCoverColor: '#76141B',
    foilColorDark: [0.62, 0.45, 0.19],
    foilColorMid: [0.89, 0.72, 0.42],
    foilColorHi: [1.0, 0.94, 0.76],
    fairyWireColor: '#DDB872',
    fairyBulbColors: ['#FFDC8E', '#FFA66E'],
    fairyLightHex: '#FFBE64',
    envelopeBody: '#7C1B24',
    envelopeFlap: '#F4EAE0',
    waxSealColor: '#C8323B',
    bokehColors: ['#FFB95C', '#F7DA96', '#E86862', '#FFF2D6'],
    ambientColor: '#FFECD6',
    ambientIntensity: 1.36,
    keyLightHex: '#FFF1DE',
    keyLightIntensity: 1.56,
    rimLightHex: '#F29A6E',
    rimLightIntensity: 0.88,
    bounceLightHex: '#E89B54',
  },
  newyear: {
    edgeColor: '#F5D284',
    backCoverColor: '#8B1419',
    foilColorDark: [0.72, 0.50, 0.16],
    foilColorMid: [0.95, 0.78, 0.42],
    foilColorHi: [1.0, 0.96, 0.78],
    fairyWireColor: '#F0C76B',
    fairyBulbColors: ['#FFE28E', '#FF8E66'],
    fairyLightHex: '#FFCA64',
    envelopeBody: '#9E1A1F',
    envelopeFlap: '#F6E5C4',
    waxSealColor: '#D49A3A',
    bokehColors: ['#FFD670', '#FF985C', '#FF5C58', '#FFF2D6'],
    ambientColor: '#FFE8C8',
    ambientIntensity: 1.42,
    keyLightHex: '#FFF0D4',
    keyLightIntensity: 1.6,
    rimLightHex: '#FFBA5C',
    rimLightIntensity: 0.92,
    bounceLightHex: '#F0A84E',
  },
  birthday: {
    edgeColor: '#F0C0A4',
    backCoverColor: '#F9E4E8',
    foilColorDark: [0.76, 0.52, 0.44],
    foilColorMid: [0.94, 0.76, 0.68],
    foilColorHi: [1.0, 0.96, 0.92],
    fairyWireColor: '#E8B8A2',
    fairyBulbColors: ['#FFE0AE', '#FFBFD2'],
    fairyLightHex: '#FFD0A4',
    envelopeBody: '#F2CAD4',
    envelopeFlap: '#FFF6F2',
    waxSealColor: '#D64869',
    bokehColors: ['#FFD4DE', '#FFE4AE', '#FFF8F4', '#F4B8D0'],
    ambientColor: '#FFF3EC',
    ambientIntensity: 1.54,
    keyLightHex: '#FFF7F0',
    keyLightIntensity: 1.48,
    rimLightHex: '#FFCAD8',
    rimLightIntensity: 0.8,
    bounceLightHex: '#FAD2A8',
  },
};
