import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  setPersistence,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const DRIVE_SCOPES = ['https://www.googleapis.com/auth/drive.file'] as const;
export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
export const GOOGLE_OAUTH_CLIENT_ID = firebaseConfig.oAuthClientId;

const KEEP_LOGIN_STORAGE_KEY = 'docflow_drive_keep_login_v1';
const DEFAULT_TOKEN_LIFETIME_SEC = 3500;
const RENEW_BUFFER_MS = 5 * 60 * 1000; // Renew silently 5 minutes before expiry

interface PersistedDriveSessionPref {
  keepLoggedIn: boolean;
  loginHint?: string;
  displayName?: string;
  photoURL?: string;
  uid?: string;
  authMode?: 'firebase' | 'gis';
}

const resolvedAuthDomain =
  typeof window !== 'undefined' &&
  (window.location.hostname === '123pdfworld.com' ||
    window.location.hostname === 'www.123pdfworld.com')
    ? window.location.hostname
    : firebaseConfig.authDomain;

const app = initializeApp({
  ...firebaseConfig,
  authDomain: resolvedAuthDomain,
});
export const auth = getAuth(app);

// Strictly in-memory OAuth access token & session timers
// (NEVER stored in localStorage or sessionStorage)
let cachedAccessToken: string | null = null;
let cachedTokenExpiresAtMs = 0;
let cachedDirectUser: User | null = null;
let isSigningIn = false;
let silentRenewTimer: ReturnType<typeof setTimeout> | null = null;
let silentRestoreInFlight: Promise<{ user: User; accessToken: string } | null> | null = null;
let activeListeners: DriveAuthListener | null = null;

function readPersistedSessionPref(): PersistedDriveSessionPref {
  if (typeof window === 'undefined') {
    return { keepLoggedIn: true };
  }
  try {
    const raw = window.localStorage.getItem(KEEP_LOGIN_STORAGE_KEY);
    if (!raw) return { keepLoggedIn: true };
    const parsed = JSON.parse(raw) as Partial<PersistedDriveSessionPref>;
    return {
      keepLoggedIn: parsed.keepLoggedIn !== false,
      loginHint: typeof parsed.loginHint === 'string' ? parsed.loginHint : undefined,
      displayName: typeof parsed.displayName === 'string' ? parsed.displayName : undefined,
      photoURL: typeof parsed.photoURL === 'string' ? parsed.photoURL : undefined,
      uid: typeof parsed.uid === 'string' ? parsed.uid : undefined,
      authMode: parsed.authMode === 'gis' ? 'gis' : parsed.authMode === 'firebase' ? 'firebase' : undefined,
    };
  } catch {
    return { keepLoggedIn: true };
  }
}

