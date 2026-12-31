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
  writeBatch,
  type Timestamp,
} from 'firebase/firestore/lite';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './siteTraffic';

export const RATING_FEATURES = [
  'Overall',
  'Viewer & Read Aloud',
  'Camera Scanner',
  'Organise & Compress',
  'PDF Tools',
  'OCR & Converter',
  'Offline Apps',
] as const;

export type RatingFeature = (typeof RATING_FEATURES)[number];

export interface SiteRatingRecord {
  id: string;
  stars: number;
  name: string;
  comment: string;
  featureUsed: RatingFeature;
  createdAtMs: number;
}

export interface SiteRatingSummary {
  totalRatings: number;
  totalStars: number;
  average: number;
  star1: number;
  star2: number;
  star3: number;
  star4: number;
  star5: number;
}

export interface UserLocalRating {
  stars: number;
  name: string;
  comment: string;
  featureUsed: RatingFeature;
  submittedAt: number;
}

const RATINGS_COLLECTION = 'site_ratings';
const SUMMARY_COLLECTION = 'site_rating_summary';
const SUMMARY_DOC_ID = 'global';
const USER_RATING_STORAGE_KEY = '123pdfworld_user_rating_v1';
const SUMMARY_CACHE_STORAGE_KEY = '123pdfworld_rating_summary_cache_v1';

const EMPTY_SUMMARY: SiteRatingSummary = {
  totalRatings: 0,
  totalStars: 0,
  average: 0,
  star1: 0,
  star2: 0,
  star3: 0,
  star4: 0,
  star5: 0,
};

function safeInt(val: unknown): number {
  return typeof val === 'number' && Number.isFinite(val) && val >= 0 ? Math.floor(val) : 0;
}

function normalizeSummary(raw: Record<string, unknown> | undefined): SiteRatingSummary {
  if (!raw) return { ...EMPTY_SUMMARY };
  const totalRatings = safeInt(raw.totalRatings);
  const totalStars = safeInt(raw.totalStars);
  const star1 = safeInt(raw.star1);
  const star2 = safeInt(raw.star2);
  const star3 = safeInt(raw.star3);
  const star4 = safeInt(raw.star4);
  const star5 = safeInt(raw.star5);
  const average = totalRatings > 0 ? Math.round((totalStars / totalRatings) * 10) / 10 : 0;
  return { totalRatings, totalStars, average, star1, star2, star3, star4, star5 };
}

function isOnlineBrowser(): boolean {
  if (typeof window === 'undefined') return false;
  const proto = window.location.protocol;
  if (proto !== 'https:' && proto !== 'http:') return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  return true;
}

export function getCachedRatingSummary(): SiteRatingSummary {
  try {
    const raw = window.localStorage.getItem(SUMMARY_CACHE_STORAGE_KEY);
    if (!raw) return { ...EMPTY_SUMMARY };
    return normalizeSummary(JSON.parse(raw) as Record<string, unknown>);
  } catch {
    return { ...EMPTY_SUMMARY };
  }
}

function saveCachedRatingSummary(summary: SiteRatingSummary): void {
  try {
    window.localStorage.setItem(SUMMARY_CACHE_STORAGE_KEY, JSON.stringify(summary));
  } catch {
    // Ignore storage quota errors
  }
}

