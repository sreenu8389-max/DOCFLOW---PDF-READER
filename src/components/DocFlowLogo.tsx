import React from 'react';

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
    size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-11 h-11' : 'w-9 h-9';
  const textSize =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg sm:text-xl';

  return (
    <span className="inline-flex items-center gap-2.5 shrink-0 select-none">
      <svg
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconBox} shrink-0 drop-shadow-xs`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="dfTileGrad" x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2563EB" />
            <stop offset="55%" stopColor="#4F46E5" />
            <stop offset="100%" stopColor="#0EA5E9" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="44" height="44" rx="12" fill="url(#dfTileGrad)" />
        {/* Clean folded PDF document sheet */}
        <path
          d="M14 10.5C14 9.67 14.67 9 15.5 9H27.2L35 16.8V36.5C35 37.33 34.33 38 33.5 38H15.5C14.67 38 14 37.33 14 36.5V10.5Z"
          fill="#FFFFFF"
        />
        <path d="M27.2 9V15.3C27.2 16.13 27.87 16.8 28.7 16.8H35L27.2 9Z" fill="#BFDBFE" />
        {/* Crimson PDF badge bar + azure flow lines */}
        <rect x="17.5" y="19.5" width="12.5" height="4" rx="2" fill="#E11D48" />
        <rect x="17.5" y="26" width="14" height="2.6" rx="1.3" fill="#2563EB" />
        <rect x="17.5" y="30.6" width="9.5" height="2.6" rx="1.3" fill="#10B981" />
      </svg>

      {showWordmark && (
        <span
          className={`font-display font-extrabold tracking-tight whitespace-nowrap ${textSize} ${
            tone === 'dark' ? 'text-white' : 'text-slate-900'
          }`}
        >
          DocFlow <span className={tone === 'dark' ? 'text-blue-400' : 'text-blue-600'}>PDF</span>
        </span>
      )}
    </span>
  );
};