function writePersistedSessionPref(pref: PersistedDriveSessionPref): void {
  if (typeof window === 'undefined') return;
  try {
    if (!pref.keepLoggedIn) {
      // Only retain the boolean preference; strip user metadata when keep-logged-in is disabled
      window.localStorage.setItem(
        KEEP_LOGIN_STORAGE_KEY,
        JSON.stringify({ keepLoggedIn: false }),
      );
      return;
    }
    window.localStorage.setItem(KEEP_LOGIN_STORAGE_KEY, JSON.stringify(pref));
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

function clearPersistedUserHint(): void {
  if (typeof window === 'undefined') return;
  try {
    const current = readPersistedSessionPref();
    window.localStorage.setItem(
      KEEP_LOGIN_STORAGE_KEY,
      JSON.stringify({ keepLoggedIn: current.keepLoggedIn }),
    );
  } catch {
    // Ignore storage errors
  }
}

export function getKeepLoggedInPreference(): boolean {
  return readPersistedSessionPref().keepLoggedIn;
}

export function getSavedLoginHint(): string | null {
  const pref = readPersistedSessionPref();
  return pref.keepLoggedIn && pref.loginHint ? pref.loginHint : null;
}

export async function setKeepLoggedInPreference(keepLoggedIn: boolean): Promise<void> {
  const current = readPersistedSessionPref();
  const activeUser = auth.currentUser || cachedDirectUser;

  if (keepLoggedIn) {
    writePersistedSessionPref({
      keepLoggedIn: true,
      loginHint: activeUser?.email || current.loginHint,
      displayName: activeUser?.displayName || current.displayName,
      photoURL: activeUser?.photoURL || current.photoURL,
      uid: activeUser?.uid || current.uid,
      authMode: current.authMode || (cachedDirectUser ? 'gis' : 'firebase'),
    });
  } else {
    writePersistedSessionPref({ keepLoggedIn: false });
    clearSilentRenewalTimer();
  }

  try {
    await setPersistence(
      auth,
      keepLoggedIn ? browserLocalPersistence : browserSessionPersistence,
    );
  } catch {
    // Persistence update is best-effort if auth is already initialized in an iframe/private tab
  }

  if (keepLoggedIn && cachedAccessToken && activeUser) {
    scheduleSilentTokenRenewal(activeUser, Math.max(60, Math.round((cachedTokenExpiresAtMs - Date.now()) / 1000)));
  }
}

function clearSilentRenewalTimer(): void {
  if (silentRenewTimer !== null) {
    clearTimeout(silentRenewTimer);
    silentRenewTimer = null;
  }
}

function buildGoogleProvider(options: {
  loginHint?: string | null;
  forceAccountChooser?: boolean;
}): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  for (const scope of DRIVE_SCOPES) {
    provider.addScope(scope);
  }
  const params: Record<string, string> = {};
  if (options.loginHint && !options.forceAccountChooser) {
    params.login_hint = options.loginHint;
  } else {
    params.prompt = 'select_account';
  }
  provider.setCustomParameters(params);
  return provider;
}

export class UnauthorizedDomainError extends Error {
  readonly hostname: string;
  readonly origin: string;
  readonly projectId: string;
  readonly oAuthClientId: string;

  constructor(hostname: string) {
    const cleanHost = hostname || 'this domain';
    super(`Google Drive sign-in is not enabled on "${cleanHost}" yet.`);
    this.name = 'UnauthorizedDomainError';
    this.hostname = cleanHost;
    this.origin = typeof window !== 'undefined' ? window.location.origin : `https://${cleanHost}`;
    this.projectId = FIREBASE_PROJECT_ID;
    this.oAuthClientId = GOOGLE_OAUTH_CLIENT_ID;
  }
}

export type DriveAuthListener = {
  onAuthSuccess?: (user: User, accessToken: string) => void;
  onNeedsDriveAuth?: (user: User) => void;
  onRestoringDrive?: (user: User) => void;
  onSignedOut?: () => void;
};

interface GisTokenResponse {
  access_token?: string;
  expires_in?: number | string;
  error?: string;
  error_description?: string;
}

interface GisTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string; hint?: string }) => void;
}

interface GoogleIdentityWindow extends Window {
  google?: {
    accounts?: {
      oauth2?: {
        initTokenClient: (config: {
          client_id: string;
          scope: string;
          hint?: string;
          callback: (response: GisTokenResponse) => void;
          error_callback?: (error: { type?: string; message?: string }) => void;
        }) => GisTokenClient;
        revoke?: (token: string, done?: () => void) => void;
      };
    };
  };
}

let gisLoadPromise: Promise<void> | null = null;

export function preloadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  const win = window as GoogleIdentityWindow;
  if (win.google?.accounts?.oauth2?.initTokenClient) {
    return Promise.resolve();
  }
  if (gisLoadPromise) return gisLoadPromise;

  gisLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]',
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => reject(new Error('Failed to load Google Identity Services.')),
        { once: true },
      );
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gisLoadPromise = null;
      reject(new Error('Failed to load Google Identity Services script.'));
    };
    document.head.appendChild(script);
  });
  return gisLoadPromise;
}

function recordActiveSession(
  user: User,
  accessToken: string,
  expiresInSec: number,
  keepLoggedIn: boolean,
  authMode: 'firebase' | 'gis',
): void {
  const safeLifetimeSec = Math.max(300, Math.min(3600, expiresInSec || DEFAULT_TOKEN_LIFETIME_SEC));
  cachedAccessToken = accessToken;
  cachedTokenExpiresAtMs = Date.now() + safeLifetimeSec * 1000;

  if (authMode === 'gis') {
    cachedDirectUser = user;
  } else {
    cachedDirectUser = null;
  }

  writePersistedSessionPref({
    keepLoggedIn,
    loginHint: user.email || undefined,
    displayName: user.displayName || undefined,
    photoURL: user.photoURL || undefined,
    uid: user.uid,
    authMode,
  });

  if (keepLoggedIn) {
    scheduleSilentTokenRenewal(user, safeLifetimeSec);
  } else {
    clearSilentRenewalTimer();
  }
}

