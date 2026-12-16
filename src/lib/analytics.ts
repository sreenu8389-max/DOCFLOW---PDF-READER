import firebaseConfig from '../../firebase-applet-config.json';

interface GtagWindow extends Window {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
}

const VALID_MEASUREMENT_ID_RE = /^(G|GT|AW)-[A-Z0-9]+$/i;
const DEFAULT_GA_MEASUREMENT_ID = 'G-B6WMGVC09N';

let initializedId: string | null = null;
let lastTrackedPath: string | null = null;
let usingStaticGoogleTag = false;

/**
 * Resolves the configured Google Analytics 4 Measurement ID (G-XXXXXXXXXX)
 * from Vite env vars, Firebase config, or the site's default GA4 property.
 */
export function getGaMeasurementId(): string | null {
  const fromEnv =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_GA_MEASUREMENT_ID
      ? String(import.meta.env.VITE_GA_MEASUREMENT_ID).trim()
      : '';
  const fromFirebase =
    typeof firebaseConfig?.measurementId === 'string'
      ? firebaseConfig.measurementId.trim()
      : '';
  const candidate = fromEnv || fromFirebase || DEFAULT_GA_MEASUREMENT_ID;
  return VALID_MEASUREMENT_ID_RE.test(candidate) ? candidate : null;
}

function isTrackableWebRuntime(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  const proto = window.location.protocol;
  if (proto !== 'https:' && proto !== 'http:') return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  return true;
}

function hasStaticGoogleTag(): boolean {
  if (typeof document === 'undefined') return false;
  return Boolean(
    document.querySelector(
      'script[src*="googletagmanager.com/gtag/js"], script[src*="googletagmanager.com/gtm.js"]',
    ),
  );
}

/**
 * Uses the static Google tag (G-B6WMGVC09N) installed in <head>,
 * ensuring we never inject more than one Google tag per page.
 * Strictly invisible in the UI; never tracks inside offline/extension/file runtimes.
 */
export function initGoogleAnalytics(): boolean {
  if (!isTrackableWebRuntime()) return false;

  const win = window as GtagWindow;
  if (hasStaticGoogleTag()) {
    win.dataLayer = win.dataLayer || [];
    if (typeof win.gtag !== 'function') {
      win.gtag = function gtag(...args: unknown[]) {
        win.dataLayer?.push(args);
      };
    }
    usingStaticGoogleTag = true;
    initializedId = getGaMeasurementId();
    return true;
  }

  const measurementId = getGaMeasurementId();
  if (!measurementId) return false;
  if (initializedId === measurementId) return true;

  win.dataLayer = win.dataLayer || [];
  if (typeof win.gtag !== 'function') {
    win.gtag = function gtag(...args: unknown[]) {
      win.dataLayer?.push(args);
    };
  }

  const scriptSrc = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
  if (!document.querySelector(`script[src="${scriptSrc}"]`)) {
    const script = document.createElement('script');
    script.async = true;
    script.src = scriptSrc;
    document.head.appendChild(script);
  }

  win.gtag('js', new Date());
  win.gtag('config', measurementId, {
    send_page_view: false,
    anonymize_ip: true,
  });

  initializedId = measurementId;
  return true;
}

/**
 * Records a privacy-safe SPA page view (path + title only; no document names or PII).
 * When the static Google tag is loaded in <head>, skips the initial page load
 * (already sent by gtag('config', 'G-B6WMGVC09N')) and emits virtual page views on SPA switches.
 */
export function trackAnalyticsPageView(pagePath: string, pageTitle: string): void {
  if (!initGoogleAnalytics()) return;
  const cleanPath = pagePath || '/';
  if (lastTrackedPath === cleanPath) return;

  const isInitialLoad = lastTrackedPath === null;
  lastTrackedPath = cleanPath;

  if (isInitialLoad && usingStaticGoogleTag) {
    return;
  }

  const win = window as GtagWindow;
  win.gtag?.('event', 'page_view', {
    page_path: cleanPath,
    page_title: pageTitle,
    page_location: `${window.location.origin}${cleanPath}`,
  });
}

/**
 * Records a high-level anonymous feature event (never pass filenames, PDF text, or PII).
 */
export function trackAnalyticsEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>,
): void {
  if (!initGoogleAnalytics()) return;
  const win = window as GtagWindow;
  win.gtag?.('event', eventName, params);
}
