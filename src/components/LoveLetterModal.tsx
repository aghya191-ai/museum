import { motion } from 'motion/react';
import { Heart, X } from 'lucide-react';

interface LoveLetterModalProps {
  header: string;
  letterTitle: string;
  letterBody: string;
  proposerName: string;
  recipientName: string;
  closeLabel: string;
  onClose: () => void;
}

export function LoveLetterModal({
  header,
  letterTitle,
  letterBody,
  proposerName,
  recipientName,
  closeLabel,
  onClose,
}: LoveLetterModalProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-label={header}
      onClick={onClose}
    >
      <motion.article
        initial={{ opacity: 0, y: 28, scale: 0.94, rotateX: 8 }}
        animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg max-h-[84vh] flex flex-col bg-[#FCF7EC] text-[#2B231E] rounded-2xl border-2 border-[#E3D5BA] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#EBDFC9] bg-[#F7EFE0]">
          <div className="flex items-center gap-2">
            <Heart className="w-4 h-4 text-[#C83258] fill-[#C83258]" />
            <span className="text-xs font-semibold uppercase tracking-widest text-[#8A7561]">
              {header}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-[#EBDFC9] text-[#6B5A49] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-7 py-6 space-y-4">
          <p className="text-xs font-medium text-[#8C7B6B]">
            Dear {recipientName},
          </p>
          <h2 className="font-display-serif text-3xl font-semibold text-[#231C18]">
            {letterTitle}
          </h2>
          <div className="whitespace-pre-line font-display-serif text-lg sm:text-xl leading-relaxed text-[#3B302A]">
            {letterBody}
          </div>
          <p className="pt-4 font-display-serif italic text-xl text-[#C83258] text-right">
            Forever yours, {proposerName} ❤️
          </p>
        </div>

        <div className="px-6 py-3 border-t border-[#EBDFC9] bg-[#F7EFE0] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-full bg-[#2B2420] hover:bg-[#3F352F] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            {closeLabel}
          </button>
        </div>
      </motion.article>
    </div>
  );
}
