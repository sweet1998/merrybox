import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import {
  BloomEffect,
  ChromaticAberrationEffect,
  EffectComposer,
  EffectPass,
  RenderPass,
} from 'postprocessing';
import { ATMOSPHERE_3D, ATMOSPHERE_UI, defaultEnvelopeForAtmosphere } from '../data/atmosphere';
import { getStickerById } from '../data/stickers';
import type {
  AtmosphereId,
  CardTemplateId,
  EnvelopeStyleId,
  FilterId,
  StickerInstance,
  VoucherState,
} from '../types/studio';
import {
  playEnvelopeSlideSound,
  playHeavyWaxStampSound,
  playLetterFlightSound,
  playPageTurnSound,
  playUnboxRevealSound,
  playWaxChargeTick,
} from '../utils/musicBox';
import {
  renderEnvelopeFlapCanvas,
  renderEnvelopeFrontCanvas,
  renderEnvelopeLinerCanvas,
} from '../utils/envelopeTextureRenderer';
import {
  createCottonPaperBumpCanvas,
  createSoftShadowCanvas,
  renderFrontCoverCanvas,
  renderInsideArchFrameCanvas,
  renderInsideArtCanvas,
  renderInsideLeftCanvas,
  renderInsideMidCutoutCanvas,
  renderInsideRightCanvas,
  renderVoucherTicketCanvas,
} from '../utils/cardTextureRenderer';

export type SealRitualPhase =
  | 'idle'
  | 'inserting'
  | 'ready'
  | 'sealed'
  | 'sent'
  | 'unbox-closed'
  | 'unbox-opening';

interface ThreeBookCardProps {
  isOpen: boolean;
  onToggleOpen: () => void;
  onVoucherTap?: () => void;
  onBlessingTap?: () => void;
  onFirstInteract?: () => void;
  selectedStickerUid?: string | null;
  onSelectSticker?: (uid: string | null) => void;
  onMoveSticker?: (uid: string, x: number, y: number) => void;
  sealPhase?: SealRitualPhase;
  sealHoldProgress?: number;
  envelopeStyle?: EnvelopeStyleId;
  onSealInsertComplete?: () => void;
  onSealPressChange?: (progress01: number) => void;
  onSealComplete?: () => void;
  onSendLetter?: () => void;
  onUnboxEnvelopeTap?: () => void;
  onUnboxComplete?: () => void;
  onSwipePreset?: (dir: -1 | 1) => void;
  artworkUrl: string;
  artworkSource: 'preset' | 'upload';
  presetId: string;
  filterId: FilterId;
  stickers: StickerInstance[];
  cardTemplate: CardTemplateId;
  toName: string;
  fromName: string;
  blessingText: string;
  voucher: VoucherState;
  atmosphere?: AtmosphereId;
  className?: string;
}

const FOIL_VERTEX_SHADER = `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    vNormalView = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const FOIL_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uHover;
  uniform vec3 uColorDark;
  uniform vec3 uColorMid;
  uniform vec3 uColorHi;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;

  void main() {
    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewPos);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.3);

    float angleShift = dot(V.xy, vec2(1.5, 0.9)) * 2.4;
    float wave = sin((vUv.x + vUv.y) * 9.0 + uTime * 1.15 + angleShift);
    float spec = pow(max(wave, 0.0), 5.0);

    vec3 color = mix(uColorDark, uColorMid, 0.52 + 0.48 * N.z);
    color = mix(color, uColorHi, clamp(spec * 0.65 + fresnel * 0.5 + uHover * 0.14, 0.0, 1.0));

    gl_FragColor = vec4(color, 1.0);
  }
`;

const SHIMMER_FRAGMENT_SHADER = `
  uniform float uTime;
  uniform float uHover;
  uniform vec3 uTint;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;

  void main() {
    vec3 V = normalize(vViewPos);
    float sweep = sin((vUv.x * 1.35 + vUv.y * 0.95) * 6.5 - uTime * 0.75 + V.x * 2.2);
    float sheen = pow(max(sweep, 0.0), 8.0) * (0.14 + uHover * 0.08);
    float edgeGlow = pow(1.0 - max(dot(normalize(vNormalView), V), 0.0), 3.0) * 0.16;
    gl_FragColor = vec4(uTint, clamp(sheen + edgeGlow, 0.0, 0.24));
  }
`;

const ENVELOPE_3D_PALETTES: Record<
  EnvelopeStyleId,
  { body: string; flap: string; liner: string; wax: string; seam: string }
> = {
  'ice-aurora': {
    body: '#84A5C4',
    flap: '#5E83A8',
    liner: '#2A4E73',
    wax: '#EEF6FF',
    seam: '#CFE3F6',
  },
  'ivory-crimson': {
    body: '#F2E8D8',
    flap: '#D9C6AA',
    liner: '#B5332E',
    wax: '#C83B35',
    seam: '#BFA074',
  },
  'pine-gold': {
    body: '#1D4A39',
    flap: '#123225',
    liner: '#B89242',
    wax: '#D9AE56',
    seam: '#DFBE74',
  },
  'burgundy-velvet': {
    body: '#842029',
    flap: '#5E1219',
    liner: '#3F0B10',
    wax: '#C8323B',
    seam: '#DFB684',
  },
};

const PAGE_W = 2.2;
const PAGE_H = 2.95;
const PAGE_T = 0.058;
const FRONT_SURFACE_Z = PAGE_T * 0.55 + PAGE_T / 2;
const INSIDE_LEFT_SURFACE_Z = PAGE_T * 0.55 - PAGE_T / 2;
const INSIDE_RIGHT_SURFACE_Z = -PAGE_T * 0.55 + PAGE_T / 2;

const INSIDE_GLOW_HEX: Record<AtmosphereId, string> = {
  aurora: '#A6D2FF',
  cafe: '#FFE0A8',
  market: '#FFD794',
  velvet: '#FFCE98',
  newyear: '#FFD886',
  birthday: '#FFD4E2',
};

function createBokehTexture(): HTMLCanvasElement {
  const S = 128;
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(S / 2, S / 2, 1, S / 2, S / 2, S * 0.49);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.56)');
    grad.addColorStop(0.26, 'rgba(255, 255, 255, 0.22)');
    grad.addColorStop(0.56, 'rgba(255, 255, 255, 0.05)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, S, S);
  }
  return canvas;
}

function getStickerArtworkRect(template: CardTemplateId): {
  x0: number;
  y0: number;
  w: number;
  h: number;
} {
  // Normalized artwork rect inside cover (1024 x 1380)
  if (template === 'polaroid') {
    return { x0: 62 / 1024, y0: 64 / 1380, w: 900 / 1024, h: 1116 / 1380 };
  }
  if (template === 'postcard') {
    return { x0: 46 / 1024, y0: 46 / 1380, w: 932 / 1024, h: 1160 / 1380 };
  }
  return { x0: 0, y0: 0, w: 1, h: 1 };
}

