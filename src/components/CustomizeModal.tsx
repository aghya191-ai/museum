import { ChangeEvent, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Film,
  ImagePlus,
  Moon,
  Move,
  Music,
  Plus,
  RotateCcw,
  RotateCw,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Language, TRANSLATIONS } from '../i18n/translations';
import {
  AlbumPhoto,
  AlbumRoom,
  FrameStyle,
  MuseumConfig,
  MusicTrack,
  OutfitStyle,
  ParticleEffect,
  PlaceableItemType,
  PlacedItem,
  RoomDescriptor,
  RoomTheme,
} from '../types/museum';
import {
  buildLocalSnapshotUrl,
  compressUploadedImage,
  exportFullMuseumData,
  MuseumExportReport,
} from '../utils/localPersistence';
import { extractYoutubeVideoId } from '../utils/musicManager';

type TabKey = 'general' | 'albums' | 'decorate' | 'letters' | 'music';

interface CustomizeModalProps {
  config: MuseumConfig;
  lang: Language;
  currentRoom: RoomDescriptor | null;
  isEditMode?: boolean;
  onChange: (next: MuseumConfig) => void;
  onReset: () => void;
  onEnterDecorateMode: () => void;
  onReplayIntro: () => void;
  onPlayTrack: (trackId: string) => void;
  onClose: () => void;
}

const PLACEABLE_ITEMS: Array<{
  type: PlaceableItemType;
  labelKey:
    | 'itemFlowers'
    | 'itemCandles'
    | 'itemFairyLights'
    | 'itemBalloons'
    | 'itemTeddyBear'
    | 'itemCoupleBench'
    | 'itemHeartNeon'
    | 'itemPolaroidString'
    | 'itemRug'
    | 'itemMarigoldGarland'
    | 'itemAlponaRug'
    | 'itemBrassLamp'
    | 'itemDiyaSet'
    | 'itemDolna'
    | 'itemRickshaw';
  defaultY: number;
}> = [
  { type: 'flowers', labelKey: 'itemFlowers', defaultY: 0 },
  { type: 'candles', labelKey: 'itemCandles', defaultY: 0 },
  { type: 'fairy_lights', labelKey: 'itemFairyLights', defaultY: 2.3 },
  { type: 'balloons', labelKey: 'itemBalloons', defaultY: 0 },
  { type: 'teddy_bear', labelKey: 'itemTeddyBear', defaultY: 0 },
  { type: 'couple_bench', labelKey: 'itemCoupleBench', defaultY: 0 },
  { type: 'heart_neon', labelKey: 'itemHeartNeon', defaultY: 2.0 },
  { type: 'polaroid_string', labelKey: 'itemPolaroidString', defaultY: 2.0 },
  { type: 'rug', labelKey: 'itemRug', defaultY: 0.016 },
  { type: 'marigold_garland', labelKey: 'itemMarigoldGarland', defaultY: 2.15 },
  { type: 'alpona_rug', labelKey: 'itemAlponaRug', defaultY: 0.016 },
  { type: 'brass_lamp', labelKey: 'itemBrassLamp', defaultY: 0 },
  { type: 'diya_set', labelKey: 'itemDiyaSet', defaultY: 0 },
  { type: 'dolna', labelKey: 'itemDolna', defaultY: 0 },
  { type: 'rickshaw', labelKey: 'itemRickshaw', defaultY: 0 },
];

