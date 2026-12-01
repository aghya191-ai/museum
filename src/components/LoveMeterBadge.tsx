import { useState } from 'react';
import { Check, DoorOpen, Heart, Sparkles } from 'lucide-react';
import { LoveMeterProgress } from '../types/museum';

interface LoveMeterBadgeProps {
  percent: number;
  progress: LoveMeterProgress;
  totalPhotos: number;
  totalRooms: number;
  labels: {
    title: string;
    goalHint: string;
    framesLabel: string;
    roomsLabel: string;
    letterLabel: string;
    jarLabel: string;
    danceLabel: string;
    decorLabel: string;
    visitSecretRoom: string;
  };
  onVisitSecretRoom: () => void;
}

export function LoveMeterBadge({
  percent,
  progress,
  totalPhotos,
  totalRooms,
  labels,
  onVisitSecretRoom,
}: LoveMeterBadgeProps) {
  const [open, setOpen] = useState(false);
  const clamped = Math.max(0, Math.min(100, percent));
  const photoTarget = Math.max(1, Math.min(totalPhotos, 6));
  const roomTarget = Math.max(1, Math.min(totalRooms, 3));
  const fillY = 24 - (clamped / 100) * 24;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`${labels.title}: ${clamped}%`}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border text-xs font-semibold shadow-sm transition-all cursor-pointer ${
          clamped >= 100
            ? 'bg-[#FFF5E0] border-[#D9A74A] text-[#78490E] ring-2 ring-[#F4D078]/45'
            : 'bg-[#FAF8F4]/95 border-[#DCD4C8] text-[#231F1D] hover:bg-white'
        }`}
      >
        <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
          <defs>
            <clipPath id="love-meter-heart-clip">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </clipPath>
          </defs>
          <path
            d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
            fill="#EADFE2"
            stroke="#C83258"
            strokeWidth="1.5"
          />
          <rect
            x="0"
            y={fillY}
            width="24"
            height="24"
            fill={clamped >= 100 ? '#E11D48' : '#D93862'}
            clipPath="url(#love-meter-heart-clip)"
          />
        </svg>
        <span>{clamped}%</span>
        {clamped >= 100 && <Sparkles className="w-3 h-3 text-[#C98A1B]" />}
      </button>

      {open && (
        <div
          className="absolute right-0 mt-2 w-64 p-3.5 rounded-2xl bg-[#FAF8F4] border border-[#DDD4C8] shadow-xl text-[#231F1D] z-30"
          role="dialog"
          aria-label={labels.title}
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="inline-flex items-center gap-1.5 font-display-serif text-lg font-semibold">
              <Heart className="w-4 h-4 text-[#C83258] fill-[#C83258]" />
              {labels.title}
            </span>
            <span className="text-xs font-bold text-[#C83258]">{clamped}%</span>
          </div>

          <div className="w-full h-2 rounded-full bg-[#ECE5DA] overflow-hidden mb-2">
            <div
              className="h-full bg-gradient-to-r from-[#E65C82] to-[#C83258] transition-all duration-300"
              style={{ width: `${clamped}%` }}
            />
          </div>

          <p className="text-[11px] text-[#6B6259] mb-2.5 leading-snug">
            {labels.goalHint}
          </p>

          <ul className="space-y-1 text-xs text-[#3C342E]">
            <li className="flex items-center justify-between">
              <span>{labels.framesLabel}</span>
              <span className="font-semibold">
                {Math.min(progress.visitedPhotoIds.length, photoTarget)}/{photoTarget}
              </span>
            </li>
            <li className="flex items-center justify-between">
              <span>{labels.roomsLabel}</span>
              <span className="font-semibold">
                {Math.min(progress.visitedRoomIds.length, roomTarget)}/{roomTarget}
              </span>
            </li>
            <li className="flex items-center justify-between">
              <span>{labels.letterLabel}</span>
              <Check
                className={`w-3.5 h-3.5 ${
                  progress.readLoveLetter ? 'text-emerald-600' : 'text-[#D4CBC0]'
                }`}
              />
            </li>
            <li className="flex items-center justify-between">
              <span>{labels.jarLabel}</span>
              <Check
                className={`w-3.5 h-3.5 ${
                  progress.usedMemoryJar ? 'text-emerald-600' : 'text-[#D4CBC0]'
                }`}
              />
            </li>
            <li className="flex items-center justify-between">
              <span>{labels.danceLabel}</span>
              <Check
                className={`w-3.5 h-3.5 ${
                  progress.usedDance ? 'text-emerald-600' : 'text-[#D4CBC0]'
                }`}
              />
            </li>
            <li className="flex items-center justify-between">
              <span>{labels.decorLabel}</span>
              <Check
                className={`w-3.5 h-3.5 ${
                  progress.usedDecorateOrCustomize
                    ? 'text-emerald-600'
                    : 'text-[#D4CBC0]'
                }`}
              />
            </li>
          </ul>

          {clamped >= 100 && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onVisitSecretRoom();
              }}
              className="mt-3 w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-gradient-to-r from-[#D49B35] to-[#B87D1E] hover:brightness-105 text-white text-xs font-semibold shadow-sm cursor-pointer"
            >
              <DoorOpen className="w-3.5 h-3.5" />
              {labels.visitSecretRoom}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
