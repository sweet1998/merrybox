import type { FilterPreset } from '../types/studio';

export const FILTER_PRESETS: FilterPreset[] = [
  {
    id: 'original',
    name: '原片',
    cssFilter: 'none',
    overlayColor: 'rgba(0,0,0,0)',
    overlayBlend: 'source-over',
    swatchGradient: 'linear-gradient(135deg, #2D4F41 0%, #D4AF6A 100%)',
  },
  {
    id: 'hearth',
    name: '暖冬壁炉',
    cssFilter: 'contrast(1.06) saturate(1.18) sepia(0.18) brightness(1.02)',
    overlayColor: 'rgba(218, 128, 52, 0.14)',
    overlayBlend: 'soft-light',
    swatchGradient: 'linear-gradient(135deg, #8C2D19 0%, #E7A95B 100%)',
  },
  {
    id: 'snowblue',
    name: '雪夜蓝调',
    cssFilter: 'contrast(1.08) saturate(0.92) brightness(0.98) hue-rotate(-6deg)',
    overlayColor: 'rgba(46, 102, 168, 0.18)',
    overlayBlend: 'soft-light',
    swatchGradient: 'linear-gradient(135deg, #16324F 0%, #7BA7D7 100%)',
  },
  {
    id: 'vintage',
    name: '复古胶片',
    cssFilter: 'contrast(1.12) saturate(0.86) sepia(0.28) brightness(0.97)',
    overlayColor: 'rgba(130, 96, 56, 0.16)',
    overlayBlend: 'multiply',
    swatchGradient: 'linear-gradient(135deg, #4E3B2B 0%, #C9A875 100%)',
  },
  {
    id: 'firstsnow',
    name: '柔光初雪',
    cssFilter: 'contrast(0.95) saturate(1.05) brightness(1.08)',
    overlayColor: 'rgba(255, 248, 240, 0.18)',
    overlayBlend: 'screen',
    swatchGradient: 'linear-gradient(135deg, #9BB6B0 0%, #FAF5EC 100%)',
  },
];

export function getFilterById(id: string): FilterPreset {
  return FILTER_PRESETS.find((f) => f.id === id) ?? FILTER_PRESETS[0];
}