function scheduleSilentTokenRenewal(user: User, expiresInSec: number): void {
  clearSilentRenewalTimer();
  if (!getKeepLoggedInPreference()) return;
  const email = user.email || getSavedLoginHint();
  if (!email) return;

  const delayMs = Math.max(60_000, expiresInSec * 1000 - RENEW_BUFFER_MS);
  silentRenewTimer = setTimeout(() => {
    silentRenewTimer = null;
    if (!getKeepLoggedInPreference()) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    void trySilentDriveTokenRestore(user, email).then((restored) => {
      if (restored) {
        activeListeners?.onAuthSuccess?.(restored.user, restored.accessToken);
      }
    });
  }, delayMs);
}

/**
 * Attempts a zero-prompt silent OAuth2 token refresh using Google Identity Services
 * (prompt: '', hint: user's email). Keeps the token strictly in memory.
 * Returns null cleanly if browser popup rules or revoked consent require a manual click.
 */
export async function trySilentDriveTokenRestore(
  knownUser?: User | null,
  explicitHint?: string | null,
): Promise<{ user: User; accessToken: string } | null> {
  if (typeof window === 'undefined' || !GOOGLE_OAUTH_CLIENT_ID) return null;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return null;
  if (!getKeepLoggedInPreference()) return null;

  const pref = readPersistedSessionPref();
  const hint = explicitHint || knownUser?.email || auth.currentUser?.email || pref.loginHint;
  if (!hint) return null;

  if (silentRestoreInFlight) {
    return silentRestoreInFlight;
  }

  silentRestoreInFlight = (async () => {
    try {
      await preloadGoogleIdentityScript();
      const win = window as GoogleIdentityWindow;
      const oauth2 = win.google?.accounts?.oauth2;
      if (!oauth2?.initTokenClient) return null;

      const tokenResult = await new Promise<{ token: string; expiresInSec: number } | null>(
        (resolve) => {
          let settled = false;
          const finish = (val: { token: string; expiresInSec: number } | null) => {
            if (settled) return;
            settled = true;
            clearTimeout(timeoutId);
            resolve(val);
          };
          const timeoutId = setTimeout(() => finish(null), 6500);

          try {
            const client = oauth2.initTokenClient({
              client_id: GOOGLE_OAUTH_CLIENT_ID,
              scope: `${DRIVE_SCOPES.join(' ')} openid email profile`,
              hint,
              callback: (response) => {
                if (response.error || !response.access_token) {
                  finish(null);
                  return;
                }
                const parsedExp = Number(response.expires_in) || DEFAULT_TOKEN_LIFETIME_SEC;
                finish({ token: response.access_token, expiresInSec: parsedExp });
              },
              error_callback: () => {
                finish(null);
              },
            });
            client.requestAccessToken({ prompt: '', hint });
          } catch {
            finish(null);
          }
        },
      );

      if (!tokenResult) return null;

      const resolvedUser: User =
        knownUser ||
        auth.currentUser ||
        cachedDirectUser ||
        ({
          uid: pref.uid || `gis_${hint}`,
          email: hint,
          displayName: pref.displayName || hint.split('@')[0],
          photoURL: pref.photoURL || null,
        } as User);

      const mode: 'firebase' | 'gis' = auth.currentUser ? 'firebase' : 'gis';
      recordActiveSession(resolvedUser, tokenResult.token, tokenResult.expiresInSec, true, mode);
      return { user: resolvedUser, accessToken: tokenResult.token };
    } catch {
      return null;
    } finally {
      silentRestoreInFlight = null;
    }
  })();

  return silentRestoreInFlight;
}

/**
 * Checks whether the in-memory Drive token is missing or near expiry and silently
 * renews it if "Keep me logged in" is enabled. Safe to call on tab focus / online events.
 */
