import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Loader2 } from 'lucide-react';
import { UI_LANGUAGES, useI18n } from '../lib/i18n';
import { PortalPopover } from './PortalPopover';
import { Cartoon3DIcon } from './Cartoon3DIcon';

interface LanguageSelectorProps {
  compact?: boolean;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({ compact = false }) => {
  const { lang, meta, setLang, t, isTranslating } = useI18n();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const handleClose = useCallback(() => setOpen(false), []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return UI_LANGUAGES;
    return UI_LANGUAGES.filter(
      (l) =>
        l.nativeName.toLowerCase().includes(q) ||
        l.englishName.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q),
    );
  }, [query]);

  return (
    <div className="relative shrink-0">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${t('header.language')}: ${meta.nativeName}`}
        title={`${t('header.language')}: ${meta.nativeName} (${meta.englishName})`}
        className={`inline-flex items-center gap-1.5 border text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
          compact ? 'px-2 py-1.5' : 'px-2.5 py-1.5'
        } ${
          lang !== 'en'
            ? 'bg-[#1D4ED8]/10 text-[#1D4ED8] border-[#1D4ED8] dark:bg-[#60A5FA]/15 dark:text-[#60A5FA] dark:border-[#60A5FA]'
            : 'bg-[#FFFFFF] text-[#0F172A] border-[#0F172A]/25 hover:border-[#1D4ED8] hover:text-[#1D4ED8] dark:bg-[#111827] dark:text-[#EDF2F7] dark:border-[#EDF2F7]/22 dark:hover:border-[#60A5FA] dark:hover:text-[#60A5FA]'
        }`}
      >
        {isTranslating ? (
          <Loader2 className="w-4 h-4 shrink-0 text-[#1D4ED8] dark:text-[#60A5FA] animate-spin" />
        ) : (
          <Cartoon3DIcon name="globe" size="xs" animate={false} />
        )}
        {!compact && (
          <span data-no-translate="true" className="hidden xl:inline max-w-[74px] truncate">
            {meta.nativeName}
          </span>
        )}
        <ChevronDown
          className={`w-3 h-3 opacity-70 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      <PortalPopover
        open={open}
        anchorRef={buttonRef}
        onClose={handleClose}
        role="menu"
        ariaLabel="Interface language"
        className="w-68 bg-[#FFFFFF] dark:bg-[#111827] border border-[#0F172A]/30 dark:border-[#EDF2F7]/25 shadow-xl p-2 flex flex-col overflow-hidden"
      >
        <div className="px-1.5 pb-2 border-b border-[#0F172A]/15 dark:border-[#EDF2F7]/15 mb-1.5 space-y-1.5 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-[#94A3B8]">
              {t('header.language')} ({UI_LANGUAGES.length})
            </span>
            {lang !== 'en' && (
              <button
                type="button"
                data-no-3d
                data-no-translate="true"
                onClick={() => {
                  setLang('en');
                  setOpen(false);
                  setQuery('');
                }}
                className="text-[10px] font-mono font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline"
              >
                English
              </button>
            )}
          </div>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search language..."
            className="w-full px-2.5 py-1.5 text-xs border border-[#0F172A]/25 dark:border-[#EDF2F7]/20 bg-[#EDF2F7] dark:bg-[#0F172A] text-[#0F172A] dark:text-[#EDF2F7] placeholder:text-[#64748B] focus:outline-none focus:border-[#1D4ED8]"
          />
          {isTranslating && (
            <div className="flex items-center gap-1.5 text-[10px] font-mono font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
              <Loader2 className="w-3 h-3 animate-spin shrink-0" />
              <span>Translating full website...</span>
            </div>
          )}
        </div>
        <div
          data-no-translate="true"
          className="max-h-72 overflow-y-auto space-y-0.5 pr-0.5"
        >
          {filtered.map((item) => {
            const selected = item.code === lang;
            return (
              <button
                key={item.code}
                type="button"
                data-no-3d
                role="menuitemradio"
                aria-checked={selected}
                onClick={() => {
                  setLang(item.code);
                  setOpen(false);
                  setQuery('');
                }}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-left transition-colors ${
                  selected
                    ? 'bg-[#0F172A] text-[#EDF2F7] dark:bg-[#EDF2F7] dark:text-[#0F172A]'
                    : 'text-[#0F172A] hover:bg-[#0F172A]/6 dark:text-[#EDF2F7] dark:hover:bg-[#EDF2F7]/10'
                }`}
              >
                <span className="min-w-0">
                  <span className="block text-xs font-semibold truncate">{item.nativeName}</span>
                  <span
                    className={`block text-[10px] truncate ${
                      selected
                        ? 'text-[#EDF2F7]/75 dark:text-[#0F172A]/75'
                        : 'text-[#64748B] dark:text-[#94A3B8]'
                    }`}
                  >
                    {item.englishName}
                    {item.dir === 'rtl' ? ' · RTL' : ''}
                  </span>
                </span>
                {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
              </button>
            );
          })}
          {filtered.length === 0 && (
            <div className="py-4 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
              No matching language
            </div>
          )}
        </div>
      </PortalPopover>
    </div>
  );
};