export const ThreeBookCard: React.FC<ThreeBookCardProps> = ({
  isOpen,
  onToggleOpen,
  onVoucherTap,
  onBlessingTap,
  onFirstInteract,
  selectedStickerUid,
  onSelectSticker,
  onMoveSticker,
  sealPhase = 'idle',
  sealHoldProgress = 0,
  envelopeStyle,
  onSealInsertComplete,
  onSealPressChange,
  onSealComplete,
  onSendLetter,
  onUnboxEnvelopeTap,
  onUnboxComplete,
  onSwipePreset,
  artworkUrl,
  artworkSource,
  presetId,
  filterId,
  stickers,
  cardTemplate,
  toName,
  fromName,
  blessingText,
  voucher,
  atmosphere = 'aurora',
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglError, setWebglError] = useState(false);

  const onToggleRef = useRef(onToggleOpen);
  onToggleRef.current = onToggleOpen;
  const onVoucherTapRef = useRef(onVoucherTap);
  onVoucherTapRef.current = onVoucherTap;
  const onBlessingTapRef = useRef(onBlessingTap);
  onBlessingTapRef.current = onBlessingTap;
  const onFirstInteractRef = useRef(onFirstInteract);
  onFirstInteractRef.current = onFirstInteract;
  const onSelectStickerRef = useRef(onSelectSticker);
  onSelectStickerRef.current = onSelectSticker;
  const onMoveStickerRef = useRef(onMoveSticker);
  onMoveStickerRef.current = onMoveSticker;
  const onSealInsertCompleteRef = useRef(onSealInsertComplete);
  onSealInsertCompleteRef.current = onSealInsertComplete;
  const onSealPressChangeRef = useRef(onSealPressChange);
  onSealPressChangeRef.current = onSealPressChange;
  const onSealCompleteRef = useRef(onSealComplete);
  onSealCompleteRef.current = onSealComplete;
  const onSendLetterRef = useRef(onSendLetter);
  onSendLetterRef.current = onSendLetter;
  const onUnboxEnvelopeTapRef = useRef(onUnboxEnvelopeTap);
  onUnboxEnvelopeTapRef.current = onUnboxEnvelopeTap;
  const onUnboxCompleteRef = useRef(onUnboxComplete);
  onUnboxCompleteRef.current = onUnboxComplete;
  const onSwipePresetRef = useRef(onSwipePreset);
  onSwipePresetRef.current = onSwipePreset;
  const justFinishedUnboxRef = useRef(false);
  const gyroPermissionRequestedRef = useRef(false);
  const holdTweenRef = useRef<gsap.core.Tween | null>(null);
  const swipeLiftRef = useRef<{ value: number }>({ value: 0 });
  const sealPhaseRef = useRef<SealRitualPhase>(sealPhase);
  sealPhaseRef.current = sealPhase;
  const sealHoldProgressRef = useRef(sealHoldProgress);
  sealHoldProgressRef.current = sealHoldProgress;
  const prevSealPhaseRef = useRef<SealRitualPhase>(sealPhase);
  const cardTemplateRef = useRef(cardTemplate);
  cardTemplateRef.current = cardTemplate;
  const selectedStickerUidRef = useRef(selectedStickerUid ?? null);
  selectedStickerUidRef.current = selectedStickerUid ?? null;
  const voucherEnabledRef = useRef(voucher.enabled);
  voucherEnabledRef.current = voucher.enabled;
  const isOpenRef = useRef(isOpen);
  isOpenRef.current = isOpen;
  const atmosphereRef = useRef(atmosphere);
  atmosphereRef.current = atmosphere;

  const sceneRefs = useRef<{
    camera: THREE.PerspectiveCamera;
    raycaster: THREE.Raycaster;
    pointerNdc: THREE.Vector2;
    ambient: THREE.AmbientLight;
    keyLight: THREE.DirectionalLight;
    rimLight: THREE.DirectionalLight;
    bounceLight: THREE.PointLight;
    fairyLight: THREE.PointLight;
    insideGlowLight: THREE.PointLight;
    bookGroup: THREE.Group;
    leftPivot: THREE.Group;
    rightPivot: THREE.Group;
    leftMesh: THREE.Mesh;
    rightMesh: THREE.Mesh;
    shadowMesh: THREE.Mesh;
    foilGroup: THREE.Group;
    foilUniforms: {
      uTime: { value: number };
      uHover: { value: number };
      uColorDark: { value: THREE.Color };
      uColorMid: { value: THREE.Color };
      uColorHi: { value: THREE.Color };
    };
    shimmerUniforms: {
      uTime: { value: number };
      uHover: { value: number };
      uTint: { value: THREE.Color };
    };
    edgeMat: THREE.MeshStandardMaterial;
    frontMat: THREE.MeshStandardMaterial;
    insideLeftMat: THREE.MeshStandardMaterial;
    insideRightMat: THREE.MeshStandardMaterial;
    insideArtMat: THREE.MeshStandardMaterial;
    backCoverMat: THREE.MeshStandardMaterial;
    fairyWireMat: THREE.MeshStandardMaterial;
    fairyBulbMats: THREE.MeshStandardMaterial[];
    fairyHaloSprites: Array<{ sprite: THREE.Sprite; phase: number }>;
    stickerGroup: THREE.Group;
    stickerTexCache: Map<string, THREE.Texture>;
    envelopeGroup: THREE.Group;
    envFlapPivot: THREE.Group;
    waxSealGroup: THREE.Group;
    envCrestGroup: THREE.Group;
    waxShardsGroup: THREE.Group;
    waxShards: Array<{
      mesh: THREE.Mesh;
      vx: number;
      vy: number;
      vz: number;
      rx: number;
      ry: number;
      rz: number;
    }>;
    brassStampGroup: THREE.Group;
    bloomEffect: BloomEffect | null;
    chromaEffect: ChromaticAberrationEffect | null;
    waxGlowSprite: THREE.Sprite;
    pressHaloMesh: THREE.Mesh;
    pressHaloMat: THREE.MeshBasicMaterial;
    shockwaveMesh: THREE.Mesh;
    shockwaveMat: THREE.MeshBasicMaterial;
    burstPoints: THREE.Points;
    burstMat: THREE.PointsMaterial;
    burstDirs: Float32Array;
    envBodyMat: THREE.MeshStandardMaterial;
    envFrontFaceMat: THREE.MeshStandardMaterial;
    envFlapMat: THREE.MeshStandardMaterial;
    envLinerMat: THREE.MeshStandardMaterial;
    envSealMat: THREE.MeshStandardMaterial;
    envCrestMat: THREE.MeshStandardMaterial;
    envSeamMat: THREE.LineBasicMaterial;
    envPocketSeamMat: THREE.LineBasicMaterial;
    envFrontTex?: THREE.CanvasTexture;
    envFlapTex?: THREE.CanvasTexture;
    envLinerTex?: THREE.CanvasTexture;
    insideReliefGroup: THREE.Group;
    insideArtMesh: THREE.Mesh;
    insideMidCutoutMesh: THREE.Mesh;
    insideMidCutoutMat: THREE.MeshStandardMaterial;
    insideArchFrameMesh: THREE.Mesh;
    insideArchFrameMat: THREE.MeshStandardMaterial;
    insideBoxGlowSprite: THREE.Sprite;
    insideDustPoints: THREE.Points;
    insideDustMat: THREE.PointsMaterial;
    insideDustBaseY: Float32Array;
    insideArtShadowMat: THREE.MeshBasicMaterial;
    insideVoucherGroup: THREE.Group;
    insideVoucherMesh: THREE.Mesh;
    insideVoucherMat: THREE.MeshStandardMaterial;
    insideVoucherShadowMat: THREE.MeshBasicMaterial;
    bokehGroup: THREE.Group;
    bokehItems: Array<{
      sprite: THREE.Sprite;
      basePos: THREE.Vector3;
      baseScale: number;
      speed: number;
      phase: number;
      parallax: number;
    }>;
    frontTex?: THREE.CanvasTexture;
    insideLeftTex?: THREE.CanvasTexture;
    insideRightTex?: THREE.CanvasTexture;
    insideArtTex?: THREE.CanvasTexture;
    insideMidCutoutTex?: THREE.CanvasTexture;
    insideArchFrameTex?: THREE.CanvasTexture;
    insideVoucherTex?: THREE.CanvasTexture;
    heroPose: { rx: number; ry: number; rz: number };
    hoverOffset: { rx: number; ry: number };
    dragOffset: { rx: number; ry: number };
    gyroOffset: { rx: number; ry: number };
    size: { w: number; h: number };
  } | null>(null);

  const getTargetCameraZ = (open: boolean, w: number, h: number): number => {
    const aspect = Math.max(0.55, w / Math.max(1, h));
    const tanHalfFov = Math.tan((38 * Math.PI) / 360);
    if (!open) {
      const distForHeight = 1.92 / tanHalfFov + 0.36;
      const distForWidth = 1.56 / (tanHalfFov * aspect) + 0.28;
      return Math.max(distForHeight, distForWidth);
    }
    const distForWidth = 2.12 / (tanHalfFov * aspect) + 0.20;
    const distForHeight = 1.74 / tanHalfFov + 0.20;
    return Math.max(6.05, distForWidth, distForHeight);
  };

  // 1. Initialize Three.js WebGL World once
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
    const height = Math.max(320, rect.height || 410);
    const initAtmo = ATMOSPHERE_3D[atmosphereRef.current];

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 45);
    const startUnboxClosed = sealPhaseRef.current === 'unbox-closed';
    const startSent = sealPhaseRef.current === 'sent';
    camera.position.set(
      0,
      0,
      startUnboxClosed
        ? Math.max(4.65, getTargetCameraZ(false, width, height) - 0.65)
        : getTargetCameraZ(isOpenRef.current, width, height)
    );

    let composer: EffectComposer | null = null;
    let bloomEffect: BloomEffect | null = null;
    let chromaEffect: ChromaticAberrationEffect | null = null;
    try {
      composer = new EffectComposer(renderer, {
        frameBufferType: THREE.HalfFloatType,
        multisampling: 0,
      });
      const renderPass = new RenderPass(scene, camera);
      bloomEffect = new BloomEffect({
        mipmapBlur: true,
        luminanceThreshold: 0.88,
        luminanceSmoothing: 0.28,
        intensity: 0.48,
        radius: 0.56,
      });
      chromaEffect = new ChromaticAberrationEffect({
        offset: new THREE.Vector2(0, 0),
        radialModulation: true,
        modulationOffset: 0.25,
      });
      const effectPass = new EffectPass(camera, bloomEffect, chromaEffect);
      composer.addPass(renderPass);
      composer.addPass(effectPass);
    } catch {
      composer = null;
      bloomEffect = null;
      chromaEffect = null;
    }

    // Shared 3D Atmosphere Lighting
    const ambient = new THREE.AmbientLight(initAtmo.ambientColor, initAtmo.ambientIntensity);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(initAtmo.keyLightHex, initAtmo.keyLightIntensity);
    keyLight.position.set(2.9, 4.0, 5.4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(initAtmo.rimLightHex, initAtmo.rimLightIntensity);
    rimLight.position.set(-4.2, 2.2, -3.4);
    scene.add(rimLight);

    const bounceLight = new THREE.PointLight(initAtmo.bounceLightHex, 0.72, 12);
    bounceLight.position.set(0, -2.5, 2.5);
    scene.add(bounceLight);

    const initSpreadOpen = !startUnboxClosed && !startSent && isOpenRef.current;
    const insideGlowLight = new THREE.PointLight(
      INSIDE_GLOW_HEX[atmosphereRef.current],
      initSpreadOpen ? 0.72 : 0,
      6.2
    );
    insideGlowLight.position.set(0, 0.25, 1.85);
    scene.add(insideGlowLight);

    // Cotton paper bump & soft radial shadow
    const bumpCanvas = createCottonPaperBumpCanvas();
    const bumpTex = new THREE.CanvasTexture(bumpCanvas);
    bumpTex.wrapS = THREE.RepeatWrapping;
    bumpTex.wrapT = THREE.RepeatWrapping;
    bumpTex.repeat.set(2, 2);

    const shadowCanvas = createSoftShadowCanvas();
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowGeo = new THREE.PlaneGeometry(3.6, 1.9);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.set(0, -1.84, -0.15);
    scene.add(shadowMesh);

    // Volumetric 3D Christmas Bokeh Orbs (deep + outer foreground parallax)
    const bokehCanvas = createBokehTexture();
    const bokehTex = new THREE.CanvasTexture(bokehCanvas);
    const bokehGroup = new THREE.Group();
    scene.add(bokehGroup);

    const bokehItems: Array<{
      sprite: THREE.Sprite;
      basePos: THREE.Vector3;
      baseScale: number;
      speed: number;
      phase: number;
      parallax: number;
    }> = [];

    for (let i = 0; i < 24; i += 1) {
      const mat = new THREE.SpriteMaterial({
        map: bokehTex,
        color: initAtmo.bokehColors[i % initAtmo.bokehColors.length],
        transparent: true,
        opacity: i < 20 ? 0.24 + (i % 4) * 0.05 : 0.16,
        blending: THREE.NormalBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      const isForegroundMote = i >= 20;
      const bx = isForegroundMote
        ? (i % 2 === 0 ? -1 : 1) * (1.55 + (i % 3) * 0.25)
        : ((i * 73) % 100) / 100 * 5.8 - 2.9;
      const by = isForegroundMote
        ? ((i % 2 === 0 ? 1 : -1) * 1.15)
        : ((i * 41) % 100) / 100 * 4.8 - 2.3;
      const bz = isForegroundMote ? 0.68 : -1.1 - ((i * 19) % 27) * 0.1;
      const baseScale = isForegroundMote ? 0.34 : 0.48 + (i % 5) * 0.18;

      sprite.position.set(bx, by, bz);
      sprite.scale.setScalar(baseScale);
      bokehGroup.add(sprite);
      bokehItems.push({
        sprite,
        basePos: new THREE.Vector3(bx, by, bz),
        baseScale,
        speed: 0.45 + (i % 5) * 0.15,
        phase: i * 0.85,
        parallax: isForegroundMote ? 0.42 : 0.14 + (i % 3) * 0.06,
      });
    }

    // 3D Hollow Pocket Envelope (supports seamless physical card insertion, wax stamping & unboxing)
    const envelopeGroup = new THREE.Group();
    const envOpenPos = isOpenRef.current;
    if (startUnboxClosed) {
      envelopeGroup.position.set(0, 0.08, 0.06);
      envelopeGroup.rotation.set(0.06, 0, 0);
      envelopeGroup.scale.setScalar(1.24);
    } else {
      envelopeGroup.position.set(
        envOpenPos ? -1.25 : -0.96,
        envOpenPos ? 0.52 : 0.96,
        envOpenPos ? -1.55 : -0.44
      );
      envelopeGroup.rotation.set(0.06, 0.14, 0.32);
      envelopeGroup.scale.setScalar(envOpenPos ? 0.65 : 1);
    }
    scene.add(envelopeGroup);

    const envBodyMat = new THREE.MeshStandardMaterial({
      color: initAtmo.envelopeBody,
      roughness: 0.82,
      metalness: 0.04,
      bumpMap: bumpTex,
      bumpScale: 0.01,
    });
    const envFrontFaceMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.78,
      metalness: 0.05,
      bumpMap: bumpTex,
      bumpScale: 0.012,
    });
    const envLinerMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.72,
      metalness: 0.14,
      bumpMap: bumpTex,
      bumpScale: 0.008,
    });

    // Back envelope wall + decorative inner liner (z = -0.055)
    const envBackWall = new THREE.Mesh(new THREE.BoxGeometry(2.14, 1.50, 0.02), envBodyMat);
    envBackWall.position.z = -0.055;
    envelopeGroup.add(envBackWall);

    const envLinerPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.04, 1.42), envLinerMat);
    envLinerPlane.position.z = -0.043;
    envelopeGroup.add(envLinerPlane);

    // Front pocket wall (z = +0.055) leaving real hollow pocket gap in center
    const envFrontWall = new THREE.Mesh(new THREE.BoxGeometry(2.14, 1.46, 0.02), [
      envBodyMat,
      envBodyMat,
      envBodyMat,
      envBodyMat,
      envFrontFaceMat,
      envBodyMat,
    ]);
    envFrontWall.position.set(0, -0.02, 0.055);
    envelopeGroup.add(envFrontWall);

    const initEnvPal = envelopeStyle ? ENVELOPE_3D_PALETTES[envelopeStyle] : null;
    const envSeamMat = new THREE.LineBasicMaterial({
      color: initEnvPal ? initEnvPal.seam : '#CFE3F6',
      transparent: true,
      opacity: 0.72,
    });
    const envPocketSeamMat = new THREE.LineBasicMaterial({
      color: initEnvPal ? initEnvPal.seam : '#CFE3F6',
      transparent: true,
      opacity: 0.34,
    });
    const pocketSeamGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-1.06, -0.73, 0.012),
      new THREE.Vector3(0, -0.14, 0.012),
      new THREE.Vector3(1.06, -0.73, 0.012),
    ]);
    envFrontWall.add(new THREE.Line(pocketSeamGeo, envPocketSeamMat));

    // Hinged triangular envelope flap (pivots cleanly at top edge y = +0.74, z = +0.064)
    const envFlapPivot = new THREE.Group();
    envFlapPivot.position.set(0, 0.74, 0.064);
    envelopeGroup.add(envFlapPivot);

    const flapShape = new THREE.Shape();
    flapShape.moveTo(-1.05, 0);
    flapShape.lineTo(1.05, 0);
    flapShape.lineTo(0, -0.88);
    flapShape.closePath();
    const flapGeo = new THREE.ShapeGeometry(flapShape);
    const flapUv = flapGeo.getAttribute('uv');
    if (flapUv) {
      for (let i = 0; i < flapUv.count; i += 1) {
        const x = flapUv.getX(i);
        const y = flapUv.getY(i);
        flapUv.setXY(i, (x + 1.05) / 2.1, (y + 0.88) / 0.88);
      }
      flapUv.needsUpdate = true;
    }
    const envFlapMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.76,
      metalness: 0.06,
      bumpMap: bumpTex,
      bumpScale: 0.008,
      side: THREE.DoubleSide,
    });
    const envFlapMesh = new THREE.Mesh(flapGeo, envFlapMat);
    envFlapPivot.add(envFlapMesh);

    const flapSeamGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-1.05, 0, 0.004),
      new THREE.Vector3(0, -0.88, 0.004),
      new THREE.Vector3(1.05, 0, 0.004),
    ]);
    envFlapPivot.add(new THREE.Line(flapSeamGeo, envSeamMat));

    // Raised 3D Embossed Wax Seal Group (glides from peeking position to center flap tip during sealing)
    const waxSealGroup = new THREE.Group();
    if (startUnboxClosed) {
      waxSealGroup.position.set(0, -0.10, 0.092);
      waxSealGroup.scale.setScalar(1.06);
    } else {
      waxSealGroup.position.set(-0.34, 0.06, 0.072);
    }
    envelopeGroup.add(waxSealGroup);

    const envSealMat = new THREE.MeshStandardMaterial({
      color: initEnvPal ? initEnvPal.wax : initAtmo.waxSealColor,
      roughness: 0.3,
      metalness: 0.22,
    });
    const sealOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.036, 28), envSealMat);
    sealOuter.rotation.x = Math.PI / 2;
    waxSealGroup.add(sealOuter);

    const sealRim = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.015, 10, 28), envSealMat);
    sealRim.position.z = 0.02;
    waxSealGroup.add(sealRim);

    const envCrestMat = new THREE.MeshStandardMaterial({
      color: initEnvPal ? initEnvPal.seam : '#FFF4D8',
      roughness: 0.28,
      metalness: 0.65,
    });
    const envCrestGroup = new THREE.Group();
    envCrestGroup.position.z = 0.024;
    envCrestGroup.scale.setScalar(startUnboxClosed ? 1 : 0.01);
    waxSealGroup.add(envCrestGroup);

    const starV = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), envCrestMat);
    starV.scale.set(0.42, 1.35, 0.25);
    envCrestGroup.add(starV);
    const starH = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), envCrestMat);
    starH.scale.set(1.35, 0.42, 0.25);
    envCrestGroup.add(starH);
    const starStud = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), envCrestMat);
    starStud.scale.set(1, 1, 0.5);
    starStud.position.z = 0.008;
    envCrestGroup.add(starStud);

    const waxGlowMat = new THREE.SpriteMaterial({
      map: bokehTex,
      color: initEnvPal ? initEnvPal.seam : initAtmo.fairyLightHex,
      transparent: true,
      opacity: startUnboxClosed ? 0.35 : 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const waxGlowSprite = new THREE.Sprite(waxGlowMat);
    waxGlowSprite.position.set(0, -0.10, 0.085);
    waxGlowSprite.scale.setScalar(0.75);
    waxGlowSprite.visible = startUnboxClosed;
    envelopeGroup.add(waxGlowSprite);

    const pressHaloMat = new THREE.MeshBasicMaterial({
      color: initEnvPal ? initEnvPal.seam : initAtmo.fairyLightHex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const pressHaloMesh = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.275, 48), pressHaloMat);
    pressHaloMesh.position.set(0, -0.10, 0.095);
    pressHaloMesh.visible = false;
    envelopeGroup.add(pressHaloMesh);

    // 3D Brass Wax Seal Stamp hovering in angled 3/4 craft pose during 'ready'
    const brassStampGroup = new THREE.Group();
    brassStampGroup.position.set(0.14, -0.02, 0.58);
    brassStampGroup.rotation.set(0.36, -0.34, -0.22);
    brassStampGroup.visible = false;
    envelopeGroup.add(brassStampGroup);

    const brassMat = new THREE.MeshStandardMaterial({
      color: '#E6C275',
      roughness: 0.24,
      metalness: 0.85,
    });
    const woodMat = new THREE.MeshStandardMaterial({
      color: '#5C3118',
      roughness: 0.42,
      metalness: 0.08,
    });
    const stampHead = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.09, 28), brassMat);
    stampHead.rotation.x = Math.PI / 2;
    brassStampGroup.add(stampHead);
    const stampCollar = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.016, 10, 24), brassMat);
    stampCollar.position.z = 0.048;
    brassStampGroup.add(stampCollar);
    const stampNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.082, 0.17, 18), brassMat);
    stampNeck.rotation.x = Math.PI / 2;
    stampNeck.position.z = 0.12;
    brassStampGroup.add(stampNeck);
    const stampHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.056, 0.32, 18), woodMat);
    stampHandle.rotation.x = Math.PI / 2;
    stampHandle.position.z = 0.34;
    brassStampGroup.add(stampHandle);
    const stampPommel = new THREE.Mesh(new THREE.SphereGeometry(0.098, 18, 14), woodMat);
    stampPommel.scale.set(1, 1, 0.72);
    stampPommel.position.z = 0.50;
    brassStampGroup.add(stampPommel);

    // 3D Shockwave Ring & 48-Particle Stardust Burst on heavy stamp impact
    const shockwaveMat = new THREE.MeshBasicMaterial({
      color: '#F5DFB0',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const shockwaveMesh = new THREE.Mesh(new THREE.RingGeometry(0.245, 0.262, 48), shockwaveMat);
    shockwaveMesh.position.set(0, -0.02, 0.25);
    shockwaveMesh.visible = false;
    scene.add(shockwaveMesh);

    const burstCount = 48;
    const burstPositions = new Float32Array(burstCount * 3);
    const burstDirs = new Float32Array(burstCount * 3);
    for (let i = 0; i < burstCount; i += 1) {
      const a = (i / burstCount) * Math.PI * 2 + (i % 3) * 0.2;
      const spd = 0.75 + (i % 5) * 0.28;
      burstDirs[i * 3] = Math.cos(a) * spd;
      burstDirs[i * 3 + 1] = Math.sin(a) * spd;
      burstDirs[i * 3 + 2] = 0.25 + (i % 4) * 0.18;
    }
    const burstGeo = new THREE.BufferGeometry();
    burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPositions, 3));
    const burstMat = new THREE.PointsMaterial({
      color: '#FFE9AC',
      size: 0.085,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const burstPoints = new THREE.Points(burstGeo, burstMat);
    burstPoints.position.set(0, -0.02, 0.26);
    burstPoints.visible = false;
    scene.add(burstPoints);

    // 3D Shattering Wax Shards (physical burst when breaking wax seal on unbox)
    const waxShardsGroup = new THREE.Group();
    waxShardsGroup.position.set(0, -0.02, 0.36);
    waxShardsGroup.visible = false;
    scene.add(waxShardsGroup);

    const waxShards: Array<{
      mesh: THREE.Mesh;
      vx: number;
      vy: number;
      vz: number;
      rx: number;
      ry: number;
      rz: number;
    }> = [];
    for (let i = 0; i < 10; i += 1) {
      const shardGeo = new THREE.DodecahedronGeometry(0.068, 0);
      const shardMat = i % 3 === 0 ? envCrestMat : envSealMat;
      const mesh = new THREE.Mesh(shardGeo, shardMat);
      mesh.scale.set(
        0.85 + (i % 3) * 0.28,
        0.58 + ((i + 1) % 3) * 0.24,
        0.34 + (i % 2) * 0.18
      );
      waxShardsGroup.add(mesh);
      const angle = (i / 10) * Math.PI * 2 + (i % 2) * 0.25;
      const speed = 1.15 + (i % 4) * 0.34;
      waxShards.push({
        mesh,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed + 0.55,
        vz: 0.75 + (i % 3) * 0.42,
        rx: (i % 2 === 0 ? 1 : -1) * (5.5 + i * 0.6),
        ry: (i % 3 === 0 ? -1 : 1) * (4.8 + i * 0.5),
        rz: (i % 2 === 0 ? -1 : 1) * (6.2 + i * 0.4),
      });
    }

    // Book Root Group
    const bookGroup = new THREE.Group();
    if (startUnboxClosed) {
      bookGroup.visible = false;
      bookGroup.position.set(0, 0.08 + 0.682, 0);
      bookGroup.rotation.set(0, 0, -Math.PI / 2);
      bookGroup.scale.setScalar(0.62);
    } else {
      bookGroup.position.x = isOpenRef.current ? 0 : -PAGE_W / 2;
    }
    scene.add(bookGroup);

    const edgeMat = new THREE.MeshStandardMaterial({
      color: initAtmo.edgeColor,
      roughness: 0.28,
      metalness: 0.55,
      bumpMap: bumpTex,
      bumpScale: 0.006,
    });

    const backCoverMat = new THREE.MeshStandardMaterial({
      color: initAtmo.backCoverColor,
      roughness: 0.76,
      metalness: 0.08,
      bumpMap: bumpTex,
      bumpScale: 0.012,
    });

    const frontMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.68,
      metalness: 0.06,
      bumpMap: bumpTex,
      bumpScale: 0.009,
    });

    const insideLeftMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.85,
      metalness: 0.02,
      bumpMap: bumpTex,
      bumpScale: 0.012,
    });

    const insideRightMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.85,
      metalness: 0.02,
      bumpMap: bumpTex,
      bumpScale: 0.012,
    });

    // Right Page Leaf
    const rightPivot = new THREE.Group();
    rightPivot.rotation.y = isOpenRef.current ? -Math.PI * 0.09 : 0;
    bookGroup.add(rightPivot);

    const pageGeo = new THREE.BoxGeometry(PAGE_W, PAGE_H, PAGE_T);
    const rightMesh = new THREE.Mesh(pageGeo, [
      edgeMat,
      edgeMat,
      edgeMat,
      edgeMat,
      insideRightMat,
      backCoverMat,
    ]);
    rightMesh.position.set(PAGE_W / 2, 0, -PAGE_T * 0.55);
    rightPivot.add(rightMesh);

    // Left Cover Leaf
    const leftPivot = new THREE.Group();
    leftPivot.rotation.y = isOpenRef.current ? -Math.PI * 0.91 : 0;
    bookGroup.add(leftPivot);

    const leftMesh = new THREE.Mesh(pageGeo, [
      edgeMat,
      edgeMat,
      edgeMat,
      edgeMat,
      frontMat,
      insideLeftMat,
    ]);
    leftMesh.position.set(PAGE_W / 2, 0, PAGE_T * 0.55);
    leftPivot.add(leftMesh);

    // Ultra-fine Chamfered Edge Foil Rails (no chunky frame)
    const foilUniforms = {
      uTime: { value: 0 },
      uHover: { value: 0 },
      uColorDark: { value: new THREE.Color(...initAtmo.foilColorDark) },
      uColorMid: { value: new THREE.Color(...initAtmo.foilColorMid) },
      uColorHi: { value: new THREE.Color(...initAtmo.foilColorHi) },
    };
    const foilShaderMat = new THREE.ShaderMaterial({
      vertexShader: FOIL_VERTEX_SHADER,
      fragmentShader: FOIL_FRAGMENT_SHADER,
      uniforms: foilUniforms,
    });

    const foilGroup = new THREE.Group();
    const stripThick = 0.015;
    const stripDepth = 0.012;
    const frameW = PAGE_W - 0.025;
    const frameH = PAGE_H - 0.025;
    const zRail = FRONT_SURFACE_Z + stripDepth / 2 - 0.002;

    const topBar = new THREE.Mesh(new THREE.BoxGeometry(frameW, stripThick, stripDepth), foilShaderMat);
    topBar.position.set(PAGE_W / 2, frameH / 2, zRail);
    const bottomBar = new THREE.Mesh(new THREE.BoxGeometry(frameW, stripThick, stripDepth), foilShaderMat);
    bottomBar.position.set(PAGE_W / 2, -frameH / 2, zRail);
    const leftBar = new THREE.Mesh(new THREE.BoxGeometry(stripThick, frameH, stripDepth), foilShaderMat);
    leftBar.position.set(PAGE_W / 2 - frameW / 2, 0, zRail);
    const rightBar = new THREE.Mesh(new THREE.BoxGeometry(stripThick, frameH, stripDepth), foilShaderMat);
    rightBar.position.set(PAGE_W / 2 + frameW / 2, 0, zRail);
    foilGroup.add(topBar, bottomBar, leftBar, rightBar);
    leftPivot.add(foilGroup);

    // Pearl / Champagne Shimmer GLSL Overlay Plane
    const shimmerUniforms = {
      uTime: { value: 0 },
      uHover: { value: 0 },
      uTint: { value: new THREE.Color(...initAtmo.foilColorHi) },
    };
    const shimmerMat = new THREE.ShaderMaterial({
      vertexShader: FOIL_VERTEX_SHADER,
      fragmentShader: SHIMMER_FRAGMENT_SHADER,
      uniforms: shimmerUniforms,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const shimmerPlane = new THREE.Mesh(new THREE.PlaneGeometry(PAGE_W, PAGE_H), shimmerMat);
    shimmerPlane.position.set(PAGE_W / 2, 0, FRONT_SURFACE_Z + 0.004);
    leftPivot.add(shimmerPlane);

    // 3D Draped Fairy-Light Garland Along Top of Closed Cover
    const fairyGroup = new THREE.Group();
    leftPivot.add(fairyGroup);

    const curvePoints = [
      new THREE.Vector3(0.06, PAGE_H / 2 - 0.06, FRONT_SURFACE_Z + 0.055),
      new THREE.Vector3(0.55, PAGE_H / 2 - 0.25, FRONT_SURFACE_Z + 0.088),
      new THREE.Vector3(1.12, PAGE_H / 2 - 0.10, FRONT_SURFACE_Z + 0.072),
      new THREE.Vector3(1.68, PAGE_H / 2 - 0.27, FRONT_SURFACE_Z + 0.092),
      new THREE.Vector3(PAGE_W - 0.06, PAGE_H / 2 - 0.14, FRONT_SURFACE_Z + 0.058),
    ];
    const fairyCurve = new THREE.CatmullRomCurve3(curvePoints);
    const wireGeo = new THREE.TubeGeometry(fairyCurve, 40, 0.0085, 6, false);
    const fairyWireMat = new THREE.MeshStandardMaterial({
      color: initAtmo.fairyWireColor,
      roughness: 0.35,
      metalness: 0.72,
    });
    const wireMesh = new THREE.Mesh(wireGeo, fairyWireMat);
    fairyGroup.add(wireMesh);

    const bulbGeo = new THREE.SphereGeometry(0.032, 12, 12);
    const fairyBulbMats: THREE.MeshStandardMaterial[] = [];
    const fairyHaloSprites: Array<{ sprite: THREE.Sprite; phase: number }> = [];
    const bulbTs = [0.1, 0.24, 0.39, 0.54, 0.68, 0.82, 0.94];

    bulbTs.forEach((t, idx) => {
      const pt = fairyCurve.getPoint(t);
      const bColor = initAtmo.fairyBulbColors[idx % 2];
      const bulbMat = new THREE.MeshStandardMaterial({
        color: bColor,
        emissive: bColor,
        emissiveIntensity: 1.5,
        roughness: 0.2,
      });
      fairyBulbMats.push(bulbMat);
      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.set(pt.x, pt.y - 0.025, pt.z + 0.008);
      fairyGroup.add(bulb);

      const haloMat = new THREE.SpriteMaterial({
        map: bokehTex,
        color: bColor,
        transparent: true,
        opacity: 0.68,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const halo = new THREE.Sprite(haloMat);
      halo.position.copy(bulb.position);
      halo.scale.setScalar(0.24);
      fairyGroup.add(halo);
      fairyHaloSprites.push({ sprite: halo, phase: idx * 0.95 });
    });

    const fairyLight = new THREE.PointLight(initAtmo.fairyLightHex, 0.9, 5.2);
    fairyLight.position.set(PAGE_W / 2, PAGE_H * 0.34, FRONT_SURFACE_Z + 0.72);
    leftPivot.add(fairyLight);

    // Container for 3D Floating Die-Cut Stickers on Front Cover
    const stickerGroup = new THREE.Group();
    leftPivot.add(stickerGroup);
    const stickerTexCache = new Map<string, THREE.Texture>();

    // 4-Layer 3D Pop-Up Paper-Cut Shadow Box on Inside-Left Page
    const insideReliefGroup = new THREE.Group();
    insideReliefGroup.visible = initSpreadOpen;
    leftPivot.add(insideReliefGroup);

    const insideArtShadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: initSpreadOpen ? 0.26 : 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const insideArtShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.56, 1.92),
      insideArtShadowMat
    );
    insideArtShadow.position.set(PAGE_W / 2 - 0.02, 0.12, INSIDE_LEFT_SURFACE_Z - 0.004);
    insideReliefGroup.add(insideArtShadow);

    const insideArtEdgeMat = new THREE.MeshStandardMaterial({
      color: '#F5ECE0',
      roughness: 0.72,
      metalness: 0.06,
      bumpMap: bumpTex,
      bumpScale: 0.008,
    });
    const insideArtMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.65,
      metalness: 0.04,
      bumpMap: bumpTex,
      bumpScale: 0.006,
    });
    const insideArtMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, 1.76, 0.016),
      [
        insideArtEdgeMat,
        insideArtEdgeMat,
        insideArtEdgeMat,
        insideArtEdgeMat,
        insideArtMat,
        insideArtEdgeMat,
      ]
    );
    // Rotate +pi around Y so face 4 (+z) points outward from inside-left (-z) upright toward the reader
    insideArtMesh.rotation.y = Math.PI;
    insideArtMesh.position.set(
      PAGE_W / 2,
      0.14,
      initSpreadOpen ? INSIDE_LEFT_SURFACE_Z - 0.016 : INSIDE_LEFT_SURFACE_Z - 0.006
    );
    insideReliefGroup.add(insideArtMesh);

    const insideBoxGlowMat = new THREE.SpriteMaterial({
      map: bokehTex,
      color: INSIDE_GLOW_HEX[atmosphereRef.current],
      transparent: true,
      opacity: initSpreadOpen ? 0.28 : 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const insideBoxGlowSprite = new THREE.Sprite(insideBoxGlowMat);
    insideBoxGlowSprite.position.set(PAGE_W / 2, 0.22, INSIDE_LEFT_SURFACE_Z - 0.036);
    insideBoxGlowSprite.scale.set(1.5, 1.7, 1);
    insideReliefGroup.add(insideBoxGlowSprite);

    const insideMidCutoutMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      transparent: true,
      alphaTest: 0.02,
      roughness: 0.78,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    const insideMidCutoutMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.44, 1.78),
      insideMidCutoutMat
    );
    insideMidCutoutMesh.rotation.y = Math.PI;
    insideMidCutoutMesh.position.set(
      PAGE_W / 2,
      0.14,
      initSpreadOpen ? INSIDE_LEFT_SURFACE_Z - 0.072 : INSIDE_LEFT_SURFACE_Z - 0.008
    );
    insideReliefGroup.add(insideMidCutoutMesh);

    const insideArchFrameMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      transparent: true,
      alphaTest: 0.02,
      roughness: 0.68,
      metalness: 0.14,
      bumpMap: bumpTex,
      bumpScale: 0.005,
      side: THREE.DoubleSide,
    });
    const insideArchFrameMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.54, 1.90),
      insideArchFrameMat
    );
    insideArchFrameMesh.rotation.y = Math.PI;
    insideArchFrameMesh.position.set(
      PAGE_W / 2,
      0.14,
      initSpreadOpen ? INSIDE_LEFT_SURFACE_Z - 0.142 : INSIDE_LEFT_SURFACE_Z - 0.010
    );
    insideReliefGroup.add(insideArchFrameMesh);

    const dustCount = 22;
    const dustPositions = new Float32Array(dustCount * 3);
    const insideDustBaseY = new Float32Array(dustCount);
    for (let i = 0; i < dustCount; i += 1) {
      const dx = PAGE_W / 2 + (((i * 73 + 17) % 100) / 100 - 0.5) * 0.92;
      const dy = -0.42 + (((i * 41 + 29) % 100) / 100) * 1.16;
      const dz = INSIDE_LEFT_SURFACE_Z - 0.042 - ((i * 19) % 10) * 0.012;
      dustPositions[i * 3] = dx;
      dustPositions[i * 3 + 1] = dy;
      dustPositions[i * 3 + 2] = dz;
      insideDustBaseY[i] = dy;
    }
    const insideDustGeo = new THREE.BufferGeometry();
    insideDustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const insideDustMat = new THREE.PointsMaterial({
      map: bokehTex,
      color: INSIDE_GLOW_HEX[atmosphereRef.current],
      size: 0.075,
      transparent: true,
      opacity: initSpreadOpen ? 0.72 : 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const insideDustPoints = new THREE.Points(insideDustGeo, insideDustMat);
    insideReliefGroup.add(insideDustPoints);

    // Physical 3D Tilted Metallic Keepsake Ticket Tucked on Inside-Right Page
    const insideVoucherGroup = new THREE.Group();
    insideVoucherGroup.visible = initSpreadOpen && voucherEnabledRef.current;
    rightPivot.add(insideVoucherGroup);

    const insideVoucherShadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: initSpreadOpen ? 0.24 : 0,
      depthWrite: false,
    });
    const insideVoucherShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.72, 0.64),
      insideVoucherShadowMat
    );
    insideVoucherShadow.position.set(PAGE_W / 2 + 0.02, -0.96, INSIDE_RIGHT_SURFACE_Z + 0.004);
    insideVoucherShadow.rotation.z = -0.048;
    insideVoucherGroup.add(insideVoucherShadow);

    const insideVoucherMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      transparent: true,
      alphaTest: 0.02,
      roughness: 0.28,
      metalness: 0.44,
      bumpMap: bumpTex,
      bumpScale: 0.004,
      side: THREE.DoubleSide,
    });
    const insideVoucherMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.66, 0.58),
      insideVoucherMat
    );
    insideVoucherMesh.position.set(
      PAGE_W / 2,
      initSpreadOpen ? -0.93 : -1.02,
      initSpreadOpen ? INSIDE_RIGHT_SURFACE_Z + 0.048 : INSIDE_RIGHT_SURFACE_Z + 0.008
    );
    insideVoucherMesh.rotation.set(-0.04, 0, -0.048);
    insideVoucherGroup.add(insideVoucherMesh);

    const initHero = isOpenRef.current
      ? { rx: 0.05, ry: 0, rz: 0 }
      : { rx: 0.08, ry: -0.28, rz: -0.032 };

    sceneRefs.current = {
      camera,
      raycaster: new THREE.Raycaster(),
      pointerNdc: new THREE.Vector2(),
      ambient,
      keyLight,
      rimLight,
      bounceLight,
      fairyLight,
      insideGlowLight,
      bookGroup,
      leftPivot,
      rightPivot,
      leftMesh,
      rightMesh,
      shadowMesh,
      foilGroup,
      foilUniforms,
      shimmerUniforms,
      edgeMat,
      frontMat,
      insideLeftMat,
      insideRightMat,
      insideArtMat,
      backCoverMat,
      fairyWireMat,
      fairyBulbMats,
      fairyHaloSprites,
      stickerGroup,
      stickerTexCache,
      envelopeGroup,
      envFlapPivot,
      waxSealGroup,
      envCrestGroup,
      waxShardsGroup,
      waxShards,
      brassStampGroup,
      bloomEffect,
      chromaEffect,
      waxGlowSprite,
      pressHaloMesh,
      pressHaloMat,
      shockwaveMesh,
      shockwaveMat,
      burstPoints,
      burstMat,
      burstDirs,
      envBodyMat,
      envFrontFaceMat,
      envFlapMat,
      envLinerMat,
      envSealMat,
      envCrestMat,
      envSeamMat,
      envPocketSeamMat,
      insideReliefGroup,
      insideArtMesh,
      insideMidCutoutMesh,
      insideMidCutoutMat,
      insideArchFrameMesh,
      insideArchFrameMat,
      insideBoxGlowSprite,
      insideDustPoints,
      insideDustMat,
      insideDustBaseY,
      insideArtShadowMat,
      insideVoucherGroup,
      insideVoucherMesh,
      insideVoucherMat,
      insideVoucherShadowMat,
      bokehGroup,
      bokehItems,
      heroPose: initHero,
      hoverOffset: { rx: 0, ry: 0 },
      dragOffset: { rx: 0, ry: 0 },
      gyroOffset: { rx: 0, ry: 0 },
      size: { w: width, h: height },
    };

    if (startUnboxClosed) {
      gsap.fromTo(
        envelopeGroup.position,
        { y: -0.28 },
        { y: 0.08, duration: 0.75, ease: 'power3.out' }
      );
      gsap.fromTo(
        envelopeGroup.scale,
        { x: 0.94, y: 0.94, z: 0.94 },
        { x: 1.24, y: 1.24, z: 1.24, duration: 0.75, ease: 'power3.out' }
      );
    } else if (startSent) {
      bookGroup.visible = false;
      envelopeGroup.visible = false;
      shadowMesh.scale.set(0.01, 0.01, 1);
    } else {
      gsap.fromTo(
        bookGroup.position,
        { y: -0.35 },
        { y: 0, duration: 0.9, ease: 'power3.out' }
      );
    }

    let rafId = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      const elapsed = clock.getElapsedTime();
      foilUniforms.uTime.value = elapsed;
      shimmerUniforms.uTime.value = elapsed;

      const refs = sceneRefs.current;
      if (refs) {
        const phase = sealPhaseRef.current;
        if (phase === 'idle') {
          const floatY = Math.sin(elapsed * 1.45) * 0.032;
          refs.bookGroup.position.y += (floatY - refs.bookGroup.position.y) * 0.08;

          const targetRx =
            refs.heroPose.rx +
            refs.dragOffset.rx +
            refs.hoverOffset.rx +
            refs.gyroOffset.rx +
            Math.sin(elapsed * 0.9) * 0.015;
          const targetRy =
            refs.heroPose.ry +
            refs.dragOffset.ry +
            refs.hoverOffset.ry +
            refs.gyroOffset.ry +
            Math.cos(elapsed * 0.72) * 0.022;
          const targetRz = refs.heroPose.rz;

          refs.bookGroup.rotation.x += (targetRx - refs.bookGroup.rotation.x) * 0.12;
          refs.bookGroup.rotation.y += (targetRy - refs.bookGroup.rotation.y) * 0.12;
          refs.bookGroup.rotation.z += (targetRz - refs.bookGroup.rotation.z) * 0.12;

          // Subtle peeking envelope parallax response
          refs.envelopeGroup.rotation.y =
            0.14 + (refs.dragOffset.ry + refs.hoverOffset.ry + refs.gyroOffset.ry) * 0.25;
          refs.envelopeGroup.rotation.x =
            0.06 + (refs.dragOffset.rx + refs.hoverOffset.rx + refs.gyroOffset.rx) * 0.2;

          // Gently drift 3D stardust motes inside opened shadow box
          if (isOpenRef.current && refs.insideReliefGroup.visible) {
            const dustAttr = refs.insideDustPoints.geometry.getAttribute(
              'position'
            ) as THREE.BufferAttribute;
            for (let i = 0; i < refs.insideDustBaseY.length; i += 1) {
              const offset = ((elapsed * (0.08 + (i % 4) * 0.02) + i * 0.13) % 1.18);
              let ny = refs.insideDustBaseY[i] + offset;
              if (ny > 0.78) ny -= 1.20;
              dustAttr.setY(i, ny);
            }
            dustAttr.needsUpdate = true;
            refs.insideBoxGlowSprite.material.opacity = 0.24 + Math.sin(elapsed * 1.8) * 0.05;
          }
        } else if (phase === 'ready' || phase === 'sealed') {
          const lift = phase === 'sealed' ? swipeLiftRef.current.value : 0;
          const targetEnvY = 0.08 + lift * 1.25 + Math.sin(elapsed * 1.35) * 0.02;
          refs.envelopeGroup.position.y += (targetEnvY - refs.envelopeGroup.position.y) * 0.14;
          const targetEnvZ = 0.06 + lift * 0.35;
          if (phase === 'sealed' && lift > 0.01) {
            refs.envelopeGroup.position.z += (targetEnvZ - refs.envelopeGroup.position.z) * 0.16;
          }
          const targetEnvRx =
            0.06 - lift * 0.34 + refs.dragOffset.rx + refs.hoverOffset.rx + refs.gyroOffset.rx * 0.7;
          const targetEnvRy =
            (refs.dragOffset.ry + refs.hoverOffset.ry + refs.gyroOffset.ry * 0.8) * 0.85 +
            Math.cos(elapsed * 0.8) * 0.03;
          refs.envelopeGroup.rotation.x += (targetEnvRx - refs.envelopeGroup.rotation.x) * 0.14;
          refs.envelopeGroup.rotation.y += (targetEnvRy - refs.envelopeGroup.rotation.y) * 0.14;

          if (phase === 'ready') {
            const p = sealHoldProgressRef.current;
            const targetStampZ = 0.58 - p * 0.44;
            const targetStampX = 0.14 * (1 - p);
            const targetStampY = -0.02 - p * 0.08;
            const tremor = p > 0.05 ? Math.sin(elapsed * 42) * 0.012 * p : 0;
            refs.brassStampGroup.position.z += (targetStampZ - refs.brassStampGroup.position.z) * 0.26;
            refs.brassStampGroup.position.x += (targetStampX + tremor - refs.brassStampGroup.position.x) * 0.24;
            refs.brassStampGroup.position.y +=
              (targetStampY + Math.cos(elapsed * 1.8) * (0.018 * (1 - p)) - refs.brassStampGroup.position.y) * 0.24;

            const targetRx = 0.36 * (1 - p * 0.88);
            const targetRy = -0.34 * (1 - p * 0.88);
            const targetRz = -0.22 * (1 - p);
            refs.brassStampGroup.rotation.x += (targetRx - refs.brassStampGroup.rotation.x) * 0.22;
            refs.brassStampGroup.rotation.y += (targetRy - refs.brassStampGroup.rotation.y) * 0.22;
            refs.brassStampGroup.rotation.z += (targetRz - refs.brassStampGroup.rotation.z) * 0.22;
            refs.waxSealGroup.scale.setScalar(1 + p * 0.14);

            refs.waxGlowSprite.visible = true;
            refs.waxGlowSprite.material.opacity = 0.28 + p * 0.65 + Math.sin(elapsed * 3.2) * 0.06;
            refs.waxGlowSprite.scale.setScalar(0.65 + p * 0.55);

            refs.pressHaloMesh.visible = p > 0.02;
            refs.pressHaloMesh.scale.setScalar(1.4 - p * 0.45);
            refs.pressHaloMat.opacity = p * 0.85;
          }
        } else if (phase === 'unbox-closed') {
          const targetEnvY = 0.08 + Math.sin(elapsed * 1.4) * 0.028;
          refs.envelopeGroup.position.y += (targetEnvY - refs.envelopeGroup.position.y) * 0.1;
          const targetEnvRx = 0.06 + refs.dragOffset.rx + refs.hoverOffset.rx + refs.gyroOffset.rx * 0.75;
          const targetEnvRy =
            (refs.dragOffset.ry + refs.hoverOffset.ry + refs.gyroOffset.ry * 0.85) * 0.9 +
            Math.cos(elapsed * 0.85) * 0.035;
          refs.envelopeGroup.rotation.x += (targetEnvRx - refs.envelopeGroup.rotation.x) * 0.12;
          refs.envelopeGroup.rotation.y += (targetEnvRy - refs.envelopeGroup.rotation.y) * 0.12;
          refs.waxGlowSprite.visible = true;
          refs.waxGlowSprite.material.opacity = 0.32 + Math.sin(elapsed * 2.6) * 0.14;
          refs.waxGlowSprite.scale.setScalar(0.72 + Math.sin(elapsed * 2.6) * 0.12);
        }

        // Twinkle fairy lights smoothly
        refs.fairyHaloSprites.forEach((h, idx) => {
          const pulse = 0.72 + Math.sin(elapsed * 2.4 + h.phase) * 0.28;
          h.sprite.scale.setScalar(0.20 + pulse * 0.07);
          const mat = refs.fairyBulbMats[idx];
          if (mat) mat.emissiveIntensity = 1.0 + pulse * 0.85;
        });

        // Breathe & drift bokeh orbs with depth parallax
        const px = refs.dragOffset.ry + refs.hoverOffset.ry + refs.gyroOffset.ry;
        const py = refs.dragOffset.rx + refs.hoverOffset.rx + refs.gyroOffset.rx;
        refs.bokehItems.forEach((b) => {
          b.sprite.position.x = b.basePos.x + Math.sin(elapsed * b.speed + b.phase) * 0.12 - px * b.parallax;
          b.sprite.position.y = b.basePos.y + Math.cos(elapsed * (b.speed * 0.85) + b.phase) * 0.1 + py * b.parallax;
          const s = b.baseScale * (0.9 + Math.sin(elapsed * 1.3 + b.phase) * 0.12);
          b.sprite.scale.setScalar(s);
        });
      }

      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    const onDeviceOrientation = (ev: DeviceOrientationEvent) => {
      const refs = sceneRefs.current;
      if (!refs || ev.gamma === null || ev.beta === null) return;
      const ry = Math.max(-0.16, Math.min(0.16, (ev.gamma / 42) * 0.16));
      const rx = Math.max(-0.14, Math.min(0.14, ((ev.beta - 38) / 42) * 0.14));
      refs.gyroOffset.ry += (ry - refs.gyroOffset.ry) * 0.15;
      refs.gyroOffset.rx += (rx - refs.gyroOffset.rx) * 0.15;
    };
    window.addEventListener('deviceorientation', onDeviceOrientation, { passive: true });

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || !sceneRefs.current) return;
      const rw = Math.max(260, entry.contentRect.width);
      const rh = Math.max(320, entry.contentRect.height);
      sceneRefs.current.size = { w: rw, h: rh };
      camera.aspect = rw / rh;
      camera.updateProjectionMatrix();
      renderer.setSize(rw, rh);
      composer?.setSize(rw, rh, false);
      if (sealPhaseRef.current === 'unbox-opening') return;
      const targetZ =
        sealPhaseRef.current === 'idle'
          ? getTargetCameraZ(isOpenRef.current, rw, rh)
          : Math.max(4.65, getTargetCameraZ(false, rw, rh) - 0.55);
      gsap.to(camera.position, {
        z: targetZ,
        duration: 0.4,
        ease: 'power2.out',
      });
    });
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('deviceorientation', onDeviceOrientation);
      resizeObserver.disconnect();
      holdTweenRef.current?.kill();
      gsap.killTweensOf([
        swipeLiftRef.current,
        bookGroup.position,
        bookGroup.rotation,
        bookGroup.scale,
        leftPivot.rotation,
        rightPivot.rotation,
        camera.position,
        shadowMesh.scale,
        envelopeGroup.position,
        envelopeGroup.rotation,
        envelopeGroup.scale,
        envFlapPivot.position,
        envFlapPivot.rotation,
        waxSealGroup.position,
        waxSealGroup.scale,
        envCrestGroup.scale,
        brassStampGroup.position,
        brassStampGroup.rotation,
        pressHaloMesh.scale,
        pressHaloMat,
        waxGlowSprite.scale,
        waxGlowSprite.material,
        shockwaveMesh.scale,
        shockwaveMat,
        burstMat,
        insideArtMesh.position,
        insideMidCutoutMesh.position,
        insideArchFrameMesh.position,
        insideBoxGlowSprite.material,
        insideDustMat,
        insideGlowLight,
        insideArtShadowMat,
        insideVoucherMesh.position,
        insideVoucherShadowMat,
      ]);
      if (bloomEffect) gsap.killTweensOf(bloomEffect);
      if (chromaEffect) gsap.killTweensOf(chromaEffect.offset);

      sceneRefs.current?.frontTex?.dispose();
      sceneRefs.current?.insideLeftTex?.dispose();
      sceneRefs.current?.insideRightTex?.dispose();
      sceneRefs.current?.insideArtTex?.dispose();
      sceneRefs.current?.insideMidCutoutTex?.dispose();
      sceneRefs.current?.insideArchFrameTex?.dispose();
      sceneRefs.current?.insideVoucherTex?.dispose();
      sceneRefs.current?.envFrontTex?.dispose();
      sceneRefs.current?.envFlapTex?.dispose();
      sceneRefs.current?.envLinerTex?.dispose();
      stickerTexCache.forEach((tex) => tex.dispose());
      stickerTexCache.clear();

      bumpTex.dispose();
      shadowTex.dispose();
      bokehTex.dispose();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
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

  // 2. Sync 3D Scene Atmosphere Lighting, Envelope Style, Fairy Lights & Bokeh
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    const cfg = ATMOSPHERE_3D[atmosphere];
    const envPal = envelopeStyle ? ENVELOPE_3D_PALETTES[envelopeStyle] : null;

    refs.ambient.color.set(cfg.ambientColor);
    refs.ambient.intensity = cfg.ambientIntensity;
    refs.keyLight.color.set(cfg.keyLightHex);
    refs.keyLight.intensity = cfg.keyLightIntensity;
    refs.rimLight.color.set(cfg.rimLightHex);
    refs.rimLight.intensity = cfg.rimLightIntensity;
    refs.bounceLight.color.set(cfg.bounceLightHex);
    refs.fairyLight.color.set(cfg.fairyLightHex);
    refs.insideGlowLight.color.set(INSIDE_GLOW_HEX[atmosphere]);
    refs.insideBoxGlowSprite.material.color.set(INSIDE_GLOW_HEX[atmosphere]);
    refs.insideDustMat.color.set(INSIDE_GLOW_HEX[atmosphere]);

    refs.edgeMat.color.set(cfg.edgeColor);
    refs.backCoverMat.color.set(cfg.backCoverColor);
    refs.fairyWireMat.color.set(cfg.fairyWireColor);
    refs.envBodyMat.color.set(envPal ? envPal.body : cfg.envelopeBody);
    refs.envSealMat.color.set(envPal ? envPal.wax : cfg.waxSealColor);
    refs.envSeamMat.color.set(envPal ? envPal.seam : '#CFE3F6');
    refs.envPocketSeamMat.color.set(envPal ? envPal.seam : '#CFE3F6');
    refs.envCrestMat.color.set(envPal ? envPal.seam : '#FFF4D8');
    refs.pressHaloMat.color.set(envPal ? envPal.seam : cfg.fairyLightHex);
    refs.waxGlowSprite.material.color.set(envPal ? envPal.seam : cfg.fairyLightHex);

    refs.foilUniforms.uColorDark.value.setRGB(...cfg.foilColorDark);
    refs.foilUniforms.uColorMid.value.setRGB(...cfg.foilColorMid);
    refs.foilUniforms.uColorHi.value.setRGB(...cfg.foilColorHi);
    refs.shimmerUniforms.uTint.value.setRGB(...cfg.foilColorHi);

    refs.fairyBulbMats.forEach((m, idx) => {
      const col = cfg.fairyBulbColors[idx % 2];
      m.color.set(col);
      m.emissive.set(col);
    });
    refs.fairyHaloSprites.forEach((h, idx) => {
      h.sprite.material.color.set(cfg.fairyBulbColors[idx % 2]);
    });
    refs.bokehItems.forEach((b, idx) => {
      b.sprite.material.color.set(cfg.bokehColors[idx % cfg.bokehColors.length]);
    });
  }, [atmosphere, envelopeStyle]);

  // 3. GSAP Timeline: Open/Close 3D Book (runs only when sealPhase === 'idle')
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs || sealPhaseRef.current !== 'idle') return;
    if (justFinishedUnboxRef.current) {
      justFinishedUnboxRef.current = false;
      return;
    }

    const {
      camera,
      bookGroup,
      leftPivot,
      rightPivot,
      shadowMesh,
      envelopeGroup,
      insideReliefGroup,
      insideArtMesh,
      insideMidCutoutMesh,
      insideArchFrameMesh,
      insideBoxGlowSprite,
      insideDustMat,
      insideGlowLight,
      insideArtShadowMat,
      insideVoucherGroup,
      insideVoucherMesh,
      insideVoucherShadowMat,
      heroPose,
      size,
    } = refs;
    const targetCamZ = getTargetCameraZ(isOpen, size.w, size.h);

    const tl = gsap.timeline({
      defaults: { duration: 1.05, ease: 'power3.inOut' },
    });

    if (isOpen) {
      insideReliefGroup.visible = true;
      insideVoucherGroup.visible = voucherEnabledRef.current;
      tl.to(leftPivot.rotation, { y: -Math.PI * 0.91 }, 0)
        .to(rightPivot.rotation, { y: -Math.PI * 0.09 }, 0)
        .to(bookGroup.position, { x: 0 }, 0)
        .to(heroPose, { rx: 0.05, ry: 0, rz: 0 }, 0)
        .to(camera.position, { z: targetCamZ, y: 0.02 }, 0)
        .to(shadowMesh.scale, { x: 1.55, y: 1.1 }, 0)
        .to(envelopeGroup.position, { x: -1.25, y: 0.52, z: -1.55, duration: 0.72 }, 0)
        .to(envelopeGroup.scale, { x: 0.65, y: 0.65, z: 0.65, duration: 0.72 }, 0)
        .to(insideGlowLight, { intensity: 0.72, duration: 0.8 }, 0.25)
        .fromTo(
          insideArtMesh.position,
          { z: INSIDE_LEFT_SURFACE_Z - 0.006 },
          { z: INSIDE_LEFT_SURFACE_Z - 0.016, duration: 0.68, ease: 'power3.out' },
          0.28
        )
        .fromTo(
          insideMidCutoutMesh.position,
          { z: INSIDE_LEFT_SURFACE_Z - 0.008 },
          { z: INSIDE_LEFT_SURFACE_Z - 0.072, duration: 0.72, ease: 'back.out(1.5)' },
          0.36
        )
        .fromTo(
          insideArchFrameMesh.position,
          { z: INSIDE_LEFT_SURFACE_Z - 0.010 },
          { z: INSIDE_LEFT_SURFACE_Z - 0.142, duration: 0.78, ease: 'back.out(1.5)' },
          0.40
        )
        .to(insideArtShadowMat, { opacity: 0.26, duration: 0.68 }, 0.32)
        .to(insideBoxGlowSprite.material, { opacity: 0.28, duration: 0.68 }, 0.36)
        .to(insideDustMat, { opacity: 0.72, duration: 0.72 }, 0.44);

      if (voucherEnabledRef.current) {
        tl.fromTo(
          insideVoucherMesh.position,
          { y: -1.02, z: INSIDE_RIGHT_SURFACE_Z + 0.008 },
          { y: -0.93, z: INSIDE_RIGHT_SURFACE_Z + 0.048, duration: 0.68, ease: 'back.out(1.4)' },
          0.42
        ).to(insideVoucherShadowMat, { opacity: 0.24, duration: 0.6 }, 0.42);
      }
    } else {
      tl.to(insideArtMesh.position, { z: INSIDE_LEFT_SURFACE_Z - 0.006, duration: 0.26, ease: 'power2.in' }, 0)
        .to(insideMidCutoutMesh.position, { z: INSIDE_LEFT_SURFACE_Z - 0.008, duration: 0.24, ease: 'power2.in' }, 0)
        .to(insideArchFrameMesh.position, { z: INSIDE_LEFT_SURFACE_Z - 0.010, duration: 0.22, ease: 'power2.in' }, 0)
        .to(insideBoxGlowSprite.material, { opacity: 0, duration: 0.2 }, 0)
        .to(insideDustMat, { opacity: 0, duration: 0.2 }, 0)
        .to(insideGlowLight, { intensity: 0, duration: 0.35 }, 0)
        .to(
          insideVoucherMesh.position,
          { y: -1.02, z: INSIDE_RIGHT_SURFACE_Z + 0.008, duration: 0.24, ease: 'power2.in' },
          0
        )
        .to(insideVoucherShadowMat, { opacity: 0, duration: 0.2 }, 0)
        .to(
          insideArtShadowMat,
          {
            opacity: 0,
            duration: 0.24,
            onComplete: () => {
              if (!isOpenRef.current) {
                insideReliefGroup.visible = false;
                insideVoucherGroup.visible = false;
              }
            },
          },
          0
        )
        .to(leftPivot.rotation, { y: 0 }, 0.08)
        .to(rightPivot.rotation, { y: 0 }, 0.08)
        .to(bookGroup.position, { x: -PAGE_W / 2 }, 0.08)
        .to(heroPose, { rx: 0.08, ry: -0.28, rz: -0.032 }, 0.08)
        .to(camera.position, { z: targetCamZ, y: 0 }, 0.08)
        .to(shadowMesh.scale, { x: 1, y: 1 }, 0.08)
        .to(envelopeGroup.position, { x: -0.96, y: 0.96, z: -0.44, duration: 0.85 }, 0.1)
        .to(envelopeGroup.scale, { x: 1, y: 1, z: 1, duration: 0.85 }, 0.1);
    }

    return () => {
      tl.kill();
    };
  }, [isOpen]);

  // 3b. Continuous One-Take 3D Card-into-Envelope & Heavy Wax-Seal Choreography
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    const prevPhase = prevSealPhaseRef.current;
    prevSealPhaseRef.current = sealPhase;

    const {
      camera,
      bookGroup,
      leftPivot,
      rightPivot,
      insideReliefGroup,
      insideArtMesh,
      insideMidCutoutMesh,
      insideArchFrameMesh,
      insideBoxGlowSprite,
      insideDustMat,
      insideGlowLight,
      insideArtShadowMat,
      insideVoucherGroup,
      insideVoucherMesh,
      insideVoucherShadowMat,
      shadowMesh,
      envelopeGroup,
      envFlapPivot,
      waxSealGroup,
      envCrestGroup,
      waxShardsGroup,
      waxShards,
      brassStampGroup,
      bloomEffect,
      chromaEffect,
      waxGlowSprite,
      pressHaloMesh,
      pressHaloMat,
      shockwaveMesh,
      shockwaveMat,
      burstPoints,
      burstMat,
      burstDirs,
      heroPose,
      size,
    } = refs;

    if (sealPhase !== 'ready') {
      holdTweenRef.current?.kill();
    }

    if (sealPhase === 'inserting') {
      envelopeGroup.visible = true;
      swipeLiftRef.current.value = 0;
      waxGlowSprite.visible = false;
      pressHaloMesh.visible = false;
      envCrestGroup.scale.setScalar(0.01);

      const wasOpen = leftPivot.rotation.y < -0.15;
      const tStart = wasOpen ? 0.34 : 0;
      const tl = gsap.timeline({
        onComplete: () => {
          onSealInsertCompleteRef.current?.();
        },
      });

      if (wasOpen) {
        playPageTurnSound();
        tl.to(insideArtMesh.position, { z: INSIDE_LEFT_SURFACE_Z - 0.006, duration: 0.18, ease: 'power2.in' }, 0)
          .to(insideMidCutoutMesh.position, { z: INSIDE_LEFT_SURFACE_Z - 0.008, duration: 0.16, ease: 'power2.in' }, 0)
          .to(insideArchFrameMesh.position, { z: INSIDE_LEFT_SURFACE_Z - 0.010, duration: 0.14, ease: 'power2.in' }, 0)
          .to(insideBoxGlowSprite.material, { opacity: 0, duration: 0.14 }, 0)
          .to(insideDustMat, { opacity: 0, duration: 0.14 }, 0)
          .to(insideGlowLight, { intensity: 0, duration: 0.18 }, 0)
          .to(
            insideVoucherMesh.position,
            { y: -1.02, z: INSIDE_RIGHT_SURFACE_Z + 0.008, duration: 0.16, ease: 'power2.in' },
            0
          )
          .to(insideVoucherShadowMat, { opacity: 0, duration: 0.14 }, 0)
          .to(
            insideArtShadowMat,
            {
              opacity: 0,
              duration: 0.16,
              onComplete: () => {
                insideReliefGroup.visible = false;
                insideVoucherGroup.visible = false;
              },
            },
            0
          )
          .to(leftPivot.rotation, { y: 0, duration: 0.52, ease: 'power3.inOut' }, 0.02)
          .to(rightPivot.rotation, { y: 0, duration: 0.52, ease: 'power3.inOut' }, 0.02);
      } else {
        insideReliefGroup.visible = false;
        insideVoucherGroup.visible = false;
        insideGlowLight.intensity = 0;
      }

      // 1. Glide envelope to center stage & swing flap wide open
      const envCenterY = 0.08;
      tl.to(bookGroup.position, { x: 0, y: envCenterY + 1.88, z: 0, duration: 0.58, ease: 'power3.inOut' }, tStart)
        .to(heroPose, { rx: 0, ry: 0, rz: 0, duration: 0.5, ease: 'power2.inOut' }, tStart)
        .to(bookGroup.rotation, { x: 0, y: 0, z: -Math.PI / 2, duration: 0.58, ease: 'power3.inOut' }, tStart)
        .to(bookGroup.scale, { x: 0.62, y: 0.62, z: 0.62, duration: 0.58, ease: 'power3.inOut' }, tStart)
        .to(envelopeGroup.position, { x: 0, y: envCenterY, z: 0, duration: 0.58, ease: 'power3.inOut' }, tStart)
        .to(envelopeGroup.rotation, { x: 0.06, y: 0, z: 0, duration: 0.58, ease: 'power3.inOut' }, tStart)
        .to(envelopeGroup.scale, { x: 1.22, y: 1.22, z: 1.22, duration: 0.58, ease: 'power3.inOut' }, tStart)
        .to(envFlapPivot.rotation, { x: Math.PI * 0.92, duration: 0.42, ease: 'power2.out' }, tStart + 0.08)
        .to(envFlapPivot.position, { z: -0.052, duration: 0.3, ease: 'power2.out' }, tStart + 0.08)
        .to(waxSealGroup.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.2 }, tStart)
        .to(shadowMesh.scale, { x: 1.15, y: 0.9, duration: 0.48 }, tStart);

      // 2. Slide card physically DOWN into the hollow envelope pocket
      const tSlide = tStart + 0.56;
      tl.call(() => playEnvelopeSlideSound(), [], tSlide)
        .to(bookGroup.position, {
          y: envCenterY + 0.682,
          duration: 0.44,
          ease: 'power2.inOut',
          onComplete: () => {
            bookGroup.visible = false;
          },
        }, tSlide);

      // 3. Fold triangular flap shut, bloom wax seal, poise & auto-charge 3D brass stamp
      const tFlap = tSlide + 0.40;
      const readyCamZ = Math.max(4.65, getTargetCameraZ(false, size.w, size.h) - 0.65);
      tl.call(() => playEnvelopeSlideSound(), [], tFlap)
        .to(envFlapPivot.rotation, { x: 0, duration: 0.42, ease: 'power3.inOut' }, tFlap)
        .to(envFlapPivot.position, { z: 0.064, duration: 0.34, ease: 'power2.inOut' }, tFlap)
        .set(waxSealGroup.position, { x: 0, y: -0.10, z: 0.092 }, tFlap + 0.24)
        .to(waxSealGroup.scale, { x: 1.16, y: 1.16, z: 1.16, duration: 0.3, ease: 'back.out(2)' }, tFlap + 0.25)
        .to(waxSealGroup.scale, { x: 1, y: 1, z: 1, duration: 0.18 }, tFlap + 0.55)
        .set(brassStampGroup, { visible: true }, tFlap + 0.28)
        .set(brassStampGroup.rotation, { x: 0.36, y: -0.34, z: -0.22 }, tFlap + 0.28)
        .fromTo(
          brassStampGroup.position,
          { x: 0.14, y: -0.02, z: 1.25 },
          { x: 0.14, y: -0.02, z: 0.58, duration: 0.34, ease: 'power3.out' },
          tFlap + 0.28
        )
        .to(camera.position, { z: readyCamZ, y: 0, duration: 0.55 }, tFlap)
        .set(waxGlowSprite, { visible: true }, tFlap + 0.44)
        .fromTo(
          waxGlowSprite.scale,
          { x: 0.4, y: 0.4 },
          { x: 0.85, y: 0.85, duration: 0.2, ease: 'power2.out' },
          tFlap + 0.44
        )
        .fromTo(waxGlowSprite.material, { opacity: 0 }, { opacity: 0.45, duration: 0.2 }, tFlap + 0.44)
        .call(() => playWaxChargeTick(2), [], tFlap + 0.72)
        .to(brassStampGroup.rotation, { x: 0.12, y: -0.10, z: -0.06, duration: 0.22, ease: 'power2.inOut' }, tFlap + 0.72)
        .to(brassStampGroup.position, { x: 0.04, y: -0.04, z: 0.66, duration: 0.22, ease: 'power2.out' }, tFlap + 0.72)
        .to(waxGlowSprite.scale, { x: 1.15, y: 1.15, duration: 0.22, ease: 'power2.out' }, tFlap + 0.72)
        .to(waxGlowSprite.material, { opacity: 0.72, duration: 0.22 }, tFlap + 0.72)
        .to(camera.position, { z: readyCamZ - 0.22, duration: 0.22, ease: 'power2.inOut' }, tFlap + 0.72);

      return () => {
        tl.kill();
      };
    }

    if (sealPhase === 'sealed') {
      const targetReadyCamZ = Math.max(4.65, getTargetCameraZ(false, size.w, size.h) - 0.65);
      const tl = gsap.timeline();
      tl.call(
        () => {
          playHeavyWaxStampSound();
          try {
            if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
              navigator.vibrate([25, 45, 40]);
            }
          } catch {
            // Ignore safely
          }
        },
        [],
        0.06
      )
        .to(brassStampGroup.position, { x: 0, y: -0.10, z: 0.10, duration: 0.1, ease: 'power4.in' }, 0)
        .to(brassStampGroup.rotation, { x: 0, y: 0, z: 0, duration: 0.1, ease: 'power3.in' }, 0)
        .to(camera.position, { z: targetReadyCamZ, x: 0.04, y: -0.03, duration: 0.09, ease: 'power2.out' }, 0.08)
        .to(camera.position, { x: 0, y: 0, duration: 0.32, ease: 'elastic.out(1, 0.45)' }, 0.17)
        .to(waxSealGroup.scale, { x: 1.26, y: 1.26, z: 0.85, duration: 0.1 }, 0.08)
        .to(envCrestGroup.scale, { x: 1, y: 1, z: 1, duration: 0.34, ease: 'back.out(2)' }, 0.12)
        .to(pressHaloMat, { opacity: 0, duration: 0.25, onComplete: () => { pressHaloMesh.visible = false; } }, 0.12)
        .to(waxGlowSprite.material, { opacity: 0.18, duration: 0.45 }, 0.15)
        .to(envelopeGroup.position, { z: -0.18, duration: 0.14, ease: 'power2.out' }, 0.08)
        .to(envelopeGroup.position, { z: 0.06, duration: 0.45, ease: 'elastic.out(1, 0.48)' }, 0.22)
        .to(waxSealGroup.scale, { x: 1.06, y: 1.06, z: 1.06, duration: 0.45, ease: 'elastic.out(1, 0.45)' }, 0.2)
        .to(
          brassStampGroup.position,
          {
            z: 1.45,
            duration: 0.38,
            ease: 'power2.in',
            onComplete: () => {
              brassStampGroup.visible = false;
            },
          },
          0.18
        )
        .set(shockwaveMesh.position, { x: 0, y: -0.02, z: 0.25 }, 0.12)
        .set(shockwaveMesh, { visible: true }, 0.12)
        .fromTo(shockwaveMesh.scale, { x: 0.35, y: 0.35, z: 1 }, { x: 5.4, y: 5.4, z: 1, duration: 0.88, ease: 'power2.out' }, 0.12)
        .fromTo(shockwaveMat, { opacity: 0.92 }, { opacity: 0, duration: 0.88, ease: 'power2.out', onComplete: () => { shockwaveMesh.visible = false; } }, 0.12);

      if (bloomEffect) {
        tl.to(bloomEffect, { intensity: 1.25, duration: 0.14, ease: 'power2.out' }, 0.10)
          .to(bloomEffect, { intensity: 0.48, duration: 0.65, ease: 'power2.out' }, 0.24);
      }
      if (chromaEffect) {
        tl.to(chromaEffect.offset, { x: 0.0042, y: 0.0028, duration: 0.12, ease: 'power2.out' }, 0.10)
          .to(chromaEffect.offset, { x: 0, y: 0, duration: 0.45, ease: 'power2.out' }, 0.22);
      }

      burstPoints.position.set(0, -0.02, 0.26);
      burstPoints.visible = true;
      const posAttr = burstPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      const proxy = { t: 0 };
      tl.fromTo(
        proxy,
        { t: 0 },
        {
          t: 1,
          duration: 1.05,
          ease: 'power2.out',
          onUpdate: () => {
            for (let i = 0; i < 48; i += 1) {
              posAttr.setXYZ(
                i,
                burstDirs[i * 3] * proxy.t * 2.1,
                burstDirs[i * 3 + 1] * proxy.t * 2.1,
                burstDirs[i * 3 + 2] * proxy.t * 1.4
              );
            }
            posAttr.needsUpdate = true;
          },
          onComplete: () => {
            burstPoints.visible = false;
          },
        },
        0.12
      ).fromTo(burstMat, { opacity: 0.95 }, { opacity: 0, duration: 1.05, ease: 'power2.out' }, 0.12);

      return () => {
        tl.kill();
      };
    }

    if (sealPhase === 'sent') {
      if (prevPhase === 'sent') {
        bookGroup.visible = false;
        envelopeGroup.visible = false;
        shadowMesh.scale.set(0.01, 0.01, 1);
        return;
      }
      playLetterFlightSound();
      brassStampGroup.visible = false;
      pressHaloMesh.visible = false;
      waxGlowSprite.visible = false;

      const wasLifted = swipeLiftRef.current.value > 0.12;
      swipeLiftRef.current.value = 0;

      const tl = gsap.timeline();
      const tLaunch = wasLifted ? 0 : 0.08;
      const flightDuration = wasLifted ? 1.05 : 1.12;
      if (!wasLifted) {
        tl.to(envelopeGroup.position, { y: '-=0.08', duration: 0.08, ease: 'power2.out' }, 0);
      }
      tl.to(
        envelopeGroup.position,
        { x: 0.16, y: 4.8, z: -7.5, duration: flightDuration, ease: 'power3.in', onComplete: () => { envelopeGroup.visible = false; } },
        tLaunch
      )
        .to(envelopeGroup.rotation, { x: -0.68, y: 0.26, z: -0.14, duration: flightDuration, ease: 'power2.in' }, tLaunch)
        .to(envelopeGroup.scale, { x: 0.16, y: 0.16, z: 0.16, duration: flightDuration, ease: 'power3.in' }, tLaunch)
        .set(shockwaveMesh.position, { x: 0, y: -0.02, z: 0.25 }, tLaunch)
        .set(shockwaveMesh, { visible: true }, tLaunch)
        .fromTo(shockwaveMesh.scale, { x: 0.5, y: 0.5, z: 1 }, { x: 4.2, y: 4.2, z: 1, duration: 0.72, ease: 'power2.out' }, tLaunch)
        .fromTo(shockwaveMat, { opacity: 0.68 }, { opacity: 0, duration: 0.72, ease: 'power2.out', onComplete: () => { shockwaveMesh.visible = false; } }, tLaunch);

      burstPoints.position.set(0, -0.02, 0.26);
      burstPoints.visible = true;
      const posAttr = burstPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      const flightProxy = { t: 0 };
      tl.fromTo(
        flightProxy,
        { t: 0 },
        {
          t: 1,
          duration: flightDuration,
          ease: 'power1.out',
          onUpdate: () => {
            for (let i = 0; i < 48; i += 1) {
              posAttr.setXYZ(
                i,
                burstDirs[i * 3] * flightProxy.t * 1.4,
                burstDirs[i * 3 + 1] * flightProxy.t * 1.3 + flightProxy.t * 1.6,
                burstDirs[i * 3 + 2] * flightProxy.t * 1.1
              );
            }
            posAttr.needsUpdate = true;
          },
          onComplete: () => {
            burstPoints.visible = false;
          },
        },
        tLaunch
      ).fromTo(burstMat, { opacity: 0.85 }, { opacity: 0, duration: flightDuration, ease: 'power2.out' }, tLaunch);

      return () => {
        tl.kill();
      };
    }

    if (sealPhase === 'unbox-opening') {
      playUnboxRevealSound();
      brassStampGroup.visible = false;
      pressHaloMesh.visible = false;
      envelopeGroup.visible = true;
      waxShardsGroup.visible = true;
      waxShards.forEach((shard) => {
        shard.mesh.position.set(0, 0, 0);
        shard.mesh.rotation.set(0, 0, 0);
        shard.mesh.scale.setScalar(1);
      });

      const posAttr = burstPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      const burstProxy1 = { t: 0 };
      const burstProxy2 = { t: 0 };
      const shardProxy = { t: 0 };
      const unboxZ = Math.max(4.15, getTargetCameraZ(false, size.w, size.h) - 1.15);

      const tl = gsap.timeline({
        onComplete: () => {
          waxShardsGroup.visible = false;
          waxSealGroup.position.set(-0.34, 0.06, 0.072);
          waxSealGroup.scale.setScalar(1);
          envCrestGroup.scale.setScalar(0.01);
          waxGlowSprite.visible = false;
          justFinishedUnboxRef.current = true;
          onUnboxCompleteRef.current?.();
        },
      });

      // 0.00s: Wax seal shatters into 10 physical 3D shards + Bloom/Chroma flare + Shockwave #1
      tl.to(camera.position, { z: unboxZ, x: 0.04, y: 0.07, duration: 0.14, ease: 'power3.out' }, 0)
        .to(camera.position, { x: 0, y: 0.04, duration: 0.28, ease: 'elastic.out(1, 0.5)' }, 0.14)
        .to(envelopeGroup.position, { z: -0.18, duration: 0.08, ease: 'power2.out' }, 0.04)
        .to(envelopeGroup.position, { z: 0.06, duration: 0.16, ease: 'power2.inOut' }, 0.12)
        .to(waxSealGroup.scale, { x: 1.45, y: 1.45, z: 1.45, duration: 0.07, ease: 'power2.out' }, 0)
        .to(waxSealGroup.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.06, ease: 'power2.in' }, 0.06)
        .fromTo(
          shardProxy,
          { t: 0 },
          {
            t: 1,
            duration: 0.88,
            ease: 'power2.out',
            onUpdate: () => {
              const p = shardProxy.t;
              const fade = Math.max(0.01, 1 - p * 0.92);
              waxShards.forEach((s) => {
                s.mesh.position.set(
                  s.vx * p * 1.45,
                  s.vy * p * 1.35 - 1.45 * p * p,
                  s.vz * p * 1.25
                );
                s.mesh.rotation.set(s.rx * p, s.ry * p, s.rz * p);
                s.mesh.scale.setScalar(fade);
              });
            },
            onComplete: () => {
              waxShardsGroup.visible = false;
            },
          },
          0.02
        )
        .set(waxGlowSprite, { visible: true }, 0)
        .to(waxGlowSprite.scale, { x: 1.7, y: 1.7, duration: 0.16, ease: 'power2.out' }, 0)
        .to(waxGlowSprite.material, { opacity: 0.72, duration: 0.14 }, 0)
        .to(waxGlowSprite.material, { opacity: 0, duration: 0.34, onComplete: () => { waxGlowSprite.visible = false; } }, 0.16)
        .set(shockwaveMesh.position, { x: 0, y: -0.02, z: 0.25 }, 0)
        .set(shockwaveMesh, { visible: true }, 0)
        .fromTo(shockwaveMesh.scale, { x: 0.3, y: 0.3, z: 1 }, { x: 6.4, y: 6.4, z: 1, duration: 0.78, ease: 'power2.out' }, 0)
        .fromTo(shockwaveMat, { opacity: 0.72 }, { opacity: 0, duration: 0.78, ease: 'power2.out', onComplete: () => { shockwaveMesh.visible = false; } }, 0)
        .set(burstPoints.position, { x: 0, y: -0.02, z: 0.26 }, 0)
        .set(burstPoints, { visible: true }, 0)
        .fromTo(
          burstProxy1,
          { t: 0 },
          {
            t: 1,
            duration: 0.90,
            ease: 'power2.out',
            onUpdate: () => {
              for (let i = 0; i < 48; i += 1) {
                posAttr.setXYZ(
                  i,
                  burstDirs[i * 3] * burstProxy1.t * 2.4,
                  burstDirs[i * 3 + 1] * burstProxy1.t * 2.4,
                  burstDirs[i * 3 + 2] * burstProxy1.t * 1.6
                );
              }
              posAttr.needsUpdate = true;
            },
            onComplete: () => {
              burstPoints.visible = false;
            },
          },
          0
        )
        .fromTo(burstMat, { opacity: 0.98 }, { opacity: 0, duration: 0.90, ease: 'power2.out' }, 0);

      if (bloomEffect) {
        tl.to(bloomEffect, { intensity: 1.35, duration: 0.14, ease: 'power2.out' }, 0)
          .to(bloomEffect, { intensity: 0.48, duration: 0.65, ease: 'power2.out' }, 0.18);
      }
      if (chromaEffect) {
        tl.to(chromaEffect.offset, { x: 0.005, y: 0.0034, duration: 0.12, ease: 'power2.out' }, 0)
          .to(chromaEffect.offset, { x: 0, y: 0, duration: 0.45, ease: 'power2.out' }, 0.14);
      }

      // 0.12s: Flap snaps wide open backward behind the card pocket
      tl.to(envFlapPivot.rotation, { x: Math.PI * 0.92, duration: 0.36, ease: 'back.out(1.45)' }, 0.12)
        .to(envFlapPivot.position, { z: -0.052, duration: 0.28, ease: 'power2.out' }, 0.12);

      // 0.36s: 3D Card rises straight clear of pocket, twirls upright + holds crisp gleaming cover beat
      tl.set(bookGroup.position, { x: 0, y: 0.08 + 0.682, z: 0 }, 0.36)
        .set(bookGroup.rotation, { x: 0, y: 0, z: -Math.PI / 2 }, 0.36)
        .set(bookGroup.scale, { x: 0.62, y: 0.62, z: 0.62 }, 0.36)
        .set(leftPivot.rotation, { y: 0 }, 0.36)
        .set(rightPivot.rotation, { y: 0 }, 0.36)
        .set(bookGroup, { visible: true }, 0.36)
        .call(() => playEnvelopeSlideSound(), [], 0.36)
        .to(bookGroup.position, { y: 0.08 + 2.08, duration: 0.36, ease: 'power2.out' }, 0.36)
        .to(bookGroup.position, { x: 0, y: 0.02, z: 0.32, duration: 0.56, ease: 'back.out(1.15)' }, 0.64)
        .to(bookGroup.rotation, { x: 0.05, y: 0, z: 0, duration: 0.56, ease: 'back.out(1.15)' }, 0.64)
        .to(bookGroup.scale, { x: 1, y: 1, z: 1, duration: 0.56, ease: 'back.out(1.15)' }, 0.64)
        .to(envelopeGroup.position, { x: -1.25, y: 0.52, z: -1.55, duration: 0.72, ease: 'power3.inOut' }, 0.64)
        .to(envelopeGroup.rotation, { x: 0.06, y: 0.14, z: 0.32, duration: 0.72, ease: 'power3.inOut' }, 0.64)
        .to(envelopeGroup.scale, { x: 0.65, y: 0.65, z: 0.65, duration: 0.72, ease: 'power3.inOut' }, 0.64)
        .to(envFlapPivot.rotation, { x: 0, duration: 0.52, ease: 'power2.inOut' }, 0.64)
        .to(envFlapPivot.position, { z: 0.064, duration: 0.42, ease: 'power2.inOut' }, 0.64);

      // 1.32s: Grand auto-open 3D book spread + 3D paper-cut diorama pop + Shockwave #2 & Stardust #2
      tl.call(() => playPageTurnSound(), [], 1.32)
        .to(camera.position, { z: getTargetCameraZ(true, size.w, size.h), y: 0.02, duration: 0.88, ease: 'power3.out' }, 1.32)
        .to(bookGroup.position, { x: 0, y: 0, z: 0, duration: 0.68, ease: 'power3.out' }, 1.32)
        .to(heroPose, { rx: 0.05, ry: 0, rz: 0, duration: 0.68, ease: 'power3.out' }, 1.32)
        .to(shadowMesh.scale, { x: 1.55, y: 1.05, duration: 0.78, ease: 'power3.out' }, 1.32)
        .to(leftPivot.rotation, { y: -Math.PI * 0.91, duration: 0.90, ease: 'power3.out' }, 1.32)
        .to(rightPivot.rotation, { y: -Math.PI * 0.09, duration: 0.90, ease: 'power3.out' }, 1.32)
        .set(insideReliefGroup, { visible: true }, 1.54)
        .to(insideGlowLight, { intensity: 0.72, duration: 0.6 }, 1.48)
        .fromTo(
          insideArtMesh.position,
          { z: INSIDE_LEFT_SURFACE_Z - 0.006 },
          { z: INSIDE_LEFT_SURFACE_Z - 0.016, duration: 0.44, ease: 'power2.out' },
          1.54
        )
        .fromTo(
          insideMidCutoutMesh.position,
          { z: INSIDE_LEFT_SURFACE_Z - 0.008 },
          { z: INSIDE_LEFT_SURFACE_Z - 0.072, duration: 0.52, ease: 'back.out(1.7)' },
          1.58
        )
        .fromTo(
          insideArchFrameMesh.position,
          { z: INSIDE_LEFT_SURFACE_Z - 0.010 },
          { z: INSIDE_LEFT_SURFACE_Z - 0.142, duration: 0.58, ease: 'back.out(1.8)' },
          1.62
        )
        .to(insideArtShadowMat, { opacity: 0.26, duration: 0.45 }, 1.54)
        .to(insideBoxGlowSprite.material, { opacity: 0.28, duration: 0.45 }, 1.58)
        .to(insideDustMat, { opacity: 0.72, duration: 0.5 }, 1.66);

      if (voucherEnabledRef.current) {
        tl.set(insideVoucherGroup, { visible: true }, 1.60)
          .fromTo(
            insideVoucherMesh.position,
            { y: -1.02, z: INSIDE_RIGHT_SURFACE_Z + 0.008 },
            { y: -0.93, z: INSIDE_RIGHT_SURFACE_Z + 0.048, duration: 0.56, ease: 'back.out(1.5)' },
            1.60
          )
          .to(insideVoucherShadowMat, { opacity: 0.24, duration: 0.45 }, 1.60);
      }
      tl.set(shockwaveMesh.position, { x: 0, y: 0.02, z: 0.42 }, 1.48)
        .set(shockwaveMesh, { visible: true }, 1.48)
        .fromTo(shockwaveMesh.scale, { x: 0.4, y: 0.4, z: 1 }, { x: 6.2, y: 6.2, z: 1, duration: 0.82, ease: 'power2.out' }, 1.48)
        .fromTo(shockwaveMat, { opacity: 0.78 }, { opacity: 0, duration: 0.82, ease: 'power2.out', onComplete: () => { shockwaveMesh.visible = false; } }, 1.48)
        .set(burstPoints.position, { x: 0, y: 0.04, z: 0.45 }, 1.48)
        .set(burstPoints, { visible: true }, 1.48)
        .fromTo(
          burstProxy2,
          { t: 0 },
          {
            t: 1,
            duration: 0.85,
            ease: 'power2.out',
            onUpdate: () => {
              for (let i = 0; i < 48; i += 1) {
                posAttr.setXYZ(
                  i,
                  burstDirs[i * 3] * burstProxy2.t * 2.3,
                  burstDirs[i * 3 + 1] * burstProxy2.t * 2.1,
                  burstDirs[i * 3 + 2] * burstProxy2.t * 1.4
                );
              }
              posAttr.needsUpdate = true;
            },
            onComplete: () => {
              burstPoints.visible = false;
            },
          },
          1.48
        )
        .fromTo(burstMat, { opacity: 0.85 }, { opacity: 0, duration: 0.85, ease: 'power2.out' }, 1.48);

      return () => {
        tl.kill();
      };
    }

    if (sealPhase === 'idle' && prevPhase !== 'idle') {
      if (prevPhase === 'unbox-opening') {
        return;
      }
      if (bloomEffect) bloomEffect.intensity = 0.48;
      if (chromaEffect) chromaEffect.offset.set(0, 0);
      waxShardsGroup.visible = false;
      envelopeGroup.visible = true;
      swipeLiftRef.current.value = 0;
      brassStampGroup.visible = false;
      waxGlowSprite.visible = false;
      pressHaloMesh.visible = false;
      shockwaveMesh.visible = false;
      burstPoints.visible = false;
      bookGroup.visible = true;
      bookGroup.scale.setScalar(1);
      bookGroup.rotation.set(0, 0, 0);
      envFlapPivot.rotation.set(0, 0, 0);
      envFlapPivot.position.set(0, 0.74, 0.064);
      waxSealGroup.position.set(-0.34, 0.06, 0.072);
      waxSealGroup.scale.setScalar(1);
      envCrestGroup.scale.setScalar(0.01);

      const openNow = isOpenRef.current;
      const nextHero = openNow ? { rx: 0.05, ry: 0, rz: 0 } : { rx: 0.08, ry: -0.28, rz: -0.032 };
      const tl = gsap.timeline({ defaults: { duration: 0.72, ease: 'power3.out' } });
      tl.to(heroPose, nextHero, 0)
        .to(bookGroup.position, { x: openNow ? 0 : -PAGE_W / 2, y: 0, z: 0 }, 0)
        .to(leftPivot.rotation, { y: openNow ? -Math.PI * 0.91 : 0 }, 0)
        .to(rightPivot.rotation, { y: openNow ? -Math.PI * 0.09 : 0 }, 0)
        .to(
          envelopeGroup.position,
          { x: openNow ? -1.25 : -0.96, y: openNow ? 0.52 : 0.96, z: openNow ? -1.55 : -0.44 },
          0
        )
        .to(envelopeGroup.rotation, { x: 0.06, y: 0.14, z: 0.32 }, 0)
        .to(envelopeGroup.scale, { x: openNow ? 0.65 : 1, y: openNow ? 0.65 : 1, z: openNow ? 0.65 : 1 }, 0)
        .to(shadowMesh.scale, { x: 1, y: 1, z: 1 }, 0)
        .to(camera.position, { x: 0, y: openNow ? 0.02 : 0, z: getTargetCameraZ(openNow, size.w, size.h) }, 0);

      if (openNow) {
        insideReliefGroup.visible = true;
        insideVoucherGroup.visible = voucherEnabledRef.current;
        tl.to(insideGlowLight, { intensity: 0.72 }, 0.1)
          .to(insideArtMesh.position, { z: INSIDE_LEFT_SURFACE_Z - 0.016 }, 0.12)
          .to(insideMidCutoutMesh.position, { z: INSIDE_LEFT_SURFACE_Z - 0.072 }, 0.16)
          .to(insideArchFrameMesh.position, { z: INSIDE_LEFT_SURFACE_Z - 0.142 }, 0.2)
          .to(insideArtShadowMat, { opacity: 0.26 }, 0.12)
          .to(insideBoxGlowSprite.material, { opacity: 0.28 }, 0.16)
          .to(insideDustMat, { opacity: 0.72 }, 0.2);

        if (voucherEnabledRef.current) {
          tl.to(insideVoucherMesh.position, { y: -0.93, z: INSIDE_RIGHT_SURFACE_Z + 0.048 }, 0.18)
            .to(insideVoucherShadowMat, { opacity: 0.24 }, 0.18);
        }
      } else {
        insideReliefGroup.visible = false;
        insideVoucherGroup.visible = false;
        insideGlowLight.intensity = 0;
        insideArtMesh.position.z = INSIDE_LEFT_SURFACE_Z - 0.006;
        insideMidCutoutMesh.position.z = INSIDE_LEFT_SURFACE_Z - 0.008;
        insideArchFrameMesh.position.z = INSIDE_LEFT_SURFACE_Z - 0.010;
        insideBoxGlowSprite.material.opacity = 0;
        insideDustMat.opacity = 0;
        insideArtShadowMat.opacity = 0;
        insideVoucherMesh.position.set(PAGE_W / 2, -1.02, INSIDE_RIGHT_SURFACE_Z + 0.008);
        insideVoucherShadowMat.opacity = 0;
      }

      return () => {
        tl.kill();
      };
    }
  }, [sealPhase]);

  // 4. Sync 3D Floating Die-Cut Stickers on Front Cover
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;

    const { stickerGroup, stickerTexCache } = refs;
    while (stickerGroup.children.length > 0) {
      const child = stickerGroup.children[0];
      stickerGroup.remove(child);
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        if (Array.isArray(child.material)) {
          child.material.forEach((m) => m.dispose());
        } else {
          child.material.dispose();
        }
      }
    }

    if (stickers.length === 0) return;

    let cancelled = false;
    const loader = new THREE.TextureLoader();
    const artRect = getStickerArtworkRect(cardTemplate);
    const artW = artRect.w * PAGE_W;
    const artH = artRect.h * PAGE_H;
    const baseSize = Math.min(artW, artH) * 0.26;

    const attachSticker = (st: StickerInstance, tex: THREE.Texture) => {
      if (cancelled) return;
      const img = tex.image as { width?: number; height?: number } | undefined;
      const aspect = img && img.width && img.height ? img.width / img.height : 1;
      const drawW = baseSize * st.scale * (aspect >= 1 ? 1 : aspect);
      const drawH = baseSize * st.scale * (aspect >= 1 ? 1 / aspect : 1);

      const u = artRect.x0 + (st.x / 100) * artRect.w;
      const v = artRect.y0 + (st.y / 100) * artRect.h;
      const localX = u * PAGE_W;
      const localY = (0.5 - v) * PAGE_H;
      const rotZ = -(st.rotation * Math.PI) / 180;

      // Soft drop shadow floating above cover surface
      const shadowGeo = new THREE.PlaneGeometry(drawW, drawH);
      const shadowMat = new THREE.MeshBasicMaterial({
        map: tex,
        color: '#000000',
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      });
      const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
      shadowMesh.position.set(localX + 0.022, localY - 0.024, FRONT_SURFACE_Z + 0.02);
      shadowMesh.rotation.z = rotZ;
      stickerGroup.add(shadowMesh);

      // Actual 3D floating die-cut sticker plane
      const planeGeo = new THREE.PlaneGeometry(drawW, drawH);
      const planeMat = new THREE.MeshStandardMaterial({
        map: tex,
        transparent: true,
        roughness: 0.55,
        metalness: 0.04,
        depthWrite: false,
      });
      const stickerMesh = new THREE.Mesh(planeGeo, planeMat);
      stickerMesh.position.set(localX, localY, FRONT_SURFACE_Z + 0.084);
      stickerMesh.rotation.z = rotZ;
      if (st.uid === selectedStickerUidRef.current) {
        stickerMesh.scale.setScalar(1.05);
      }
      stickerMesh.userData.stickerUid = st.uid;
      stickerGroup.add(stickerMesh);
    };

    stickers.forEach((st) => {
      const preset = getStickerById(st.presetId);
      if (!preset) return;
      const cached = stickerTexCache.get(preset.dataUrl);
      if (cached) {
        attachSticker(st, cached);
        return;
      }
      loader.load(preset.dataUrl, (loaded) => {
        loaded.colorSpace = THREE.SRGBColorSpace;
        stickerTexCache.set(preset.dataUrl, loaded);
        attachSticker(st, loaded);
      });
    });

    return () => {
      cancelled = true;
    };
  }, [stickers, cardTemplate, selectedStickerUid]);

  // 5. Re-render Dynamic Canvas Textures onto 3D Book Pages
  useEffect(() => {
    let cancelled = false;
    const input = {
      artworkUrl,
      artworkSource,
      presetId,
      filterId,
      stickers,
      skipStickers: true,
      skipInsideArt: true,
      skipInsideVoucher: true,
      atmosphere,
      cardTemplate,
      toName,
      fromName,
      blessingText,
      voucher,
    };

    const syncTextures = async () => {
      const refs = sceneRefs.current;
      if (!refs) return;

      refs.foilGroup.visible = cardTemplate === 'foil';
      refs.insideVoucherGroup.visible =
        isOpenRef.current && sealPhaseRef.current === 'idle' && voucher.enabled;

      const [frontCanvas, leftCanvas, insideArtCanvas] = await Promise.all([
        renderFrontCoverCanvas(input),
        renderInsideLeftCanvas(input),
        renderInsideArtCanvas(input),
      ]);
      const rightCanvas = renderInsideRightCanvas(input);
      const midCutoutCanvas = renderInsideMidCutoutCanvas(atmosphere);
      const archFrameCanvas = renderInsideArchFrameCanvas(atmosphere);
      const voucherCanvas = renderVoucherTicketCanvas(input);

      if (cancelled || !sceneRefs.current) return;

      const makeTex = (c: HTMLCanvasElement) => {
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        return tex;
      };

      const nextFront = makeTex(frontCanvas);
      const nextLeft = makeTex(leftCanvas);
      const nextRight = makeTex(rightCanvas);
      const nextInsideArt = makeTex(insideArtCanvas);
      const nextMidCutout = makeTex(midCutoutCanvas);
      const nextArchFrame = makeTex(archFrameCanvas);
      const nextVoucher = makeTex(voucherCanvas);

      refs.frontTex?.dispose();
      refs.insideLeftTex?.dispose();
      refs.insideRightTex?.dispose();
      refs.insideArtTex?.dispose();
      refs.insideMidCutoutTex?.dispose();
      refs.insideArchFrameTex?.dispose();
      refs.insideVoucherTex?.dispose();

      refs.frontTex = nextFront;
      refs.insideLeftTex = nextLeft;
      refs.insideRightTex = nextRight;
      refs.insideArtTex = nextInsideArt;
      refs.insideMidCutoutTex = nextMidCutout;
      refs.insideArchFrameTex = nextArchFrame;
      refs.insideVoucherTex = nextVoucher;

      refs.frontMat.map = nextFront;
      refs.frontMat.needsUpdate = true;
      refs.insideLeftMat.map = nextLeft;
      refs.insideLeftMat.needsUpdate = true;
      refs.insideRightMat.map = nextRight;
      refs.insideRightMat.needsUpdate = true;
      refs.insideArtMat.map = nextInsideArt;
      refs.insideArtMat.needsUpdate = true;
      refs.insideMidCutoutMat.map = nextMidCutout;
      refs.insideMidCutoutMat.needsUpdate = true;
      refs.insideArchFrameMat.map = nextArchFrame;
      refs.insideArchFrameMat.needsUpdate = true;
      refs.insideVoucherMat.map = nextVoucher;
      refs.insideVoucherMat.needsUpdate = true;
    };

    void syncTextures();
    return () => {
      cancelled = true;
    };
  }, [
    artworkUrl,
    artworkSource,
    presetId,
    filterId,
    atmosphere,
    cardTemplate,
    toName,
    fromName,
    blessingText,
    voucher,
  ]);

  // 5b. Sync Bespoke Luxury 3D Envelope Canvas Textures (Front + V-Flap + Patterned Foil Liner)
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    const style = envelopeStyle ?? defaultEnvelopeForAtmosphere(atmosphere);
    const input = { style, toName, fromName };

    const makeTex = (c: HTMLCanvasElement) => {
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      tex.needsUpdate = true;
      return tex;
    };

    const nextFront = makeTex(renderEnvelopeFrontCanvas(input));
    const nextFlap = makeTex(renderEnvelopeFlapCanvas(input));
    const nextLiner = makeTex(renderEnvelopeLinerCanvas(input));

    refs.envFrontTex?.dispose();
    refs.envFlapTex?.dispose();
    refs.envLinerTex?.dispose();

    refs.envFrontTex = nextFront;
    refs.envFlapTex = nextFlap;
    refs.envLinerTex = nextLiner;

    refs.envFrontFaceMat.map = nextFront;
    refs.envFrontFaceMat.needsUpdate = true;
    refs.envFlapMat.map = nextFlap;
    refs.envFlapMat.needsUpdate = true;
    refs.envLinerMat.map = nextLiner;
    refs.envLinerMat.needsUpdate = true;
  }, [atmosphere, envelopeStyle, toName, fromName]);

  // Pointer hover parallax + direct 3D sticker drag + drag 360 inspection + tap-to-open/close
  const pointerRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    startTime: number;
    moved: boolean;
    baseRx: number;
    baseRy: number;
    draggingStickerUid: string | null;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    startTime: 0,
    moved: false,
    baseRx: 0,
    baseRy: 0,
    draggingStickerUid: null,
  });

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const refs = sceneRefs.current;

    if (!gyroPermissionRequestedRef.current) {
      gyroPermissionRequestedRef.current = true;
      try {
        const reqPerm = (
          DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> }
        ).requestPermission;
        if (typeof reqPerm === 'function') {
          void reqPerm().catch(() => {});
        }
      } catch {
        // Ignore safely
      }
    }

    if (sealPhaseRef.current === 'ready') {
      pointerRef.current = {
        active: true,
        startX: e.clientX,
        startY: e.clientY,
        startTime: performance.now(),
        moved: false,
        baseRx: 0,
        baseRy: 0,
        draggingStickerUid: null,
      };
      const proxy = { pct: sealHoldProgressRef.current };
      let lastTickStep = 0;
      if (refs) {
        const holdCamZ = Math.max(4.4, getTargetCameraZ(false, refs.size.w, refs.size.h) - 0.9);
        gsap.to(refs.camera.position, { z: holdCamZ, duration: 0.8, ease: 'power1.out' });
      }
      holdTweenRef.current?.kill();
      holdTweenRef.current = gsap.to(proxy, {
        pct: 1,
        duration: 0.85,
        ease: 'power1.inOut',
        onUpdate: () => {
          onSealPressChangeRef.current?.(proxy.pct);
          if (proxy.pct >= 0.82 && lastTickStep < 3) {
            lastTickStep = 3;
            playWaxChargeTick(3);
          } else if (proxy.pct >= 0.55 && lastTickStep < 2) {
            lastTickStep = 2;
            playWaxChargeTick(2);
          } else if (proxy.pct >= 0.25 && lastTickStep < 1) {
            lastTickStep = 1;
            playWaxChargeTick(1);
          }
        },
        onComplete: () => {
          onSealPressChangeRef.current?.(1);
          onSealCompleteRef.current?.();
        },
      });
      return;
    }

    if (sealPhaseRef.current === 'sealed') {
      gsap.killTweensOf(swipeLiftRef.current);
      pointerRef.current = {
        active: true,
        startX: e.clientX,
        startY: e.clientY,
        startTime: performance.now(),
        moved: false,
        baseRx: refs?.dragOffset.rx ?? 0,
        baseRy: refs?.dragOffset.ry ?? 0,
        draggingStickerUid: null,
      };
      return;
    }

    if (sealPhaseRef.current === 'unbox-opening') {
      return;
    }

    let hitStickerUid: string | null = null;

    if (refs) {
      refs.foilUniforms.uHover.value = 1;
      refs.shimmerUniforms.uHover.value = 1;

      if (!isOpenRef.current && refs.stickerGroup.children.length > 0 && onMoveStickerRef.current) {
        const rect = e.currentTarget.getBoundingClientRect();
        refs.pointerNdc.set(
          ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
          -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1)
        );
        refs.raycaster.setFromCamera(refs.pointerNdc, refs.camera);
        const stickerHits = refs.raycaster.intersectObjects(refs.stickerGroup.children, false);
        const matched = stickerHits.find((h) => typeof h.object.userData.stickerUid === 'string');
        if (matched) {
          hitStickerUid = matched.object.userData.stickerUid as string;
          onSelectStickerRef.current?.(hitStickerUid);
        }
      }
    }

    pointerRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      startTime: performance.now(),
      moved: false,
      baseRx: refs?.dragOffset.rx ?? 0,
      baseRy: refs?.dragOffset.ry ?? 0,
      draggingStickerUid: hitStickerUid,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = pointerRef.current;
    const refs = sceneRefs.current;
    if (!refs) return;

    if (sealPhaseRef.current === 'ready' || sealPhaseRef.current === 'unbox-opening') {
      return;
    }

    if (sealPhaseRef.current === 'sealed' && p.active) {
      const dx = e.clientX - p.startX;
      const dy = e.clientY - p.startY;
      if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
        p.moved = true;
      }
      swipeLiftRef.current.value = dy < 0 ? Math.min(1.6, -dy / 140) : 0;
      refs.dragOffset = {
        rx: 0,
        ry: Math.max(-0.25, Math.min(0.25, dx * 0.0025)),
      };
      return;
    }

    if (!p.active) {
      const rect = e.currentTarget.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
      refs.hoverOffset = { rx: ny * 0.08, ry: nx * 0.1 };
      return;
    }

    const dx = e.clientX - p.startX;
    const dy = e.clientY - p.startY;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      p.moved = true;
      onFirstInteractRef.current?.();
    }

    if (p.draggingStickerUid && onMoveStickerRef.current) {
      const rect = e.currentTarget.getBoundingClientRect();
      refs.pointerNdc.set(
        ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
        -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1)
      );
      refs.raycaster.setFromCamera(refs.pointerNdc, refs.camera);
      const coverHits = refs.raycaster.intersectObject(refs.leftMesh, false);
      const coverHit = coverHits.find((h) => h.face?.materialIndex === 4 && h.uv);
      if (coverHit && coverHit.uv) {
        const artRect = getStickerArtworkRect(cardTemplateRef.current);
        const vFromTop = 1 - coverHit.uv.y;
        const normX = Math.max(8, Math.min(92, ((coverHit.uv.x - artRect.x0) / artRect.w) * 100));
        const normY = Math.max(8, Math.min(92, ((vFromTop - artRect.y0) / artRect.h) * 100));
        onMoveStickerRef.current(p.draggingStickerUid, normX, normY);
      }
      return;
    }

    const nextRy = Math.max(-0.85, Math.min(0.85, p.baseRy + dx * 0.0068));
    const nextRx = Math.max(-0.42, Math.min(0.42, p.baseRx + dy * 0.0055));
    refs.dragOffset = { rx: nextRx, ry: nextRy };
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = pointerRef.current;
    const refs = sceneRefs.current;

    if (sealPhaseRef.current === 'ready') {
      p.active = false;
      holdTweenRef.current?.kill();
      const currentPct = sealHoldProgressRef.current;
      if (currentPct < 0.99 && currentPct > 0.005) {
        const releaseProxy = { pct: currentPct };
        holdTweenRef.current = gsap.to(releaseProxy, {
          pct: 0,
          duration: 0.22,
          ease: 'power2.out',
          onUpdate: () => onSealPressChangeRef.current?.(releaseProxy.pct),
        });
        if (refs) {
          const restCamZ = Math.max(4.65, getTargetCameraZ(false, refs.size.w, refs.size.h) - 0.65);
          gsap.to(refs.camera.position, { z: restCamZ, duration: 0.35, ease: 'power2.out' });
        }
      }
      return;
    }

    if (sealPhaseRef.current === 'sealed') {
      const dx = e.clientX - p.startX;
      const dy = e.clientY - p.startY;
      const dt = performance.now() - p.startTime;
      p.active = false;
      if (refs) {
        gsap.to(refs.dragOffset, { rx: 0, ry: 0, duration: 0.5, ease: 'power2.out' });
      }
      const isSwipeUp = dy <= -48;
      const isCleanTap = Math.abs(dx) < 10 && Math.abs(dy) < 10 && dt < 320;
      if (isSwipeUp || isCleanTap) {
        onSendLetterRef.current?.();
      } else {
        gsap.to(swipeLiftRef.current, { value: 0, duration: 0.5, ease: 'elastic.out(1, 0.55)' });
      }
      return;
    }

    if (sealPhaseRef.current === 'unbox-opening') {
      p.active = false;
      return;
    }

    const wasStickerInteraction = Boolean(p.draggingStickerUid);
    const dx = e.clientX - p.startX;
    const dy = e.clientY - p.startY;
    const dt = performance.now() - p.startTime;
    p.active = false;
    p.draggingStickerUid = null;

    if (refs) {
      refs.foilUniforms.uHover.value = 0;
      refs.shimmerUniforms.uHover.value = 0;
      gsap.to(refs.dragOffset, {
        rx: 0,
        ry: 0,
        duration: 0.9,
        ease: 'power2.out',
      });
    }

    if (wasStickerInteraction) {
      return;
    }

    if (
      sealPhaseRef.current === 'idle' &&
      !isOpenRef.current &&
      onSwipePresetRef.current &&
      Math.abs(dx) >= 72 &&
      dt < 420 &&
      Math.abs(dx) > Math.abs(dy) * 1.45
    ) {
      playPageTurnSound();
      if (refs) {
        refs.bookGroup.rotation.y += dx < 0 ? -0.35 : 0.35;
      }
      onSwipePresetRef.current(dx < 0 ? 1 : -1);
      return;
    }

    if (!p.moved) {
      if (sealPhaseRef.current === 'unbox-closed') {
        onFirstInteractRef.current?.();
        onUnboxEnvelopeTapRef.current?.();
        return;
      }
      if (sealPhaseRef.current !== 'idle') return;
      onFirstInteractRef.current?.();

      if (isOpenRef.current && refs) {
        const rect = e.currentTarget.getBoundingClientRect();
        refs.pointerNdc.set(
          ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
          -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1)
        );
        refs.raycaster.setFromCamera(refs.pointerNdc, refs.camera);

        if (voucherEnabledRef.current && refs.insideVoucherGroup.visible && onVoucherTapRef.current) {
          const ticketHits = refs.raycaster.intersectObject(refs.insideVoucherMesh, false);
          if (ticketHits.length > 0) {
            onVoucherTapRef.current();
            return;
          }
        }

        const hits = refs.raycaster.intersectObject(refs.rightMesh, false);
        const hit = hits[0];

        if (hit && hit.face?.materialIndex === 4 && hit.uv) {
          if (
            voucherEnabledRef.current &&
            hit.uv.y <= 0.30 &&
            hit.uv.x >= 0.04 &&
            hit.uv.x <= 0.96 &&
            onVoucherTapRef.current
          ) {
            onVoucherTapRef.current();
            return;
          }
          if (hit.uv.y > 0.30 && hit.uv.y < 0.96 && onBlessingTapRef.current) {
            onBlessingTapRef.current();
            return;
          }
        }
      }

      onToggleRef.current();
    }
  };

  const handlePointerLeave = () => {
    const refs = sceneRefs.current;
    if (refs && !pointerRef.current.active) {
      refs.hoverOffset = { rx: 0, ry: 0 };
    }
  };

  if (webglError) {
    const ui = ATMOSPHERE_UI[atmosphere];
    return (
      <div
        className={`flex items-center justify-center rounded-2xl border p-6 text-center text-xs ${ui.surfaceCardClass} ${className}`}
      >
        当前设备浏览器未开启 WebGL 3D 加速，可点击右下角或「周边礼包」继续使用高清导出功能。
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
      onPointerLeave={handlePointerLeave}
      style={{
        touchAction:
          sealPhase === 'ready' || sealPhase === 'sealed' || sealPhase === 'unbox-opening'
            ? 'none'
            : 'pan-y',
      }}
      aria-label="3D 立体圣诞贺卡画布（拖动旋转视角，轻点翻开或合上）"
      className={`relative select-none ${
        sealPhase === 'ready' || sealPhase === 'unbox-closed'
          ? 'cursor-pointer'
          : 'cursor-grab active:cursor-grabbing'
      } ${className}`}
    />
  );
};