export async function ensureFreshDriveTokenIfKeptLoggedIn(): Promise<{
  user: User;
  accessToken: string;
} | null> {
  if (!getKeepLoggedInPreference()) return null;
  const activeUser = auth.currentUser || cachedDirectUser;
  const hasValidToken =
    Boolean(cachedAccessToken) && Date.now() < cachedTokenExpiresAtMs - RENEW_BUFFER_MS;
  if (activeUser && hasValidToken && cachedAccessToken) {
    return { user: activeUser, accessToken: cachedAccessToken };
  }
  const restored = await trySilentDriveTokenRestore(activeUser);
  if (restored) {
    activeListeners?.onAuthSuccess?.(restored.user, restored.accessToken);
  }
  return restored;
}

export function initAuth(listeners: DriveAuthListener): () => void {
  activeListeners = listeners;
  const pref = readPersistedSessionPref();

  // Eagerly preload Google Identity Services whenever online so clicking
  // "Continue with Google Drive" opens accounts.google.com synchronously without popup blocking
  if (typeof navigator === 'undefined' || navigator.onLine) {
    void preloadGoogleIdentityScript().catch(() => {});
  }

  // Ensure Firebase persistence matches user preference
  void setPersistence(
    auth,
    pref.keepLoggedIn ? browserLocalPersistence : browserSessionPersistence,
  ).catch(() => {});

  const handleSessionWithoutToken = (restoredUser: User) => {
    const latestPref = readPersistedSessionPref();
    if (latestPref.keepLoggedIn && (restoredUser.email || latestPref.loginHint)) {
      listeners.onRestoringDrive?.(restoredUser);
      void trySilentDriveTokenRestore(restoredUser, restoredUser.email || latestPref.loginHint).then(
        (restored) => {
          if (restored) {
            listeners.onAuthSuccess?.(restored.user, restored.accessToken);
          } else {
            listeners.onNeedsDriveAuth?.(restoredUser);
          }
        },
      );
    } else {
      listeners.onNeedsDriveAuth?.(restoredUser);
    }
  };

  const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
    if (firebaseUser) {
      if (cachedAccessToken) {
        listeners.onAuthSuccess?.(firebaseUser, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        handleSessionWithoutToken(firebaseUser);
      }
      return;
    }

    // No Firebase Auth user — check if we have a direct GIS kept-logged-in session
    if (cachedDirectUser && cachedAccessToken) {
      listeners.onAuthSuccess?.(cachedDirectUser, cachedAccessToken);
      return;
    }

    const latestPref = readPersistedSessionPref();
    if (!isSigningIn && latestPref.keepLoggedIn && latestPref.authMode === 'gis' && latestPref.loginHint) {
      const syntheticUser = {
        uid: latestPref.uid || `gis_${latestPref.loginHint}`,
        email: latestPref.loginHint,
        displayName: latestPref.displayName || latestPref.loginHint.split('@')[0],
        photoURL: latestPref.photoURL || null,
      } as User;
      cachedDirectUser = syntheticUser;
      handleSessionWithoutToken(syntheticUser);
      return;
    }

    cachedAccessToken = null;
    cachedTokenExpiresAtMs = 0;
    cachedDirectUser = null;
    clearSilentRenewalTimer();
    listeners.onSignedOut?.();
  });

  // Automatically keep token fresh when returning to the tab or regaining internet
  const onResumeCheck = () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    if (!getKeepLoggedInPreference() || isSigningIn) return;
    const activeUser = auth.currentUser || cachedDirectUser;
    if (!activeUser) return;
    const needsRefresh =
      !cachedAccessToken || Date.now() >= cachedTokenExpiresAtMs - RENEW_BUFFER_MS;
    if (needsRefresh) {
      void trySilentDriveTokenRestore(activeUser).then((restored) => {
        if (restored) {
          listeners.onAuthSuccess?.(restored.user, restored.accessToken);
        }
      });
    }
  };

  if (typeof window !== 'undefined') {
    document.addEventListener('visibilitychange', onResumeCheck);
    window.addEventListener('online', onResumeCheck);
  }

  return () => {
    unsubscribe();
    clearSilentRenewalTimer();
    if (typeof window !== 'undefined') {
      document.removeEventListener('visibilitychange', onResumeCheck);
      window.removeEventListener('online', onResumeCheck);
    }
    if (activeListeners === listeners) {
      activeListeners = null;
    }
  };
}

