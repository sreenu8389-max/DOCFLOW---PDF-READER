// Google AdSense client loader & configuration helper

const DEFAULT_ADSENSE_CLIENT_ID = 'ca-pub-6659345935296959';
const RAW_CLIENT_ID = (import.meta.env.VITE_ADSENSE_CLIENT_ID || DEFAULT_ADSENSE_CLIENT_ID).trim();
const RAW_SLOT_LIBRARY = (import.meta.env.VITE_ADSENSE_SLOT_LIBRARY || '').trim();
const RAW_SLOT_TOOL = (import.meta.env.VITE_ADSENSE_SLOT_TOOL || '').trim();

const VALID_CLIENT_RE = /^ca-pub-\d{10,20}$/;

export const ADSENSE_CONFIG = {
  clientId: VALID_CLIENT_RE.test(RAW_CLIENT_ID) ? RAW_CLIENT_ID : '',
  slots: {
    library: /^\d{6,20}$/.test(RAW_SLOT_LIBRARY) ? RAW_SLOT_LIBRARY : '',
    tool: /^\d{6,20}$/.test(RAW_SLOT_TOOL) ? RAW_SLOT_TOOL : '',
  },
} as const;

export function isAdSenseConfigured(): boolean {
  return Boolean(ADSENSE_CONFIG.clientId);
}

let scriptPromise: Promise<boolean> | null = null;

/**
 * Ensures Google AdSense (adsbygoogle.js) is loaded once when online and configured.
 */
export function ensureAdSenseScriptLoaded(): Promise<boolean> {
  if (typeof window === 'undefined' || !navigator.onLine || !ADSENSE_CONFIG.clientId) {
    return Promise.resolve(false);
  }

  if (scriptPromise) {
    return scriptPromise;
  }

  const existing = document.querySelector<HTMLScriptElement>(
    'script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]',
  );
  if (existing) {
    scriptPromise = Promise.resolve(true);
    return scriptPromise;
  }

  scriptPromise = new Promise<boolean>((resolve) => {
    if (!document.querySelector('meta[name="google-adsense-account"]')) {
      const meta = document.createElement('meta');
      meta.name = 'google-adsense-account';
      meta.content = ADSENSE_CONFIG.clientId;
      document.head.appendChild(meta);
    }

    const script = document.createElement('script');
    script.async = true;
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
      ADSENSE_CONFIG.clientId,
    )}`;
    script.crossOrigin = 'anonymous';
    script.setAttribute('data-docflow-adsense', 'true');
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });

  return scriptPromise;
}
