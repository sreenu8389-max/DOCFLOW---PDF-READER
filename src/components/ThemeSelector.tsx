import React, { useCallback, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { useTheme, type ThemePreference } from '../lib/theme';
import { PortalPopover } from './PortalPopover';
import { Cartoon3DIcon, type Cartoon3DIconName } from './Cartoon3DIcon';

interface ThemeSelectorProps {
  compact?: boolean;
}

const THEME_OPTIONS: Array<{
  id: ThemePreference;
  label: string;
  description: string;
  iconName: Cartoon3DIconName;
}> = [
  {
    id: 'light',
    label: 'Light',
    description: 'Bright crisp daylight workspace',
    iconName: 'sun',
  },
  {
    id: 'dark',
    label: 'Dark',
    description: 'Deep navy blueprint theme',
    iconName: 'moon',
  },
  {
    id: 'system',
    label: 'System Default',
    description: 'Match your device appearance',
    iconName: 'monitor',
  },
];

export const ThemeSelector: React.FC<ThemeSelectorProps> = ({ compact = false }) => {
  const { preference, resolvedTheme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const handleClose = useCallback(() => setOpen(false), []);

  const activeIconName: Cartoon3DIconName =
    preference === 'system' ? 'monitor' : resolvedTheme === 'dark' ? 'moon' : 'sun';
  const activeLabel =
    preference === 'light' ? 'Light' : preference === 'dark' ? 'Dark' : 'System';

  return (
    <div className="relative shrink-0">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Theme: ${activeLabel}. Change appearance`}
        title={`Theme: ${activeLabel} (Light, Dark, System Default)`}
        className={`inline-flex items-center gap-1.5 rounded-xl border text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
          compact ? 'px-2 py-1.5' : 'px-2.5 py-1.5'
        } bg-white text-slate-700 border-slate-200 hover:border-blue-400 hover:text-slate-900 dark:bg-white/[0.04] dark:text-slate-100 dark:border-white/[0.08] dark:hover:bg-white/[0.09] dark:hover:border-blue-400/50`}
      >
        <Cartoon3DIcon name={activeIconName} size="sm" animate={false} />
        {!compact && <span className="hidden xl:inline">{activeLabel}</span>}
        <ChevronDown
          className={`w-3 h-3 opacity-70 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      <PortalPopover
        open={open}
        anchorRef={buttonRef}
        onClose={handleClose}
        role="menu"
        ariaLabel="Theme selection"
        className="w-60 rounded-2xl bg-white dark:bg-[#111c34] border border-slate-200 dark:border-white/12 shadow-2xl p-1.5 overflow-y-auto"
      >
        <div className="px-2.5 py-1.5 border-b border-slate-100 dark:border-white/[0.08] mb-1">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
            Appearance
          </span>
        </div>
        {THEME_OPTIONS.map((opt) => {
          const selected = preference === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              data-no-3d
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
                <Cartoon3DIcon name={opt.iconName} size="sm" animate={false} />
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
      </PortalPopover>
    </div>
  );
};