export function getUserLocalRating(): UserLocalRating | null {
  try {
    const raw = window.localStorage.getItem(USER_RATING_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<UserLocalRating>;
    if (typeof parsed.stars !== 'number' || parsed.stars < 1 || parsed.stars > 5) return null;
    const featureUsed = RATING_FEATURES.includes(parsed.featureUsed as RatingFeature)
      ? (parsed.featureUsed as RatingFeature)
      : 'Overall';
    return {
      stars: Math.round(parsed.stars),
      name: typeof parsed.name === 'string' ? parsed.name.slice(0, 80) : '',
      comment: typeof parsed.comment === 'string' ? parsed.comment.slice(0, 500) : '',
      featureUsed,
      submittedAt: typeof parsed.submittedAt === 'number' ? parsed.submittedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

function saveUserLocalRating(rating: UserLocalRating): void {
  try {
    window.localStorage.setItem(USER_RATING_STORAGE_KEY, JSON.stringify(rating));
  } catch {
    // Ignore storage quota errors
  }
}

function generateRatingId(): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `rate_${Date.now()}_${rand}`;
}

const RATINGS_CACHE_TTL_MS = 60_000;
let memorySummaryCache: { data: SiteRatingSummary; fetchedAt: number } | null = null;
let inFlightSummaryPromise: Promise<SiteRatingSummary> | null = null;
let memoryRecentCache: { data: SiteRatingRecord[]; fetchedAt: number; maxCount: number } | null = null;
let inFlightRecentPromise: Promise<SiteRatingRecord[]> | null = null;

export async function fetchSiteRatingSummary(forceRefresh = false): Promise<SiteRatingSummary> {
  if (!isOnlineBrowser()) {
    return getCachedRatingSummary();
  }
  if (
    !forceRefresh &&
    memorySummaryCache &&
    Date.now() - memorySummaryCache.fetchedAt < RATINGS_CACHE_TTL_MS
  ) {
    return memorySummaryCache.data;
  }
  if (!forceRefresh && inFlightSummaryPromise) {
    return inFlightSummaryPromise;
  }

  const request = (async (): Promise<SiteRatingSummary> => {
    try {
      const snap = await getDoc(doc(db, SUMMARY_COLLECTION, SUMMARY_DOC_ID));
      const summary = snap.exists()
        ? normalizeSummary(snap.data() as Record<string, unknown>)
        : { ...EMPTY_SUMMARY };
      saveCachedRatingSummary(summary);
      memorySummaryCache = { data: summary, fetchedAt: Date.now() };
      return summary;
    } catch {
      const cached = getCachedRatingSummary();
      memorySummaryCache = { data: cached, fetchedAt: Date.now() };
      return cached;
    }
  })();

  inFlightSummaryPromise = request;
  void request.finally(() => {
    if (inFlightSummaryPromise === request) {
      inFlightSummaryPromise = null;
    }
  });
  return request;
}

export async function fetchRecentSiteRatings(maxCount = 6, forceRefresh = false): Promise<SiteRatingRecord[]> {
  if (!isOnlineBrowser()) return [];
  const bounded = Math.max(1, Math.min(12, Math.floor(maxCount)));
  if (
    !forceRefresh &&
    memoryRecentCache &&
    memoryRecentCache.maxCount >= bounded &&
    Date.now() - memoryRecentCache.fetchedAt < RATINGS_CACHE_TTL_MS
  ) {
    return memoryRecentCache.data.slice(0, bounded);
  }
  if (!forceRefresh && inFlightRecentPromise) {
    return inFlightRecentPromise.then((list) => list.slice(0, bounded));
  }

  const request = (async (): Promise<SiteRatingRecord[]> => {
    try {
      const q = query(
        collection(db, RATINGS_COLLECTION),
        orderBy('createdAt', 'desc'),
        limit(bounded),
      );
      const snap = await getDocs(q);
      const list: SiteRatingRecord[] = [];
      snap.forEach((docSnap) => {
        const data = docSnap.data() as Record<string, unknown>;
        const stars = safeInt(data.stars);
        if (stars < 1 || stars > 5) return;
        const ts = data.createdAt as Timestamp | undefined;
        const featureRaw = typeof data.featureUsed === 'string' ? data.featureUsed : 'Overall';
        const featureUsed = RATING_FEATURES.includes(featureRaw as RatingFeature)
          ? (featureRaw as RatingFeature)
          : 'Overall';
        list.push({
          id: typeof data.id === 'string' ? data.id : docSnap.id,
          stars,
          name: typeof data.name === 'string' ? data.name.slice(0, 80) : '',
          comment: typeof data.comment === 'string' ? data.comment.slice(0, 500) : '',
          featureUsed,
          createdAtMs: ts && typeof ts.toMillis === 'function' ? ts.toMillis() : Date.now(),
        });
      });
      memoryRecentCache = { data: list, fetchedAt: Date.now(), maxCount: bounded };
      return list;
    } catch {
      memoryRecentCache = { data: [], fetchedAt: Date.now(), maxCount: bounded };
      return [];
    }
  })();

  inFlightRecentPromise = request;
  void request.finally(() => {
    if (inFlightRecentPromise === request) {
      inFlightRecentPromise = null;
    }
  });
  return request;
}

export interface SubmitSiteRatingInput {
  stars: number;
  name?: string;
  comment?: string;
  featureUsed?: RatingFeature;
}

export async function submitSiteRating(
  input: SubmitSiteRatingInput,
): Promise<{ record: SiteRatingRecord; summary: SiteRatingSummary }> {
  const stars = Math.max(1, Math.min(5, Math.round(input.stars)));
  const cleanName = (input.name || '').trim().replace(/\s+/g, ' ').slice(0, 80);
  const cleanComment = (input.comment || '').trim().slice(0, 500);
  const featureUsed: RatingFeature =
    input.featureUsed && RATING_FEATURES.includes(input.featureUsed)
      ? input.featureUsed
      : 'Overall';

  const ratingId = generateRatingId();
  const ratingRef = doc(db, RATINGS_COLLECTION, ratingId);
  const summaryRef = doc(db, SUMMARY_COLLECTION, SUMMARY_DOC_ID);

  const ratingPayload = {
    id: ratingId,
    stars,
    name: cleanName,
    comment: cleanComment,
    featureUsed,
    createdAt: serverTimestamp(),
  };

  const starField = `star${stars}` as 'star1' | 'star2' | 'star3' | 'star4' | 'star5';

  if (!isOnlineBrowser()) {
    const prev = getCachedRatingSummary();
    const nextSummary: SiteRatingSummary = {
      ...prev,
      totalRatings: prev.totalRatings + 1,
      totalStars: prev.totalStars + stars,
      [starField]: prev[starField] + 1,
      average: Math.round(((prev.totalStars + stars) / (prev.totalRatings + 1)) * 10) / 10,
    };
    saveCachedRatingSummary(nextSummary);
    saveUserLocalRating({
      stars,
      name: cleanName,
      comment: cleanComment,
      featureUsed,
      submittedAt: Date.now(),
    });
    return {
      record: {
        id: ratingId,
        stars,
        name: cleanName,
        comment: cleanComment,
        featureUsed,
        createdAtMs: Date.now(),
      },
      summary: nextSummary,
    };
  }

  try {
    const existingSummarySnap = await getDoc(summaryRef);
    const batch = writeBatch(db);
    batch.set(ratingRef, ratingPayload);

    if (!existingSummarySnap.exists()) {
      batch.set(summaryRef, {
        id: SUMMARY_DOC_ID,
        totalRatings: 1,
        totalStars: stars,
        star1: stars === 1 ? 1 : 0,
        star2: stars === 2 ? 1 : 0,
        star3: stars === 3 ? 1 : 0,
        star4: stars === 4 ? 1 : 0,
        star5: stars === 5 ? 1 : 0,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(summaryRef, {
        totalRatings: increment(1),
        totalStars: increment(stars),
        [starField]: increment(1),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();

    // Notify other listeners (e.g. compact hero badge) immediately
    memoryRecentCache = null;
    const freshSummary = await fetchSiteRatingSummary(true);
    saveUserLocalRating({
      stars,
      name: cleanName,
      comment: cleanComment,
      featureUsed,
      submittedAt: Date.now(),
    });

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('123pdfworld:rating-updated', { detail: freshSummary }));
    }

    return {
      record: {
        id: ratingId,
        stars,
        name: cleanName,
        comment: cleanComment,
        featureUsed,
        createdAtMs: Date.now(),
      },
      summary: freshSummary,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${RATINGS_COLLECTION}/${ratingId}`);
  }
}