export function CustomizeModal({
  config,
  lang,
  currentRoom,
  isEditMode = false,
  onChange,
  onReset,
  onEnterDecorateMode,
  onReplayIntro,
  onPlayTrack,
  onClose,
}: CustomizeModalProps) {
  const t = TRANSLATIONS[lang];
  const [activeTab, setActiveTab] = useState<TabKey>('general');
  const [selectedAlbumId, setSelectedAlbumId] = useState<string>(
    config.albums[0]?.id || '',
  );
  const [newJarNote, setNewJarNote] = useState('');
  const [ytUrl, setYtUrl] = useState('');
  const [ytTitle, setYtTitle] = useState('');
  const [copied, setCopied] = useState(false);
  const [exportedNotice, setExportedNotice] = useState(false);
  const [isExportingMuseum, setIsExportingMuseum] = useState(false);
  const [museumExportReport, setMuseumExportReport] =
    useState<MuseumExportReport | null>(null);

  const activeRoomId = currentRoom?.id || 'main-hall';
  const activeAlbum =
    config.albums.find((a) => a.id === selectedAlbumId) || config.albums[0];

  const handleImageUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    onResult: (dataUrl: string) => void,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const raw = typeof reader.result === 'string' ? reader.result : '';
      if (!raw) return;
      try {
        const compressed = await compressUploadedImage(raw, 800);
        onResult(compressed);
      } catch {
        onResult(raw);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleMp3Upload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      const newTrack: MusicTrack = {
        id: `mp3-${Date.now()}`,
        title: file.name.replace(/\.[^/.]+$/, ''),
        source: 'mp3',
        url: dataUrl,
      };
      onChange({ ...config, tracks: [...config.tracks, newTrack] });
      onPlayTrack(newTrack.id);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAddYoutube = () => {
    const vid = extractYoutubeVideoId(ytUrl);
    if (!vid) return;
    const newTrack: MusicTrack = {
      id: `yt-${Date.now()}`,
      title: ytTitle.trim() || `YouTube (${vid})`,
      source: 'youtube',
      url: ytUrl.trim(),
    };
    onChange({ ...config, tracks: [...config.tracks, newTrack] });
    setYtUrl('');
    setYtTitle('');
    onPlayTrack(newTrack.id);
  };

  const handleAddAlbum = () => {
    const newId = `album-${Date.now()}`;
    const newAlbum: AlbumRoom = {
      id: newId,
      title: `Chapter ${config.albums.length + 1}`,
      theme: 'classic',
      songId: config.mainHallSongId,
      photos: [
        {
          id: `ph-${Date.now()}`,
          title: 'New Memory',
          caption: 'A moment worth framing forever.',
          date: new Date().toISOString().slice(0, 10),
          frameStyle: 'gold',
          variant: 'sunlit',
        },
      ],
    };
    onChange({ ...config, albums: [...config.albums, newAlbum] });
    setSelectedAlbumId(newId);
  };

  const handleDeleteAlbum = (albumId: string) => {
    if (config.albums.length <= 1) return;
    const nextAlbums = config.albums.filter((a) => a.id !== albumId);
    const nextItems = config.placedItems.filter((p) => p.roomId !== albumId);
    onChange({ ...config, albums: nextAlbums, placedItems: nextItems });
    if (selectedAlbumId === albumId) {
      setSelectedAlbumId(nextAlbums[0]?.id || '');
    }
  };

  const updateAlbum = (albumId: string, patch: Partial<AlbumRoom>) => {
    onChange({
      ...config,
      albums: config.albums.map((a) =>
        a.id === albumId ? { ...a, ...patch } : a,
      ),
    });
  };

  const handleAddPhoto = (albumId: string) => {
    const newPhoto: AlbumPhoto = {
      id: `ph-${Date.now()}`,
      title: 'Sweet Moment',
      caption: 'Right here with you.',
      date: new Date().toISOString().slice(0, 10),
      frameStyle: 'gold',
      variant: 'centerpiece',
    };
    onChange({
      ...config,
      albums: config.albums.map((a) =>
        a.id === albumId ? { ...a, photos: [...a.photos, newPhoto] } : a,
      ),
    });
  };

  const updatePhoto = (
    albumId: string,
    photoId: string,
    patch: Partial<AlbumPhoto>,
  ) => {
    onChange({
      ...config,
      albums: config.albums.map((a) =>
        a.id === albumId
          ? {
              ...a,
              photos: a.photos.map((p) =>
                p.id === photoId ? { ...p, ...patch } : p,
              ),
            }
          : a,
      ),
    });
  };

  const deletePhoto = (albumId: string, photoId: string) => {
    onChange({
      ...config,
      albums: config.albums.map((a) =>
        a.id === albumId
          ? { ...a, photos: a.photos.filter((p) => p.id !== photoId) }
          : a,
      ),
    });
  };

  const handlePlaceItem = (type: PlaceableItemType, defaultY: number) => {
    const cx = currentRoom?.center.x ?? 0;
    const cz = currentRoom?.center.z ?? 2;
    const offsetAngle = Math.random() * Math.PI * 2;
    const isWall =
      type === 'heart_neon' ||
      type === 'fairy_lights' ||
      type === 'polaroid_string' ||
      type === 'marigold_garland';

    const newItem: PlacedItem = {
      id: `item-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      type,
      roomId: activeRoomId,
      x: isWall ? cx : cx + Math.cos(offsetAngle) * 1.3,
      y: defaultY,
      z: isWall ? (currentRoom?.bounds.minZ ?? -6.7) + 0.15 : cz + Math.sin(offsetAngle) * 1.3,
      rotY: 0,
      text: undefined,
    };
    onChange({ ...config, placedItems: [...config.placedItems, newItem] });
  };

  const handleDownloadJson = () => {
    const payload: MuseumConfig = {
      ...config,
      defaultLanguage: lang,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'our-museum-config.json';
    a.click();
    URL.revokeObjectURL(url);
    setExportedNotice(true);
    window.setTimeout(() => setExportedNotice(false), 6000);
  };

  const handleCopyLink = async () => {
    const url = buildLocalSnapshotUrl(config);
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // ignore clipboard fallback
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2600);
  };

  const effectiveEditMode =
    isEditMode ||
    (typeof window !== 'undefined' && window.location.hash.includes('edit'));

  const handleExportFullMuseum = async () => {
    if (isExportingMuseum) return;
    setIsExportingMuseum(true);
    try {
      const report = await exportFullMuseumData(config, lang);
      const blob = new Blob([report.jsonString], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = report.filename;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      setMuseumExportReport(report);
    } catch {
      setMuseumExportReport({
        filename: 'museum-data.json',
        jsonString: '',
        exportedItems: [],
        couldNotExport: ['Entire museum export (unexpected browser error)'],
      });
    } finally {
      setIsExportingMuseum(false);
    }
  };

  const themeOptions: Array<{ value: RoomTheme; label: string }> = [
    { value: 'classic', label: t.themeClassic },
    { value: 'garden', label: t.themeGarden },
    { value: 'starry', label: t.themeStarry },
    { value: 'beach', label: t.themeBeach },
    { value: 'candlelight', label: t.themeCandlelight },
    { value: 'bengali', label: t.themeBengali },
  ];

  const outfitOptions: Array<{ value: OutfitStyle; label: string }> = [
    { value: 'default', label: t.outfitDefault },
    { value: 'bengali', label: t.outfitBengali },
    { value: 'modern', label: t.outfitModern },
  ];

  const frameOptions: Array<{ value: FrameStyle; label: string }> = [
    { value: 'gold', label: t.frameGold },
    { value: 'wood', label: t.frameWood },
    { value: 'white', label: t.frameWhite },
    { value: 'heart', label: t.frameHeart },
    { value: 'polaroid', label: t.framePolaroid },
  ];

  const activeDecorateAlbum = config.albums.find((a) => a.id === activeRoomId);
  const activeDecorateTheme: RoomTheme | null =
    activeRoomId === 'main-hall'
      ? config.mainHallTheme
      : activeDecorateAlbum
        ? activeDecorateAlbum.theme
        : null;

  const itemsInRoom = config.placedItems.filter(
    (p) => p.roomId === activeRoomId,
  );

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-label={t.customize}
    >
      <div className="w-full max-w-3xl max-h-[88vh] flex flex-col bg-[#F7F4EE] text-[#221D1A] rounded-2xl border border-[#DDD6CB] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E5DFD5]">
          <div>
            <h2 className="font-display-serif text-2xl font-semibold">
              {t.customize} · {config.museumTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-[#EAE4DA] text-[#5B524A] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 px-4 py-2 border-b border-[#E5DFD5] bg-[#F2EDE4] overflow-x-auto">
          {(
            [
              ['general', t.tabGeneral],
              ['albums', t.tabAlbums],
              ['decorate', t.tabDecorate],
              ['letters', t.tabLetters],
              ['music', t.tabMusic],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === key
                  ? 'bg-[#2B2420] text-white'
                  : 'text-[#5D544C] hover:bg-[#E7E0D4]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {activeTab === 'general' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#5D544C]">
                    {t.yourName}
                  </span>
                  <input
                    type="text"
                    value={config.proposerName}
                    onChange={(e) => {
                      const nextProposer = e.target.value;
                      const oldPair = `${config.proposerName} + ${config.recipientName}`;
                      onChange({
                        ...config,
                        proposerName: nextProposer,
                        placedItems: config.placedItems.map((p) =>
                          p.type === 'heart_neon' && p.text?.trim() === oldPair
                            ? { ...p, text: undefined }
                            : p,
                        ),
                      });
                    }}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DCD5CA] rounded-lg"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#5D544C]">
                    {t.partnerName}
                  </span>
                  <input
                    type="text"
                    value={config.recipientName}
                    onChange={(e) => {
                      const nextRecipient = e.target.value;
                      const oldPair = `${config.proposerName} + ${config.recipientName}`;
                      onChange({
                        ...config,
                        recipientName: nextRecipient,
                        placedItems: config.placedItems.map((p) =>
                          p.type === 'heart_neon' && p.text?.trim() === oldPair
                            ? { ...p, text: undefined }
                            : p,
                        ),
                      });
                    }}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DCD5CA] rounded-lg"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#5D544C]">
                    {t.museumTitleLabel}
                  </span>
                  <input
                    type="text"
                    value={config.museumTitle}
                    onChange={(e) =>
                      onChange({ ...config, museumTitle: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DCD5CA] rounded-lg"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#5D544C]">
                    {t.anniversaryDateLabel}
                  </span>
                  <input
                    type="date"
                    value={config.anniversaryDate}
                    onChange={(e) =>
                      onChange({ ...config, anniversaryDate: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DCD5CA] rounded-lg"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#5D544C]">
                    {t.proposalQuestionLabel}
                  </span>
                  <input
                    type="text"
                    value={config.proposalQuestion}
                    onChange={(e) =>
                      onChange({ ...config, proposalQuestion: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DCD5CA] rounded-lg"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#5D544C]">
                    {t.acceptedMessageLabel}
                  </span>
                  <input
                    type="text"
                    value={config.acceptedMessage}
                    onChange={(e) =>
                      onChange({ ...config, acceptedMessage: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DCD5CA] rounded-lg"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#5D544C]">
                    {t.proposerOutfitLabel} ({config.proposerName})
                  </span>
                  <select
                    value={config.proposerOutfit}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        proposerOutfit: e.target.value as OutfitStyle,
                      })
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DCD5CA] rounded-lg"
                  >
                    {outfitOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#5D544C]">
                    {t.partnerOutfitLabel} ({config.recipientName})
                  </span>
                  <select
                    value={config.partnerOutfit}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        partnerOutfit: e.target.value as OutfitStyle,
                      })
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DCD5CA] rounded-lg"
                  >
                    {outfitOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#5D544C]">
                    {t.mainHallTitle} — {t.albumTheme}
                  </span>
                  <select
                    value={config.mainHallTheme}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        mainHallTheme: e.target.value as RoomTheme,
                      })
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DCD5CA] rounded-lg"
                  >
                    {themeOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="button"
                  onClick={() => {
                    onReplayIntro();
                    onClose();
                  }}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-[#D4CCC0] bg-white hover:bg-[#FAF6EE] text-[#2B2420] text-sm font-medium cursor-pointer"
                >
                  <Film className="w-4 h-4 text-[#C83258]" />
                  {t.replayIntro}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'albums' && (
            <div className="space-y-4">
              {/* Album selector strip + Add Album button */}
              <div className="flex flex-wrap items-center gap-2">
                {config.albums.map((alb) => (
                  <button
                    key={alb.id}
                    type="button"
                    onClick={() => setSelectedAlbumId(alb.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                      activeAlbum?.id === alb.id
                        ? 'bg-[#C83258] border-[#C83258] text-white'
                        : 'bg-white border-[#DCD5CA] text-[#3B332D] hover:bg-[#FAF6EE]'
                    }`}
                  >
                    {alb.title} ({alb.photos.length})
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleAddAlbum}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-[#2B2420] text-white hover:bg-[#3F352F] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t.addAlbum}
                </button>
              </div>

              {activeAlbum && (
                <div className="p-4 rounded-xl bg-white border border-[#E2DBD0] space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <label className="block space-y-1">
                      <span className="text-[11px] font-medium text-[#6B6259]">
                        {t.albumTitle}
                      </span>
                      <input
                        type="text"
                        value={activeAlbum.title}
                        onChange={(e) =>
                          updateAlbum(activeAlbum.id, { title: e.target.value })
                        }
                        className="w-full px-2.5 py-1.5 text-sm border border-[#DCD5CA] rounded-lg"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="text-[11px] font-medium text-[#6B6259]">
                        {t.albumTheme}
                      </span>
                      <select
                        value={activeAlbum.theme}
                        onChange={(e) =>
                          updateAlbum(activeAlbum.id, {
                            theme: e.target.value as RoomTheme,
                          })
                        }
                        className="w-full px-2.5 py-1.5 text-sm border border-[#DCD5CA] rounded-lg bg-white"
                      >
                        {themeOptions.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block space-y-1">
                      <span className="text-[11px] font-medium text-[#6B6259]">
                        {t.albumSong}
                      </span>
                      <select
                        value={activeAlbum.songId || config.mainHallSongId}
                        onChange={(e) =>
                          updateAlbum(activeAlbum.id, {
                            songId: e.target.value,
                          })
                        }
                        className="w-full px-2.5 py-1.5 text-sm border border-[#DCD5CA] rounded-lg bg-white"
                      >
                        {config.tracks.map((tr) => (
                          <option key={tr.id} value={tr.id}>
                            {tr.title}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4F0E9] hover:bg-[#EAE4DA] text-xs font-medium cursor-pointer">
                      <ImagePlus className="w-3.5 h-3.5" />
                      {t.coverPhoto}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) =>
                          handleImageUpload(e, (url) =>
                            updateAlbum(activeAlbum.id, { coverImageUrl: url }),
                          )
                        }
                        className="sr-only"
                      />
                    </label>

                    {config.albums.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteAlbum(activeAlbum.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-[#9B2C3B] hover:bg-[#FDF2F2] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        {t.deleteAlbum}
                      </button>
                    )}
                  </div>

                  {/* Photos inside selected album */}
                  <div className="space-y-3 pt-2 border-t border-[#EEE8DE]">
                    {activeAlbum.photos.map((photo) => (
                      <div
                        key={photo.id}
                        className="p-3 rounded-lg bg-[#FAF7F2] border border-[#E5DDD1] flex flex-col sm:flex-row gap-3"
                      >
                        {photo.customImageUrl && (
                          <img
                            src={photo.customImageUrl}
                            alt={photo.title}
                            className="w-16 h-16 rounded-lg object-cover border border-[#DCD5CA] shrink-0"
                          />
                        )}
                        <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={photo.title}
                            placeholder={t.photoTitle}
                            onChange={(e) =>
                              updatePhoto(activeAlbum.id, photo.id, {
                                title: e.target.value,
                              })
                            }
                            className="px-2.5 py-1.5 text-xs bg-white border border-[#DCD5CA] rounded-md font-medium"
                          />
                          <input
                            type="date"
                            value={photo.date}
                            onChange={(e) =>
                              updatePhoto(activeAlbum.id, photo.id, {
                                date: e.target.value,
                              })
                            }
                            className="px-2.5 py-1.5 text-xs bg-white border border-[#DCD5CA] rounded-md"
                          />
                          <input
                            type="text"
                            value={photo.caption}
                            placeholder={t.photoCaption}
                            onChange={(e) =>
                              updatePhoto(activeAlbum.id, photo.id, {
                                caption: e.target.value,
                              })
                            }
                            className="sm:col-span-2 px-2.5 py-1.5 text-xs bg-white border border-[#DCD5CA] rounded-md"
                          />
                          <div className="sm:col-span-2 flex flex-wrap items-center gap-2">
                            <select
                              value={photo.frameStyle}
                              onChange={(e) =>
                                updatePhoto(activeAlbum.id, photo.id, {
                                  frameStyle: e.target.value as FrameStyle,
                                })
                              }
                              className="px-2.5 py-1 text-xs bg-white border border-[#DCD5CA] rounded-md"
                            >
                              {frameOptions.map((fo) => (
                                <option key={fo.value} value={fo.value}>
                                  {fo.label}
                                </option>
                              ))}
                            </select>

                            <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-[#DCD5CA] hover:bg-[#F4F0E9] text-xs font-medium cursor-pointer">
                              <ImagePlus className="w-3 h-3" />
                              {photo.customImageUrl
                                ? t.changePhoto
                                : t.uploadPhoto}
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) =>
                                  handleImageUpload(e, (url) =>
                                    updatePhoto(activeAlbum.id, photo.id, {
                                      customImageUrl: url,
                                    }),
                                  )
                                }
                                className="sr-only"
                              />
                            </label>

                            <button
                              type="button"
                              onClick={() =>
                                deletePhoto(activeAlbum.id, photo.id)
                              }
                              className="ml-auto inline-flex items-center gap-1 text-xs text-[#9B2C3B] hover:underline cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              {t.deletePhoto}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() => handleAddPhoto(activeAlbum.id)}
                      className="w-full py-2.5 rounded-xl border border-dashed border-[#CBBFB0] hover:border-[#C83258] text-xs font-semibold text-[#5A5149] hover:text-[#C83258] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      {t.addPhoto}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'decorate' && (
            <div className="space-y-5">
              {/* Day/Night & Particles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-white border border-[#E2DBD0]">
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-[#5D544C]">
                    Lighting
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onChange({ ...config, lightingMode: 'day' })
                      }
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                        config.lightingMode === 'day'
                          ? 'bg-[#2B2420] text-white border-[#2B2420]'
                          : 'bg-[#FAF7F2] border-[#DCD5CA]'
                      }`}
                    >
                      <Sun className="w-3.5 h-3.5" />
                      {t.dayMode}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({ ...config, lightingMode: 'night' })
                      }
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                        config.lightingMode === 'night'
                          ? 'bg-[#2B2420] text-white border-[#2B2420]'
                          : 'bg-[#FAF7F2] border-[#DCD5CA]'
                      }`}
                    >
                      <Moon className="w-3.5 h-3.5" />
                      {t.nightMode}
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-semibold text-[#5D544C]">
                    {t.particlesLabel}
                  </span>
                  <select
                    value={config.particleEffect}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        particleEffect: e.target.value as ParticleEffect,
                      })
                    }
                    className="w-full px-3 py-2 text-xs bg-[#FAF7F2] border border-[#DCD5CA] rounded-lg font-medium"
                  >
                    <option value="none">{t.particleNone}</option>
                    <option value="petals">{t.particlePetals}</option>
                    <option value="snow">{t.particleSnow}</option>
                    <option value="fireflies">{t.particleFireflies}</option>
                  </select>
                </div>

                {activeDecorateTheme && (
                  <div className="sm:col-span-2 pt-2 border-t border-[#EFE8DC] space-y-1.5">
                    <span className="text-xs font-semibold text-[#5D544C]">
                      {currentRoom?.title || t.mainHallTitle} — {t.albumTheme}
                    </span>
                    <select
                      value={activeDecorateTheme}
                      onChange={(e) => {
                        const nextTheme = e.target.value as RoomTheme;
                        if (activeRoomId === 'main-hall') {
                          onChange({ ...config, mainHallTheme: nextTheme });
                        } else if (activeDecorateAlbum) {
                          updateAlbum(activeDecorateAlbum.id, { theme: nextTheme });
                        }
                      }}
                      className="w-full px-3 py-2 text-xs bg-[#FAF7F2] border border-[#DCD5CA] rounded-lg font-medium"
                    >
                      {themeOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Star Ceiling toggle for ANY current room */}
                <div className="sm:col-span-2 pt-2 border-t border-[#EFE8DC] flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#2B2420]">
                      <Sparkles className="w-3.5 h-3.5 text-[#D97706]" />
                      <span>
                        {t.starCeilingLabel} ({currentRoom?.title || t.mainHallTitle})
                      </span>
                    </div>
                    <p className="text-[11px] text-[#7A7065]">
                      {t.starCeilingDesc}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const list = config.starCeilingRoomIds || [];
                      const enabled = list.includes(activeRoomId);
                      const nextList = enabled
                        ? list.filter((id) => id !== activeRoomId)
                        : [...list, activeRoomId];
                      onChange({ ...config, starCeilingRoomIds: nextList });
                    }}
                    className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                      (config.starCeilingRoomIds || []).includes(activeRoomId)
                        ? 'bg-[#1D1B36] text-[#FDE68A] border-[#1D1B36]'
                        : 'bg-[#FAF7F2] text-[#5D544C] border-[#DCD5CA] hover:border-[#2B2420]'
                    }`}
                  >
                    {(config.starCeilingRoomIds || []).includes(activeRoomId)
                      ? t.starCeilingOn
                      : t.starCeilingOff}
                  </button>
                </div>
              </div>

              {/* Placeable Items Grid */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#5D544C]">
                    {t.placeItemInRoom} ({currentRoom?.title || t.mainHallTitle})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onEnterDecorateMode();
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#C83258] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Move className="w-3.5 h-3.5" />
                    {t.decorate} 3D
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {PLACEABLE_ITEMS.map((pi) => (
                    <button
                      key={pi.type}
                      type="button"
                      onClick={() => handlePlaceItem(pi.type, pi.defaultY)}
                      className="p-2.5 rounded-xl bg-white border border-[#DCD5CA] hover:border-[#C83258] hover:bg-[#FDF6F8] text-xs font-medium text-center transition-colors cursor-pointer"
                    >
                      + {t[pi.labelKey]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Placed items list in current room */}
              {itemsInRoom.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-[#5D544C]">
                    {t.placedItemsTitle}
                  </span>
                  <div className="space-y-2">
                    {itemsInRoom.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-white border border-[#E2DBD0]"
                      >
                        <span className="text-xs font-semibold capitalize px-2 py-0.5 rounded bg-[#F2EDE4]">
                          {item.type.replace('_', ' ')}
                        </span>
                        {item.type === 'heart_neon' && (
                          <input
                            type="text"
                            value={
                              item.text ??
                              `${config.proposerName} + ${config.recipientName}`
                            }
                            placeholder={`${config.proposerName} + ${config.recipientName}`}
                            onChange={(e) =>
                              onChange({
                                ...config,
                                placedItems: config.placedItems.map((p) =>
                                  p.id === item.id
                                    ? { ...p, text: e.target.value }
                                    : p,
                                ),
                              })
                            }
                            className="flex-1 min-w-[140px] px-2 py-1 text-xs border border-[#DCD5CA] rounded"
                          />
                        )}
                        <div className="ml-auto flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              onChange({
                                ...config,
                                placedItems: config.placedItems.map((p) =>
                                  p.id === item.id
                                    ? { ...p, rotY: p.rotY + Math.PI / 4 }
                                    : p,
                                ),
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#F4F0E9] hover:bg-[#EAE4DA] text-xs cursor-pointer"
                          >
                            <RotateCw className="w-3 h-3" />
                            {t.rotateItem}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onChange({
                                ...config,
                                placedItems: config.placedItems.filter(
                                  (p) => p.id !== item.id,
                                ),
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs text-[#9B2C3B] hover:bg-[#FDF2F2] cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            {t.deleteItem}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'letters' && (
            <div className="space-y-5">
              <div className="p-4 rounded-xl bg-white border border-[#E2DBD0] space-y-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#5D544C]">
                    {t.loveLetterTitleLabel}
                  </span>
                  <input
                    type="text"
                    value={config.loveLetterTitle}
                    onChange={(e) =>
                      onChange({ ...config, loveLetterTitle: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-[#DCD5CA] rounded-lg"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#5D544C]">
                    {t.loveLetterBodyLabel}
                  </span>
                  <textarea
                    rows={6}
                    value={config.loveLetterBody}
                    onChange={(e) =>
                      onChange({ ...config, loveLetterBody: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm border border-[#DCD5CA] rounded-lg"
                  />
                </label>
              </div>

              <div className="p-4 rounded-xl bg-white border border-[#E2DBD0] space-y-3">
                <span className="block text-xs font-semibold text-[#5D544C]">
                  {t.memoryJarNotesLabel}
                </span>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newJarNote}
                    onChange={(e) => setNewJarNote(e.target.value)}
                    placeholder={t.addNotePlaceholder}
                    className="flex-1 px-3 py-2 text-xs border border-[#DCD5CA] rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newJarNote.trim()) return;
                      onChange({
                        ...config,
                        memoryJarNotes: [
                          ...config.memoryJarNotes,
                          newJarNote.trim(),
                        ],
                      });
                      setNewJarNote('');
                    }}
                    className="px-4 py-2 rounded-lg bg-[#C83258] text-white text-xs font-semibold cursor-pointer"
                  >
                    {t.addNoteBtn}
                  </button>
                </div>

                <div className="space-y-1.5">
                  {config.memoryJarNotes.map((note, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#FAF7F2] text-xs"
                    >
                      <span>{note}</span>
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            ...config,
                            memoryJarNotes: config.memoryJarNotes.filter(
                              (_, i) => i !== idx,
                            ),
                          })
                        }
                        className="text-[#9B2C3B] hover:opacity-75 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'music' && (
            <div className="space-y-4">
              {/* Upload MP3 + Add YouTube */}
              <div className="p-4 rounded-xl bg-white border border-[#E2DBD0] space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2B2420] text-white text-xs font-semibold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {t.uploadMp3}
                    <input
                      type="file"
                      accept="audio/mp3,audio/*"
                      onChange={handleMp3Upload}
                      className="sr-only"
                    />
                  </label>
                </div>

                <div className="pt-2 border-t border-[#EFE8DC] space-y-2">
                  <span className="text-xs font-medium text-[#5D544C]">
                    {t.addYoutubeLabel}
                  </span>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={ytTitle}
                      onChange={(e) => setYtTitle(e.target.value)}
                      placeholder="Song title (optional)"
                      className="sm:w-44 px-3 py-2 text-xs border border-[#DCD5CA] rounded-lg"
                    />
                    <input
                      type="text"
                      value={ytUrl}
                      onChange={(e) => setYtUrl(e.target.value)}
                      placeholder={t.addYoutubePlaceholder}
                      className="flex-1 px-3 py-2 text-xs border border-[#DCD5CA] rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={handleAddYoutube}
                      className="px-4 py-2 rounded-lg bg-[#C83258] text-white text-xs font-semibold cursor-pointer"
                    >
                      {t.addYoutubeBtn}
                    </button>
                  </div>
                </div>
              </div>

              {/* Room & Moment Song Assignments */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-white border border-[#E2DBD0]">
                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-[#5D544C]">
                    {t.mainHallSongLabel}
                  </span>
                  <select
                    value={config.mainHallSongId}
                    onChange={(e) =>
                      onChange({ ...config, mainHallSongId: e.target.value })
                    }
                    className="w-full px-2.5 py-2 text-xs border border-[#DCD5CA] rounded-lg bg-white"
                  >
                    {config.tracks.map((tr) => (
                      <option key={tr.id} value={tr.id}>
                        {tr.title}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-[#5D544C]">
                    {t.timelineSongLabel}
                  </span>
                  <select
                    value={config.timelineSongId}
                    onChange={(e) =>
                      onChange({ ...config, timelineSongId: e.target.value })
                    }
                    className="w-full px-2.5 py-2 text-xs border border-[#DCD5CA] rounded-lg bg-white"
                  >
                    {config.tracks.map((tr) => (
                      <option key={tr.id} value={tr.id}>
                        {tr.title}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-[#C83258]">
                    {t.yesMomentSongLabel}
                  </span>
                  <select
                    value={config.yesMomentSongId}
                    onChange={(e) =>
                      onChange({ ...config, yesMomentSongId: e.target.value })
                    }
                    className="w-full px-2.5 py-2 text-xs border border-[#DCD5CA] rounded-lg bg-white"
                  >
                    {config.tracks.map((tr) => (
                      <option key={tr.id} value={tr.id}>
                        {tr.title}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {/* Playlist */}
              <div className="p-4 rounded-xl bg-white border border-[#E2DBD0] space-y-2">
                <span className="text-xs font-semibold text-[#5D544C]">
                  {t.playlistTitle}
                </span>
                {config.tracks.map((tr) => (
                  <div
                    key={tr.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#FAF7F2] text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => onPlayTrack(tr.id)}
                      className="flex items-center gap-2 font-medium text-left hover:text-[#C83258] cursor-pointer"
                    >
                      <Music className="w-3.5 h-3.5 text-[#C83258]" />
                      <span>{tr.title}</span>
                      <span className="text-[10px] uppercase text-[#8E8276]">
                        ({tr.source})
                      </span>
                    </button>
                    {tr.source !== 'builtin' && (
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            ...config,
                            tracks: config.tracks.filter((x) => x.id !== tr.id),
                          })
                        }
                        className="text-[#9B2C3B] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {exportedNotice && (
          <div className="px-5 py-2 bg-emerald-50 border-t border-emerald-200 text-emerald-800 text-xs font-medium">
            {t.exportDefaultDone}
          </div>
        )}
        {museumExportReport && (
          <div className="px-5 py-2.5 bg-emerald-50/95 border-t border-emerald-200 text-emerald-950 text-xs max-h-36 overflow-y-auto space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <p className="font-semibold text-emerald-900">
                {t.exportSummaryTitle}
              </p>
              <button
                type="button"
                onClick={() => setMuseumExportReport(null)}
                aria-label={t.close}
                className="p-0.5 rounded text-emerald-800 hover:bg-emerald-100 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            {museumExportReport.exportedItems.length > 0 && (
              <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-emerald-900">
                {museumExportReport.exportedItems.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            )}
            {museumExportReport.couldNotExport.length === 0 ? (
              <p className="text-[11px] font-medium text-emerald-800">
                {t.exportNothingFailed}
              </p>
            ) : (
              <div className="pt-1 border-t border-emerald-200/80 text-amber-900">
                <p className="text-[11px] font-semibold">
                  {t.exportFailedTitle}
                </p>
                <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
                  {museumExportReport.couldNotExport.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-t border-[#E5DFD5] bg-[#F2EDE4]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#6B6259] hover:text-[#221D1A] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {t.resetDefaults}
            </button>

            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#D4CCC0] bg-white hover:bg-[#FAF8F5] text-[#2B2420] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {t.exportDefaultCode}
            </button>

            {effectiveEditMode && (
              <button
                type="button"
                onClick={handleExportFullMuseum}
                disabled={isExportingMuseum}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#2B2420] bg-[#2B2420] hover:bg-[#3F352F] disabled:opacity-60 text-white cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                {isExportingMuseum ? t.exportingMuseum : t.exportMyMuseum}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#D4CCC0] bg-white hover:bg-[#FAF8F5] text-[#2B2420] cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  {t.linkCopied}
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  {t.copySnapshotLink}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold rounded-lg bg-[#C83258] hover:bg-[#B2284B] text-white cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {t.done}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
