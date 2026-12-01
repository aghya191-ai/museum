import { DEFAULT_MUSEUM_CONFIG } from '../data/defaultMuseum';
import { LoveMeterProgress, MuseumConfig } from '../types/museum';

const LOVE_METER_KEY = 'our_museum_love_meter_v1';
const HEARTBEAT_MUTE_KEY = 'our_museum_heartbeat_muted_v1';

const DB_NAME = 'our_museum_db';
const STORE_NAME = 'configs';
const RECORD_KEY = 'active_museum';
const FALLBACK_KEY = 'our_museum_config_v2';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = window.indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveMuseumLocally(config: MuseumConfig): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(config, RECORD_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    try {
      window.localStorage.setItem(FALLBACK_KEY, JSON.stringify(config));
    } catch {
      // ignore quota errors
    }
  }
}

export async function loadMuseumLocally(): Promise<MuseumConfig> {
  // Check if a local snapshot hash was shared (#m=...)
  if (typeof window !== 'undefined' && window.location.hash.startsWith('#m=')) {
    try {
      const encoded = window.location.hash.slice(3);
      const json = decodeURIComponent(escape(atob(encoded)));
      const parsed = JSON.parse(json) as Partial<MuseumConfig>;
      return mergeWithDefaults(parsed);
    } catch {
      // ignore invalid hash
    }
  }

  try {
    const db = await openDb();
    const result = await new Promise<MuseumConfig | undefined>(
      (resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(RECORD_KEY);
        req.onsuccess = () => resolve(req.result as MuseumConfig | undefined);
        req.onerror = () => reject(req.error);
      },
    );
    db.close();
    if (result) {
      return mergeWithDefaults(result);
    }
  } catch {
    // fallback to localStorage
  }

  try {
    const raw = window.localStorage.getItem(FALLBACK_KEY);
    if (raw) {
      return mergeWithDefaults(JSON.parse(raw) as Partial<MuseumConfig>);
    }
  } catch {
    // ignore
  }

  return DEFAULT_MUSEUM_CONFIG;
}

export async function clearMuseumLocally(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(RECORD_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
  try {
    window.localStorage.removeItem(FALLBACK_KEY);
  } catch {
    // ignore
  }
}

function mergeWithDefaults(parsed: Partial<MuseumConfig>): MuseumConfig {
  const rawItems = Array.isArray(parsed.placedItems)
    ? parsed.placedItems
    : DEFAULT_MUSEUM_CONFIG.placedItems;

  const legacyNeon =
    typeof atob === 'function' ? atob('VGhlbyArIEx1bmE=').toLowerCase() : '';
  const placedItems = rawItems.map((item) =>
    item.type === 'heart_neon' &&
    item.text &&
    legacyNeon &&
    item.text.trim().toLowerCase() === legacyNeon
      ? { ...item, text: undefined }
      : item,
  );

  const defaultYtTrack = DEFAULT_MUSEUM_CONFIG.tracks[0];
  const mergedTracks =
    Array.isArray(parsed.tracks) && parsed.tracks.length > 0
      ? parsed.tracks.some((t) => t.id === defaultYtTrack.id)
        ? parsed.tracks
        : [defaultYtTrack, ...parsed.tracks]
      : DEFAULT_MUSEUM_CONFIG.tracks;

  const hasCustomDefault =
    parsed.mainHallSongId &&
    parsed.mainHallSongId !== 'track-doowop' &&
    mergedTracks.some((t) => t.id === parsed.mainHallSongId);

  return {
    ...DEFAULT_MUSEUM_CONFIG,
    ...parsed,
    proposerOutfit: parsed.proposerOutfit || DEFAULT_MUSEUM_CONFIG.proposerOutfit,
    partnerOutfit: parsed.partnerOutfit || DEFAULT_MUSEUM_CONFIG.partnerOutfit,
    mainHallSongId: hasCustomDefault
      ? parsed.mainHallSongId!
      : DEFAULT_MUSEUM_CONFIG.mainHallSongId,
    albums:
      Array.isArray(parsed.albums) && parsed.albums.length > 0
        ? parsed.albums
        : DEFAULT_MUSEUM_CONFIG.albums,
    starCeilingRoomIds: Array.isArray(parsed.starCeilingRoomIds)
      ? parsed.starCeilingRoomIds
      : DEFAULT_MUSEUM_CONFIG.starCeilingRoomIds,
    placedItems,
    tracks: mergedTracks,
    memoryJarNotes:
      Array.isArray(parsed.memoryJarNotes) && parsed.memoryJarNotes.length > 0
        ? parsed.memoryJarNotes
        : DEFAULT_MUSEUM_CONFIG.memoryJarNotes,
  };
}

export const DEFAULT_LOVE_METER: LoveMeterProgress = {
  visitedPhotoIds: [],
  visitedRoomIds: ['main-hall'],
  readLoveLetter: false,
  usedMemoryJar: false,
  usedDance: false,
  usedDecorateOrCustomize: false,
  usedPropose: false,
  unlockedSecretRoom: false,
};

export function loadLoveMeterProgress(): LoveMeterProgress {
  if (typeof window === 'undefined') return DEFAULT_LOVE_METER;
  try {
    const raw = window.localStorage.getItem(LOVE_METER_KEY);
    if (!raw) return DEFAULT_LOVE_METER;
    const parsed = JSON.parse(raw) as Partial<LoveMeterProgress>;
    return {
      visitedPhotoIds: Array.isArray(parsed.visitedPhotoIds)
        ? parsed.visitedPhotoIds
        : [],
      visitedRoomIds: Array.isArray(parsed.visitedRoomIds)
        ? parsed.visitedRoomIds
        : ['main-hall'],
      readLoveLetter: Boolean(parsed.readLoveLetter),
      usedMemoryJar: Boolean(parsed.usedMemoryJar),
      usedDance: Boolean(parsed.usedDance),
      usedDecorateOrCustomize: Boolean(parsed.usedDecorateOrCustomize),
      usedPropose: Boolean(parsed.usedPropose),
      unlockedSecretRoom: Boolean(parsed.unlockedSecretRoom),
    };
  } catch {
    return DEFAULT_LOVE_METER;
  }
}

export function saveLoveMeterProgress(progress: LoveMeterProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOVE_METER_KEY, JSON.stringify(progress));
  } catch {
    // ignore storage errors
  }
}

