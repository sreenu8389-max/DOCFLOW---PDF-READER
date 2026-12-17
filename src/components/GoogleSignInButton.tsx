import React from 'react';

interface GoogleSignInButtonProps {
  onClick: () => void;
  label?: string;
  disabled?: boolean;
  compact?: boolean;
  icon?: 'google' | 'drive';
  tone?: 'light' | 'dark' | 'auto';
  className?: string;
}

/**
 * Official multi-color Google Drive triangle icon.
 */
export const GoogleDriveLogo: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 87.3 78"
    className={`block shrink-0 ${className}`}
    aria-hidden="true"
  >
    <path
      d="m6.6 66.85 3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8h-27.5c0 1.55.4 3.1 1.2 4.5z"
      fill="#0066da"
    />
    <path
      d="m43.65 25-13.75-23.8c-1.35.8-2.5 1.9-3.3 3.3l-25.4 44a9.06 9.06 0 0 0 -1.2 4.5h27.5z"
      fill="#00ac47"
    />
    <path
      d="m73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5h-27.502l5.852 11.5z"
      fill="#ea4335"
    />
    <path
      d="m43.65 25 13.75-23.8c-1.35-.8-2.9-1.2-4.5-1.2h-18.5c-1.6 0-3.15.45-4.5 1.2z"
      fill="#00832d"
    />
    <path
      d="m59.8 53h-32.3l-13.75 23.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2z"
      fill="#2684fc"
    />
    <path
      d="m73.4 26.5-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3l-13.75 23.8 16.15 28h27.45c0-1.55-.4-3.1-1.2-4.5z"
      fill="#ffba00"
    />
  </svg>
);

/**
 * Connect Google / Google Drive button preserving official brand icons.
 */
export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({
  onClick,
  label = 'Connect Drive',
  disabled = false,
  compact = false,
  icon = 'google',
  tone = 'auto',
  className = '',
}) => {
  const toneClass =
    tone === 'dark'
      ? 'bg-white/[0.04] text-[#f8fafc] border border-blue-500/40 hover:bg-white/[0.09] hover:border-blue-400/70'
      : tone === 'light'
        ? 'bg-white text-slate-800 border border-slate-300 shadow-xs hover:bg-slate-50 hover:border-blue-400'
        : 'bg-white text-slate-800 border border-slate-200 shadow-xs hover:bg-slate-50 hover:border-blue-400 dark:bg-white/[0.04] dark:text-[#f8fafc] dark:border-blue-500/40 dark:hover:bg-white/[0.09] dark:hover:border-blue-400/70';

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-[10px] disabled:opacity-50 disabled:cursor-not-allowed font-semibold transition-all whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${toneClass} ${
        compact ? 'px-3.5 py-2 text-xs' : 'px-4 py-2.5 text-sm'
      } ${className}`}
    >
      <span className="w-4 h-4 shrink-0 flex items-center justify-center" aria-hidden="true">
        {icon === 'drive' ? (
          <GoogleDriveLogo className="w-4 h-4" />
        ) : (
          <svg
            version="1.1"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 48 48"
            className="w-full h-full block"
          >
            <path
              fill="#EA4335"
              d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
            />
            <path
              fill="#4285F4"
              d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
            />
            <path
              fill="#FBBC05"
              d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
            />
            <path
              fill="#34A853"
              d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
            />
            <path fill="none" d="M0 0h48v48H0z" />
          </svg>
        )}
      </span>
      <span>{label}</span>
    </button>
  );
};
