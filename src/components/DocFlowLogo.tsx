import React from 'react';
import logo123PdfWorld from '../assets/logo-123pdfworld.png';

interface DocFlowLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  tone?: 'light' | 'dark' | 'auto';
}

export const DocFlowLogo: React.FC<DocFlowLogoProps> = ({
  size = 'md',
  showWordmark = true,
  tone = 'auto',
}) => {
  const iconBox =
    size === 'sm' ? 'w-8 h-8 rounded-lg' : size === 'lg' ? 'w-12 h-12 rounded-xl' : 'w-9 h-9 rounded-xl';
  const textSize =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg sm:text-xl';

  const boxTone =
    tone === 'dark'
      ? 'bg-white/95 ring-1 ring-white/20'
      : tone === 'light'
        ? 'bg-white ring-1 ring-slate-200/90'
        : 'bg-white ring-1 ring-slate-200/90 dark:bg-white/95 dark:ring-white/20';

  const wordmarkTone =
    tone === 'dark'
      ? 'text-white'
      : tone === 'light'
        ? 'text-slate-900'
        : 'text-slate-900 dark:text-white';

  const redTone =
    tone === 'dark'
      ? 'text-[#f43f5e]'
      : tone === 'light'
        ? 'text-red-600'
        : 'text-red-600 dark:text-[#f43f5e]';

  const blueTone =
    tone === 'dark'
      ? 'text-[#38bdf8]'
      : tone === 'light'
        ? 'text-blue-600'
        : 'text-blue-600 dark:text-[#38bdf8]';

  return (
    <span className="inline-flex items-center gap-2.5 shrink-0 select-none">
      <span
        className={`${iconBox} shrink-0 p-0.5 overflow-hidden flex items-center justify-center shadow-xs ${boxTone}`}
      >
        <img
          src={logo123PdfWorld}
          alt="123PDFWORLD"
          className="w-full h-full object-contain"
          draggable={false}
        />
      </span>

      {showWordmark && (
        <span
          className={`font-display font-extrabold tracking-[-0.03em] whitespace-nowrap ${textSize} ${wordmarkTone}`}
        >
          <span className={redTone}>123PDF</span>
          <span className={blueTone}>WORLD</span>
        </span>
      )}
    </span>
  );
};
