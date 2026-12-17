import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { BloomEffect, EffectComposer, EffectPass, RenderPass } from 'postprocessing';
import type { AtmosphereId, FilterId, StickerInstance } from '../types/studio';
import { drawComposedArtwork } from '../utils/canvasHelpers';
import { playPageTurnSound, playVoucherWinSound, playWaxChargeTick } from '../utils/musicBox';

interface ThreeSnowGlobeProps {
  artworkUrl: string;
  filterId: FilterId;
  atmosphere: AtmosphereId;
  toName: string;
  stickers: StickerInstance[];
  litStars: [boolean, boolean, boolean];
  onLightStar?: (index: 0 | 1 | 2, clientX?: number, clientY?: number) => void;
  onBlizzard?: () => void;
  onSwipePreset?: (dir: -1 | 1) => void;
  onFirstInteract?: () => void;
  onPedestalTap?: () => void;
  letterPeekLevel?: 0 | 1 | 2 | 3;
  drawerOpen?: boolean;
  drawerHintGlow?: boolean;
  absorbSignal?: number;
  celebrating?: boolean;
  sealing?: boolean;
  className?: string;
}

interface GlobeThemeConfig {
  pedestalColor: string;
  trimColor: string;
  plaqueBg: string;
  plaqueText: string;
  rimTint: [number, number, number];
  innerLightColor: string;
  keyLightColor: string;
  rimLightColor: string;
  bokehColors: string[];
  starLitColor: string;
  starIdleColor: string;
}

const GLOBE_THEMES: Record<AtmosphereId, GlobeThemeConfig> = {
  aurora: {
    pedestalColor: '#10243E',
    trimColor: '#B8D4EE',
    plaqueBg: '#091526',
    plaqueText: '#E6F2FF',
    rimTint: [0.68, 0.88, 1.0],
    innerLightColor: '#BCE0FF',
    keyLightColor: '#E8F3FF',
    rimLightColor: '#6EB6FF',
    bokehColors: ['#6EB6FF', '#9FE3E0', '#E4F3FF'],
    starLitColor: '#FFE8A3',
    starIdleColor: '#C8E4FF',
  },
  cafe: {
    pedestalColor: '#4A2B18',
    trimColor: '#D9AE62',
    plaqueBg: '#2B160A',
    plaqueText: '#F8E3B8',
    rimTint: [1.0, 0.91, 0.74],
    innerLightColor: '#FFD699',
    keyLightColor: '#FFF3DF',
    rimLightColor: '#F2B86D',
    bokehColors: ['#FFD494', '#F5A66E', '#FFF3D8'],
    starLitColor: '#FFE08A',
    starIdleColor: '#F3D299',
  },
  market: {
    pedestalColor: '#163428',
    trimColor: '#D4AC5E',
    plaqueBg: '#0C1E17',
    plaqueText: '#F5E2B2',
    rimTint: [1.0, 0.89, 0.70],
    innerLightColor: '#FFD38C',
    keyLightColor: '#FFF2DC',
    rimLightColor: '#E5B25D',
    bokehColors: ['#E8BA66', '#69C29B', '#FFE8BD'],
    starLitColor: '#FFE18E',
    starIdleColor: '#EBD198',
  },
  velvet: {
    pedestalColor: '#4E1118',
    trimColor: '#E0B96B',
    plaqueBg: '#2E070C',
    plaqueText: '#FBE8BD',
    rimTint: [1.0, 0.88, 0.72],
    innerLightColor: '#FFCE90',
    keyLightColor: '#FFF1DE',
    rimLightColor: '#FFAA66',
    bokehColors: ['#FFBA7A', '#E86C6C', '#FFE6B8'],
    starLitColor: '#FFE394',
    starIdleColor: '#F4D59B',
  },
  newyear: {
    pedestalColor: '#5A0E12',
    trimColor: '#F4C972',
    plaqueBg: '#340609',
    plaqueText: '#FFF0C2',
    rimTint: [1.0, 0.88, 0.64],
    innerLightColor: '#FFD684',
    keyLightColor: '#FFF4DC',
    rimLightColor: '#FFAC5A',
    bokehColors: ['#FFD476', '#E84A3E', '#FFF0C2'],
    starLitColor: '#FFE694',
    starIdleColor: '#F8DA9C',
  },
  birthday: {
    pedestalColor: '#7D354C',
    trimColor: '#F6C6D4',
    plaqueBg: '#4E1D2D',
    plaqueText: '#FFF3F6',
    rimTint: [1.0, 0.89, 0.92],
    innerLightColor: '#FFD8E2',
    keyLightColor: '#FFF9F5',
    rimLightColor: '#F7A8BE',
    bokehColors: ['#F7A8BE', '#FFE4A4', '#FFF2F6'],
    starLitColor: '#FFE6A4',
    starIdleColor: '#FAD4DF',
  },
};

const GLASS_VERTEX_SHADER = `
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  void main() {
    vLocalPos = position;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const GLASS_FRAGMENT_SHADER = `
  uniform vec3 uTint;
  uniform float uTime;
  uniform float uEnergy;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;

  void main() {
    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewPos);
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndv, 2.75);

    // Crisp upper-left curved studio softbox window reflection
    vec3 lightDir1 = normalize(vec3(-0.55, 0.65, 0.72));
    vec3 H1 = normalize(lightDir1 + V);
    float spec1 = smoothstep(0.935, 0.992, max(dot(N, H1), 0.0));

    // Secondary delicate warm rim glint on bottom-right
    vec3 lightDir2 = normalize(vec3(0.65, -0.45, 0.48));
    vec3 H2 = normalize(lightDir2 + V);
    float spec2 = pow(max(dot(N, H2), 0.0), 32.0) * 0.42;

    // Subtle swirling aurora iridescence on dome edge when blizzard/celebration active
    float shimmer = 0.08 * sin(vLocalPos.y * 5.0 + uTime * 2.2) * fresnel * (0.3 + uEnergy);

    vec3 col = uTint * (fresnel * 0.82 + shimmer) + vec3(1.0) * (spec1 * 0.78 + spec2);
    float alpha = clamp(fresnel * 0.46 + spec1 * 0.42 + spec2 * 0.22 + 0.04, 0.0, 0.82);
    gl_FragColor = vec4(col, alpha);
  }