export interface GoogleDriveSignInOptions {
  keepLoggedIn?: boolean;
  forceAccountChooser?: boolean;
}

/**
 * Direct Google Identity Services (GIS) OAuth2 token sign-in.
 * Used both as a fallback when Firebase Auth blocks an unauthorized custom domain
 * AND for fast 1-click silent/hinted reconnect when keep-logged-in is enabled.
 * Must be triggered from a user click to prevent browser popup blocking.
 */
export async function signInWithGoogleDriveDirect(
  options: GoogleDriveSignInOptions & { silentPrompt?: boolean } = {},
): Promise<{ user: User; accessToken: string }> {
  if (!GOOGLE_OAUTH_CLIENT_ID) {
    throw new Error('Google OAuth Client ID is not configured.');
  }

  const keepLoggedIn =
    options.keepLoggedIn !== undefined ? options.keepLoggedIn : getKeepLoggedInPreference();
  const hint = !options.forceAccountChooser
    ? auth.currentUser?.email || cachedDirectUser?.email || getSavedLoginHint()
    : null;

  const win = window as GoogleIdentityWindow;
  if (!win.google?.accounts?.oauth2?.initTokenClient) {
    await preloadGoogleIdentityScript();
  }
  const oauth2 = win.google?.accounts?.oauth2;
  if (!oauth2?.initTokenClient) {
    throw new Error('Google Identity Services failed to initialize. Check your internet connection.');
  }

  isSigningIn = true;
  try {
    const { token, expiresInSec } = await new Promise<{ token: string; expiresInSec: number }>(
      (resolve, reject) => {
        const client = oauth2.initTokenClient({
          client_id: GOOGLE_OAUTH_CLIENT_ID,
          scope: `${DRIVE_SCOPES.join(' ')} openid email profile`,
          ...(hint ? { hint } : {}),
          callback: (response) => {
            if (response.error) {
              reject(
                new Error(
                  response.error_description ||
                    `Google Sign-In failed (${response.error}). Ensure "${window.location.origin}" is added to Authorized JavaScript origins in Google Cloud Console.`,
                ),
              );
              return;
            }
            if (!response.access_token) {
              reject(new Error('Google Drive access permission was not granted.'));
              return;
            }
            resolve({
              token: response.access_token,
              expiresInSec: Number(response.expires_in) || DEFAULT_TOKEN_LIFETIME_SEC,
            });
          },
          error_callback: (err) => {
            reject(
              new Error(
                err?.type === 'popup_closed'
                  ? 'Sign-in popup was closed before completing.'
                  : err?.message || 'Google Sign-In popup could not be opened.',
              ),
            );
          },
        });

        const promptMode = options.silentPrompt
          ? ''
          : options.forceAccountChooser || !hint
            ? 'select_account'
            : '';
        client.requestAccessToken({
          prompt: promptMode,
          ...(hint ? { hint } : {}),
        });
      },
    );

    // Fetch Google user profile using the newly granted OAuth access token
    let uid = (!options.forceAccountChooser ? auth.currentUser?.uid || cachedDirectUser?.uid : null) || `gis_${Date.now()}`;
    let email: string | null = hint || (!options.forceAccountChooser ? auth.currentUser?.email || null : null);
    let displayName: string | null =
      (!options.forceAccountChooser ? auth.currentUser?.displayName || cachedDirectUser?.displayName : null) ||
      'Google Drive User';
    let photoURL: string | null =
      !options.forceAccountChooser ? auth.currentUser?.photoURL || cachedDirectUser?.photoURL || null : null;

    try {
      const profileResp = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (profileResp.ok) {
        const info = (await profileResp.json()) as {
          sub?: string;
          email?: string;
          name?: string;
          picture?: string;
        };
        if (info.sub) uid = info.sub;
        if (info.email) email = info.email;
        if (info.name) displayName = info.name;
        if (info.picture) photoURL = info.picture;
      }
    } catch {
      // Profile enrichment is optional; Drive token is already valid
    }

    // If a stale Firebase Auth user exists for a different email, clear it so the new GIS user takes precedence
    if (auth.currentUser && email && auth.currentUser.email && auth.currentUser.email !== email) {
      await signOut(auth).catch(() => {});
    }

    const matchesFirebaseUser =
      Boolean(auth.currentUser) &&
      (!email || !auth.currentUser?.email || auth.currentUser.email === email);

    const directUser = (
      matchesFirebaseUser && auth.currentUser
        ? auth.currentUser
        : {
            uid,
            email,
            displayName,
            photoURL,
          }
    ) as User;

    recordActiveSession(
      directUser,
      token,
      expiresInSec,
      keepLoggedIn,
      matchesFirebaseUser ? 'firebase' : 'gis',
    );
    return { user: directUser, accessToken: token };
  } finally {
    isSigningIn = false;
  }
}

