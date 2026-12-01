import { useEffect, useState } from 'react';

interface CountdownCurtainOverlayProps {
  subtitle: string;
  onBeat: (digit: number) => void;
  onRevealRing: () => void;
}

export function CountdownCurtainOverlay({
  subtitle,
  onBeat,
  onRevealRing,
}: CountdownCurtainOverlayProps) {
  const [step, setStep] = useState<'3' | '2' | '1' | 'closing' | 'opening'>('3');
  const [pulseKey, setPulseKey] = useState(0);

  useEffect(() => {
    onBeat(3);
    setPulseKey((k) => k + 1);

    const t2 = window.setTimeout(() => {
      setStep('2');
      setPulseKey((k) => k + 1);
      onBeat(2);
    }, 950);

    const t1 = window.setTimeout(() => {
      setStep('1');
      setPulseKey((k) => k + 1);
      onBeat(1);
    }, 1900);

    const tClose = window.setTimeout(() => {
      setStep('closing');
    }, 2850);

    const tOpen = window.setTimeout(() => {
      setStep('opening');
    }, 3350);

    const tDone = window.setTimeout(() => {
      onRevealRing();
    }, 4350);

    return () => {
      window.clearTimeout(t2);
      window.clearTimeout(t1);
      window.clearTimeout(tClose);
      window.clearTimeout(tOpen);
      window.clearTimeout(tDone);
    };
  }, [onBeat, onRevealRing]);

  const showNumber = step === '3' || step === '2' || step === '1';
  const curtainsClosed = step === 'closing';
  const curtainsOpening = step === 'opening';

  return (
    <div
      className="fixed inset-0 z-30 pointer-events-none overflow-hidden flex items-center justify-center"
      aria-live="polite"
    >
      {/* Subtle dark vignette during countdown */}
      <div
        className={`absolute inset-0 bg-[#0d080b]/55 transition-opacity duration-500 ${
          showNumber ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Big Pulsing 3... 2... 1... */}
      {showNumber && (
        <div
          key={pulseKey}
          className="relative z-20 flex flex-col items-center text-center px-6 animate-pulse"
        >
          <span className="font-display-serif text-8xl sm:text-9xl font-bold text-white drop-shadow-[0_6px_28px_rgba(232,74,118,0.65)] scale-105 transition-transform duration-300">
            {step}…
          </span>
          <p className="mt-3 text-sm sm:text-base font-medium text-[#FCE7F0] tracking-wide">
            {subtitle}
          </p>
        </div>
      )}

      {/* Velvet Theatrical Curtain Panels */}
      <div
        className="absolute inset-y-0 left-0 w-1/2 z-30 transition-transform duration-[920ms] ease-in-out"
        style={{
          background:
            'linear-gradient(90deg, #3B0918 0%, #6D122E 52%, #4A0B1F 100%)',
          boxShadow: 'inset -18px 0 36px rgba(0,0,0,0.45)',
          transform: curtainsClosed
            ? 'translateX(0%)'
            : curtainsOpening
              ? 'translateX(-100%)'
              : 'translateX(-105%)',
        }}
      >
        <div className="absolute inset-y-0 right-0 w-2 bg-gradient-to-b from-[#E6C067] via-[#FCE6A6] to-[#C89B3C]" />
      </div>

      <div
        className="absolute inset-y-0 right-0 w-1/2 z-30 transition-transform duration-[920ms] ease-in-out"
        style={{
          background:
            'linear-gradient(270deg, #3B0918 0%, #6D122E 52%, #4A0B1F 100%)',
          boxShadow: 'inset 18px 0 36px rgba(0,0,0,0.45)',
          transform: curtainsClosed
            ? 'translateX(0%)'
            : curtainsOpening
              ? 'translateX(100%)'
              : 'translateX(105%)',
        }}
      >
        <div className="absolute inset-y-0 left-0 w-2 bg-gradient-to-b from-[#E6C067] via-[#FCE6A6] to-[#C89B3C]" />
      </div>
    </div>
  );
}