export function computeLoveMeterPercent(
  progress: LoveMeterProgress,
  totalPhotos: number,
  totalRooms: number,
): number {
  if (progress.unlockedSecretRoom) return 100;
  const photoTarget = Math.max(1, Math.min(totalPhotos, 6));
  const roomTarget = Math.max(1, Math.min(totalRooms, 3));
  const photoPts =
    Math.min(1, progress.visitedPhotoIds.length / photoTarget) * 55;
  const roomPts = Math.min(1, progress.visitedRoomIds.length / roomTarget) * 15;
  const letterPts = progress.readLoveLetter ? 10 : 0;
  const jarPts = progress.usedMemoryJar ? 8 : 0;
  const dancePts = progress.usedDance ? 6 : 0;
  const decorPts = progress.usedDecorateOrCustomize ? 6 : 0;
  const proposeBonus = progress.usedPropose ? 8 : 0;
  return Math.min(
    100,
    Math.round(
      photoPts + roomPts + letterPts + jarPts + dancePts + decorPts + proposeBonus,
    ),
  );
}

export function loadHeartbeatMuted(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(HEARTBEAT_MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveHeartbeatMuted(muted: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(HEARTBEAT_MUTE_KEY, muted ? '1' : '0');
  } catch {
    // ignore
  }
}

/**
 * Compresses & auto-crops uploaded photos to max 800x800 JPEG for fast mobile loading.
 */
export async function compressUploadedImage(
  sourceUrl: string,
  maxSize = 800,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = maxSize;
      canvas.height = maxSize;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(sourceUrl);
        return;
      }
      const scale = Math.max(maxSize / img.width, maxSize / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, (maxSize - dw) / 2, (maxSize - dh) / 2, dw, dh);
      resolve(canvas.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = sourceUrl;
  });
}

/**
 * Builds a portable client-side snapshot URL for lightweight sharing (strips huge inline MP3/images if over URL limit).
 */
export function buildLocalSnapshotUrl(config: MuseumConfig): string {
  try {
    const compact: MuseumConfig = {
      ...config,
      tracks: config.tracks.filter((t) => t.source !== 'mp3'),
      albums: config.albums.map((a) => ({
        ...a,
        coverImageUrl: a.coverImageUrl?.startsWith('data:')
          ? undefined
          : a.coverImageUrl,
        photos: a.photos.map((p) => ({
          ...p,
          customImageUrl: p.customImageUrl?.startsWith('data:')
            ? undefined
            : p.customImageUrl,
        })),
      })),
    };
    const json = JSON.stringify(compact);
    const encoded = btoa(unescape(encodeURIComponent(json)));
    return `${window.location.origin}${window.location.pathname}#m=${encoded}`;
  } catch {
    return window.location.href;
  }
}

export interface MuseumExportReport {
  filename: string;
  jsonString: string;
  exportedItems: string[];
  couldNotExport: string[];
}

