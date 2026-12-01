import { MapPin, Sparkles, X } from 'lucide-react';
import { RoomDescriptor } from '../types/museum';

interface FloorPlanModalProps {
  rooms: RoomDescriptor[];
  currentRoomId: string;
  title: string;
  subtitle: string;
  youAreHereLabel: string;
  mainHallLabel: string;
  timelineLabel: string;
  secretUnlocked?: boolean;
  secretRoomLabel?: string;
  onTeleport: (room: RoomDescriptor) => void;
  onClose: () => void;
}

export function FloorPlanModal({
  rooms,
  currentRoomId,
  title,
  subtitle,
  youAreHereLabel,
  mainHallLabel,
  timelineLabel,
  secretUnlocked = false,
  secretRoomLabel,
  onTeleport,
  onClose,
}: FloorPlanModalProps) {
  const mainRoom = rooms.find((r) => r.kind === 'main');
  const timelineRoom = rooms.find((r) => r.kind === 'timeline');
  const secretRoom = secretUnlocked
    ? rooms.find((r) => r.kind === 'secret')
    : undefined;
  const albumRooms = rooms.filter((r) => r.kind === 'album');

  const pairs: Array<{
    north?: RoomDescriptor;
    south?: RoomDescriptor;
  }> = [];
  for (let i = 0; i < albumRooms.length; i += 2) {
    pairs.push({
      north: albumRooms[i],
      south: albumRooms[i + 1],
    });
  }

  const renderRoomButton = (
    room: RoomDescriptor,
    displayLabel: string,
    accentClass: string,
  ) => {
    const isHere = room.id === currentRoomId;
    return (
      <button
        key={room.id}
        type="button"
        onClick={() => {
          onTeleport(room);
          onClose();
        }}
        className={`relative flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all cursor-pointer ${
          isHere
            ? 'border-[#C83258] bg-[#FDF1F4] shadow-md ring-2 ring-[#C83258]/20'
            : `border-[#DCD3C7] bg-white hover:bg-[#FAF6EE] hover:border-[#B8AEA0] ${accentClass}`
        }`}
      >
        {isHere && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 mb-1 rounded-full bg-[#C83258] text-white text-[10px] font-semibold">
            <MapPin className="w-2.5 h-2.5" />
            {youAreHereLabel}
          </span>
        )}
        <span className="font-display-serif text-base font-semibold text-[#231F1D] leading-tight">
          {displayLabel}
        </span>
        <span className="mt-0.5 text-[10px] uppercase tracking-wider text-[#8C8176]">
          {room.theme}
        </span>
      </button>
    );
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-2xl bg-[#F7F4EE] text-[#231F1D] rounded-2xl border border-[#DDD6CB] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E5DFD5]">
          <div>
            <h2 className="font-display-serif text-2xl font-semibold">
              {title}
            </h2>
            <p className="text-xs text-[#6F665E]">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-[#EAE4DA] text-[#5B524A] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-x-auto">
          <div className="min-w-[460px] flex items-center justify-center gap-3">
            {/* West Gallery Wing Columns (rendered right-to-left moving West) */}
            <div className="flex flex-row-reverse items-center gap-2.5">
              {pairs.map((pair, colIdx) => (
                <div
                  key={colIdx}
                  className="flex flex-col items-center gap-1.5"
                >
                  <div className="w-32 min-h-[76px] flex items-stretch justify-center">
                    {pair.north ? (
                      <div className="w-full">
                        {renderRoomButton(pair.north, pair.north.title, '')}
                      </div>
                    ) : (
                      <div className="w-full rounded-xl border border-dashed border-[#E2DAD0] opacity-40" />
                    )}
                  </div>

                  {/* Hallway segment */}
                  <div className="w-32 h-7 rounded bg-[#E7E0D5] border border-[#D4CBBF] flex items-center justify-center text-[10px] font-medium text-[#7A7065]">
                    ···
                  </div>

                  <div className="w-32 min-h-[76px] flex items-stretch justify-center">
                    {pair.south ? (
                      <div className="w-full">
                        {renderRoomButton(pair.south, pair.south.title, '')}
                      </div>
                    ) : (
                      <div className="w-full rounded-xl border border-dashed border-[#E2DAD0] opacity-40" />
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Connector arrow into Main Hall */}
            <div className="w-4 h-7 bg-[#E7E0D5] border-y border-[#D4CBBF]" />

            {/* Main Hall + Secret Room above North Golden Door */}
            <div className="flex flex-col items-center gap-1.5">
              {secretRoom && (
                <>
                  <div className="w-36 flex flex-col [&>button]:flex-1">
                    {renderRoomButton(
                      secretRoom,
                      secretRoomLabel || secretRoom.title,
                      'border-[#D4AF37] bg-[#FFFBEB] hover:bg-[#FEF3C7]',
                    )}
                  </div>
                  <div className="w-7 h-3 bg-[#E9CE7A] border-x border-[#D4AF37]" />
                </>
              )}

              {mainRoom && (
                <div className="w-36 h-40 flex flex-col">
                  <div className="flex-1 flex flex-col [&>button]:flex-1">
                    {renderRoomButton(mainRoom, mainHallLabel, '')}
                  </div>
                </div>
              )}
            </div>

            {/* Connector into Timeline Wall */}
            <div className="w-4 h-7 bg-[#E7E0D5] border-y border-[#D4CBBF]" />

            {/* East Timeline Wall Room */}
            {timelineRoom && (
              <div className="w-36 h-32 flex flex-col [&>button]:flex-1">
                {renderRoomButton(
                  timelineRoom,
                  timelineLabel,
                  'border-pink-200',
                )}
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-[#E6DFD4] flex items-center justify-center gap-2 text-[11px] text-[#7A7065]">
            <Sparkles className="w-3.5 h-3.5 text-[#C83258]" />
            <span>{subtitle}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
