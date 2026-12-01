import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Footprints,
  Heart,
  HeartPulse,
  Map as MapIcon,
  Moon,
  Move,
  Music2,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
  Sparkles,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CountdownCurtainOverlay } from './components/CountdownCurtainOverlay';
import { CustomizeModal } from './components/CustomizeModal';
import { FloorPlanModal } from './components/FloorPlanModal';
import { LoadingScreen } from './components/LoadingScreen';
import { LoveLetterModal } from './components/LoveLetterModal';
import { LoveMeterBadge } from './components/LoveMeterBadge';
import { MemoryFlashOverlay } from './components/MemoryFlashOverlay';
import { MemoryJarModal } from './components/MemoryJarModal';
import {
  MuseumViewport,
  TeleportRequest,
} from './components/MuseumViewport';
import { ProposalOverlay } from './components/ProposalOverlay';
import { VirtualJoystick } from './components/VirtualJoystick';
import { DEFAULT_MUSEUM_CONFIG } from './data/defaultMuseum';
import { Language, TRANSLATIONS } from './i18n/translations';
import { ExhibitWaypoint } from './three/createMuseum';
import {
  AlbumPhoto,
  LoveMeterProgress,
  MuseumConfig,
  ParticleEffect,
  RoomDescriptor,
  ScreenBadgePos,
  StoryStage,
} from './types/museum';
import {
  clearMuseumLocally,
  computeLoveMeterPercent,
  loadHeartbeatMuted,
  loadLoveMeterProgress,
  loadMuseumLocally,
  saveHeartbeatMuted,
  saveLoveMeterProgress,
  saveMuseumLocally,
} from './utils/localPersistence';
import { musicManager } from './utils/musicManager';

const LANG_KEY = 'our_museum_lang_v1';
const EDIT_UNLOCK_KEY = 'our_museum_edit_unlocked_v1';

function loadInitialLang(): Language {
  if (typeof window === 'undefined') return 'en';
  const saved = window.localStorage.getItem(LANG_KEY);
  return saved === 'bn' ? 'bn' : 'en';
}

function hasUrlEditFlag(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.location.hash.includes('edit')) return true;
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('edit') === '1';
  } catch {
    return window.location.search.includes('edit=1');
  }
}

function isPreviewOrDevEnvironment(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  const isPublishedHost =
    host === 'ai.studio' ||
    host.endsWith('.ai.studio') ||
    host.startsWith('ais-pre-');
  if (isPublishedHost) return false;
  return (
    Boolean(import.meta.env.DEV) ||
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host.startsWith('ais-dev-')
  );
}

function loadEditUnlocked(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(EDIT_UNLOCK_KEY) === '1';
  } catch {
    return false;
  }
}