`;

function createSoftBokehTexture(): HTMLCanvasElement {
  const S = 128;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(S / 2, S / 2, 1, S / 2, S / 2, S * 0.48);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.42)');
    grad.addColorStop(0.62, 'rgba(255, 255, 255, 0.08)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, S, S);
  }
  return canvas;
}

function createNameplateCanvas(
  toName: string,
  plaqueBg: string,
  plaqueText: string,
  borderColor: string
): HTMLCanvasElement {
  const W = 512;
  const H = 128;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = plaqueBg;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, W - 20, H - 20);

  ctx.fillStyle = plaqueText;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cleanName = toName.trim();
  const label = cleanName ? `FOR ${cleanName.toUpperCase()} · 2026` : 'MERRY CHRISTMAS · 2026';
  ctx.font = 'italic 600 32px "Playfair Display", "Noto Serif SC", Georgia, serif';
  ctx.fillText(label, W / 2, H / 2 + 2, W - 56);

  return canvas;
}

function createTableShadowTexture(): HTMLCanvasElement {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 12, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(3, 6, 14, 0.52)');
  grad.addColorStop(0.52, 'rgba(3, 6, 14, 0.24)');
  grad.addColorStop(1, 'rgba(3, 6, 14, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

function createUnderLetterCanvas(atmosphere: AtmosphereId): HTMLCanvasElement {
  const W = 512;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const palettes: Record<
    AtmosphereId,
    { paper: string; edge: string; gold: string }
  > = {
    aurora: { paper: '#FBF5E8', edge: '#D5C7AE', gold: '#C8A45C' },
    cafe: { paper: '#FFF7EC', edge: '#DFC9A8', gold: '#BC8D48' },
    market: { paper: '#FAF3E3', edge: '#D4C198', gold: '#BA9245' },
    velvet: { paper: '#FBF1E6', edge: '#DFC1A6', gold: '#C69B4E' },
    newyear: { paper: '#FFFBF0', edge: '#E6C68E', gold: '#D8A24A' },
    birthday: { paper: '#FFFAFB', edge: '#ECC8D2', gold: '#E095A8' },
  };
  const pal = palettes[atmosphere];

  // Warm pearlescent cotton cardstock base
  ctx.fillStyle = pal.paper;
  ctx.fillRect(0, 0, W, H);

  // Subtle cotton fiber grain
  for (let i = 0; i < 120; i += 1) {
    const px = ((i * 137) % (W - 24)) + 12;
    const py = ((i * 79) % (H - 24)) + 12;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(128, 102, 74, 0.045)' : 'rgba(255, 255, 255, 0.36)';
    ctx.fillRect(px, py, 2, 1.5);
  }

  // Crisp double champagne-gold foil border inset from all edges
  ctx.strokeStyle = pal.gold;
  ctx.lineWidth = 3;
  ctx.strokeRect(16, 16, W - 32, H - 32);
  ctx.strokeStyle = pal.edge;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(26, 26, W - 52, H - 52);

  // Thin diagonal card-fold crease line
  ctx.beginPath();
  ctx.moveTo(28, H - 28);
  ctx.lineTo(W - 28, 28);
  ctx.strokeStyle = 'rgba(186, 154, 102, 0.24)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Delicate 4-point metallic gold star emblem nestled inside the exposed front-right corner
  ctx.fillStyle = pal.gold;
  ctx.font = '600 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('✦', W - 64, H - 64);

  // Smooth diagonal pedestal seam ambient occlusion gradient fading toward exposed corner
  const slotGrad = ctx.createLinearGradient(0, 0, W * 0.78, H * 0.78);
  slotGrad.addColorStop(0, 'rgba(4, 8, 16, 0.65)');
  slotGrad.addColorStop(0.55, 'rgba(4, 8, 16, 0.24)');
  slotGrad.addColorStop(1, 'rgba(4, 8, 16, 0)');
  ctx.fillStyle = slotGrad;
  ctx.fillRect(0, 0, W, H);

  return canvas;
}

async function createDomeSceneCanvas(options: {
  artworkUrl: string;
  filterId: FilterId;
  stickers: StickerInstance[];
}): Promise<HTMLCanvasElement> {
  const W = 768;
  const H = 768;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  await drawComposedArtwork(ctx, {
    artworkUrl: options.artworkUrl,
    filterId: options.filterId,
    stickers: options.stickers,
    x: 0,
    y: 0,
    w: W,
    h: H,
    radius: 0,
  });

  // Radial organic vignette mask so the diorama fades smoothly into crystal sphere
  ctx.save();
  ctx.globalCompositeOperation = 'destination-in';
  const mask = ctx.createRadialGradient(W / 2, H * 0.48, W * 0.24, W / 2, H * 0.5, W * 0.50);
  mask.addColorStop(0, 'rgba(255, 255, 255, 1)');
  mask.addColorStop(0.68, 'rgba(255, 255, 255, 0.96)');
  mask.addColorStop(0.88, 'rgba(255, 255, 255, 0.45)');
  mask.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  return canvas;
}

const STAR_COORDS: ReadonlyArray<[number, number, number]> = [
  [-0.56, -0.10, 0.58],
  [0.58, 0.16, 0.56],
  [0.0, 0.72, 0.50],
];

export const ThreeSnowGlobe: React.FC<ThreeSnowGlobeProps> = ({
  artworkUrl,
  filterId,
  atmosphere,
  toName,
  stickers,
  litStars,
  onLightStar,
  onBlizzard,
  onSwipePreset,
  onFirstInteract,
  onPedestalTap,
  letterPeekLevel = 2,
  drawerOpen = false,
  drawerHintGlow = false,
  absorbSignal = 0,
  celebrating = false,
  sealing = false,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglError, setWebglError] = useState(false);

  const litStarsRef = useRef(litStars);
  litStarsRef.current = litStars;
  const onLightStarRef = useRef(onLightStar);
  onLightStarRef.current = onLightStar;
  const onBlizzardRef = useRef(onBlizzard);
  onBlizzardRef.current = onBlizzard;
  const onSwipePresetRef = useRef(onSwipePreset);
  onSwipePresetRef.current = onSwipePreset;
  const onFirstInteractRef = useRef(onFirstInteract);
  onFirstInteractRef.current = onFirstInteract;
  const onPedestalTapRef = useRef(onPedestalTap);
  onPedestalTapRef.current = onPedestalTap;
  const drawerHintGlowRef = useRef(drawerHintGlow);
  drawerHintGlowRef.current = drawerHintGlow;
  const celebratingRef = useRef(celebrating);
  celebratingRef.current = celebrating;
  const sealingRef = useRef(sealing);
  sealingRef.current = sealing;
  const atmosphereRef = useRef(atmosphere);
  atmosphereRef.current = atmosphere;
  const prevAbsorbSignalRef = useRef(absorbSignal);

  const sceneRefs = useRef<{
    camera: THREE.PerspectiveCamera;
    raycaster: THREE.Raycaster;
    pointerNdc: THREE.Vector2;
    ambient: THREE.AmbientLight;
    keyLight: THREE.DirectionalLight;
    rimLight: THREE.DirectionalLight;
    innerLight: THREE.PointLight;
    globeRoot: THREE.Group;
    pedestalMat: THREE.MeshStandardMaterial;
    trimMat: THREE.MeshStandardMaterial;
    plaqueMat: THREE.MeshStandardMaterial;
    drawerSlotMat: THREE.MeshStandardMaterial;
    pedestalHitbox: THREE.Mesh;
    underLetterGroup: THREE.Group;
    underLetterHitbox: THREE.Mesh;
    underLetterTopMat: THREE.MeshStandardMaterial;
    underLetterTex?: THREE.CanvasTexture;
    infusionSprite: THREE.Sprite;
    plaqueTex?: THREE.CanvasTexture;
    scenePlaneMat: THREE.MeshStandardMaterial;
    scenePlaneTex?: THREE.CanvasTexture;
    glassUniforms: {
      uTint: { value: THREE.Color };
      uTime: { value: number };
      uEnergy: { value: number };
    };
    bloomEffect: BloomEffect | null;
    snowPoints: THREE.Points;
    snowSeeds: Array<{ angle: number; radius: number; y: number; speed: number; spin: number }>;
    starGroups: THREE.Group[];
    starMaterials: THREE.MeshStandardMaterial[];
    starHalos: THREE.Sprite[];
    starHitboxes: THREE.Mesh[];
    sparkPoints: THREE.Points;
    sparkMat: THREE.PointsMaterial;
    sparkDirs: Float32Array;
    bokehSprites: Array<{ sprite: THREE.Sprite; base: THREE.Vector3; phase: number; speed: number }>;
    dragOffset: { rx: number; ry: number };
    hoverOffset: { rx: number; ry: number };
    blizzardEnergy: number;
    size: { w: number; h: number };
    triggerStarBurst: (idx: 0 | 1 | 2) => void;
    triggerStarlightInfusion: () => void;
  } | null>(null);

  const getTargetCamZ = (w: number, h: number): number => {
    const aspect = Math.max(0.5, w / Math.max(1, h));
    const tanHalfFov = Math.tan((36 * Math.PI) / 360);
    const forHeight = 1.92 / tanHalfFov + 0.36;
    const forWidth = 1.48 / (tanHalfFov * aspect) + 0.30;
    return Math.max(6.35, forHeight, forWidth);
  };

  // 1. Initialize Three.js Snow Globe World
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    const rect = container.getBoundingClientRect();
    const width = Math.max(260, rect.width || 350);
    const height = Math.max(320, rect.height || 480);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 40);
    camera.position.set(0, 0.06, getTargetCamZ(width, height));
    camera.lookAt(0, -0.22, 0);

    let composer: EffectComposer | null = null;
    let bloomEffect: BloomEffect | null = null;
    try {
      composer = new EffectComposer(renderer, {
        frameBufferType: THREE.HalfFloatType,
        multisampling: 0,
      });
      const renderPass = new RenderPass(scene, camera);
      bloomEffect = new BloomEffect({
        mipmapBlur: true,
        luminanceThreshold: 0.84,
        luminanceSmoothing: 0.30,
        intensity: 0.56,
        radius: 0.58,
      });
      const effectPass = new EffectPass(camera, bloomEffect);
      composer.addPass(renderPass);
      composer.addPass(effectPass);
    } catch {
      composer = null;
      bloomEffect = null;
    }

    const theme = GLOBE_THEMES[atmosphereRef.current];

    const ambient = new THREE.AmbientLight('#FFFFFF', 0.92);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(theme.keyLightColor, 1.55);
    keyLight.position.set(2.8, 4.2, 5.0);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(theme.rimLightColor, 1.15);
    rimLight.position.set(-4.0, 2.2, -3.2);
    scene.add(rimLight);

    const innerLight = new THREE.PointLight(theme.innerLightColor, 0.68, 5.5);
    innerLight.position.set(0, 0.12, 0.45);
    scene.add(innerLight);

    const bokehTex = new THREE.CanvasTexture(createSoftBokehTexture());

    // Ambient background bokeh orbs
    const bokehSprites: Array<{
      sprite: THREE.Sprite;
      base: THREE.Vector3;
      phase: number;
      speed: number;
    }> = [];
    for (let i = 0; i < 16; i += 1) {
      const mat = new THREE.SpriteMaterial({
        map: bokehTex,
        color: theme.bokehColors[i % theme.bokehColors.length],
        transparent: true,
        opacity: 0.12 + (i % 4) * 0.035,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      const bx = (((i * 67) % 100) / 100) * 2.5 - 1.25;
      const by = (((i * 43) % 100) / 100) * 2.3 - 1.15;
      const bz = -1.6 - ((i * 19) % 18) * 0.12;
      const sc = 0.24 + (i % 4) * 0.11;
      sprite.position.set(bx, by, bz);
      sprite.scale.setScalar(sc);
      scene.add(sprite);
      bokehSprites.push({
        sprite,
        base: new THREE.Vector3(bx, by, bz),
        phase: i * 0.7,
        speed: 0.28 + (i % 3) * 0.1,
      });
    }

    const globeRoot = new THREE.Group();
    globeRoot.position.set(0, -0.02, 0);
    scene.add(globeRoot);

    // Ornate Stepped Pedestal (LatheGeometry)
    const lathePoints = [
      new THREE.Vector2(0.0, -1.78),
      new THREE.Vector2(1.18, -1.78),
      new THREE.Vector2(1.18, -1.66),
      new THREE.Vector2(1.06, -1.58),
      new THREE.Vector2(1.04, -1.24),
      new THREE.Vector2(1.14, -1.16),
      new THREE.Vector2(0.98, -1.04),
      new THREE.Vector2(0.92, -0.96),
      new THREE.Vector2(0.0, -0.96),
    ];
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: theme.pedestalColor,
      roughness: 0.34,
      metalness: 0.25,
    });
    const pedestalMesh = new THREE.Mesh(new THREE.LatheGeometry(lathePoints, 48), pedestalMat);
    globeRoot.add(pedestalMesh);

    const trimMat = new THREE.MeshStandardMaterial({
      color: theme.trimColor,
      roughness: 0.22,
      metalness: 0.85,
    });
    const trimSpecs: Array<[number, number, number]> = [
      [1.16, 0.024, -1.66],
      [1.09, 0.020, -1.17],
      [0.96, 0.028, -1.00],
    ];
    trimSpecs.forEach(([r, tube, y]) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 14, 56), trimMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = y;
      globeRoot.add(ring);
    });

    // Curved Engraved Metallic Nameplate
    const plaqueMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.32,
      metalness: 0.45,
    });
    const plaqueGeo = new THREE.CylinderGeometry(1.066, 1.066, 0.20, 32, 1, true, -0.60, 1.20);
    const plaqueMesh = new THREE.Mesh(plaqueGeo, plaqueMat);
    plaqueMesh.position.y = -1.38;
    globeRoot.add(plaqueMesh);

    // Whisper-thin Hairline Pedestal Seam & Single Greeting Card Corner Peeking Gently Out
    const drawerSlotMat = new THREE.MeshStandardMaterial({
      color: theme.trimColor,
      emissive: theme.starLitColor,
      emissiveIntensity: 0.14,
      roughness: 0.25,
      metalness: 0.8,
    });
    const slotRecessMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.063, 1.063, 0.026, 24, 1, true, -0.20, 0.72),
      new THREE.MeshBasicMaterial({ color: '#03060C' })
    );
    slotRecessMesh.position.y = -1.548;
    globeRoot.add(slotRecessMesh);

    const drawerSlotRing = new THREE.Mesh(new THREE.TorusGeometry(1.066, 0.009, 10, 48), drawerSlotMat);
    drawerSlotRing.rotation.x = Math.PI / 2;
    drawerSlotRing.position.y = -1.564;
    globeRoot.add(drawerSlotRing);

    const pedestalHitbox = new THREE.Mesh(
      new THREE.CylinderGeometry(1.18, 1.18, 0.86, 16),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    pedestalHitbox.position.y = -1.38;
    globeRoot.add(pedestalHitbox);

    // Soft Table Contact Shadow Centered Directly Under the Pedestal
    const tableShadowTex = new THREE.CanvasTexture(createTableShadowTexture());
    const tableShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.1, 2.9),
      new THREE.MeshBasicMaterial({
        map: tableShadowTex,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      })
    );
    tableShadow.rotation.x = -Math.PI / 2;
    tableShadow.position.set(0, -1.786, 0);
    globeRoot.add(tableShadow);

    // Physical Folded Greeting Card Corner Peeking Gently Out of the Hairline Pedestal Seam
    const underLetterGroup = new THREE.Group();
    const initialPeek = letterPeekLevel;
    const peekPositions: ReadonlyArray<[number, number]> = [
      [0.20, 0.72],
      [0.20, 0.78],
      [0.20, 0.84],
      [0.20, 0.91],
    ];
    const [initLx, initLz] = peekPositions[initialPeek] ?? peekPositions[2];
    underLetterGroup.position.set(initLx, -1.548, initLz);
    underLetterGroup.rotation.set(0.05, -0.68, 0);
    if (drawerOpen) {
      underLetterGroup.visible = false;
    }

    const underLetterEdgeMat = new THREE.MeshStandardMaterial({
      color: '#EAE0CE',
      roughness: 0.86,
      metalness: 0.02,
    });
    const underLetterTopMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.78,
      metalness: 0.02,
    });
    const underLetterMesh = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.012, 0.56), [
      underLetterEdgeMat,
      underLetterEdgeMat,
      underLetterTopMat,
      underLetterEdgeMat,
      underLetterEdgeMat,
      underLetterEdgeMat,
    ]);
    underLetterGroup.add(underLetterMesh);

    const underLetterHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.18, 0.76),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    underLetterGroup.add(underLetterHitbox);

    globeRoot.add(underLetterGroup);

    // Golden Starlight Orb Sprite for Pedestal-to-Crown Infusion Effect
    const infusionMat = new THREE.SpriteMaterial({
      map: bokehTex,
      color: '#FFF0B5',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const infusionSprite = new THREE.Sprite(infusionMat);
    infusionSprite.visible = false;
    infusionSprite.renderOrder = 4;
    globeRoot.add(infusionSprite);

    // Sculpted Solid Inner Snowdrift Mound (two-part rim skirt + sealed pillow cap)
    const snowFloorMat = new THREE.MeshStandardMaterial({
      color: '#F4F8FF',
      roughness: 0.72,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    const snowFloorGeo = new THREE.SphereGeometry(
      1.32,
      40,
      16,
      0,
      Math.PI * 2,
      Math.PI * 0.65,
      Math.PI * 0.17
    );
    const snowFloor = new THREE.Mesh(snowFloorGeo, snowFloorMat);
    snowFloor.position.y = 0.02;
    snowFloor.renderOrder = 1;
    globeRoot.add(snowFloor);

    const snowCapGeo = new THREE.SphereGeometry(
      1.19,
      40,
      18,
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.46
    );
    const snowCap = new THREE.Mesh(snowCapGeo, snowFloorMat);
    snowCap.scale.set(1, 0.20, 1);
    snowCap.position.y = -0.63;
    snowCap.renderOrder = 1;
    globeRoot.add(snowCap);

    // Curved Concave Diorama Artwork Backdrop inside Crystal Sphere
    const scenePlaneMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      transparent: true,
      roughness: 0.56,
      metalness: 0.06,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const sceneGeo = new THREE.CylinderGeometry(1.16, 1.16, 1.98, 40, 1, true, Math.PI - 0.94, 1.88);
    const sceneMesh = new THREE.Mesh(sceneGeo, scenePlaneMat);
    sceneMesh.position.set(0, 0.04, 0.22);
    sceneMesh.renderOrder = 1;
    globeRoot.add(sceneMesh);

    // 350 Swirling 3D Snow & Stardust Particles Inside Dome
    const snowCount = 350;
    const snowPos = new Float32Array(snowCount * 3);
    const snowSeeds: Array<{ angle: number; radius: number; y: number; speed: number; spin: number }> =
      [];
    for (let i = 0; i < snowCount; i += 1) {
      const angle = ((i * 137.5) % 360) * (Math.PI / 180);
      const y = -0.64 + (((i * 79 + 13) % 100) / 100) * 1.72;
      const maxRAtY = Math.sqrt(Math.max(0.08, 1.24 * 1.24 - y * y));
      const radius = maxRAtY * (0.22 + (((i * 53) % 100) / 100) * 0.76);
      snowSeeds.push({
        angle,
        radius,
        y,
        speed: 0.14 + (i % 5) * 0.045,
        spin: 0.25 + (i % 4) * 0.12,
      });
      snowPos[i * 3] = Math.sin(angle) * radius;
      snowPos[i * 3 + 1] = y;
      snowPos[i * 3 + 2] = Math.cos(angle) * radius;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
    const snowMat = new THREE.PointsMaterial({
      map: bokehTex,
      color: '#FFFFFF',
      size: 0.072,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const snowPoints = new THREE.Points(snowGeo, snowMat);
    snowPoints.renderOrder = 2;
    globeRoot.add(snowPoints);

    // 3 Interactive Floating 3D Wish Stars
    const starGroups: THREE.Group[] = [];
    const starMaterials: THREE.MeshStandardMaterial[] = [];
    const starHalos: THREE.Sprite[] = [];
    const starHitboxes: THREE.Mesh[] = [];

    const crystalGeoA = new THREE.OctahedronGeometry(0.11, 0);
    crystalGeoA.scale(0.55, 1.28, 0.55);
    const crystalGeoB = new THREE.OctahedronGeometry(0.11, 0);
    crystalGeoB.scale(1.28, 0.55, 0.55);
    const hitboxGeo = new THREE.SphereGeometry(0.28, 10, 10);
    const hitboxMat = new THREE.MeshBasicMaterial({ visible: false });

    STAR_COORDS.forEach(([sx, sy, sz], idx) => {
      const sg = new THREE.Group();
      sg.position.set(sx, sy, sz);

      const isLit = litStarsRef.current[idx];
      const sMat = new THREE.MeshStandardMaterial({
        color: isLit ? theme.starLitColor : theme.starIdleColor,
        emissive: isLit ? theme.starLitColor : theme.starIdleColor,
        emissiveIntensity: isLit ? 2.2 : 0.65,
        roughness: 0.18,
        metalness: 0.65,
      });
      starMaterials.push(sMat);

      const meshA = new THREE.Mesh(crystalGeoA, sMat);
      const meshB = new THREE.Mesh(crystalGeoB, sMat);
      meshA.renderOrder = 3;
      meshB.renderOrder = 3;
      sg.add(meshA, meshB);

      const haloMat = new THREE.SpriteMaterial({
        map: bokehTex,
        color: isLit ? theme.starLitColor : theme.starIdleColor,
        transparent: true,
        opacity: isLit ? 0.92 : 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const halo = new THREE.Sprite(haloMat);
      halo.scale.setScalar(isLit ? 0.62 : 0.36);
      halo.renderOrder = 3;
      sg.add(halo);
      starHalos.push(halo);

      const hitbox = new THREE.Mesh(hitboxGeo, hitboxMat);
      hitbox.userData.starIndex = idx;
      sg.add(hitbox);
      starHitboxes.push(hitbox);

      globeRoot.add(sg);
      starGroups.push(sg);
    });

    // Spark burst points for lighting stars
    const sparkCount = 32;
    const sparkPos = new Float32Array(sparkCount * 3);
    const sparkDirs = new Float32Array(sparkCount * 3);
    for (let i = 0; i < sparkCount; i += 1) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / sparkCount);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      sparkDirs[i * 3] = Math.sin(phi) * Math.cos(theta);
      sparkDirs[i * 3 + 1] = Math.sin(phi) * Math.sin(theta);
      sparkDirs[i * 3 + 2] = Math.cos(phi);
    }
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
    const sparkMat = new THREE.PointsMaterial({
      map: bokehTex,
      color: '#FFE599',
      size: 0.10,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
    sparkPoints.visible = false;
    sparkPoints.renderOrder = 4;
    globeRoot.add(sparkPoints);

    // Outer Crystal Glass Sphere (Fresnel + Window Highlight Shader)
    const glassUniforms = {
      uTint: { value: new THREE.Color(...theme.rimTint) },
      uTime: { value: 0 },
      uEnergy: { value: 0 },
    };
    const glassMat = new THREE.ShaderMaterial({
      vertexShader: GLASS_VERTEX_SHADER,
      fragmentShader: GLASS_FRAGMENT_SHADER,
      uniforms: glassUniforms,
      transparent: true,
      depthWrite: false,
    });
    const glassSphere = new THREE.Mesh(new THREE.SphereGeometry(1.36, 48, 48), glassMat);
    glassSphere.renderOrder = 5;
    globeRoot.add(glassSphere);

    const sparkProxy = { t: 0 };
    const triggerStarBurst = (idx: 0 | 1 | 2) => {
      const [sx, sy, sz] = STAR_COORDS[idx];
      sparkPoints.position.set(sx, sy, sz);
      sparkPoints.visible = true;
      const attr = sparkPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      gsap.killTweensOf(sparkProxy);
      gsap.killTweensOf(sparkMat);
      gsap.fromTo(
        sparkProxy,
        { t: 0 },
        {
          t: 1,
          duration: 0.72,
          ease: 'power2.out',
          onUpdate: () => {
            for (let i = 0; i < sparkCount; i += 1) {
              attr.setXYZ(
                i,
                sparkDirs[i * 3] * sparkProxy.t * 0.56,
                sparkDirs[i * 3 + 1] * sparkProxy.t * 0.56,
                sparkDirs[i * 3 + 2] * sparkProxy.t * 0.44
              );
            }
            attr.needsUpdate = true;
          },
          onComplete: () => {
            sparkPoints.visible = false;
          },
        }
      );
      gsap.fromTo(sparkMat, { opacity: 0.96 }, { opacity: 0, duration: 0.72, ease: 'power2.out' });
    };

    const triggerStarlightInfusion = () => {
      infusionSprite.visible = true;
      infusionSprite.position.set(0, -1.36, 0.78);
      infusionSprite.scale.setScalar(0.28);
      gsap.killTweensOf([infusionSprite.position, infusionSprite.scale, infusionSprite.material]);
      gsap.to(infusionSprite.position, {
        x: 0,
        y: STAR_COORDS[2][1],
        z: STAR_COORDS[2][2],
        duration: 0.68,
        ease: 'power2.inOut',
        onComplete: () => {
          triggerStarBurst(2);
          if (sceneRefs.current) {
            sceneRefs.current.blizzardEnergy = Math.max(sceneRefs.current.blizzardEnergy, 1.55);
          }
          playVoucherWinSound();
        },
      });
      gsap.to(infusionSprite.scale, { x: 0.62, y: 0.62, duration: 0.34, ease: 'power2.out' });
      gsap.fromTo(
        infusionSprite.material,
        { opacity: 0.96 },
        {
          opacity: 0,
          duration: 0.76,
          delay: 0.14,
          ease: 'power2.out',
          onComplete: () => {
            infusionSprite.visible = false;
          },
        }
      );
    };

    sceneRefs.current = {
      camera,
      raycaster: new THREE.Raycaster(),
      pointerNdc: new THREE.Vector2(),
      ambient,
      keyLight,
      rimLight,
      innerLight,
      globeRoot,
      pedestalMat,
      trimMat,
      plaqueMat,
      drawerSlotMat,
      pedestalHitbox,
      underLetterGroup,
      underLetterHitbox,
      underLetterTopMat,
      infusionSprite,
      scenePlaneMat,
      glassUniforms,
      bloomEffect,
      snowPoints,
      snowSeeds,
      starGroups,
      starMaterials,
      starHalos,
      starHitboxes,
      sparkPoints,
      sparkMat,
      sparkDirs,
      bokehSprites,
      dragOffset: { rx: 0, ry: 0 },
      hoverOffset: { rx: 0, ry: 0 },
      blizzardEnergy: 0.35,
      size: { w: width, h: height },
      triggerStarBurst,
      triggerStarlightInfusion,
    };

    gsap.fromTo(
      globeRoot.scale,
      { x: 0.88, y: 0.88, z: 0.88 },
      { x: 1, y: 1, z: 1, duration: 0.85, ease: 'power3.out' }
    );

    // Shake-to-blizzard phone accelerometer listener
    let lastShakeAt = 0;
    const onDeviceMotion = (ev: DeviceMotionEvent) => {
      const acc = ev.accelerationIncludingGravity;
      if (!acc || !sceneRefs.current) return;
      const mag = Math.hypot(acc.x || 0, acc.y || 0, acc.z || 0);
      if (mag > 22 && performance.now() - lastShakeAt > 900) {
        lastShakeAt = performance.now();
        sceneRefs.current.blizzardEnergy = 1.8;
        onBlizzardRef.current?.();
      }
    };
    window.addEventListener('devicemotion', onDeviceMotion);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      const refs = sceneRefs.current;
      if (!entry || !refs) return;
      const nw = Math.max(240, Math.round(entry.contentRect.width));
      const nh = Math.max(140, Math.round(entry.contentRect.height));
      refs.size = { w: nw, h: nh };
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      composer?.setSize(nw, nh);
      gsap.to(camera.position, { z: getTargetCamZ(nw, nh), duration: 0.4, ease: 'power2.out' });
    });
    resizeObserver.observe(container);

    let rafId = 0;
    let prevTime = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      const elapsed = clock.getElapsedTime();
      const dt = Math.min(0.05, Math.max(0.001, elapsed - prevTime));
      prevTime = elapsed;

      const refs = sceneRefs.current;
      if (refs) {
        refs.glassUniforms.uTime.value = elapsed;
        if (celebratingRef.current) {
          refs.blizzardEnergy = Math.max(refs.blizzardEnergy, 1.25);
        } else {
          refs.blizzardEnergy = Math.max(0, refs.blizzardEnergy - dt * 0.42);
        }
        refs.glassUniforms.uEnergy.value = refs.blizzardEnergy;

        // Smooth globe float & drag inspection
        const floatY = -0.02 + Math.sin(elapsed * 1.25) * 0.024;
        refs.globeRoot.position.y += (floatY - refs.globeRoot.position.y) * 0.1;

        const targetRx = 0.04 + refs.dragOffset.rx + refs.hoverOffset.rx;
        const targetRy = refs.dragOffset.ry + refs.hoverOffset.ry + Math.sin(elapsed * 0.55) * 0.04;
        refs.globeRoot.rotation.x += (targetRx - refs.globeRoot.rotation.x) * 0.12;
        refs.globeRoot.rotation.y += (targetRy - refs.globeRoot.rotation.y) * 0.12;
        refs.camera.lookAt(0, -0.22, 0);

        // Vortex snow inside glass dome
        const snowAttr = refs.snowPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
        const energy = refs.blizzardEnergy;
        for (let i = 0; i < refs.snowSeeds.length; i += 1) {
          const seed = refs.snowSeeds[i];
          seed.angle += (seed.spin * 0.35 + energy * 2.15) * dt;
          seed.y -= (seed.speed + energy * 0.22) * dt;
          if (seed.y < -0.66) {
            seed.y = 0.92 + ((i % 7) * 0.04);
          }
          const maxR = Math.sqrt(Math.max(0.06, 1.22 * 1.22 - seed.y * seed.y));
          const r = Math.min(maxR, seed.radius * (1 + energy * 0.16));
          snowAttr.setXYZ(i, Math.sin(seed.angle) * r, seed.y, Math.cos(seed.angle) * r);
        }
        snowAttr.needsUpdate = true;

        // Gently bob & pulse the 3 floating wish stars
        refs.starGroups.forEach((sg, idx) => {
          const isLit = litStarsRef.current[idx];
          const base = STAR_COORDS[idx];
          sg.position.y = base[1] + Math.sin(elapsed * 1.8 + idx * 1.4) * 0.028;
          sg.rotation.y = elapsed * (isLit ? 1.15 : 0.45) + idx;
          const pulse = isLit
            ? 1.12 + Math.sin(elapsed * 3.2 + idx) * 0.06
            : 0.92 + Math.sin(elapsed * 2.1 + idx) * 0.08;
          sg.scale.setScalar(pulse);
        });

        // Drift background bokeh orbs
        refs.bokehSprites.forEach((b) => {
          b.sprite.position.x = b.base.x + Math.sin(elapsed * b.speed + b.phase) * 0.14;
          b.sprite.position.y = b.base.y + Math.cos(elapsed * b.speed + b.phase) * 0.11;
        });

        // Subtle pedestal drawer seam glow when ready to pull out letter
        refs.drawerSlotMat.emissiveIntensity = drawerHintGlowRef.current
          ? 0.55 + Math.sin(elapsed * 3.4) * 0.42
          : 0.12;
      }

      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('devicemotion', onDeviceMotion);
      resizeObserver.disconnect();
      gsap.killTweensOf([
        globeRoot.scale,
        camera.position,
        sparkProxy,
        sparkMat,
        innerLight,
        infusionSprite.position,
        infusionSprite.scale,
        infusionSprite.material,
        drawerSlotMat,
        underLetterGroup.position,
        underLetterGroup.rotation,
        underLetterGroup.scale,
      ]);

      sceneRefs.current?.plaqueTex?.dispose();
      sceneRefs.current?.underLetterTex?.dispose();
      sceneRefs.current?.scenePlaneTex?.dispose();
      tableShadowTex.dispose();
      bokehTex.dispose();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        } else if (obj instanceof THREE.Sprite) {
          obj.material.dispose();
        }
      });

      composer?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneRefs.current = null;
    };
  }, []);

  // 2. Sync Atmosphere Colors, Nameplate Engraving & Wish-Star Luminance
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    const cfg = GLOBE_THEMES[atmosphere];

    refs.pedestalMat.color.set(cfg.pedestalColor);
    refs.trimMat.color.set(cfg.trimColor);
    refs.drawerSlotMat.color.set(cfg.trimColor);
    refs.drawerSlotMat.emissive.set(cfg.starLitColor);
    refs.keyLight.color.set(cfg.keyLightColor);
    refs.rimLight.color.set(cfg.rimLightColor);
    refs.innerLight.color.set(cfg.innerLightColor);
    refs.glassUniforms.uTint.value.set(...cfg.rimTint);

    const litCount = litStars.filter(Boolean).length;
    const targetIntensity = sealing ? 0.35 : 0.45 + litCount * 0.48 + (celebrating ? 0.4 : 0);
    gsap.to(refs.innerLight, { intensity: targetIntensity, duration: 0.45, ease: 'power2.out' });

    if (refs.bloomEffect) {
      gsap.to(refs.bloomEffect, {
        intensity: celebrating ? 0.92 : 0.48 + litCount * 0.1,
        duration: 0.45,
      });
    }

    refs.starMaterials.forEach((mat, idx) => {
      const isLit = litStars[idx];
      const col = isLit ? cfg.starLitColor : cfg.starIdleColor;
      mat.color.set(col);
      mat.emissive.set(col);
      mat.emissiveIntensity = isLit ? 2.3 : 0.65;
      const halo = refs.starHalos[idx];
      halo.material.color.set(col);
      halo.material.opacity = isLit ? 0.94 : 0.45;
      halo.scale.setScalar(isLit ? 0.64 : 0.36);
    });

    refs.bokehSprites.forEach((b, idx) => {
      b.sprite.material.color.set(cfg.bokehColors[idx % cfg.bokehColors.length]);
    });

    const plaqueTex = new THREE.CanvasTexture(
      createNameplateCanvas(toName, cfg.plaqueBg, cfg.plaqueText, cfg.trimColor)
    );
    plaqueTex.colorSpace = THREE.SRGBColorSpace;
    plaqueTex.anisotropy = 4;
    plaqueTex.needsUpdate = true;
    refs.plaqueTex?.dispose();
    refs.plaqueTex = plaqueTex;
    refs.plaqueMat.map = plaqueTex;
    refs.plaqueMat.needsUpdate = true;

    const underLetterTex = new THREE.CanvasTexture(createUnderLetterCanvas(atmosphere));
    underLetterTex.colorSpace = THREE.SRGBColorSpace;
    underLetterTex.anisotropy = 4;
    underLetterTex.needsUpdate = true;
    refs.underLetterTex?.dispose();
    refs.underLetterTex = underLetterTex;
    refs.underLetterTopMat.map = underLetterTex;
    refs.underLetterTopMat.needsUpdate = true;
  }, [atmosphere, toName, litStars, celebrating, sealing]);

  // 3. Sync Panoramic Scene Artwork Inside Crystal Dome
  useEffect(() => {
    let cancelled = false;
    const updateArt = async () => {
      const refs = sceneRefs.current;
      if (!refs) return;
      const canvas = await createDomeSceneCanvas({ artworkUrl, filterId, stickers });
      if (cancelled || !sceneRefs.current) return;
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      tex.needsUpdate = true;
      refs.scenePlaneTex?.dispose();
      refs.scenePlaneTex = tex;
      refs.scenePlaneMat.map = tex;
      refs.scenePlaneMat.needsUpdate = true;
    };
    void updateArt();
    return () => {
      cancelled = true;
    };
  }, [artworkUrl, filterId, stickers]);

  // 4. Smoothly settle camera/globe & slide physical card corner out of pedestal slot
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    gsap.to(refs.camera.position, {
      y: drawerOpen ? 0.00 : 0.06,
      duration: 0.55,
      ease: 'power2.out',
    });
    gsap.to(refs.globeRoot.scale, {
      x: drawerOpen ? 0.96 : 1,
      y: drawerOpen ? 0.96 : 1,
      z: drawerOpen ? 0.96 : 1,
      duration: 0.55,
      ease: 'power2.out',
    });

    const peekCoords: ReadonlyArray<[number, number]> = [
      [0.20, 0.72],
      [0.20, 0.78],
      [0.20, 0.84],
      [0.20, 0.91],
    ];
    const [tx, tz] = peekCoords[letterPeekLevel] ?? peekCoords[2];

    if (drawerOpen) {
      gsap.to(refs.underLetterGroup.position, {
        x: tx + 0.12,
        z: tz + 0.44,
        y: -1.60,
        duration: 0.32,
        ease: 'power2.in',
      });
      gsap.to(refs.underLetterGroup.rotation, {
        x: 0.22,
        duration: 0.32,
        ease: 'power2.in',
      });
      gsap.to(refs.underLetterGroup.scale, {
        x: 0.92,
        y: 0.92,
        z: 0.92,
        duration: 0.32,
        ease: 'power2.in',
        onComplete: () => {
          refs.underLetterGroup.visible = false;
        },
      });
    } else {
      refs.underLetterGroup.visible = true;
      gsap.to(refs.underLetterGroup.scale, {
        x: 1,
        y: 1,
        z: 1,
        duration: 0.48,
        ease: 'back.out(1.2)',
      });
      gsap.to(refs.underLetterGroup.rotation, {
        x: 0.05,
        duration: 0.52,
        ease: 'power3.out',
      });
      gsap.to(refs.underLetterGroup.position, {
        x: tx,
        y: -1.548,
        z: tz,
        duration: 0.52,
        ease: 'power3.out',
      });
    }
  }, [drawerOpen, letterPeekLevel]);

  // 5. Starlight Infusion Beat (Letter / Wishes -> Crown Star inside Snow Globe)
  useEffect(() => {
    if (absorbSignal === prevAbsorbSignalRef.current) return;
    prevAbsorbSignalRef.current = absorbSignal;
    if (absorbSignal <= 0) return;
    sceneRefs.current?.triggerStarlightInfusion();
  }, [absorbSignal]);

  // Pointer drag / tap wish-stars / swipe preset / blizzard physics
  const pointerRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    startTime: 0,
    moved: false,
    baseRx: 0,
    baseRy: 0,
  });

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const refs = sceneRefs.current;
    pointerRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      startTime: performance.now(),
      moved: false,
      baseRx: refs?.dragOffset.rx ?? 0,
      baseRy: refs?.dragOffset.ry ?? 0,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const refs = sceneRefs.current;
    const p = pointerRef.current;
    if (!refs) return;

    if (!p.active) {
      const rect = e.currentTarget.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
      refs.hoverOffset = { rx: ny * 0.06, ry: nx * 0.1 };
      return;
    }

    const dx = e.clientX - p.startX;
    const dy = e.clientY - p.startY;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
      p.moved = true;
      onFirstInteractRef.current?.();
      const prevBlizzard = refs.blizzardEnergy;
      refs.blizzardEnergy = Math.min(1.65, refs.blizzardEnergy + 0.06);
      if (prevBlizzard < 0.7 && refs.blizzardEnergy >= 0.7) {
        onBlizzardRef.current?.();
      }
    }

    refs.dragOffset = {
      rx: Math.max(-0.32, Math.min(0.32, p.baseRx + dy * 0.0048)),
      ry: Math.max(-0.62, Math.min(0.62, p.baseRy + dx * 0.0062)),
    };
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = pointerRef.current;
    const refs = sceneRefs.current;
    const dx = e.clientX - p.startX;
    const dy = e.clientY - p.startY;
    const dt = performance.now() - p.startTime;
    p.active = false;

    if (refs) {
      gsap.to(refs.dragOffset, { rx: 0, ry: 0, duration: 0.85, ease: 'power2.out' });
    }

    if (
      onSwipePresetRef.current &&
      Math.abs(dx) >= 82 &&
      dt < 420 &&
      Math.abs(dx) > Math.abs(dy) * 1.5
    ) {
      playPageTurnSound();
      onSwipePresetRef.current(dx < 0 ? 1 : -1);
      return;
    }

    if (!p.moved && refs) {
      onFirstInteractRef.current?.();
      const rect = e.currentTarget.getBoundingClientRect();
      refs.pointerNdc.set(
        ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
        -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1)
      );
      refs.raycaster.setFromCamera(refs.pointerNdc, refs.camera);
      const starHits = refs.raycaster.intersectObjects(refs.starHitboxes, false);
      if (starHits.length > 0 && onLightStarRef.current) {
        const starIdx = starHits[0].object.userData.starIndex as 0 | 1 | 2;
        refs.triggerStarBurst(starIdx);
        refs.blizzardEnergy = Math.min(1.65, refs.blizzardEnergy + 0.55);
        const litCountBefore = litStarsRef.current.filter(Boolean).length;
        if (!litStarsRef.current[starIdx]) {
          if (litCountBefore >= 2) {
            playVoucherWinSound();
          } else {
            playWaxChargeTick((litCountBefore + 1) as 1 | 2 | 3);
          }
        } else {
          playWaxChargeTick((starIdx + 1) as 1 | 2 | 3);
        }
        onLightStarRef.current(starIdx, e.clientX, e.clientY);
        return;
      }

      const pedestalHits = refs.raycaster.intersectObjects(
        [refs.pedestalHitbox, refs.underLetterHitbox],
        false
      );
      if (pedestalHits.length > 0 && onPedestalTapRef.current) {
        playPageTurnSound();
        onPedestalTapRef.current();
        return;
      }

      // Tapping globe directly triggers gentle blizzard swirl
      refs.blizzardEnergy = Math.min(1.65, refs.blizzardEnergy + 0.72);
      onBlizzardRef.current?.();
    }
  };

  if (webglError) {
    return (
      <div
        className={`flex flex-col items-center justify-center rounded-3xl border border-white/15 bg-black/25 p-6 text-center text-xs ${className}`}
      >
        <p>当前浏览器未启用 WebGL 3D 加速，可点下方按钮阅读完整信笺与礼券。</p>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={() => {
        if (sceneRefs.current && !pointerRef.current.active) {
          sceneRefs.current.hoverOffset = { rx: 0, ry: 0 };
        }
      }}
      style={{ touchAction: 'none' }}
      aria-label="3D 圣诞水晶球（轻点球内星光解锁祝福，拖动摇雪 360° 赏景）"
      className={`relative cursor-grab select-none active:cursor-grabbing ${className}`}
    />
  );
};