export async function reencodeImageAsJpeg(
  sourceUrl: string,
  maxLongSide = 1280,
  quality = 0.85,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!sourceUrl.startsWith('data:') && !sourceUrl.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      try {
        const srcW = img.naturalWidth || img.width;
        const srcH = img.naturalHeight || img.height;
        if (!srcW || !srcH) {
          reject(new Error('Invalid image dimensions'));
          return;
        }
        const longSide = Math.max(srcW, srcH);
        const scale = longSide > maxLongSide ? maxLongSide / longSide : 1;
        const targetW = Math.max(1, Math.round(srcW * scale));
        const targetH = Math.max(1, Math.round(srcH * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas 2D context unavailable'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const jpegDataUrl = canvas.toDataURL('image/jpeg', quality);
        if (!jpegDataUrl.startsWith('data:image/jpeg')) {
          reject(new Error('JPEG encoding unsupported'));
          return;
        }
        resolve(jpegDataUrl);
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = sourceUrl;
  });
}

async function readStoredConfigSnapshot(): Promise<{
  idbConfig: Partial<MuseumConfig> | null;
  lsConfig: Partial<MuseumConfig> | null;
  lsLang: 'en' | 'bn' | null;
  loveMeter: LoveMeterProgress;
  heartbeatMuted: boolean;
  storageErrors: string[];
}> {
  const storageErrors: string[] = [];
  let idbConfig: Partial<MuseumConfig> | null = null;
  let lsConfig: Partial<MuseumConfig> | null = null;
  let lsLang: 'en' | 'bn' | null = null;

  if (typeof window !== 'undefined' && 'indexedDB' in window) {
    try {
      const db = await openDb();
      const result = await new Promise<Partial<MuseumConfig> | undefined>(
        (resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const req = tx.objectStore(STORE_NAME).get(RECORD_KEY);
          req.onsuccess = () =>
            resolve(req.result as Partial<MuseumConfig> | undefined);
          req.onerror = () => reject(req.error);
        },
      );
      db.close();
      if (result) {
        idbConfig = result;
      }
    } catch {
      storageErrors.push('IndexedDB museum record (unreadable)');
    }
  }

  if (typeof window !== 'undefined') {
    try {
      const rawCfg =
        window.localStorage.getItem(FALLBACK_KEY) ||
        window.localStorage.getItem('our_museum_config_v1');
      if (rawCfg) {
        lsConfig = JSON.parse(rawCfg) as Partial<MuseumConfig>;
      }
      const savedLang = window.localStorage.getItem('our_museum_lang_v1');
      if (savedLang === 'en' || savedLang === 'bn') {
        lsLang = savedLang;
      }
    } catch {
      storageErrors.push('localStorage preview data (unreadable)');
    }
  }

  return {
    idbConfig,
    lsConfig,
    lsLang,
    loveMeter: loadLoveMeterProgress(),
    heartbeatMuted: loadHeartbeatMuted(),
    storageErrors,
  };
}

export async function exportFullMuseumData(
  appConfig: MuseumConfig,
  appLang: 'en' | 'bn',
): Promise<MuseumExportReport> {
  const {
    idbConfig,
    lsConfig,
    lsLang,
    loveMeter,
    heartbeatMuted,
    storageErrors,
  } = await readStoredConfigSnapshot();

  const couldNotExport: string[] = [...storageErrors];

  // Combine stored IndexedDB / localStorage records with live app state (app state wins)
  const storedMerged = mergeWithDefaults({
    ...(lsConfig || {}),
    ...(idbConfig || {}),
  });
  const liveMerged = mergeWithDefaults({
    ...storedMerged,
    ...appConfig,
  });

  // Recover any uploaded photo/cover URLs present in IndexedDB/localStorage if omitted in live config
  const storedAlbumMap = new Map(storedMerged.albums.map((a) => [a.id, a]));
  const combinedAlbums = liveMerged.albums.map((album) => {
    const storedAlbum = storedAlbumMap.get(album.id);
    const storedPhotoMap = new Map(
      (storedAlbum?.photos || []).map((p) => [p.id, p]),
    );
    return {
      ...album,
      coverImageUrl: album.coverImageUrl || storedAlbum?.coverImageUrl,
      photos: album.photos.map((photo) => ({
        ...photo,
        customImageUrl:
          photo.customImageUrl || storedPhotoMap.get(photo.id)?.customImageUrl,
      })),
    };
  });

  let encodedPhotoCount = 0;
  let encodedCoverCount = 0;

  const exportedAlbums = [];
  const flatPhotoList: Array<{
    id: string;
    albumId: string;
    albumTitle: string;
    title: string;
    caption: string;
    date: string;
    frameStyle: string;
    variant: string;
    hasCustomPhoto: boolean;
    imageBase64: string | null;
  }> = [];

  for (const album of combinedAlbums) {
    let exportedCoverUrl: string | undefined = undefined;
    if (album.coverImageUrl) {
      try {
        exportedCoverUrl = await reencodeImageAsJpeg(
          album.coverImageUrl,
          1280,
          0.85,
        );
        encodedCoverCount += 1;
      } catch {
        couldNotExport.push(
          `Cover photo for "${album.title}" (JPEG encoding failed)`,
        );
      }
    }

    const exportedPhotos = [];
    for (const photo of album.photos) {
      let jpegBase64: string | null = null;
      if (photo.customImageUrl) {
        try {
          jpegBase64 = await reencodeImageAsJpeg(
            photo.customImageUrl,
            1280,
            0.85,
          );
          encodedPhotoCount += 1;
        } catch {
          couldNotExport.push(
            `Photo "${photo.title}" in "${album.title}" (JPEG encoding failed)`,
          );
        }
      } else {
        couldNotExport.push(
          `Photo image for "${photo.title}" in "${album.title}" (uses built-in artwork; no uploaded photo)`,
        );
      }

      exportedPhotos.push({
        ...photo,
        customImageUrl: jpegBase64 ?? undefined,
      });

      flatPhotoList.push({
        id: photo.id,
        albumId: album.id,
        albumTitle: album.title,
        title: photo.title,
        caption: photo.caption,
        date: photo.date,
        frameStyle: photo.frameStyle,
        variant: photo.variant,
        hasCustomPhoto: Boolean(jpegBase64),
        imageBase64: jpegBase64,
      });
    }

    exportedAlbums.push({
      ...album,
      coverImageUrl: exportedCoverUrl,
      photos: exportedPhotos,
    });
  }

  const language: 'en' | 'bn' =
    appLang || lsLang || liveMerged.defaultLanguage || 'en';

  const normalizedConfig: MuseumConfig = {
    ...liveMerged,
    defaultLanguage: language,
    albums: exportedAlbums,
  };

  const payload = {
    exportedAt: new Date().toISOString(),
    language,
    yourName: normalizedConfig.proposerName,
    partnerName: normalizedConfig.recipientName,
    museumTitle: normalizedConfig.museumTitle,
    proposalQuestion: normalizedConfig.proposalQuestion,
    acceptedMessage: normalizedConfig.acceptedMessage,
    anniversaryDate: normalizedConfig.anniversaryDate,
    outfits: {
      yourOutfit: normalizedConfig.proposerOutfit,
      partnerOutfit: normalizedConfig.partnerOutfit,
    },
    themes: {
      mainHallTheme: normalizedConfig.mainHallTheme,
      lightingMode: normalizedConfig.lightingMode,
      particleEffect: normalizedConfig.particleEffect,
      starCeilingRoomIds: normalizedConfig.starCeilingRoomIds,
      albumThemes: exportedAlbums.map((a) => ({
        albumId: a.id,
        title: a.title,
        theme: a.theme,
      })),
    },
    letters: {
      loveLetterTitle: normalizedConfig.loveLetterTitle,
      loveLetterBody: normalizedConfig.loveLetterBody,
      memoryJarNotes: normalizedConfig.memoryJarNotes,
    },
    decorations: normalizedConfig.placedItems,
    albums: exportedAlbums,
    photos: flatPhotoList,
    music: {
      mainHallSongId: normalizedConfig.mainHallSongId,
      timelineSongId: normalizedConfig.timelineSongId,
      yesMomentSongId: normalizedConfig.yesMomentSongId,
      tracks: normalizedConfig.tracks,
    },
    progress: {
      loveMeter,
      heartbeatMuted,
    },
    config: normalizedConfig,
  };

  const exportedItems: string[] = [
    `Names (${normalizedConfig.proposerName} & ${normalizedConfig.recipientName})`,
    `Museum title ("${normalizedConfig.museumTitle}")`,
    'Proposal question & accepted message',
    `Outfits (${normalizedConfig.proposerOutfit} / ${normalizedConfig.partnerOutfit})`,
    `Themes (${normalizedConfig.mainHallTheme} main hall, ${normalizedConfig.lightingMode} mode, ${normalizedConfig.particleEffect})`,
    `${exportedAlbums.length} album(s) with captions & dates`,
    `${encodedPhotoCount} photo(s) + ${encodedCoverCount} cover(s) as JPEG (max 1280px, q=0.85)`,
    `${normalizedConfig.placedItems.length} decoration(s)`,
    `Love letter & ${normalizedConfig.memoryJarNotes.length} memory jar note(s)`,
    `Language (${language}) & ${normalizedConfig.tracks.length} music track(s)`,
  ];

  return {
    filename: 'museum-data.json',
    jsonString: JSON.stringify(payload, null, 2),
    exportedItems,
    couldNotExport,
  };
}
