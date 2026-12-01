import { useRef, useState } from 'react';

interface VirtualJoystickProps {
  label: string;
  onChange: (vec: { x: number; y: number }) => void;
}

export function VirtualJoystick({ label, onChange }: VirtualJoystickProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  const maxRadius = 32;

  const updateFromPointer = (clientX: number, clientY: number) => {
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);

    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }

    setKnob({ x: dx, y: dy });
    onChange({
      x: dx / maxRadius,
      y: -dy / maxRadius, // up on screen = forward (+1)
    });
  };

  const reset = () => {
    pointerIdRef.current = null;
    setActive(false);
    setKnob({ x: 0, y: 0 });
    onChange({ x: 0, y: 0 });
  };

  return (
    <div className="flex flex-col items-center gap-1 select-none touch-none">
      <div
        ref={baseRef}
        onPointerDown={(e) => {
          e.stopPropagation();
          e.currentTarget.setPointerCapture(e.pointerId);
          pointerIdRef.current = e.pointerId;
          setActive(true);
          updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          e.stopPropagation();
          updateFromPointer(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          e.stopPropagation();
          reset();
        }}
        onPointerCancel={reset}
        aria-label="Movement joystick"
        className={`relative w-24 h-24 rounded-full border transition-colors ${
          active
            ? 'bg-[#231F1D]/25 border-[#231F1D]/45'
            : 'bg-[#FAF8F4]/72 border-[#CCC4B8]'
        } shadow-md flex items-center justify-center touch-none cursor-grab active:cursor-grabbing`}
      >
        <div
          className="w-10 h-10 rounded-full bg-[#2B2420]/85 border-2 border-[#FAF8F4] shadow-md transition-transform duration-75 pointer-events-none"
          style={{
            transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
          }}
        />
      </div>
      <span className="text-[10px] font-medium text-[#5A5149]">{label}</span>
    </div>
  );
}
