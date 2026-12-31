import React from 'react';
import logo123PdfWorld from '../assets/logo-123pdfworld.png';

interface DocFlowLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  layout?: 'stacked' | 'horizontal' | 'editorial';
  showWordmark?: boolean;
  tone?: 'light' | 'dark' | 'auto';
  redWordmarkClassName?: string;
}

export const DocFlowLogo: React.FC<DocFlowLogoProps> = ({
  size = 'md',
  layout = 'stacked',
  showWordmark = true,
  tone = 'auto',
  redWordmarkClassName,
}) => {
  if (layout === 'editorial') {
    const thumbSize =
      size === 'sm'
        ? 'w-6 h-6 p-0.5'
        : size === 'lg'
          ? 'w-9 h-9 p-0.5'
          : 'w-7 h-7 sm:w-8 sm:h-8 p-0.5';
    const titleSize =
      size === 'sm'
        ? 'text-xs'
        : size === 'lg'
          ? 'text-base'
          : 'text-[0.84rem] sm:text-[0.96rem]';
    return (
      <span className="inline-flex items-center gap-2 shrink-0 select-none text-[#0F172A] dark:text-[#EDF2F7]">
        <span
          className={`${thumbSize} rounded-md bg-[#FFFFFF] border border-[#0F172A]/20 dark:border-[#EDF2F7]/25 shadow-xs overflow-hidden flex items-center justify-center shrink-0`}
        >
          <img
            src={logo123PdfWorld}
            alt="123PDFWORLD"
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain scale-105"
            draggable={false}
          />
        </span>
        {showWordmark && (
          <span
            className={`font-display font-semibold tracking-[0.11em] uppercase leading-none whitespace-nowrap ${titleSize}`}
          >
            123PDF
            <span
              className={`italic text-[#1D4ED8] dark:text-[#60A5FA]${redWordmarkClassName ? ` ${redWordmarkClassName}` : ''}`}
            >
              WORLD
            </span>
          </span>
        )}
      </span>
    );
  }

  const isStacked = layout === 'stacked';

  const iconBox = isStacked
    ? size === 'sm'
      ? 'w-10 h-10 p-1'
      : size === 'xl'
        ? 'w-24 h-24 sm:w-28 sm:h-28 lg:w-32 lg:h-32 xl:w-36 xl:h-36 p-1.5'
        : size === 'lg'
          ? 'w-16 h-16 sm:w-20 sm:h-20 p-1'
          : 'w-12 h-12 sm:w-14 sm:h-14 p-1'
    : size === 'sm'
      ? 'w-10 h-10 p-1'
      : size === 'xl'
        ? 'w-24 h-24 sm:w-28 sm:h-28 p-1.5'
        : size === 'lg'
          ? 'w-16 h-16 p-1'
          : 'w-12 h-12 p-1';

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
    tone === 'dark'
      ? 'bg-[#FFFFFF] border border-[#EDF2F7]/30'
      : tone === 'light'
        ? 'bg-[#FFFFFF] border border-[#0F172A]/25'
        : 'bg-[#FFFFFF] border border-[#0F172A]/25 dark:border-[#EDF2F7]/30';

  const wordmarkTone =
    tone === 'dark'
      ? 'text-[#EDF2F7]'
      : tone === 'light'
        ? 'text-[#0F172A]'
        : 'text-[#0F172A] dark:text-[#EDF2F7]';

  const redTone =
    tone === 'dark'
      ? 'text-[#60A5FA]'
      : tone === 'light'
        ? 'text-[#1D4ED8]'
        : 'text-[#1D4ED8] dark:text-[#60A5FA]';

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
          className={`font-display font-bold tracking-[0.06em] uppercase leading-none whitespace-nowrap ${textSize} ${wordmarkTone}`}
        >
          <span className={redWordmarkClassName || undefined}>123PDF</span>
          <span className={`italic ${redTone}`}>WORLD</span>
        </span>
      )}
    </span>
  );
};
