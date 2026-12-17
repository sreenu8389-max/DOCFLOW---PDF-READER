import React, { useEffect, useRef, useState } from 'react';
import {
  ADSENSE_CONFIG,
  ensureAdSenseScriptLoaded,
  isAdSenseConfigured,
} from '../lib/adsense';

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown>>;
  }
}

interface GoogleAdSlotProps {
  placement: 'library' | 'tool';
  isOnline: boolean;
  isOwner?: boolean;
  className?: string;
}

/**
 * Policy-compliant Google AdSense responsive ad unit.
 * - Never renders while offline.
 * - Renders live Google AdSense <ins class="adsbygoogle"> when VITE_ADSENSE_CLIENT_ID
 *   and the placement's slot ID are configured.
 * - Before configuration, hides completely from visitors and shows a quiet setup
 *   hint only to the signed-in app owner.
 */
export const GoogleAdSlot: React.FC<GoogleAdSlotProps> = ({
  placement,
  isOnline,
  isOwner = false,
  className = '',
}) => {
  const insRef = useRef<HTMLModElement | null>(null);
  const pushedRef = useRef(false);
  const [dismissedNotice, setDismissedNotice] = useState(false);

  const clientId = ADSENSE_CONFIG.clientId;
  const slotId = ADSENSE_CONFIG.slots[placement];
  const canServeUnit = Boolean(isOnline && isAdSenseConfigured() && slotId);

  useEffect(() => {
    if (!canServeUnit || pushedRef.current) return;
    let cancelled = false;

    void ensureAdSenseScriptLoaded().then((loaded) => {
      if (cancelled || !loaded || pushedRef.current || !insRef.current) return;
      try {
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.push({});
        pushedRef.current = true;
      } catch (err) {
        console.warn('AdSense slot push skipped:', err);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [canServeUnit]);

  if (!isOnline) {
    return null;
  }

  const isLibrary = placement === 'library';

  // Live Google AdSense unit
  if (canServeUnit) {
    return (
      <aside
        aria-label="Advertisement"
        className={`w-full rounded-2xl border px-4 py-3 ${
          isLibrary
            ? 'border-slate-200 bg-white shadow-xs dark:border-white/[0.08] dark:bg-[#111c34] dark:shadow-[0_8px_24px_rgba(0,0,0,0.28)]'
            : 'border-slate-200 bg-white shadow-xs'
        } ${className}`}
      >
        <div
          className={`font-mono text-[10px] uppercase tracking-wider mb-1 ${
            isLibrary ? 'text-slate-500 dark:text-[#64748b]' : 'text-slate-500'
          }`}
        >
          Advertisement
        </div>
        <ins
          ref={insRef}
          className="adsbygoogle block w-full min-h-[90px]"
          data-ad-client={clientId}
          data-ad-slot={slotId}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </aside>
    );
  }

  // If AdSense Auto Ads is enabled (clientId set without manual slot IDs), ensure script loads quietly
  if (isAdSenseConfigured()) {
    return null;
  }

  // Before Publisher ID is configured: hide from all visitors, show a quiet setup note only to the signed-in owner
  if (!isOwner || dismissedNotice) {
    return null;
  }

  return (
    <div
      className={`w-full rounded-2xl border border-dashed px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs ${
        isLibrary
          ? 'border-blue-300 bg-blue-50/70 text-slate-700 dark:border-blue-500/35 dark:bg-[#111c34]/80 dark:text-[#94a3b8]'
          : 'border-blue-300 bg-blue-50/70 text-slate-700'
      } ${className}`}
    >
      <span>
        <strong
          className={`font-mono text-[11px] ${
            isLibrary ? 'text-slate-900 dark:text-[#f8fafc]' : 'text-slate-900'
          }`}
        >
          Google AdSense Slot ({placement}):
        </strong>{' '}
        Add{' '}
        <code
          className={`font-mono rounded px-1 border ${
            isLibrary
              ? 'bg-white border-slate-200 dark:bg-[#0b1120] dark:border-white/[0.1] dark:text-[#93c5fd]'
              : 'bg-white border-slate-200'
          }`}
        >
          VITE_ADSENSE_CLIENT_ID
        </code>{' '}
        and{' '}
        <code
          className={`font-mono rounded px-1 border ${
            isLibrary
              ? 'bg-white border-slate-200 dark:bg-[#0b1120] dark:border-white/[0.1] dark:text-[#93c5fd]'
              : 'bg-white border-slate-200'
          }`}
        >
          {placement === 'library' ? 'VITE_ADSENSE_SLOT_LIBRARY' : 'VITE_ADSENSE_SLOT_TOOL'}
        </code>{' '}
        to activate live ads. Only visible to you as owner.
      </span>
      <button
        type="button"
        onClick={() => setDismissedNotice(true)}
        className={`text-xs font-semibold hover:underline ${
          isLibrary ? 'text-blue-700 dark:text-[#93c5fd]' : 'text-blue-700'
        }`}
      >
        Hide
      </button>
    </div>
  );
};