export async function signInWithGoogleDrive(
  options: GoogleDriveSignInOptions = {},
): Promise<{ user: User; accessToken: string }> {
  const keepLoggedIn =
    options.keepLoggedIn !== undefined ? options.keepLoggedIn : getKeepLoggedInPreference();
  const existingHint = !options.forceAccountChooser
    ? auth.currentUser?.email || cachedDirectUser?.email || getSavedLoginHint()
    : null;

  // Primary path: Direct Google Identity Services (GIS) OAuth2 popup.
  // Opens https://accounts.google.com directly ("Continue to 123PDFWORLD") without
  // routing through a Firebase *.firebaseapp.com/__/auth/handler popup window.
  if (GOOGLE_OAUTH_CLIENT_ID) {
    try {
      return await signInWithGoogleDriveDirect({
        keepLoggedIn,
        forceAccountChooser: options.forceAccountChooser,
      });
    } catch (gisErr) {
      const msg = gisErr instanceof Error ? gisErr.message.toLowerCase() : '';
      const isScriptUnavailable =
        msg.includes('failed to load google identity services') ||
        msg.includes('google identity services failed to initialize');
      // Only fall back to Firebase popup if the GIS script itself could not load (e.g. blocked);
      // do not reopen a second popup if the user closed or cancelled Google Sign-In.
      if (!isScriptUnavailable) {
        throw gisErr;
      }
    }
  }

  try {
    isSigningIn = true;
    await setPersistence(
      auth,
      keepLoggedIn ? browserLocalPersistence : browserSessionPersistence,
    ).catch(() => {});

    const provider = buildGoogleProvider({
      loginHint: existingHint,
      forceAccountChooser: options.forceAccountChooser,
    });

    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const token = credential?.accessToken;
    if (!token) {
      throw new Error('Google Drive access permission was not granted. Please try signing in again.');
    }

    recordActiveSession(
      result.user,
      token,
      DEFAULT_TOKEN_LIFETIME_SEC,
      keepLoggedIn,
      'firebase',
    );

    if (keepLoggedIn) {
      void preloadGoogleIdentityScript().catch(() => {});
    }

    return { user: result.user, accessToken: token };
  } catch (err) {
    const code = (err as { code?: string })?.code;
    if (code === 'auth/unauthorized-domain') {
      const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
      void preloadGoogleIdentityScript().catch(() => {});
      throw new UnauthorizedDomainError(host);
    }
    throw err;
  } finally {
    isSigningIn = false;
  }
}

export function getDriveAccessToken(): string | null {
  return cachedAccessToken;
}

export function clearDriveAccessToken(): void {
  cachedAccessToken = null;
  cachedTokenExpiresAtMs = 0;
}

export async function signOutGoogle(): Promise<void> {
  const prevToken = cachedAccessToken;
  cachedAccessToken = null;
  cachedTokenExpiresAtMs = 0;
  cachedDirectUser = null;
  clearSilentRenewalTimer();
  clearPersistedUserHint();
  try {
    if (prevToken && typeof window !== 'undefined') {
      const win = window as GoogleIdentityWindow;
      win.google?.accounts?.oauth2?.revoke?.(prevToken);
    }
  } catch {
    // ignore revoke errors
  }
  try {
    await signOut(auth);
  } catch {
    // ignore if session was direct GIS-only
  }
  activeListeners?.onSignedOut?.();
}
