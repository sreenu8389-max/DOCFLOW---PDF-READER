import React from 'react';
import logo123PdfWorld from '../assets/logo-123pdfworld.png';

interface DocFlowLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  layout?: 'stacked' | 'horizontal';
  showWordmark?: boolean;
  tone?: 'light' | 'dark' | 'auto';
}

export const DocFlowLogo: React.FC<DocFlowLogoProps> = ({
  size = 'md',
  layout = 'stacked',
  showWordmark = true,
  tone = 'auto',
}) => {
  const isStacked = layout === 'stacked';

  const iconBox = isStacked
    ? size === 'sm'
      ? 'w-10 h-10 rounded-xl p-1'
      : size === 'xl'
        ? 'w-24 h-24 sm:w-28 sm:h-28 lg:w-32 lg:h-32 xl:w-36 xl:h-36 rounded-3xl p-1.5'
        : size === 'lg'
          ? 'w-16 h-16 sm:w-20 sm:h-20 rounded-2xl p-1'
          : 'w-12 h-12 sm:w-14 sm:h-14 rounded-2xl p-1'
    : size === 'sm'
      ? 'w-10 h-10 rounded-xl p-1'
      : size === 'xl'
        ? 'w-24 h-24 sm:w-28 sm:h-28 rounded-3xl p-1.5'
        : size === 'lg'
          ? 'w-16 h-16 rounded-2xl p-1'
          : 'w-12 h-12 rounded-xl p-1';

  const textSize = isStacked
    ? size === 'sm'
      ? 'text-[10px]'
      : size === 'xl'
        ? 'text-lg sm:text-xl lg:text-2xl xl:text-[26px]'
        : size === 'lg'
          ? 'text-sm sm:text-base'
          : 'text-[10.5px] sm:text-[11.5px]'
    : size === 'sm'
      ? 'text-base'
      : size === 'xl'
        ? 'text-2xl sm:text-3xl'
        : size === 'lg'
          ? 'text-2xl'
          : 'text-lg sm:text-xl';

  const boxTone =
    size === 'xl'
      ? tone === 'dark'
        ? 'bg-white ring-2 ring-white/30 shadow-[0_12px_32px_rgba(0,0,0,0.45)]'
        : 'bg-white ring-1 ring-slate-200/90 shadow-[0_10px_28px_rgba(37,99,235,0.16)] dark:bg-white dark:ring-white/30 dark:shadow-[0_12px_32px_rgba(0,0,0,0.45)]'
      : tone === 'dark'
        ? 'bg-white ring-1 ring-white/25 shadow-[0_4px_14px_rgba(0,0,0,0.35)]'
        : tone === 'light'
          ? 'bg-white ring-1 ring-slate-200/90 shadow-[0_4px_12px_rgba(15,23,42,0.1)]'
          : 'bg-white ring-1 ring-slate-200/90 shadow-[0_4px_12px_rgba(15,23,42,0.1)] dark:bg-white dark:ring-white/25 dark:shadow-[0_4px_14px_rgba(0,0,0,0.38)]';

  const wordmarkTone =
    tone === 'dark'
      ? 'text-white'
      : tone === 'light'
        ? 'text-slate-900'
        : 'text-slate-900 dark:text-white';

  const redTone =
    tone === 'dark'
      ? 'text-[#fb7185]'
      : tone === 'light'
        ? 'text-red-600'
        : 'text-red-600 dark:text-[#fb7185]';

  const blueTone =
    tone === 'dark'
      ? 'text-[#38bdf8]'
      : tone === 'light'
        ? 'text-blue-600'
        : 'text-blue-600 dark:text-[#38bdf8]';

  return (
    <span
      className={`inline-flex shrink-0 select-none ${
        isStacked
          ? size === 'xl'
            ? 'flex-col items-center justify-center gap-2'
            : 'flex-col items-center justify-center gap-0.5'
          : 'items-center gap-2.5'
      }`}
    >
      <span
        className={`${iconBox} cartoon-3d-badge shrink-0 overflow-hidden flex items-center justify-center ${boxTone}`}
      >
        <img
          src={logo123PdfWorld}
          alt="123PDFWORLD"
          className="w-full h-full object-contain scale-105"
          draggable={false}
        />
      </span>

      {showWordmark && (
        <span
          className={`font-display font-black tracking-[-0.025em] leading-none whitespace-nowrap ${textSize} ${wordmarkTone}`}
        >
          <span className={redTone}>123PDF</span>
          <span className={blueTone}>WORLD</span>
        </span>
      )}
    </span>
  );
};
