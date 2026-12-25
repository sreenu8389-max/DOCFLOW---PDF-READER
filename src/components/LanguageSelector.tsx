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
        className={`inline-flex items-center gap-1.5 rounded-xl border text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
          compact ? 'px-2 py-1.5' : 'px-2.5 py-1.5'
        } ${
          lang !== 'en'
            ? 'bg-blue-50 text-blue-700 border-blue-300 hover:border-blue-400 dark:bg-blue-500/15 dark:text-blue-200 dark:border-blue-400/40'
            : 'bg-white text-slate-700 border-slate-200 hover:border-blue-400 hover:text-slate-900 dark:bg-white/[0.04] dark:text-slate-100 dark:border-white/[0.08] dark:hover:bg-white/[0.09] dark:hover:border-blue-400/50'
        }`}
      >
        {isTranslating ? (
          <Loader2 className="w-5 h-5 shrink-0 text-blue-600 dark:text-sky-400 animate-spin" />
        ) : (
          <Cartoon3DIcon name="globe" size="sm" animate={false} />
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
        className="w-68 rounded-2xl bg-white dark:bg-[#111c34] border border-slate-200 dark:border-white/12 shadow-2xl p-2 flex flex-col overflow-hidden"
      >
        <div className="px-1.5 pb-2 border-b border-slate-100 dark:border-white/[0.08] mb-1.5 space-y-1.5 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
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
                className="text-[10px] font-semibold text-blue-600 dark:text-blue-400 hover:underline"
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
            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
          {isTranslating && (
            <div className="flex items-center gap-1.5 text-[10px] font-medium text-blue-600 dark:text-blue-300">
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
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-left transition-colors ${
                  selected
                    ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/[0.06]'
                }`}
              >
                <span className="min-w-0">
                  <span className="block text-xs font-semibold truncate">{item.nativeName}</span>
                  <span className="block text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    {item.englishName}
                    {item.dir === 'rtl' ? ' · RTL' : ''}
                  </span>
                </span>
                {selected && <Check className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />}
              </button>
            );
          })}
          {filtered.length === 0 && (
            <div className="py-4 text-center text-xs text-slate-500 dark:text-slate-400">
              No matching language
            </div>
          )}
        </div>
      </PortalPopover>
    </div>
  );
};
