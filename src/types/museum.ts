export type StoryStage =
  | 'tap_to_begin'
  | 'intro'
  | 'exploring'
  | 'dancing'
  | 'memory_flash'
  | 'countdown'
  | 'kneeling'
  | 'ring_closeup'
  | 'proposal_zoom'
  | 'accepted'
  | 'kissing'
  | 'final';

export type RoomTheme =
  | 'classic'
  | 'garden'
  | 'starry'
  | 'beach'
  | 'candlelight'
  | 'bengali';

export type OutfitStyle = 'default' | 'bengali' | 'modern';

export type FrameStyle = 'gold' | 'wood' | 'white' | 'heart' | 'polaroid';

export type LightingMode = 'day' | 'night';

export type ParticleEffect = 'none' | 'petals' | 'snow' | 'fireflies';

export type PlaceableItemType =
  | 'flowers'
  | 'candles'
  | 'fairy_lights'
  | 'balloons'
  | 'teddy_bear'
  | 'couple_bench'
  | 'heart_neon'
  | 'polaroid_string'
  | 'rug'
  | 'marigold_garland'
  | 'alpona_rug'
  | 'brass_lamp'
  | 'diya_set'
  | 'dolna'
  | 'rickshaw';

export interface AlbumPhoto {
  id: string;
  title: string;
  caption: string;
  date: string;
  frameStyle: FrameStyle;
  variant: 'centerpiece' | 'crimson' | 'sunlit' | 'sunset';
  customImageUrl?: string;
}

export interface AlbumRoom {
  id: string;
  title: string;
  theme: RoomTheme;
  coverImageUrl?: string;
  songId?: string;
  photos: AlbumPhoto[];
}

export interface PlacedItem {
  id: string;
  type: PlaceableItemType;
  roomId: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  text?: string;
}

export interface MusicTrack {
  id: string;
  title: string;
  source: 'builtin' | 'mp3' | 'youtube';
  builtinPreset?:
    | 'dreamy_doowop'
    | 'starlight_waltz'
    | 'sunset_acoustic'
    | 'music_box';
  url?: string;
}

export interface MuseumConfig {
  museumTitle: string;
  proposerName: string;
  recipientName: string;
  defaultLanguage?: 'en' | 'bn';
  proposerOutfit: OutfitStyle;
  partnerOutfit: OutfitStyle;
  proposalQuestion: string;
  acceptedMessage: string;
  anniversaryDate: string;
  loveLetterTitle: string;
  loveLetterBody: string;
  memoryJarNotes: string[];
  lightingMode: LightingMode;
  particleEffect: ParticleEffect;
  mainHallTheme: RoomTheme;
  mainHallSongId: string;
  timelineSongId: string;
  yesMomentSongId: string;
  starCeilingRoomIds: string[];
  albums: AlbumRoom[];
  placedItems: PlacedItem[];
  tracks: MusicTrack[];
}

export interface RoomDescriptor {
  id: string;
  title: string;
  kind: 'main' | 'timeline' | 'album' | 'secret';
  theme: RoomTheme;
  center: { x: number; z: number };
  danceCenter: { x: number; z: number };
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  teleportPos: { x: number; z: number };
  songId?: string;
}

export interface LoveMeterProgress {
  visitedPhotoIds: string[];
  visitedRoomIds: string[];
  readLoveLetter: boolean;
  usedMemoryJar: boolean;
  usedDance: boolean;
  usedDecorateOrCustomize: boolean;
  usedPropose: boolean;
  unlockedSecretRoom: boolean;
}

export interface SingleBadgePos {
  x: number;
  y: number;
  visible: boolean;
}

export interface ScreenBadgePos {
  proposer: SingleBadgePos;
  partner: SingleBadgePos;
}
