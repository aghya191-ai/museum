interface LoadingScreenProps {
  museumTitle: string;
  proposerName: string;
  recipientName: string;
  subtitle: string;
  progress: number;
  visible: boolean;
}

export function LoadingScreen({
  museumTitle,
  proposerName,
  recipientName,
  subtitle,
  progress,
  visible,
}: LoadingScreenProps) {
  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#EFEAE1] text-[#231F1D] p-6 transition-opacity duration-500 ${
        progress >= 100 ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      aria-live="polite"
    >
      <div className="w-full max-w-xs flex flex-col items-center text-center">
        {/* Cute Kitty Emblem */}
        <svg
          viewBox="0 0 140 128"
          className="w-20 h-20 mb-3"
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
          <ellipse cx="70" cy="59" rx="2.8" ry="1.9" fill="#F08A9D" />
          <path
            d="M70 107 C53 93 49 81 60 79 C66 78 70 83 70 86 C70 83 74 78 80 79 C91 81 87 93 70 107 Z"
            fill="#DF3B57"
            stroke="#3A2E2B"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        </svg>

        <h1 className="font-display-serif text-3xl sm:text-4xl font-semibold tracking-tight">
          {museumTitle}
        </h1>
        <p className="mt-1 text-sm font-medium text-[#C83258]">
          {proposerName} &amp; {recipientName}
        </p>
        <p className="mt-3 text-xs text-[#6B6259]">{subtitle}</p>

        <div className="mt-5 w-full h-1.5 rounded-full bg-[#DFD7CA] overflow-hidden">
          <div
            className="h-full bg-[#C83258] rounded-full transition-all duration-300"
            style={{ width: `${Math.min(100, Math.max(8, progress))}%` }}
          />
        </div>
        <span className="mt-2 text-[11px] font-medium tabular-nums text-[#7C7267]">
          {Math.round(progress)}%
        </span>
      </div>
    </div>
  );
}
