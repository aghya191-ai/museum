import { useState } from 'react';
import { X } from 'lucide-react';

interface ProposalOverlayProps {
  question: string;
  acceptedMessage: string;
  foreverStartsNow: string;
  proposerName: string;
  yesLabel: string;
  noLabel: string;
  noPrompts: readonly string[];
  noClicks: number;
  accepted: boolean;
  allowClose?: boolean;
  onNoClick: () => void;
  onYesClick: () => void;
  onClose: () => void;
}

function CuteKittyHeartSvg() {
  return (
    <svg
      viewBox="0 0 140 128"
      className="w-24 h-24 sm:w-28 sm:h-28 mx-auto select-none"
      aria-hidden="true"
    >
      <path
        d="M34 42 L26 12 L54 28 Z"
        fill="#FFFFFF"
        stroke="#3A2E2B"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <path d="M36 37 L31 19 L49 29 Z" fill="#F5A3B7" />
      <path
        d="M106 42 L114 12 L86 28 Z"
        fill="#FFFFFF"
        stroke="#3A2E2B"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <path d="M104 37 L109 19 L91 29 Z" fill="#F5A3B7" />
      <ellipse
        cx="70"
        cy="94"
        rx="30"
        ry="25"
        fill="#FFFFFF"
        stroke="#3A2E2B"
        strokeWidth="3.2"
      />
      <ellipse
        cx="70"
        cy="54"
        rx="40"
        ry="31"
        fill="#FFFFFF"
        stroke="#3A2E2B"
        strokeWidth="3.2"
      />
      <ellipse cx="46" cy="63" rx="7" ry="4" fill="#F591AA" opacity="0.55" />
      <ellipse cx="94" cy="63" rx="7" ry="4" fill="#F591AA" opacity="0.55" />
      <circle cx="54" cy="53" r="4.2" fill="#2B2220" />
      <circle cx="86" cy="53" r="4.2" fill="#2B2220" />
      <circle cx="52.6" cy="51.6" r="1.4" fill="#FFFFFF" />
      <circle cx="84.6" cy="51.6" r="1.4" fill="#FFFFFF" />
      <ellipse cx="70" cy="59" rx="2.8" ry="1.9" fill="#F08A9D" />
      <path
        d="M62 63 Q66 68 70 63 Q74 68 78 63"
        fill="none"
        stroke="#3A2E2B"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M34 55 L20 52 M34 62 L20 63 M106 55 L120 52 M106 62 L120 63"
        stroke="#3A2E2B"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M70 107 C53 93 49 81 60 79 C66 78 70 83 70 86 C70 83 74 78 80 79 C91 81 87 93 70 107 Z"
        fill="#DF3B57"
        stroke="#3A2E2B"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <ellipse
        cx="54"
        cy="91"
        rx="7"
        ry="5"
        transform="rotate(18 54 91)"
        fill="#FFFFFF"
        stroke="#3A2E2B"
        strokeWidth="2.4"
      />
      <ellipse
        cx="86"
        cy="91"
        rx="7"
        ry="5"
        transform="rotate(-18 86 91)"
        fill="#FFFFFF"
        stroke="#3A2E2B"
        strokeWidth="2.4"
      />
    </svg>
  );
}

const DODGE_OFFSETS = [
  { x: 0, y: 0 },
  { x: 48, y: -22 },
  { x: -54, y: 26 },
  { x: 42, y: 28 },
  { x: -38, y: -24 },
];

export function ProposalOverlay({
  question,
  acceptedMessage,
  foreverStartsNow,
  proposerName,
  yesLabel,
  noLabel,
  noPrompts,
  noClicks,
  accepted,
  allowClose = false,
  onNoClick,
  onYesClick,
  onClose,
}: ProposalOverlayProps) {
  const [dodgeStep, setDodgeStep] = useState(0);

  const promptText = noPrompts[Math.min(noClicks, noPrompts.length - 1)];
  const showNoButton = !accepted && noClicks < 3;

  const yesScaleStyles = [
    'px-10 py-3 text-base sm:text-lg min-w-[130px]',
    'px-16 py-4 text-xl sm:text-2xl min-w-[230px]',
    'px-24 py-5 text-2xl sm:text-3xl min-w-[330px]',
    'w-full py-6 sm:py-7 text-3xl sm:text-4xl',
  ][Math.min(noClicks, 3)];

  const noScaleStyles = [
    'px-8 py-3 text-base',
    'px-6 py-2.5 text-sm',
    'px-4 py-2 text-xs opacity-90',
  ][Math.min(noClicks, 2)];

  const currentDodge = DODGE_OFFSETS[dodgeStep % DODGE_OFFSETS.length];

  const triggerDodgeAndCount = () => {
    setDodgeStep((s) => s + 1);
    onNoClick();
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 sm:p-8 bg-black/35 transition-opacity duration-200"
      role="dialog"
      aria-modal="true"
      aria-label="Proposal Board"
    >
      <div className="relative w-full max-w-[660px] bg-[#2B2724] p-3 sm:p-4 rounded-sm shadow-2xl">
        <div className="relative bg-[#F7F3EC] px-6 py-10 sm:px-12 sm:py-14 flex flex-col items-center text-center min-h-[370px] sm:min-h-[420px] justify-center overflow-hidden">
          {allowClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close proposal frame"
              className="absolute top-3.5 right-3.5 w-8 h-8 flex items-center justify-center rounded border border-[#D4CCC0] text-[#7D746B] hover:text-[#2B2420] hover:border-[#A59C90] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          <CuteKittyHeartSvg />

          {accepted ? (
            <div className="mt-4 space-y-2.5">
              <h2 className="font-display-serif text-4xl sm:text-5xl font-semibold text-[#2B2420] tracking-tight">
                {acceptedMessage}
              </h2>
              <p className="text-base sm:text-lg font-medium text-[#C83258] tracking-wide">
                {foreverStartsNow}
              </p>
              <p className="text-sm font-medium text-[#8C8278]">
                {proposerName}
              </p>
            </div>
          ) : (
            <>
              <h2 className="mt-3 font-display-serif text-3xl sm:text-5xl font-semibold text-[#2B2420] tracking-tight">
                {question}
              </h2>

              <div className="h-7 mt-2 flex items-center justify-center">
                {promptText && (
                  <p className="text-sm font-medium text-[#8D5B65]">
                    {promptText}
                  </p>
                )}
              </div>

              <div className="mt-5 w-full flex flex-wrap items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={onYesClick}
                  className={`rounded-full bg-[#C83258] hover:bg-[#B2284B] active:scale-[0.98] text-white font-semibold shadow-md transition-all duration-200 cursor-pointer whitespace-nowrap z-10 ${yesScaleStyles}`}
                >
                  {yesLabel}
                </button>

                {showNoButton && (
                  <button
                    type="button"
                    onMouseEnter={() => setDodgeStep((s) => s + 1)}
                    onClick={triggerDodgeAndCount}
                    style={{
                      transform: `translate3d(${currentDodge.x}px, ${currentDodge.y}px, 0)`,
                    }}
                    className={`rounded-full bg-[#FAF8F5] hover:bg-[#EFECE6] border border-[#DDD6CC] text-[#4C4540] font-medium transition-all duration-200 cursor-pointer whitespace-nowrap ${noScaleStyles}`}
                  >
                    {noLabel}
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