export default function App() {
  const [lang, setLang] = useState<Language>(loadInitialLang);
  const t = TRANSLATIONS[lang];

  const [urlEditFlag, setUrlEditFlag] = useState<boolean>(hasUrlEditFlag);
  const [titleUnlocked, setTitleUnlocked] = useState<boolean>(loadEditUnlocked);
  useEffect(() => {
    const onUrlChange = () => setUrlEditFlag(hasUrlEditFlag());
    window.addEventListener('hashchange', onUrlChange);
    window.addEventListener('popstate', onUrlChange);
    return () => {
      window.removeEventListener('hashchange', onUrlChange);
      window.removeEventListener('popstate', onUrlChange);
    };
  }, []);
  const isEditMode =
    urlEditFlag || titleUnlocked || isPreviewOrDevEnvironment();

  const [config, setConfig] = useState<MuseumConfig>(DEFAULT_MUSEUM_CONFIG);
  const [dataReady, setDataReady] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(18);
  const [loadingVisible, setLoadingVisible] = useState(true);

  const [stage, setStage] = useState<StoryStage>('tap_to_begin');
  const [introReplayNonce, setIntroReplayNonce] = useState(0);
  const [noClicks, setNoClicks] = useState(0);
  const [accepted, setAccepted] = useState(false);
  const [kissDismissed, setKissDismissed] = useState(false);

  const [rooms, setRooms] = useState<RoomDescriptor[]>([]);
  const [waypoints, setWaypoints] = useState<ExhibitWaypoint[]>([]);
  const [currentRoom, setCurrentRoom] = useState<RoomDescriptor | null>(null);
  const [tourIdx, setTourIdx] = useState<number>(0);
  const [tourStatus, setTourStatus] = useState<
    'running' | 'paused_user' | 'paused_joystick'
  >('running');
  const [pausedAtCurrentPhoto, setPausedAtCurrentPhoto] = useState(false);
  const [teleportReq, setTeleportReq] = useState<TeleportRequest | null>(null);
  const [activePhoto, setActivePhoto] = useState<AlbumPhoto | null>(null);

  // Modals & Decorate mode
  const [mapOpen, setMapOpen] = useState(false);
  const [letterOpen, setLetterOpen] = useState(false);
  const [jarOpen, setJarOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [decorateMode, setDecorateMode] = useState(false);
  const [selectedPlacedItemId, setSelectedPlacedItemId] = useState<
    string | null
  >(null);

  // Music & Mute State
  const [musicOn, setMusicOn] = useState(false);
  const [allMuted, setAllMuted] = useState(false);
  const [musicVolume, setMusicVolume] = useState(0.65);
  const [activeTrackTitle, setActiveTrackTitle] = useState<string>(
    DEFAULT_MUSEUM_CONFIG.tracks[0]?.title || '',
  );

  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [ytCollapsed, setYtCollapsed] = useState(false);
  const [songUnavailable, setSongUnavailable] = useState(false);

  // Love Meter, Secret Room Toast, & Heartbeat Proximity Mute
  const [loveMeter, setLoveMeter] = useState<LoveMeterProgress>(
    loadLoveMeterProgress,
  );
  const [heartbeatMuted, setHeartbeatMuted] = useState<boolean>(
    loadHeartbeatMuted,
  );
  const [secretToastOpen, setSecretToastOpen] = useState(false);
  const [lockedDoorToastOpen, setLockedDoorToastOpen] = useState(false);

  const proposerBadgeRef = useRef<HTMLDivElement | null>(null);
  const partnerBadgeRef = useRef<HTMLDivElement | null>(null);
  const zoomTimerRef = useRef<number | null>(null);
  const tourTimerRef = useRef<number | null>(null);
  const kissDanceTimerRef = useRef<number | null>(null);
  const secretToastTimerRef = useRef<number | null>(null);
  const lockedToastTimerRef = useRef<number | null>(null);
  const joystickRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const teleportNonceRef = useRef(0);
  const ytHostRef = useRef<HTMLDivElement | null>(null);
  const titleTapTimesRef = useRef<number[]>([]);

  const handleMuseumTitleTap = useCallback(() => {
    const now = Date.now();
    const recent = titleTapTimesRef.current.filter((ts) => now - ts <= 2500);
    recent.push(now);
    if (recent.length >= 5) {
      titleTapTimesRef.current = [];
      try {
        window.localStorage.setItem(EDIT_UNLOCK_KEY, '1');
      } catch {
        // ignore storage errors
      }
      setTitleUnlocked(true);
    } else {
      titleTapTimesRef.current = recent;
    }
  }, []);

  // Load saved local customization (IndexedDB / snapshot hash) or embedded default
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const loaded = await loadMuseumLocally();
      if (!cancelled) {
        setConfig(loaded);
        musicManager.setTracks(loaded.tracks);
        setActiveTrackTitle(
          musicManager.getActiveTrack()?.title || loaded.tracks[0]?.title || '',
        );
        setDataReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Persist changes locally in IndexedDB whenever edited after initial load
  useEffect(() => {
    if (!dataReady) return;
    void saveMuseumLocally(config);
    musicManager.setTracks(config.tracks);
    const current = musicManager.getActiveTrack();
    if (current) setActiveTrackTitle(current.title);
  }, [config, dataReady]);

  // Register persistent YouTube player host container and availability listener
  useEffect(() => {
    musicManager.setYouTubeHostElement(ytHostRef.current);
    const unsubscribe = musicManager.onStatusChange(setSongUnavailable);
    return () => {
      unsubscribe();
      musicManager.setYouTubeHostElement(null);
    };
  }, []);

  // Preload default song during Tap to Begin screen
  useEffect(() => {
    if (dataReady && stage === 'tap_to_begin') {
      musicManager.preloadTrack(config.mainHallSongId || config.tracks[0]?.id);
    }
  }, [dataReady, stage, config.mainHallSongId, config.tracks]);

  // Smooth loading progress bar
  useEffect(() => {
    if (sceneReady && dataReady) {
      setLoadingProgress(100);
      const timer = window.setTimeout(() => {
        setLoadingVisible(false);
      }, 450);
      return () => window.clearTimeout(timer);
    }
    const interval = window.setInterval(() => {
      setLoadingProgress((p) => (p < 88 ? p + 8 : p));
    }, 110);
    return () => window.clearInterval(interval);
  }, [sceneReady, dataReady]);

  // Persist language choice
  useEffect(() => {
    try {
      window.localStorage.setItem(LANG_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  // Clear timers safely
  const clearZoomTimer = () => {
    if (zoomTimerRef.current !== null) {
      window.clearTimeout(zoomTimerRef.current);
      zoomTimerRef.current = null;
    }
  };
  const clearTourTimer = () => {
    if (tourTimerRef.current !== null) {
      window.clearTimeout(tourTimerRef.current);
      tourTimerRef.current = null;
    }
  };
  const clearKissDanceTimer = () => {
    if (kissDanceTimerRef.current !== null) {
      window.clearTimeout(kissDanceTimerRef.current);
      kissDanceTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearZoomTimer();
      clearTourTimer();
      clearKissDanceTimer();
      if (secretToastTimerRef.current !== null) {
        window.clearTimeout(secretToastTimerRef.current);
      }
      if (lockedToastTimerRef.current !== null) {
        window.clearTimeout(lockedToastTimerRef.current);
      }
    };
  }, []);

  // Persist Love Meter & Heartbeat Mute preference
  useEffect(() => {
    saveLoveMeterProgress(loveMeter);
  }, [loveMeter]);

  useEffect(() => {
    musicManager.setHeartbeatMuted(heartbeatMuted);
    saveHeartbeatMuted(heartbeatMuted);
  }, [heartbeatMuted]);

  useEffect(() => {
    musicManager.setAllMuted(allMuted);
  }, [allMuted]);

  const allFramedPhotos = useMemo(
    () => config.albums.flatMap((a) => a.photos),
    [config.albums],
  );
  const albumWaypoints = useMemo(() => {
    const ordered: ExhibitWaypoint[] = [];
    for (const album of config.albums) {
      for (const wp of waypoints) {
        if (wp.roomId === album.id) {
          ordered.push(wp);
        }
      }
    }
    return ordered;
  }, [config.albums, waypoints]);

  const regularRoomCount = useMemo(
    () => Math.max(1, rooms.filter((r) => r.kind !== 'secret').length),
    [rooms],
  );
  const loveMeterPercent = useMemo(
    () =>
      computeLoveMeterPercent(
        loveMeter,
        allFramedPhotos.length,
        regularRoomCount,
      ),
    [loveMeter, allFramedPhotos.length, regularRoomCount],
  );
  const secretUnlocked = loveMeterPercent >= 100 || loveMeter.unlockedSecretRoom;

  // Trigger celebratory unlock fanfare + toast once when Love Meter reaches 100%
  useEffect(() => {
    if (loveMeterPercent >= 100 && !loveMeter.unlockedSecretRoom) {
      setLoveMeter((prev) =>
        prev.unlockedSecretRoom ? prev : { ...prev, unlockedSecretRoom: true },
      );
      musicManager.playUnlockFanfare();
      setSecretToastOpen(true);
      if (secretToastTimerRef.current !== null) {
        window.clearTimeout(secretToastTimerRef.current);
      }
      secretToastTimerRef.current = window.setTimeout(() => {
        setSecretToastOpen(false);
      }, 6500);
    }
  }, [loveMeterPercent, loveMeter.unlockedSecretRoom]);

  const pauseTour = useCallback(
    (reason: 'paused_user' | 'paused_joystick') => {
      clearTourTimer();
      if (pausedAtCurrentPhoto) {
        setTourIdx((prev) => prev + 1);
        setPausedAtCurrentPhoto(false);
        setActivePhoto(null);
      }
      setTourStatus(reason);
    },
    [pausedAtCurrentPhoto],
  );

  // Keyboard shortcut 'H' (dock) & WASD manual override pauses Auto Tour
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA'
      ) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (
        stage === 'exploring' &&
        tourStatus === 'running' &&
        [
          'KeyW',
          'KeyA',
          'KeyS',
          'KeyD',
          'ArrowUp',
          'ArrowDown',
          'ArrowLeft',
          'ArrowRight',
        ].includes(e.code)
      ) {
        pauseTour('paused_joystick');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, tourStatus, pauseTour]);

  const anniversaryLabels = useMemo(
    () => ({
      daysTogether: t.anniversaryDaysTogether,
      nextCountdown: t.anniversaryNextCountdown,
      happyToday: t.anniversaryHappyToday,
    }),
    [
      t.anniversaryDaysTogether,
      t.anniversaryNextCountdown,
      t.anniversaryHappyToday,
    ],
  );

  const secretRoomLabels = useMemo(
    () => ({
      favoriteSuffix: t.secretFavoriteSuffix,
      roomTitle: t.secretRoomTitle,
    }),
    [t.secretFavoriteSuffix, t.secretRoomTitle],
  );

  const loveMeterLabels = useMemo(
    () => ({
      title: t.loveMeterTitle,
      goalHint: t.loveMeterGoalHint,
      framesLabel: t.loveMeterFramesLabel,
      roomsLabel: t.loveMeterRoomsLabel,
      letterLabel: t.loveMeterLetterLabel,
      jarLabel: t.loveMeterJarLabel,
      danceLabel: t.loveMeterDanceLabel,
      decorLabel: t.loveMeterDecorLabel,
      visitSecretRoom: t.visitSecretRoom,
    }),
    [
      t.loveMeterTitle,
      t.loveMeterGoalHint,
      t.loveMeterFramesLabel,
      t.loveMeterRoomsLabel,
      t.loveMeterLetterLabel,
      t.loveMeterJarLabel,
      t.loveMeterDanceLabel,
      t.loveMeterDecorLabel,
      t.visitSecretRoom,
    ],
  );

  const handleBadgeMove = useCallback((pos: ScreenBadgePos) => {
    const pEl = proposerBadgeRef.current;
    if (pEl) {
      if (!pos.proposer.visible) {
        pEl.style.opacity = '0';
      } else {
        pEl.style.opacity = '1';
        pEl.style.transform = `translate3d(${pos.proposer.x}px, ${pos.proposer.y}px, 0) translate(-50%, -100%)`;
      }
    }
    const rEl = partnerBadgeRef.current;
    if (rEl) {
      if (!pos.partner.visible) {
        rEl.style.opacity = '0';
      } else {
        rEl.style.opacity = '1';
        rEl.style.transform = `translate3d(${pos.partner.x}px, ${pos.partner.y}px, 0) translate(-50%, -100%)`;
      }
    }
  }, []);

  const handleWorldBuilt = useCallback(
    (builtRooms: RoomDescriptor[], builtWaypoints: ExhibitWaypoint[]) => {
      setRooms(builtRooms);
      setWaypoints(builtWaypoints);
      setCurrentRoom((prev) => {
        if (prev) {
          const match = builtRooms.find((r) => r.id === prev.id);
          if (match) return match;
        }
        return builtRooms[0] || null;
      });
    },
    [],
  );

  const handleVisitPhoto = useCallback((photoId: string) => {
    setLoveMeter((prev) =>
      prev.visitedPhotoIds.includes(photoId)
        ? prev
        : { ...prev, visitedPhotoIds: [...prev.visitedPhotoIds, photoId] },
    );
  }, []);

  const handleRoomChange = useCallback((room: RoomDescriptor) => {
    setCurrentRoom(room);
    if (room.kind !== 'secret') {
      setLoveMeter((prev) =>
        prev.visitedRoomIds.includes(room.id)
          ? prev
          : { ...prev, visitedRoomIds: [...prev.visitedRoomIds, room.id] },
      );
    }
  }, []);

  const startProposalSequence = useCallback(() => {
    clearZoomTimer();
    clearTourTimer();
    clearKissDanceTimer();
    setDecorateMode(false);
    setActivePhoto(null);
    setPausedAtCurrentPhoto(false);
    setLoveMeter((prev) =>
      prev.usedPropose ? prev : { ...prev, usedPropose: true },
    );
    musicManager.setSoftMode(true);
    musicManager.playSoftClick();
    setStage('memory_flash');
  }, []);

  const handleArrivedAtTourWaypoint = useCallback(
    (wp: ExhibitWaypoint) => {
      if (stage !== 'exploring' || tourStatus !== 'running') return;
      if (wp.photo) {
        handleVisitPhoto(wp.photo.id);
        setActivePhoto(wp.photo);
      }
      setPausedAtCurrentPhoto(true);
      clearTourTimer();
      tourTimerRef.current = window.setTimeout(() => {
        setActivePhoto(null);
        setPausedAtCurrentPhoto(false);
        setTourIdx((prev) => prev + 1);
      }, 3400);
    },
    [stage, tourStatus, handleVisitPhoto],
  );

  const handleMemoryFlashComplete = useCallback(() => {
    setStage((curr) => (curr === 'memory_flash' ? 'countdown' : curr));
  }, []);

  const handleCountdownBeat = useCallback(() => {
    musicManager.playCountdownPulse();
    if (
      !heartbeatMuted &&
      !allMuted &&
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function'
    ) {
      try {
        navigator.vibrate(40);
      } catch {
        // ignore
      }
    }
  }, [heartbeatMuted, allMuted]);

  const handleCountdownRevealRing = useCallback(() => {
    clearZoomTimer();
    setStage('kneeling');
    musicManager.playSparkleChime();
    zoomTimerRef.current = window.setTimeout(() => {
      setStage((curr) => (curr === 'kneeling' ? 'ring_closeup' : curr));
      zoomTimerRef.current = window.setTimeout(() => {
        setStage((curr) => (curr === 'ring_closeup' ? 'proposal_zoom' : curr));
      }, 2150);
    }, 1100);
  }, []);

  const handleOpenProposalZoom = useCallback(() => {
    clearZoomTimer();
    setDecorateMode(false);
    setActivePhoto(null);
    setStage('proposal_zoom');
    musicManager.setSoftMode(true);
    musicManager.playSoftClick();
  }, []);

  const handleCloseProposalZoom = useCallback(() => {
    if (!isEditMode) return;
    clearZoomTimer();
    setStage(accepted ? 'accepted' : 'kneeling');
  }, [accepted, isEditMode]);

  const handleNoClick = useCallback(() => {
    musicManager.playSoftClick();
    setNoClicks((c) => Math.min(c + 1, 3));
  }, []);

  const handleYesClick = useCallback(() => {
    clearZoomTimer();
    setAccepted(true);
    setKissDismissed(false);
    musicManager.setSoftMode(false);
    musicManager.playSparkleChime();

    // Keep the started default song playing seamlessly (never restart it)
    if (!musicManager.getIsPlaying()) {
      musicManager.startGuidedSong(
        config.mainHallSongId || config.tracks[0]?.id,
      );
      setMusicOn(true);
    }

    zoomTimerRef.current = window.setTimeout(() => {
      setStage('accepted');
    }, 1500);
  }, [config.mainHallSongId, config.tracks]);

  const handleKissYes = useCallback(() => {
    clearKissDanceTimer();
    setStage('kissing');
    musicManager.setSoftMode(false);
    musicManager.playSparkleChime();
    kissDanceTimerRef.current = window.setTimeout(() => {
      setLoveMeter((prev) =>
        prev.usedDance ? prev : { ...prev, usedDance: true },
      );
      setStage('dancing');
    }, 4500);
  }, []);

  const handleTapToBegin = useCallback(() => {
    clearZoomTimer();
    clearTourTimer();
    clearKissDanceTimer();
    setAccepted(false);
    setNoClicks(0);
    setKissDismissed(false);
    setActivePhoto(null);
    setPausedAtCurrentPhoto(false);
    setTourIdx(0);
    setTourStatus('running');
    musicManager.startGuidedSong(config.mainHallSongId || config.tracks[0]?.id);
    setMusicOn(true);
    setActiveTrackTitle(
      musicManager.getActiveTrack()?.title || config.tracks[0]?.title || '',
    );
    setIntroReplayNonce((n) => n + 1);
    setStage('intro');
  }, [config.mainHallSongId, config.tracks]);

  const handleIntroComplete = useCallback(() => {
    setTourIdx(0);
    setTourStatus('running');
    setPausedAtCurrentPhoto(false);
    setStage('exploring');
  }, []);

  const handleSkipIntro = useCallback(() => {
    musicManager.setSoftMode(false);
    musicManager.playSoftClick();
    setTourIdx(0);
    setTourStatus('running');
    setPausedAtCurrentPhoto(false);
    setStage('exploring');
  }, []);

  const handleReplayIntro = useCallback(() => {
    clearZoomTimer();
    clearTourTimer();
    clearKissDanceTimer();
    setAccepted(false);
    setNoClicks(0);
    setKissDismissed(false);
    setActivePhoto(null);
    setPausedAtCurrentPhoto(false);
    setTourIdx(0);
    setTourStatus('running');
    setDecorateMode(false);
    setIntroReplayNonce((n) => n + 1);
    setStage('intro');
  }, []);

  const handleStartDance = useCallback(() => {
    clearZoomTimer();
    clearTourTimer();
    clearKissDanceTimer();
    setDecorateMode(false);
    setActivePhoto(null);
    setPausedAtCurrentPhoto(false);
    setLoveMeter((prev) =>
      prev.usedDance ? prev : { ...prev, usedDance: true },
    );
    musicManager.setSoftMode(false);
    if (!musicManager.getIsPlaying()) {
      musicManager.startGuidedSong(
        config.mainHallSongId || config.tracks[0]?.id,
      );
      setMusicOn(true);
    }
    musicManager.playSparkleChime();
    setStage('dancing');
  }, [config.mainHallSongId, config.tracks]);

  const handleDanceComplete = useCallback(() => {
    setStage((curr) => (curr === 'dancing' ? 'final' : curr));
  }, []);

  const handleNextMemory = useCallback(() => {
    musicManager.setSoftMode(false);
    musicManager.playSoftClick();
    setTourStatus('running');
    clearTourTimer();
    setActivePhoto(null);
    setPausedAtCurrentPhoto(false);
    if (stage !== 'exploring') {
      setTourIdx(0);
      setStage('exploring');
      return;
    }
    setTourIdx((prev) => prev + 1);
  }, [stage]);

  const handleReplay = useCallback(() => {
    clearZoomTimer();
    clearTourTimer();
    clearKissDanceTimer();
    setAccepted(false);
    setNoClicks(0);
    setKissDismissed(false);
    setActivePhoto(null);
    setPausedAtCurrentPhoto(false);
    setTourIdx(0);
    setTourStatus('running');
    musicManager.setSoftMode(false);
    if (!musicManager.getIsPlaying()) {
      musicManager.startGuidedSong(
        config.mainHallSongId || config.tracks[0]?.id,
      );
      setMusicOn(true);
    }
    setIntroReplayNonce((n) => n + 1);
    setStage('intro');
  }, [config.mainHallSongId, config.tracks]);

  const handleToggleMusic = useCallback(() => {
    const active = musicManager.toggle();
    setMusicOn(active);
    const track = musicManager.getActiveTrack();
    if (track) setActiveTrackTitle(track.title);
  }, []);

  const handlePrevSong = useCallback(() => {
    const prev = musicManager.prevTrack();
    if (prev) {
      setActiveTrackTitle(prev.title);
      if (!musicManager.getIsPlaying()) {
        musicManager.play();
        setMusicOn(true);
      }
    }
  }, []);

  const handleNextSong = useCallback(() => {
    const next = musicManager.nextTrack();
    if (next) {
      setActiveTrackTitle(next.title);
      if (!musicManager.getIsPlaying()) {
        musicManager.play();
        setMusicOn(true);
      }
    }
  }, []);

  const handleVolumeChange = useCallback((val: number) => {
    setMusicVolume(val);
    musicManager.setVolume(val);
  }, []);

  const handlePlaySpecificTrack = useCallback((trackId: string) => {
    musicManager.switchToTrack(trackId, false);
    setMusicOn(true);
    const tr = musicManager.getActiveTrack();
    if (tr) setActiveTrackTitle(tr.title);
  }, []);

  const handleTeleport = useCallback((room: RoomDescriptor) => {
    teleportNonceRef.current += 1;
    clearTourTimer();
    setActivePhoto(null);
    setPausedAtCurrentPhoto(false);
    setTourStatus('paused_user');
    setStage('exploring');
    setTeleportReq({
      x: room.teleportPos.x,
      z: room.teleportPos.z,
      roomId: room.id,
      nonce: teleportNonceRef.current,
    });
  }, []);

  const handleVisitSecretRoom = useCallback(() => {
    const secret = rooms.find((r) => r.kind === 'secret');
    if (secret) {
      setSecretToastOpen(false);
      handleTeleport(secret);
    }
  }, [rooms, handleTeleport]);

  const handleTapLockedGoldenDoor = useCallback(() => {
    musicManager.playSoftClick();
    setLockedDoorToastOpen(true);
    if (lockedToastTimerRef.current !== null) {
      window.clearTimeout(lockedToastTimerRef.current);
    }
    lockedToastTimerRef.current = window.setTimeout(() => {
      setLockedDoorToastOpen(false);
    }, 3200);
  }, []);

  const handleOpenLoveLetter = useCallback(() => {
    setLetterOpen(true);
    setLoveMeter((prev) =>
      prev.readLoveLetter ? prev : { ...prev, readLoveLetter: true },
    );
  }, []);

  const handleOpenMemoryJar = useCallback(() => {
    setJarOpen(true);
    setLoveMeter((prev) =>
      prev.usedMemoryJar ? prev : { ...prev, usedMemoryJar: true },
    );
  }, []);

  const handleConfigChangeFromCustomize = useCallback(
    (next: MuseumConfig) => {
      setConfig(next);
      setLoveMeter((prev) =>
        prev.usedDecorateOrCustomize
          ? prev
          : { ...prev, usedDecorateOrCustomize: true },
      );
    },
    [],
  );

  const handleCommitPlacedItemPosition = useCallback(
    (itemId: string, x: number, y: number, z: number, rotY: number) => {
      setConfig((prev) => ({
        ...prev,
        placedItems: prev.placedItems.map((p) =>
          p.id === itemId ? { ...p, x, y, z, rotY } : p,
        ),
      }));
    },
    [],
  );

  const cycleParticles = () => {
    const order: ParticleEffect[] = ['none', 'petals', 'snow', 'fireflies'];
    const next = order[(order.indexOf(config.particleEffect) + 1) % order.length];
    setConfig((prev) => ({ ...prev, particleEffect: next }));
  };

  const handleResetDefaults = () => {
    void clearMuseumLocally();
    setConfig(DEFAULT_MUSEUM_CONFIG);
    setSelectedPlacedItemId(null);
  };

  const selectedPlacedItem = useMemo(
    () =>
      config.placedItems.find((p) => p.id === selectedPlacedItemId) || null,
    [config.placedItems, selectedPlacedItemId],
  );

  const particleLabelMap: Record<ParticleEffect, string> = {
    none: t.particleNone,
    petals: t.particlePetals,
    snow: t.particleSnow,
    fireflies: t.particleFireflies,
  };

  const isNight = config.lightingMode === 'night';
  const showKissPrompt = stage === 'accepted' && !kissDismissed;
  const headingToProposal =
    stage === 'exploring' &&
    tourStatus === 'running' &&
    rooms.length > 0 &&
    tourIdx >= albumWaypoints.length;
  const activeTourWaypoint =
    stage === 'exploring' &&
    tourStatus === 'running' &&
    !headingToProposal
      ? albumWaypoints[tourIdx] ?? null
      : null;
  const activeTrack = useMemo(
    () =>
      config.tracks.find((tr) => tr.title === activeTrackTitle) ||
      config.tracks.find((tr) => tr.id === config.mainHallSongId) ||
      config.tracks[0] ||
      null,
    [config.tracks, config.mainHallSongId, activeTrackTitle],
  );
  const isYouTubeTrack = activeTrack?.source === 'youtube';

  const showHud =
    stage !== 'tap_to_begin' &&
    stage !== 'intro' &&
    stage !== 'memory_flash' &&
    stage !== 'countdown' &&
    stage !== 'final';

  return (
    <main
      className={`relative w-screen h-screen overflow-hidden ${
        isNight ? 'bg-[#161726]' : 'bg-[#eae5dc]'
      }`}
    >
      {/* Cute Progress Loading Screen */}
      <LoadingScreen
        museumTitle={config.museumTitle}
        proposerName={config.proposerName}
        recipientName={config.recipientName}
        subtitle={loadingProgress >= 100 ? t.loadingReady : t.loadingSubtitle}
        progress={loadingProgress}
        visible={loadingVisible}
      />

      {/* Isolated 3D WebGL Viewport */}
      <MuseumViewport
        config={config}
        stage={stage}
        noClicks={noClicks}
        accepted={accepted}
        activeTourWaypoint={activeTourWaypoint}
        isAutoTour={stage === 'exploring' && tourStatus === 'running'}
        headingToProposal={headingToProposal}
        hasActivePhoto={activePhoto !== null}
        teleportRequest={teleportReq}
        decorateMode={isEditMode && decorateMode}
        selectedPlacedItemId={selectedPlacedItemId}
        introReplayNonce={introReplayNonce}
        secretUnlocked={secretUnlocked}
        secretRoomLabels={secretRoomLabels}
        heartbeatMuted={heartbeatMuted || allMuted}
        anniversaryLabels={anniversaryLabels}
        joystickRef={joystickRef}
        onSceneReady={() => setSceneReady(true)}
        onWorldBuilt={handleWorldBuilt}
        onRoomChange={handleRoomChange}
        onSelectPhoto={(photo) => setActivePhoto(photo)}
        onVisitPhoto={handleVisitPhoto}
        onArrivedAtTourWaypoint={handleArrivedAtTourWaypoint}
        onTapLockedGoldenDoor={handleTapLockedGoldenDoor}
        onOpenLoveLetter={handleOpenLoveLetter}
        onOpenMemoryJar={handleOpenMemoryJar}
        onOpenProposalZoom={handleOpenProposalZoom}
        onReachedProposalSpot={startProposalSequence}
        onIntroComplete={handleIntroComplete}
        onDanceComplete={handleDanceComplete}
        onBadgeMove={handleBadgeMove}
        onClearWaypoint={() => {
          if (tourStatus === 'running') {
            pauseTour('paused_joystick');
          }
        }}
        onSelectPlacedItem={setSelectedPlacedItemId}
        onCommitPlacedItemPosition={handleCommitPlacedItemPosition}
      />

      {/* Dark "Tap to begin" Opening Screen */}
      {stage === 'tap_to_begin' && !loadingVisible && (
        <div
          className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#0d0a0c]/94 text-[#FAF6EE] px-6 text-center select-none"
          role="dialog"
          aria-modal="true"
          aria-label={config.museumTitle}
        >
          <div className="fixed top-4 right-4 sm:right-6 flex items-center gap-0.5 p-0.5 rounded-full bg-white/10 border border-white/15">
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                lang === 'en' ? 'bg-white text-[#1a1416]' : 'text-white/80'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang('bn')}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                lang === 'bn' ? 'bg-white text-[#1a1416]' : 'text-white/80'
              }`}
            >
              বাংলা
            </button>
          </div>

          <p className="text-xs sm:text-sm uppercase tracking-[0.24em] text-[#F4A6BE] mb-3">
            {config.proposerName} &amp; {config.recipientName}
          </p>
          <h1 className="font-display-serif text-4xl sm:text-6xl font-semibold tracking-tight text-[#FFF9F2] max-w-xl">
            {config.museumTitle}
          </h1>
          <p className="mt-4 text-sm text-[#D8CCC4] max-w-sm">
            {t.tapToBeginHint}
          </p>

          <button
            type="button"
            onClick={handleTapToBegin}
            className="mt-8 inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full bg-[#C83258] hover:bg-[#B2284B] active:scale-[0.98] text-white text-sm sm:text-base font-semibold shadow-xl transition-all cursor-pointer"
          >
            <Heart className="w-4 h-4 fill-current" />
            {t.tapToBegin}
          </button>
        </div>
      )}

      {/* Cinematic Intro Skip Button (subtle corner while door opens & couple walks in) */}
      {stage === 'intro' && !loadingVisible && (
        <button
          type="button"
          onClick={handleSkipIntro}
          className="fixed top-4 right-4 sm:right-6 z-30 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/90 hover:bg-white text-[#231F1D] text-xs font-semibold shadow-lg cursor-pointer"
        >
          {t.skipIntro}
        </button>
      )}

      {/* Minimal Top-Left Museum Header */}
      {showHud && (
        <header className="pointer-events-none fixed top-4 left-4 sm:left-5 z-10 flex flex-col">
          <h1
            onClick={handleMuseumTitleTap}
            className={`pointer-events-auto select-none font-display-serif text-xl sm:text-2xl font-semibold tracking-tight leading-none ${
              isNight ? 'text-[#FAF6EE]' : 'text-[#231F1D]'
            }`}
          >
            {config.museumTitle}
          </h1>
          <p
            className={`mt-1 text-xs ${
              isNight ? 'text-[#C6BEB2]' : 'text-[#6B6259]'
            }`}
          >
            {config.proposerName} &amp; {config.recipientName}
            {currentRoom ? ` · ${currentRoom.title}` : ''}
          </p>
        </header>
      )}

      {/* Top-Right Controls: Viewer sees Love Meter, Mute, EN/বাংলা (+ Edit tools only when #edit) */}
      {showHud && (
        <div className="fixed top-3.5 right-3.5 sm:right-5 z-20 flex flex-wrap items-center justify-end gap-1.5">
          <LoveMeterBadge
            percent={loveMeterPercent}
            progress={loveMeter}
            totalPhotos={allFramedPhotos.length}
            totalRooms={regularRoomCount}
            labels={loveMeterLabels}
            onVisitSecretRoom={handleVisitSecretRoom}
          />

          <button
            type="button"
            onClick={() => setAllMuted((m) => !m)}
            title={allMuted ? t.unmuteAudio : t.muteAudio}
            aria-label={allMuted ? t.unmuteAudio : t.muteAudio}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border text-xs font-medium shadow-sm cursor-pointer ${
              allMuted
                ? 'bg-[#FAF8F4]/95 border-[#DCD4C8] text-[#8E8277] hover:bg-white'
                : 'bg-[#FAF8F4]/95 border-[#DCD4C8] text-[#231F1D] hover:bg-white'
            }`}
          >
            {allMuted ? (
              <VolumeX className="w-3.5 h-3.5 text-[#C83258]" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-[#C83258]" />
            )}
          </button>

          {isEditMode && (
            <>
              <button
                type="button"
                onClick={() => setHeartbeatMuted((m) => !m)}
                title={heartbeatMuted ? t.heartbeatMuted : t.heartbeatOn}
                aria-label={heartbeatMuted ? t.heartbeatMuted : t.heartbeatOn}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border text-xs font-medium shadow-sm cursor-pointer ${
                  heartbeatMuted
                    ? 'bg-[#FAF8F4]/95 border-[#DCD4C8] text-[#8E8277] hover:bg-white'
                    : 'bg-[#FAF8F4]/95 border-[#DCD4C8] text-[#C83258] hover:bg-white'
                }`}
              >
                <HeartPulse className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setMapOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FAF8F4]/95 border border-[#DCD4C8] text-[#231F1D] text-xs font-semibold shadow-sm hover:bg-white cursor-pointer"
              >
                <MapIcon className="w-3.5 h-3.5 text-[#C83258]" />
                {t.map}
              </button>

              <button
                type="button"
                onClick={() =>
                  setConfig((prev) => ({
                    ...prev,
                    lightingMode: prev.lightingMode === 'day' ? 'night' : 'day',
                  }))
                }
                title={isNight ? t.dayMode : t.nightMode}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#FAF8F4]/95 border border-[#DCD4C8] text-[#231F1D] text-xs font-medium shadow-sm hover:bg-white cursor-pointer"
              >
                {isNight ? (
                  <Moon className="w-3.5 h-3.5 text-[#6366F1]" />
                ) : (
                  <Sun className="w-3.5 h-3.5 text-[#D97706]" />
                )}
                <span className="hidden sm:inline">
                  {isNight ? t.nightMode : t.dayMode}
                </span>
              </button>

              <button
                type="button"
                onClick={cycleParticles}
                title={t.particlesLabel}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#FAF8F4]/95 border border-[#DCD4C8] text-[#231F1D] text-xs font-medium shadow-sm hover:bg-white cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#C83258]" />
                <span className="hidden sm:inline">
                  {particleLabelMap[config.particleEffect]}
                </span>
              </button>
            </>
          )}

          <div className="flex items-center gap-0.5 p-0.5 rounded-full bg-[#FAF8F4]/95 border border-[#DCD4C8] shadow-sm">
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-2 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                lang === 'en' ? 'bg-[#2B2420] text-white' : 'text-[#5A5149]'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang('bn')}
              className={`px-2 py-1 rounded-full text-[11px] font-semibold cursor-pointer ${
                lang === 'bn' ? 'bg-[#2B2420] text-white' : 'text-[#5A5149]'
              }`}
            >
              বাংলা
            </button>
          </div>
        </div>
      )}

      {/* Secret Room Unlocked Celebration Toast */}
      {secretToastOpen && (
        <div
          className="fixed top-16 left-1/2 -translate-x-1/2 z-30 flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-[#FFFBEB] border border-[#D4AF37] text-[#5C3A08] shadow-xl max-w-[92vw]"
          role="status"
        >
          <Sparkles className="w-4 h-4 text-[#D97706] shrink-0" />
          <div className="text-xs leading-snug">
            <p className="font-bold">{t.loveMeterUnlockedTitle}</p>
            <p className="text-[11px] text-[#7A5724]">{t.loveMeterUnlockedBody}</p>
          </div>
          <button
            type="button"
            onClick={handleVisitSecretRoom}
            className="shrink-0 px-3 py-1 rounded-full bg-[#C88D22] hover:bg-[#B27B18] text-white text-xs font-semibold cursor-pointer"
          >
            {t.visitSecretRoom}
          </button>
        </div>
      )}

      {/* Locked Golden Door Hint Toast */}
      {lockedDoorToastOpen && (
        <div
          className="fixed top-16 left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-full bg-[#1F1B18]/90 text-[#FDE68A] border border-[#D4AF37]/50 text-xs font-medium shadow-xl whitespace-nowrap"
          role="status"
        >
          {t.secretDoorLockedMsg}
        </div>
      )}

      {/* Decorate Mode Active HUD */}
      {decorateMode && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-20 flex flex-wrap items-center justify-center gap-2 px-4 py-2 rounded-2xl bg-[#1F1B18]/92 text-white text-xs shadow-xl border border-white/15 max-w-[94vw]">
          <span className="flex items-center gap-1.5 font-medium">
            <Move className="w-3.5 h-3.5 text-[#F472B6]" />
            {t.decorateModeBanner}
          </span>

          {selectedPlacedItem && (
            <div className="flex items-center gap-1.5 pl-2 border-l border-white/20">
              {selectedPlacedItem.type === 'heart_neon' && (
                <input
                  type="text"
                  value={
                    selectedPlacedItem.text ??
                    `${config.proposerName} + ${config.recipientName}`
                  }
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      placedItems: prev.placedItems.map((p) =>
                        p.id === selectedPlacedItem.id
                          ? { ...p, text: e.target.value }
                          : p,
                      ),
                    }))
                  }
                  placeholder={`${config.proposerName} + ${config.recipientName}`}
                  className="w-28 px-2 py-1 rounded bg-white/15 text-white text-xs focus:outline-none"
                />
              )}
              <button
                type="button"
                onClick={() =>
                  setConfig((prev) => ({
                    ...prev,
                    placedItems: prev.placedItems.map((p) =>
                      p.id === selectedPlacedItem.id
                        ? { ...p, rotY: p.rotY + Math.PI / 4 }
                        : p,
                    ),
                  }))
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <RotateCw className="w-3 h-3" />
                {t.rotateItem}
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfig((prev) => ({
                    ...prev,
                    placedItems: prev.placedItems.filter(
                      (p) => p.id !== selectedPlacedItem.id,
                    ),
                  }));
                  setSelectedPlacedItemId(null);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-600/80 hover:bg-rose-600 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                {t.deleteItem}
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setDecorateMode(false);
              setSelectedPlacedItemId(null);
            }}
            className="px-3 py-1 rounded-full bg-[#C83258] hover:bg-[#B2284B] font-semibold cursor-pointer"
          >
            {t.exitDecorate}
          </button>
        </div>
      )}

      {/* Projected 3D Floating Nametag & Speech Bubble above Proposer */}
      <div
        ref={proposerBadgeRef}
        className="pointer-events-none fixed top-0 left-0 z-10 flex flex-col items-center gap-1.5 transition-opacity duration-150"
        style={{ opacity: 0 }}
      >
        {stage === 'kneeling' && (
          <div className="relative px-3.5 py-1.5 rounded-xl bg-[#FAF8F4] text-[#221D1A] text-xs sm:text-sm font-medium shadow-md border border-[#E2DBD0] whitespace-nowrap">
            {t.pleaseSayYes}
            <span
              className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-[#FAF8F4] border-r border-b border-[#E2DBD0] rotate-45"
              aria-hidden="true"
            />
          </div>
        )}

        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1a1a1f]/78 text-white text-xs font-medium shadow-sm whitespace-nowrap">
          <span
            className="w-1.5 h-1.5 rounded-full bg-[#4FD1C5] shrink-0"
            aria-hidden="true"
          />
          <span>{config.proposerName}</span>
        </div>
      </div>

      {/* Projected 3D Floating Nametag above Partner */}
      <div
        ref={partnerBadgeRef}
        className="pointer-events-none fixed top-0 left-0 z-10 flex flex-col items-center gap-1.5 transition-opacity duration-150"
        style={{ opacity: 0 }}
      >
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1a1a1f]/78 text-white text-xs font-medium shadow-sm whitespace-nowrap">
          <span
            className="w-1.5 h-1.5 rounded-full bg-[#F472B6] shrink-0"
            aria-hidden="true"
          />
          <span>{config.recipientName}</span>
        </div>
      </div>

      {/* Exhibit Memory Caption (soft bottom overlay during Auto Tour, or side card when clicked manually) */}
      {activePhoto && stage === 'exploring' && tourStatus === 'running' && (
        <aside className="pointer-events-none fixed bottom-20 left-1/2 -translate-x-1/2 z-20 w-[90vw] max-w-md bg-[#1a1518]/82 border border-[#E6C378]/35 rounded-2xl px-5 py-3.5 shadow-xl text-center text-[#FAF6EE]">
          <p className="text-[11px] font-medium text-[#F4A6BE]">
            {activePhoto.date}
          </p>
          <h2 className="font-display-serif text-xl sm:text-2xl font-semibold leading-snug mt-0.5">
            {activePhoto.title}
          </h2>
          {activePhoto.caption && (
            <p className="mt-1 text-xs sm:text-sm text-[#E5D7DC] leading-relaxed">
              {activePhoto.caption}
            </p>
          )}
        </aside>
      )}

      {activePhoto && stage === 'exploring' && tourStatus !== 'running' && (
        <aside className="fixed top-16 right-4 sm:right-5 z-20 w-72 sm:w-80 bg-[#FAF8F4]/95 border border-[#DDD5C9] rounded-xl p-4 shadow-lg text-[#231F1D]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-[#C83258]">
                {activePhoto.date}
              </p>
              <h2 className="font-display-serif text-xl font-semibold leading-snug">
                {activePhoto.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setActivePhoto(null)}
              aria-label={t.close}
              className="p-1 rounded-md text-[#7B7167] hover:text-[#231F1D] hover:bg-[#EDE7DD] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="mt-2 text-xs sm:text-sm text-[#574F47] leading-relaxed">
            {activePhoto.caption}
          </p>
        </aside>
      )}

      {/* Virtual Joystick (Bottom-Left) for Manual Exploration */}
      {stage === 'exploring' &&
        !customizeOpen &&
        !mapOpen &&
        !letterOpen &&
        !jarOpen && (
          <div
            className={`fixed left-4 md:left-6 z-20 ${
              isEditMode ? 'bottom-24 md:bottom-6' : 'bottom-5 md:bottom-6'
            }`}
          >
            <VirtualJoystick
              label={t.joystickHint}
              onChange={(vec) => {
                joystickRef.current = vec;
                if (
                  Math.hypot(vec.x, vec.y) > 0.12 &&
                  stage === 'exploring' &&
                  tourStatus === 'running'
                ) {
                  pauseTour('paused_joystick');
                }
              }}
            />
          </div>
        )}

      {/* Guided Viewer Tour Control (Pause / Resume / Continue Tour) */}
      {stage === 'exploring' && !isEditMode && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-20">
          {tourStatus === 'running' ? (
            <button
              type="button"
              onClick={() => pauseTour('paused_user')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1F1B18]/86 hover:bg-[#1F1B18] text-white text-xs font-medium border border-white/15 shadow-lg cursor-pointer whitespace-nowrap"
            >
              <Pause className="w-3.5 h-3.5" />
              {t.pauseTour}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setActivePhoto(null);
                setPausedAtCurrentPhoto(false);
                setTourStatus('running');
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#C83258] hover:bg-[#B2284B] text-white text-xs font-semibold shadow-lg cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              {tourStatus === 'paused_joystick' ? t.continueTour : t.resumeTour}
            </button>
          )}
        </div>
      )}

      {/* Memory Flash Slideshow before Proposal Countdown (Cannot be skipped) */}
      {stage === 'memory_flash' && (
        <MemoryFlashOverlay
          photos={allFramedPhotos}
          proposerName={config.proposerName}
          recipientName={config.recipientName}
          badgeLabel={t.memoryFlashBadge}
          onComplete={handleMemoryFlashComplete}
        />
      )}

      {/* Big Pulsing 3... 2... 1... + Sliding Velvet Curtains */}
      {stage === 'countdown' && (
        <CountdownCurtainOverlay
          subtitle={t.countdownSubtitle}
          onBeat={handleCountdownBeat}
          onRevealRing={handleCountdownRevealRing}
        />
      )}

      {/* Subtle caption while camera focuses on the opening diamond ring box */}
      {stage === 'ring_closeup' && (
        <div className="pointer-events-none fixed bottom-24 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 rounded-full bg-[#1F1B18]/85 text-[#FCE7F0] text-xs font-medium border border-[#E6C378]/40 shadow-lg whitespace-nowrap">
          ✨ {t.ringBoxPrompt}
        </div>
      )}

      {/* Interactive Proposal Board Zoom Overlay */}
      {stage === 'proposal_zoom' && (
        <ProposalOverlay
          question={config.proposalQuestion}
          acceptedMessage={config.acceptedMessage}
          foreverStartsNow={t.foreverStartsNow}
          proposerName={config.proposerName}
          yesLabel={t.yes}
          noLabel={t.no}
          noPrompts={t.noPrompts}
          noClicks={noClicks}
          accepted={accepted}
          allowClose={isEditMode}
          onNoClick={handleNoClick}
          onYesClick={handleYesClick}
          onClose={handleCloseProposalZoom}
        />
      )}

      {/* "{proposerName} wants to kiss you" Floating Prompt */}
      {showKissPrompt && (
        <div
          className="fixed bottom-24 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-[#1F1B18]/88 text-white shadow-xl border border-white/10 whitespace-nowrap"
          role="region"
          aria-label="Kiss prompt"
        >
          <span className="text-xs sm:text-sm font-medium pr-1">
            {config.proposerName} {t.wantsToKiss}
          </span>
          <button
            type="button"
            onClick={() => setKissDismissed(true)}
            className="px-3 py-1.5 rounded-full text-xs font-medium text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
          >
            {t.notNow}
          </button>
          <button
            type="button"
            onClick={handleKissYes}
            className="px-4 py-1.5 rounded-full bg-[#EBE4D7] hover:bg-white text-[#231E1A] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            {t.yes}
          </button>
        </div>
      )}

      {/* Romantic Kissing Caption before auto-transition to Ballroom Dance */}
      {stage === 'kissing' && (
        <div className="pointer-events-none fixed bottom-24 left-1/2 -translate-x-1/2 z-20 px-5 py-2.5 rounded-full bg-[#1F1B18]/85 text-[#FAF6EE] border border-[#E6C378]/35 shadow-xl text-center">
          <p className="font-display-serif text-lg sm:text-xl font-semibold">
            {t.foreverStartsNow} ❤️
          </p>
        </div>
      )}

      {/* Final Screen Overlay after the 27.5s Ballroom Dance */}
      {stage === 'final' && (
        <div
          className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#0d0a0c]/74 px-6 text-center text-[#FAF6EE] transition-opacity duration-700"
          role="dialog"
          aria-modal="true"
          aria-label={t.foreverStartsNow}
        >
          <p className="text-xs sm:text-sm uppercase tracking-[0.22em] text-[#F4A6BE] mb-3">
            {config.museumTitle}
          </p>
          <h2 className="font-display-serif text-3xl sm:text-5xl font-semibold tracking-tight text-[#FFF9F2] max-w-xl">
            {config.proposerName} &amp; {config.recipientName}, {t.foreverStartsNow}
          </h2>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FAF6EE] hover:bg-white text-[#231F1D] text-sm font-semibold shadow-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              {t.replay}
            </button>

            <button
              type="button"
              onClick={handleStartDance}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#C83258] hover:bg-[#B2284B] text-white text-sm font-semibold shadow-lg transition-colors cursor-pointer"
            >
              <Music2 className="w-4 h-4" />
              {t.danceAgain}
            </button>
          </div>
        </div>
      )}

      {/* Collapsible Unified Bottom Control Dock + Music Mini-Player (#edit mode only) */}
      {showHud && isEditMode && (
        <div
          className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center transition-transform duration-200 ${
            dockCollapsed ? 'translate-y-[calc(100%-30px)]' : 'translate-y-0'
          }`}
        >
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            aria-label={dockCollapsed ? t.showControls : t.hideControls}
            className="mb-1 inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-[#FAF8F4]/92 border border-[#DCD4C8] text-[11px] font-medium text-[#5A5149] hover:text-[#231F1D] shadow-sm cursor-pointer whitespace-nowrap"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3 h-3" />
                {t.showControls}
              </>
            ) : (
              <>
                <ChevronDown className="w-3 h-3" />
                {t.hideControls}
              </>
            )}
          </button>

          <nav
            aria-label="Museum controls"
            className="flex items-center gap-1.5 sm:gap-2 px-3 py-2 rounded-2xl bg-[#FAF8F4]/95 border border-[#DCD4C8] shadow-lg max-w-[95vw] overflow-x-auto"
          >
            <button
              type="button"
              onClick={() => {
                if (tourStatus === 'running') {
                  pauseTour('paused_user');
                } else {
                  setActivePhoto(null);
                  setPausedAtCurrentPhoto(false);
                  setTourStatus('running');
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EFEAE1] hover:bg-[#E4DDD1] text-[#2B2420] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {tourStatus === 'running' ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  {t.pauseTour}
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  {tourStatus === 'paused_joystick'
                    ? t.continueTour
                    : t.resumeTour}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleNextMemory}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EFEAE1] hover:bg-[#E4DDD1] text-[#2B2420] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Footprints className="w-3.5 h-3.5" />
              {stage === 'exploring'
                ? tourIdx < albumWaypoints.length - 1
                  ? t.nextMemory
                  : t.goToProposal
                : t.walkGallery}
            </button>

            <button
              type="button"
              onClick={
                stage === 'dancing'
                  ? () => setStage('exploring')
                  : handleStartDance
              }
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                stage === 'dancing'
                  ? 'bg-[#C83258] text-white hover:bg-[#B2284B]'
                  : 'bg-[#EFEAE1] hover:bg-[#E4DDD1] text-[#2B2420]'
              }`}
            >
              <Music2 className="w-3.5 h-3.5" />
              {stage === 'dancing' ? t.stopDance : t.dance}
            </button>

            {stage === 'kneeling' ? (
              <button
                type="button"
                onClick={handleOpenProposalZoom}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#C83258] hover:bg-[#B2284B] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Heart className="w-3.5 h-3.5" />
                {t.answerQuestion}
              </button>
            ) : stage === 'accepted' || stage === 'kissing' ? (
              <button
                type="button"
                onClick={handleKissYes}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#C83258] hover:bg-[#B2284B] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Heart className="w-3.5 h-3.5" />
                {stage === 'kissing' ? t.embracing : t.kiss}
              </button>
            ) : (
              <button
                type="button"
                onClick={startProposalSequence}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#C83258] hover:bg-[#B2284B] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Heart className="w-3.5 h-3.5" />
                {t.propose}
              </button>
            )}

            {/* Integrated Playlist Music Player */}
            <div className="flex items-center gap-1 px-2 py-1 rounded-xl bg-[#EFEAE1] text-[#2B2420] shrink-0">
              <button
                type="button"
                onClick={handlePrevSong}
                aria-label={t.musicPrev}
                className="p-1 rounded-lg hover:bg-[#E0D8CA] text-[#2B2420] cursor-pointer"
              >
                <SkipBack className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={handleToggleMusic}
                aria-label={musicOn ? t.musicPause : t.musicPlay}
                className={`p-1 rounded-lg transition-colors cursor-pointer ${
                  musicOn
                    ? 'bg-[#2B2420] text-white'
                    : 'hover:bg-[#E0D8CA] text-[#2B2420]'
                }`}
              >
                {musicOn ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
              </button>

              <span className="hidden sm:inline max-w-[115px] truncate text-[11px] font-medium px-1">
                {activeTrackTitle || t.musicNoTrack}
              </span>

              <button
                type="button"
                onClick={handleNextSong}
                aria-label={t.musicNext}
                className="p-1 rounded-lg hover:bg-[#E0D8CA] text-[#2B2420] cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" />
              </button>

              <div className="hidden md:flex items-center gap-1 pl-1">
                <Volume2 className="w-3 h-3 text-[#6E645B]" />
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={musicVolume}
                  onChange={(e) => handleVolumeChange(Number(e.target.value))}
                  aria-label="Volume"
                  className="w-14 accent-[#C83258] cursor-pointer"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setCustomizeOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EFEAE1] hover:bg-[#E4DDD1] text-[#2B2420] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Pencil className="w-3.5 h-3.5" />
              {t.customize}
            </button>

            <button
              type="button"
              onClick={handleReplay}
              aria-label={t.replay}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#EFEAE1] hover:bg-[#E4DDD1] text-[#5B524A] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </nav>
        </div>
      )}

      {/* Floor Plan Map Modal */}
      {isEditMode && mapOpen && (
        <FloorPlanModal
          rooms={rooms}
          currentRoomId={currentRoom?.id || 'main-hall'}
          title={t.mapTitle}
          subtitle={t.mapSubtitle}
          youAreHereLabel={t.youAreHere}
          mainHallLabel={t.mainHallTitle}
          timelineLabel={t.timelineWallTitle}
          secretUnlocked={secretUnlocked}
          secretRoomLabel={t.secretRoomTitle}
          onTeleport={handleTeleport}
          onClose={() => setMapOpen(false)}
        />
      )}

      {/* Love Letter Modal */}
      {letterOpen && (
        <LoveLetterModal
          header={t.loveLetterHeader}
          letterTitle={config.loveLetterTitle}
          letterBody={config.loveLetterBody}
          proposerName={config.proposerName}
          recipientName={config.recipientName}
          closeLabel={t.close}
          onClose={() => setLetterOpen(false)}
        />
      )}

      {/* Memory Jar Modal */}
      {jarOpen && (
        <MemoryJarModal
          header={t.memoryJarHeader}
          notes={config.memoryJarNotes}
          drawAnotherLabel={t.drawAnotherNote}
          closeLabel={t.close}
          onClose={() => setJarOpen(false)}
        />
      )}

      {/* Customize Modal */}
      {isEditMode && customizeOpen && (
        <CustomizeModal
          config={config}
          lang={lang}
          currentRoom={currentRoom}
          isEditMode={isEditMode}
          onChange={handleConfigChangeFromCustomize}
          onReset={handleResetDefaults}
          onEnterDecorateMode={() => {
            setDecorateMode(true);
            setLoveMeter((prev) =>
              prev.usedDecorateOrCustomize
                ? prev
                : { ...prev, usedDecorateOrCustomize: true },
            );
          }}
          onReplayIntro={handleReplayIntro}
          onPlayTrack={handlePlaySpecificTrack}
          onClose={() => setCustomizeOpen(false)}
        />
      )}

      {/* Persistent Official YouTube Mini-Player (always mounted, collapsible, never hidden completely) */}
      <div
        className={`fixed right-3 sm:right-4 z-[25] transition-all duration-200 ${
          isEditMode ? 'bottom-24 lg:bottom-5' : 'bottom-16 sm:bottom-5'
        } ${
          isYouTubeTrack
            ? ytCollapsed
              ? 'flex items-center gap-2 px-2.5 py-1.5 rounded-full bg-[#161215]/90 border border-white/15 shadow-lg text-[#FAF6EE]'
              : 'w-[176px] sm:w-[200px] rounded-xl overflow-hidden bg-[#161215]/92 border border-white/15 shadow-xl text-[#FAF6EE]'
            : 'w-1 h-1 opacity-0 pointer-events-none overflow-hidden'
        }`}
        aria-hidden={!isYouTubeTrack}
      >
        {isYouTubeTrack && !ytCollapsed && (
          <div className="h-6 px-2 flex items-center justify-between gap-1 bg-[#1e181c] border-b border-white/10 text-[10px]">
            <span className="truncate font-medium text-[#F4E6EA]">
              {songUnavailable
                ? t.songUnavailable
                : activeTrackTitle || 'YouTube'}
            </span>
            <button
              type="button"
              onClick={() => setYtCollapsed(true)}
              title={t.collapsePlayer}
              aria-label={t.collapsePlayer}
              className="p-0.5 rounded hover:bg-white/15 text-white/80 hover:text-white cursor-pointer shrink-0"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div
          className={
            isYouTubeTrack
              ? ytCollapsed
                ? 'relative w-10 h-[23px] rounded overflow-hidden bg-black shrink-0'
                : 'relative w-[176px] h-[99px] sm:w-[200px] sm:h-[113px] bg-black'
              : 'w-full h-full'
          }
        >
          <div ref={ytHostRef} className="w-full h-full" />
          {isYouTubeTrack && !ytCollapsed && songUnavailable && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#161215]/85 px-2 text-center">
              <span className="text-[11px] font-medium text-[#F4A6BE]">
                {t.songUnavailable}
              </span>
            </div>
          )}
        </div>

        {isYouTubeTrack && ytCollapsed && (
          <>
            <span className="max-w-[96px] truncate text-[11px] font-medium text-[#FAF6EE]">
              {songUnavailable
                ? t.songUnavailable
                : activeTrackTitle || 'YouTube'}
            </span>
            <button
              type="button"
              onClick={() => setYtCollapsed(false)}
              title={t.expandPlayer}
              aria-label={t.expandPlayer}
              className="p-0.5 rounded-full hover:bg-white/15 text-white/80 hover:text-white cursor-pointer shrink-0"
            >
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
          </>
        )}
      </div>
    </main>
  );
}
