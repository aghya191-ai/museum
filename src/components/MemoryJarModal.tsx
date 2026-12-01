import { useState } from 'react';
import { motion } from 'motion/react';
import { Shuffle, Sparkles, X } from 'lucide-react';

interface MemoryJarModalProps {
  header: string;
  notes: string[];
  drawAnotherLabel: string;
  closeLabel: string;
  onClose: () => void;
}

export function MemoryJarModal({
  header,
  notes,
  drawAnotherLabel,
  closeLabel,
  onClose,
}: MemoryJarModalProps) {
  const safeNotes =
    notes.length > 0 ? notes : ['Every moment with you is my favorite memory.'];
  const [index, setIndex] = useState(() =>
    Math.floor(Math.random() * safeNotes.length),
  );

  const handleDrawAnother = () => {
    if (safeNotes.length <= 1) return;
    let next = Math.floor(Math.random() * safeNotes.length);
    if (next === index) {
      next = (index + 1) % safeNotes.length;
    }
    setIndex(next);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-label={header}
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#FAF6EE] text-[#231F1D] rounded-2xl border border-[#DFD5C5] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E9E0D2]">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#C83258]" />
            <h2 className="font-display-serif text-xl font-semibold">
              {header}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-[#EAE2D4] text-[#5B524A] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          <motion.div
            key={index}
            initial={{ opacity: 0, rotate: -1.5, scale: 0.96 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            transition={{ duration: 0.25 }}
            className="p-6 rounded-xl bg-[#FFFDF7] border-2 border-dashed border-[#E4C9CE] shadow-inner text-center"
          >
            <p className="font-display-serif text-2xl leading-snug text-[#2F2622]">
              “{safeNotes[index]}”
            </p>
            <p className="mt-3 text-[11px] font-medium text-[#9A8C7F]">
              #{index + 1} / {safeNotes.length}
            </p>
          </motion.div>

          <div className="mt-5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleDrawAnother}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#C83258] hover:bg-[#B2284B] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              {drawAnotherLabel}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-full bg-[#EFEAE1] hover:bg-[#E4DDD1] text-[#2B2420] text-xs font-medium transition-colors cursor-pointer"
            >
              {closeLabel}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
