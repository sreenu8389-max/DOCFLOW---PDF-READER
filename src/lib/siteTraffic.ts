import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  type Timestamp,
} from 'firebase/firestore/lite';
import { auth, db } from './firebase';

export const SITE_ADMIN_EMAIL = 'sreenu8389@gmail.com';
const TRAFFIC_COLLECTION = 'site_traffic_daily';
const SESSION_KEY_PREFIX = 'docflow_site_traffic_v1_';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

type TrafficRouteKey = 'home' | 'editor' | 'scanner' | 'organize' | 'convert';

export interface DailyTrafficRecord {
  date: string;
  visits: number;
  home: number;
  editor: number;
  scanner: number;
  organize: number;
  convert: number;
  updatedAtMs: number;
}

export interface AdminTrafficSummary {
  todayDate: string;
  todayVisits: number;
  last7DaysVisits: number;
  last30DaysVisits: number;
  allRecordedVisits: number;
  daysTracked: number;
  sectionTotals: Record<TrafficRouteKey, number>;
  recent14Days: Array<{ date: string; label: string; visits: number }>;
  rows: DailyTrafficRecord[];
}

function isTrackableWebRuntime(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  const proto = window.location.protocol;
  if (proto !== 'https:' && proto !== 'http:') return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  if (
    window.location.search.includes('mode=reader') ||
    window.location.pathname.endsWith('/reader.html')
  ) {
    return false;
  }
  return true;
}

let connectionTested = false;

