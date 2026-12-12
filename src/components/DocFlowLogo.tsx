import React from 'react';
import logo123PdfWorld from '../assets/logo-123pdfworld.png';

interface DocFlowLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  tone?: 'light' | 'dark';
}

export const DocFlowLogo: React.FC<DocFlowLogoProps> = ({
  size = 'md',
  showWordmark = true,
  tone = 'light',
}) => {
  const iconBox =
    size === 'sm' ? 'w-8 h-8 rounded-lg' : size === 'lg' ? 'w-12 h-12 rounded-xl' : 'w-9 h-9 rounded-xl';
  const textSize =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg sm:text-xl';

  return (
    <span className="inline-flex items-center gap-2.5 shrink-0 select-none">
      <span
        className={`${iconBox} shrink-0 bg-white p-0.5 overflow-hidden flex items-center justify-center shadow-xs ${
          tone === 'dark' ? 'ring-1 ring-white/25' : 'ring-1 ring-slate-200/90'
        }`}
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
          className={`font-display font-extrabold tracking-tight whitespace-nowrap ${textSize} ${
            tone === 'dark' ? 'text-white' : 'text-slate-900'
          }`}
        >
          <span className={tone === 'dark' ? 'text-red-400' : 'text-red-600'}>123PDF</span>
          <span className={tone === 'dark' ? 'text-sky-400' : 'text-blue-600'}>WORLD</span>
        </span>
      )}
    </span>
  );
};
