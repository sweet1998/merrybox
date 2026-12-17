export type OccasionId = 'christmas' | 'newyear' | 'birthday';

export type ParticleMode = 'snow' | 'spark' | 'confetti';

export type StudioTab = 'card' | 'redpacket' | 'avatar' | 'merch';

export type AtmosphereId = 'aurora' | 'cafe' | 'market' | 'velvet' | 'newyear' | 'birthday';

export type FilterId = 'original' | 'hearth' | 'snowblue' | 'vintage' | 'firstsnow';

export type CardTemplateId = 'polaroid' | 'postcard' | 'foil';

export type RecipientType = 'friend' | 'lover' | 'family' | 'colleague' | 'self';

export type BlessingTone = 'warm' | 'funny' | 'poetic' | 'short';

export type RedPacketBadgeId = 'none' | 'holly' | 'merry' | 'gold-frame';

export type AvatarFrameId = 'none' | 'holly-wreath' | 'gold-snow' | 'santa-corner' | 'knit-warm';

export type MerchTypeId = 'all' | 'mug' | 'tote' | 'keychain' | 'postcard';

export type EnvelopeStyleId = 'ice-aurora' | 'ivory-crimson' | 'pine-gold' | 'burgundy-velvet';

export type WaxSealId = 'tree' | 'star' | 'heart';

export type MusicTrackId = 'wish' | 'jingle' | 'silent' | 'spring' | 'newyear' | 'birthday' | 'none';

export type TimeLockId = 'none' | 'eve' | 'christmas';

export interface VoucherState {
  enabled: boolean;
  title: string;
  detail: string;
}

export interface ArtworkPreset {
  id: string;
  occasionId: OccasionId;
  title: string;
  subtitle: string;
  styleTag: string;
  accentColor: string;
  atmosphere: AtmosphereId;
  dataUrl: string;
}

export interface StickerPreset {
  id: string;
  occasionId: OccasionId;
  name: string;
  dataUrl: string;
}

export interface StickerInstance {
  uid: string;
  presetId: string;
  /** Normalized center X (0..100%) inside the artwork frame */
  x: number;
  /** Normalized center Y (0..100%) inside the artwork frame */
  y: number;
  /** Scale multiplier (0.5..2.0) */
  scale: number;
  /** Rotation in degrees (-45..45) */
  rotation: number;
}

export interface FilterPreset {
  id: FilterId;
  name: string;
  cssFilter: string;
  overlayColor: string;
  overlayBlend: GlobalCompositeOperation;
  swatchGradient: string;
}

export interface BlessingState {
  toName: string;
  fromName: string;
  recipientType: RecipientType;
  tone: BlessingTone;
  text: string;
  source: 'ai' | 'curated' | 'custom';
}

export interface StudioState {
  occasionId: OccasionId;
  artworkSource: 'preset' | 'upload';
  presetId: string;
  uploadedDataUrl: string | null;
  filterId: FilterId;
  stickers: StickerInstance[];
  selectedStickerUid: string | null;
  blessing: BlessingState;
  cardTemplate: CardTemplateId;
  redPacketBadge: RedPacketBadgeId;
  showSafeZone: boolean;
  avatarSubMode: 'avatar' | 'wallpaper';
  avatarFrame: AvatarFrameId;
  showWallpaperCountdown: boolean;
  merchType: MerchTypeId;
  envelopeStyle: EnvelopeStyleId;
  waxSeal: WaxSealId;
  musicTrack: MusicTrackId;
  timeLock: TimeLockId;
  voucher: VoucherState;
}

export interface ExportResult {
  title: string;
  subtitle: string;
  dimensions: string;
  filename: string;
  dataUrl: string;
}

export interface CardReceipt {
  openedAt: number | null;
  openCount: number;
  voucherClaimedAt: number | null;
  reaction: string;
  replyNote: string;
}

export interface SentCardRecord {
  id: string;
  ownerToken: string;
  toName: string;
  fromName: string;
  voucherTitle: string;
  createdAt: number;
  shareUrl: string;
  receipt?: CardReceipt | null;
}

export interface CardStatusResponse {
  id: string;
  createdAt: number;
  toName: string;
  fromName: string;
  voucherTitle: string;
  receipt: CardReceipt | null;
}