async function testFirestoreConnectionOnce(): Promise<void> {
  if (connectionTested || !isTrackableWebRuntime()) return;
  connectionTested = true;
  try {
    // In firebase/firestore/lite, getDoc always fetches directly from the Firestore server over HTTPS REST.
    await getDoc(doc(db, 'site_rating_summary', 'global'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export function getUtcDateKey(date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function mapPathToRouteKey(pagePath: string): TrafficRouteKey {
  const clean = (pagePath || '/').replace(/\/+$/, '').toLowerCase();
  if (clean === '/editor' || clean === '/viewer') return 'editor';
  if (clean === '/scanner' || clean === '/scan') return 'scanner';
  if (clean === '/organize' || clean === '/organizer') return 'organize';
  if (clean === '/convert' || clean === '/ocr') return 'convert';
  return 'home';
}

interface SessionTrafficState {
  visitRecorded: boolean;
  routes: Partial<Record<TrafficRouteKey, boolean>>;
}

function readSessionState(dateKey: string): SessionTrafficState {
  try {
    const raw = window.sessionStorage.getItem(`${SESSION_KEY_PREFIX}${dateKey}`);
    if (!raw) return { visitRecorded: false, routes: {} };
    const parsed = JSON.parse(raw) as Partial<SessionTrafficState>;
    return {
      visitRecorded: Boolean(parsed.visitRecorded),
      routes: parsed.routes && typeof parsed.routes === 'object' ? parsed.routes : {},
    };
  } catch {
    return { visitRecorded: false, routes: {} };
  }
}

function writeSessionState(dateKey: string, state: SessionTrafficState): void {
  try {
    window.sessionStorage.setItem(`${SESSION_KEY_PREFIX}${dateKey}`, JSON.stringify(state));
  } catch {
    // Ignore storage privacy restrictions
  }
}

const inFlightHits = new Set<string>();

/**
 * Records at most one anonymous visitor count and one count per distinct tool
 * route per browser session per day in Firestore (`site_traffic_daily/{YYYY-MM-DD}`).
 * Never stores PII, document titles, or IP addresses.
 */
export function recordSiteTrafficHit(pagePath: string): void {
  if (!isTrackableWebRuntime()) return;

  // Ignore legal-only static view paths when triggered inside SPA
  const normalized = (pagePath || '/').replace(/\/+$/, '').toLowerCase();
  if (
    normalized === '/privacy' ||
    normalized === '/privacy-policy' ||
    normalized === '/terms' ||
    normalized === '/terms-and-conditions' ||
    normalized === '/support' ||
    normalized === '/help' ||
    normalized === '/about' ||
    normalized === '/developer'
  ) {
    return;
  }

  void testFirestoreConnectionOnce();

  const dateKey = getUtcDateKey();
  const routeKey = mapPathToRouteKey(normalized);
  const state = readSessionState(dateKey);

  const needsVisit = !state.visitRecorded;
  const needsRoute = !state.routes[routeKey];
  if (!needsVisit && !needsRoute) return;

  const flightKey = `${dateKey}:${routeKey}:${needsVisit ? '1' : '0'}`;
  if (inFlightHits.has(flightKey)) return;
  inFlightHits.add(flightKey);

  // Optimistically mark in sessionStorage so rapid renders never double-write
  writeSessionState(dateKey, {
    visitRecorded: true,
    routes: { ...state.routes, [routeKey]: true },
  });

  const docPath = `${TRAFFIC_COLLECTION}/${dateKey}`;
  void setDoc(
    doc(db, TRAFFIC_COLLECTION, dateKey),
    {
      date: dateKey,
      visits: increment(needsVisit ? 1 : 0),
      home: increment(needsRoute && routeKey === 'home' ? 1 : 0),
      editor: increment(needsRoute && routeKey === 'editor' ? 1 : 0),
      scanner: increment(needsRoute && routeKey === 'scanner' ? 1 : 0),
      organize: increment(needsRoute && routeKey === 'organize' ? 1 : 0),
      convert: increment(needsRoute && routeKey === 'convert' ? 1 : 0),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  )
    .catch((err) => {
      // Restore session flag on transient failure so next navigation retries cleanly
      writeSessionState(dateKey, state);
      console.warn(`Traffic hit skipped for ${docPath}:`, err instanceof Error ? err.message : err);
    })
    .finally(() => {
      inFlightHits.delete(flightKey);
    });
}

export function isVerifiedFirebaseAdmin(): boolean {
  const current = auth.currentUser;
  return Boolean(
    current &&
      current.emailVerified &&
      current.email &&
      current.email.toLowerCase() === SITE_ADMIN_EMAIL,
  );
}

function safeInt(val: unknown): number {
  return typeof val === 'number' && Number.isFinite(val) && val >= 0 ? Math.floor(val) : 0;
}

function formatShortDay(dateKey: string): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  const dt = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

/**
 * Fetches private daily visitor traffic from Firestore.
 * Strictly guarded by Firestore security rules to verified admin `sreenu8389@gmail.com`.
 */
export async function fetchAdminSiteTraffic(maxDays = 90): Promise<AdminTrafficSummary> {
  if (!isVerifiedFirebaseAdmin()) {
    throw new Error('ADMIN_FIREBASE_AUTH_REQUIRED');
  }

  const boundedLimit = Math.max(1, Math.min(90, Math.floor(maxDays)));
  try {
    const q = query(
      collection(db, TRAFFIC_COLLECTION),
      orderBy('date', 'desc'),
      limit(boundedLimit),
    );
    const snap = await getDocs(q);
    const rows: DailyTrafficRecord[] = [];
    const byDate = new Map<string, DailyTrafficRecord>();

    snap.forEach((d) => {
      const data = d.data() as Record<string, unknown>;
      const dateStr = typeof data.date === 'string' ? data.date : d.id;
      const ts = data.updatedAt as Timestamp | undefined;
      const record: DailyTrafficRecord = {
        date: dateStr,
        visits: safeInt(data.visits),
        home: safeInt(data.home),
        editor: safeInt(data.editor),
        scanner: safeInt(data.scanner),
        organize: safeInt(data.organize),
        convert: safeInt(data.convert),
        updatedAtMs: ts && typeof ts.toMillis === 'function' ? ts.toMillis() : 0,
      };
      rows.push(record);
      byDate.set(dateStr, record);
    });

    const today = new Date();
    const todayDate = getUtcDateKey(today);
    const todayVisits = byDate.get(todayDate)?.visits || 0;

    const sumWindow = (days: number): number => {
      let total = 0;
      for (let i = 0; i < days; i++) {
        const dt = new Date(today.getTime() - i * 86_400_000);
        const key = getUtcDateKey(dt);
        total += byDate.get(key)?.visits || 0;
      }
      return total;
    };

    const recent14Days: Array<{ date: string; label: string; visits: number }> = [];
    for (let i = 13; i >= 0; i--) {
      const dt = new Date(today.getTime() - i * 86_400_000);
      const key = getUtcDateKey(dt);
      recent14Days.push({
        date: key,
        label: formatShortDay(key),
        visits: byDate.get(key)?.visits || 0,
      });
    }

    const sectionTotals: Record<TrafficRouteKey, number> = {
      home: 0,
      editor: 0,
      scanner: 0,
      organize: 0,
      convert: 0,
    };
    let allRecordedVisits = 0;
    for (const r of rows) {
      allRecordedVisits += r.visits;
      sectionTotals.home += r.home;
      sectionTotals.editor += r.editor;
      sectionTotals.scanner += r.scanner;
      sectionTotals.organize += r.organize;
      sectionTotals.convert += r.convert;
    }

    return {
      todayDate,
      todayVisits,
      last7DaysVisits: sumWindow(7),
      last30DaysVisits: sumWindow(30),
      allRecordedVisits,
      daysTracked: rows.length,
      sectionTotals,
      recent14Days,
      rows,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, TRAFFIC_COLLECTION);
  }
}
