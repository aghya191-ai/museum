import { useEffect, useMemo, useState } from 'react';
import { AlbumPhoto } from '../types/museum';
import { renderPhotoPreviewToCanvas } from '../utils/proceduralArt';

interface MemoryFlashOverlayProps {
  photos: AlbumPhoto[];
  proposerName: string;
  recipientName: string;
  badgeLabel: string;
  onComplete: () => void;
}

export function MemoryFlashOverlay({
  photos,
  proposerName,
  recipientName,
  badgeLabel,
  onComplete,
}: MemoryFlashOverlayProps) {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<'in' | 'hold' | 'out'>('in');

  // Pre-generate crisp fallback previews for photos without custom uploaded images
  const previewUrls = useMemo(() => {
    const cache = new Map<string, string>();
    if (typeof document === 'undefined') return cache;
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 640;
    for (const p of photos) {
      if (p.customImageUrl) {
        cache.set(p.id, p.customImageUrl);
      } else {
        renderPhotoPreviewToCanvas(
          canvas,
          p.variant,
          proposerName,
          recipientName,
        );
        cache.set(p.id, canvas.toDataURL('image/jpeg', 0.86));
      }
    }
    return cache;
  }, [photos, proposerName, recipientName]);

  useEffect(() => {
    if (photos.length === 0) {
      onComplete();
      return;
    }

    setPhase('in');
    const holdTimer = window.setTimeout(() => setPhase('hold'), 220);
    const outTimer = window.setTimeout(() => setPhase('out'), 1250);
    const nextTimer = window.setTimeout(() => {
      if (index + 1 < photos.length) {
        setIndex((i) => i + 1);
      } else {
        onComplete();
      }
    }, 1580);

    return () => {
      window.clearTimeout(holdTimer);
      window.clearTimeout(outTimer);
      window.clearTimeout(nextTimer);
    };
  }, [index, photos.length, onComplete]);

  const photo = photos[index];
  if (!photo) return null;

  const imgSrc = previewUrls.get(photo.id) || '';
  const isVisible = phase !== 'out';

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#0d0a0c]/82 px-5 py-8 text-white transition-opacity duration-300"
      role="dialog"
      aria-modal="true"
      aria-label={badgeLabel}
    >
      <div
        className={`flex flex-col items-center max-w-md w-full transition-all duration-500 ${
          isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
        }`}
      >
        <span className="text-[11px] font-semibold tracking-[0.18em] uppercase text-[#F7B2C8] mb-3">
          {badgeLabel} · {index + 1} / {photos.length}
        </span>

        <div className="relative w-64 h-64 sm:w-80 sm:h-80 rounded-2xl overflow-hidden border-2 border-[#E6C378]/70 shadow-2xl bg-[#1a1518]">
          {imgSrc && (
            <img
              key={photo.id}
              src={imgSrc}
              alt={photo.title}
              className="w-full h-full object-cover transition-transform duration-[1550ms] ease-out"
              style={{
                transform: phase === 'in' ? 'scale(1)' : 'scale(1.09)',
              }}
            />
          )}
          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/70 to-transparent pointer-events-none" />
          <span className="absolute bottom-2.5 right-3 text-[11px] font-medium text-white/85">
            {photo.date}
          </span>
        </div>

        <h3 className="mt-5 font-display-serif text-2xl sm:text-3xl font-semibold text-center text-[#FFF8F4]">
          {photo.title}
        </h3>
        {photo.caption && (
          <p className="mt-1.5 text-sm text-[#E5D7DC] text-center leading-relaxed max-w-sm">
            {photo.caption}
          </p>
        )}
      </div>
    </div>
  );
}
