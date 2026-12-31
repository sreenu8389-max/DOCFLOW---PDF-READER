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
    label: 'Archival Paper',
    description: 'Warm daylight editorial print',
    iconName: 'sun',
  },
  {
    id: 'dark',
    label: 'Dark Ink',
    description: 'Warm obsidian night reading',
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
    preference === 'light' ? 'Paper' : preference === 'dark' ? 'Dark' : 'System';

  return (
    <div className="relative shrink-0">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Theme: ${activeLabel}. Change appearance`}
        title={`Theme: ${activeLabel} (Archival Paper, Dark Ink, System Default)`}
        className={`inline-flex items-center gap-1.5 border text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
          compact ? 'px-2 py-1.5' : 'px-2.5 py-1.5'
        } bg-[#FFFFFF] text-[#0F172A] border-[#0F172A]/25 hover:border-[#1D4ED8] hover:text-[#1D4ED8] dark:bg-[#111827] dark:text-[#EDF2F7] dark:border-[#EDF2F7]/22 dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA]`}
      >
        <Cartoon3DIcon name={activeIconName} size="xs" animate={false} />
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
        className="w-60 bg-[#FFFFFF] dark:bg-[#111827] border border-[#0F172A]/30 dark:border-[#EDF2F7]/25 shadow-xl p-1.5 overflow-y-auto"
      >
        <div className="px-2.5 py-1.5 border-b border-[#0F172A]/15 dark:border-[#EDF2F7]/15 mb-1">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-[#94A3B8]">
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
              className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 text-left transition-colors ${
                selected
                  ? 'bg-[#0F172A] text-[#EDF2F7] dark:bg-[#EDF2F7] dark:text-[#0F172A]'
                  : 'text-[#0F172A] hover:bg-[#0F172A]/6 dark:text-[#EDF2F7] dark:hover:bg-[#EDF2F7]/10'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Cartoon3DIcon name={opt.iconName} size="xs" animate={false} />
                <span className="min-w-0">
                  <span className="block text-xs font-semibold truncate">{opt.label}</span>
                  <span
                    className={`block text-[10px] truncate ${
                      selected
                        ? 'text-[#EDF2F7]/75 dark:text-[#0F172A]/75'
                        : 'text-[#64748B] dark:text-[#94A3B8]'
                    }`}
                  >
                    {opt.description}
                  </span>
                </span>
              </span>
              {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
            </button>
          );
        })}
      </PortalPopover>
    </div>
  );
};
