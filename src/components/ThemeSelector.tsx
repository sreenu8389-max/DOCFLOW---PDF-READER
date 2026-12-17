import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Monitor, Moon, Sun } from 'lucide-react';
import { useTheme, type ThemePreference } from '../lib/theme';

interface ThemeSelectorProps {
  compact?: boolean;
}

const THEME_OPTIONS: Array<{
  id: ThemePreference;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'light',
    label: 'Light',
    description: 'Bright crisp daylight workspace',
    icon: Sun,
  },
  {
    id: 'dark',
    label: 'Dark',
    description: 'Deep navy blueprint theme',
    icon: Moon,
  },
  {
    id: 'system',
    label: 'System Default',
    description: 'Match your device appearance',
    icon: Monitor,
  },
];

export const ThemeSelector: React.FC<ThemeSelectorProps> = ({ compact = false }) => {
  const { preference, resolvedTheme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const ActiveIcon =
    preference === 'system' ? Monitor : resolvedTheme === 'dark' ? Moon : Sun;
  const activeLabel =
    preference === 'light' ? 'Light' : preference === 'dark' ? 'Dark' : 'System';

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Theme: ${activeLabel}. Change appearance`}
        title={`Theme: ${activeLabel} (Light, Dark, System Default)`}
        className={`inline-flex items-center gap-1.5 rounded-[10px] border text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
          compact ? 'px-2.5 py-2' : 'px-3 py-2'
        } bg-white text-slate-700 border-slate-200 hover:border-blue-400 hover:text-slate-900 dark:bg-white/[0.04] dark:text-slate-100 dark:border-white/[0.08] dark:hover:bg-white/[0.09] dark:hover:border-blue-400/50`}
      >
        <ActiveIcon
          className={`w-3.5 h-3.5 shrink-0 ${
            preference === 'light'
              ? 'text-amber-500'
              : preference === 'dark'
                ? 'text-sky-400'
                : 'text-blue-600 dark:text-blue-400'
          }`}
        />
        {!compact && <span className="hidden xl:inline">{activeLabel}</span>}
        <ChevronDown
          className={`w-3 h-3 opacity-70 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Theme selection"
          className="absolute right-0 top-full mt-2 w-56 rounded-2xl bg-white dark:bg-[#111c34] border border-slate-200 dark:border-white/12 shadow-xl dark:shadow-2xl p-1.5 z-50"
        >
          <div className="px-2.5 py-1.5 border-b border-slate-100 dark:border-white/[0.08] mb-1">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
              Appearance
            </span>
          </div>
          {THEME_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const selected = preference === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                onClick={() => {
                  setTheme(opt.id);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-left transition-colors ${
                  selected
                    ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/[0.06]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      selected
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-600 dark:bg-white/[0.06] dark:text-slate-300'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold truncate">{opt.label}</span>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400 truncate">
                      {opt.description}
                    </span>
                  </span>
                </span>
                {selected && <Check className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
