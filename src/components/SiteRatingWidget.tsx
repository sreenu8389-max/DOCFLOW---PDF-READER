import React, { useEffect, useState } from 'react';
import { CheckCircle2, MessageSquareHeart, Send, Sparkles, Star } from 'lucide-react';
import {
  RATING_FEATURES,
  fetchRecentSiteRatings,
  fetchSiteRatingSummary,
  getCachedRatingSummary,
  getUserLocalRating,
  submitSiteRating,
  type RatingFeature,
  type SiteRatingRecord,
  type SiteRatingSummary,
  type UserLocalRating,
} from '../lib/ratings';

const STAR_LABELS: Record<number, string> = {
  1: 'Needs improvement',
  2: 'Fair',
  3: 'Good',
  4: 'Great!',
  5: 'Awesome! Love it',
};

function formatRelativeDate(ms: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

interface SiteRatingCompactBadgeProps {
  onClick?: () => void;
}

export const SiteRatingCompactBadge: React.FC<SiteRatingCompactBadgeProps> = ({ onClick }) => {
  const [summary, setSummary] = useState<SiteRatingSummary>(() => getCachedRatingSummary());

  useEffect(() => {
    let active = true;
    void fetchSiteRatingSummary().then((data) => {
      if (active) setSummary(data);
    });
    const onUpdated = (e: Event) => {
      const detail = (e as CustomEvent<SiteRatingSummary>).detail;
      if (detail && active) setSummary(detail);
    };
    window.addEventListener('123pdfworld:rating-updated', onUpdated);
    return () => {
      active = false;
      window.removeEventListener('123pdfworld:rating-updated', onUpdated);
    };
  }, []);

  const filledCount = summary.totalRatings > 0 ? Math.round(summary.average) : 5;

  return (
    <button
      type="button"
      onClick={() => {
        if (onClick) {
          onClick();
        } else {
          document.getElementById('rate-123pdfworld')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }}
      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 hover:bg-amber-100/90 dark:bg-amber-500/12 dark:hover:bg-amber-500/20 border border-amber-200/90 dark:border-amber-400/25 text-[11px] font-bold text-amber-800 dark:text-amber-300 transition-all shadow-2xs"
      title="Rate 123PDFWORLD with 5 Stars"
    >
      <span className="inline-flex items-center gap-0.5" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => (
          <Star
            key={n}
            className={`w-3 h-3 ${
              n <= filledCount
                ? 'fill-amber-400 text-amber-500'
                : 'fill-transparent text-amber-300 dark:text-amber-500/40'
            }`}
          />
        ))}
      </span>
      {summary.totalRatings > 0 ? (
        <span className="tabular-nums">
          {summary.average.toFixed(1)}/5 &middot; {summary.totalRatings}{' '}
          {summary.totalRatings === 1 ? 'rating' : 'ratings'}
        </span>
      ) : (
        <span>Rate Us 5 Stars</span>
      )}
    </button>
  );
};

interface SiteRatingWidgetProps {
  defaultName?: string | null;
}

export const SiteRatingWidget: React.FC<SiteRatingWidgetProps> = ({ defaultName }) => {
  const [summary, setSummary] = useState<SiteRatingSummary>(() => getCachedRatingSummary());
  const [recentRatings, setRecentRatings] = useState<SiteRatingRecord[]>([]);
  const [savedUserRating, setSavedUserRating] = useState<UserLocalRating | null>(() =>
    getUserLocalRating(),
  );

  const [selectedStars, setSelectedStars] = useState<number>(savedUserRating?.stars || 0);
  const [hoveredStars, setHoveredStars] = useState<number>(0);
  const [featureUsed, setFeatureUsed] = useState<RatingFeature>('Overall');
  const [name, setName] = useState<string>(defaultName || '');
  const [comment, setComment] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [justSubmitted, setJustSubmitted] = useState(false);

  useEffect(() => {
    let active = true;
    void Promise.all([fetchSiteRatingSummary(), fetchRecentSiteRatings(6)]).then(
      ([sumData, recentData]) => {
        if (!active) return;
        setSummary(sumData);
        setRecentRatings(recentData);
      },
    );
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (defaultName && !name) {
      setName(defaultName);
    }
  }, [defaultName, name]);

  const activeStars = hoveredStars || selectedStars;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedStars < 1 || selectedStars > 5) {
      setErrorMsg('Please tap 1 to 5 stars first.');
      return;
    }
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const { record, summary: updatedSummary } = await submitSiteRating({
        stars: selectedStars,
        name,
        comment,
        featureUsed,
      });
      setSummary(updatedSummary);
      setRecentRatings((prev) => [record, ...prev.filter((r) => r.id !== record.id)].slice(0, 6));
      setSavedUserRating({
        stars: record.stars,
        name: record.name,
        comment: record.comment,
        featureUsed: record.featureUsed,
        submittedAt: record.createdAtMs,
      });
      setJustSubmitted(true);
      setComment('');
    } catch {
      setErrorMsg('Could not save your rating right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const starBuckets: Array<{ tier: 5 | 4 | 3 | 2 | 1; count: number }> = [
    { tier: 5, count: summary.star5 },
    { tier: 4, count: summary.star4 },
    { tier: 3, count: summary.star3 },
    { tier: 2, count: summary.star2 },
    { tier: 1, count: summary.star1 },
  ];

  return (
    <section
      id="rate-123pdfworld"
      aria-labelledby="site-rating-heading"
      className="rounded-[22px] bg-white dark:bg-[#111c34] border border-slate-200/90 dark:border-white/[0.08] shadow-xs dark:shadow-none overflow-hidden"
    >
      <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Live Average Score & 5-Star Breakdown */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shadow-sm shrink-0">
              <Star className="w-6 h-6 fill-white text-white" />
            </div>
            <div>
              <h2
                id="site-rating-heading"
                className="font-display text-lg font-extrabold text-slate-900 dark:text-white leading-tight"
              >
                Rate 123PDFWORLD
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Help others discover our free privacy-first PDF suite
              </p>
            </div>
          </div>

          <div className="flex items-center gap-5 p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-500/[0.07] border border-amber-200/70 dark:border-amber-400/20">
            <div className="text-center shrink-0 min-w-[84px]">
              <div className="font-display text-4xl font-black tracking-tight text-slate-900 dark:text-white tabular-nums">
                {summary.totalRatings > 0 ? summary.average.toFixed(1) : '5.0'}
              </div>
              <div className="flex items-center justify-center gap-0.5 mt-1" aria-hidden="true">
                {[1, 2, 3, 4, 5].map((n) => {
                  const active =
                    summary.totalRatings === 0 || n <= Math.round(summary.average);
                  return (
                    <Star
                      key={n}
                      className={`w-3.5 h-3.5 ${
                        active
                          ? 'fill-amber-400 text-amber-500'
                          : 'fill-transparent text-slate-300 dark:text-slate-600'
                      }`}
                    />
                  );
                })}
              </div>
              <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 mt-1 tabular-nums">
                {summary.totalRatings > 0
                  ? `${summary.totalRatings} ${summary.totalRatings === 1 ? 'rating' : 'ratings'}`
                  : 'Be the first!'}
              </div>
            </div>

            {/* 5-to-1 Star Distribution Bars */}
            <div className="flex-1 space-y-1.5 min-w-0">
              {starBuckets.map(({ tier, count }) => {
                const pct =
                  summary.totalRatings > 0 ? Math.round((count / summary.totalRatings) * 100) : 0;
                return (
                  <div key={tier} className="flex items-center gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-0.5 font-bold text-slate-700 dark:text-slate-300 w-7 shrink-0 tabular-nums">
                      {tier}
                      <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-500" />
                    </span>
                    <div className="flex-1 h-2 rounded-full bg-amber-200/60 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500 transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400 w-7 text-right tabular-nums shrink-0">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Interactive 5-Star Picker & Quick Feedback Form */}
        <div className="lg:col-span-7">
          {savedUserRating && !hoveredStars && selectedStars === savedUserRating.stars && justSubmitted ? (
            <div className="p-5 rounded-2xl bg-emerald-50 dark:bg-emerald-500/12 border border-emerald-200 dark:border-emerald-400/25 space-y-3">
              <div className="flex items-center gap-2.5 text-emerald-800 dark:text-emerald-300">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <h3 className="font-display text-base font-bold">
                  Thank you for your {savedUserRating.stars}-Star rating!
                </h3>
              </div>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={`w-6 h-6 ${
                      n <= savedUserRating.stars
                        ? 'fill-amber-400 text-amber-500'
                        : 'fill-transparent text-slate-300 dark:text-slate-600'
                    }`}
                  />
                ))}
                <span className="ml-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  {STAR_LABELS[savedUserRating.stars]}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Your rating is now live and helps visitors trust 123PDFWORLD as a free, private PDF workspace.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  Tap a star to rate your experience
                </span>
                {activeStars > 0 && (
                  <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
                    {activeStars} / 5 &mdash; {STAR_LABELS[activeStars]}
                  </span>
                )}
              </div>

              {/* 5 Large Interactive Tactile Stars */}
              <div
                className="flex items-center gap-2 sm:gap-3"
                role="radiogroup"
                aria-label="Rate 123PDFWORLD from 1 to 5 stars"
                onMouseLeave={() => setHoveredStars(0)}
              >
                {[1, 2, 3, 4, 5].map((starValue) => {
                  const isFilled = starValue <= activeStars;
                  const isSelected = starValue === selectedStars;
                  return (
                    <button
                      key={starValue}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      aria-label={`Rate ${starValue} out of 5 stars: ${STAR_LABELS[starValue]}`}
                      onMouseEnter={() => setHoveredStars(starValue)}
                      onFocus={() => setHoveredStars(starValue)}
                      onBlur={() => setHoveredStars(0)}
                      onClick={() => {
                        setSelectedStars(starValue);
                        setErrorMsg(null);
                      }}
                      className={`group p-2 sm:p-2.5 rounded-2xl border transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-amber-400/60 ${
                        isFilled
                          ? 'bg-amber-50 border-amber-300 dark:bg-amber-500/15 dark:border-amber-400/40 scale-105 shadow-xs'
                          : 'bg-slate-50 border-slate-200 hover:border-amber-300 dark:bg-white/[0.04] dark:border-white/10'
                      }`}
                    >
                      <Star
                        className={`w-7 h-7 sm:w-8 sm:h-8 transition-transform duration-150 group-hover:scale-110 ${
                          isFilled
                            ? 'fill-amber-400 text-amber-500 drop-shadow-[0_2px_6px_rgba(245,158,11,0.45)]'
                            : 'fill-transparent text-slate-300 dark:text-slate-500'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              {/* Feature Tag + Optional Name & Comment */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="rating-feature-select"
                    className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1"
                  >
                    Favorite Feature
                  </label>
                  <select
                    id="rating-feature-select"
                    value={featureUsed}
                    onChange={(e) => setFeatureUsed(e.target.value as RatingFeature)}
                    className="w-full px-3 py-2 rounded-xl text-xs font-medium bg-slate-50 dark:bg-[#0b1120] text-slate-900 dark:text-white border border-slate-200 dark:border-white/12 focus:outline-none focus:border-blue-500"
                  >
                    {RATING_FEATURES.map((feat) => (
                      <option key={feat} value={feat}>
                        {feat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="rating-name-input"
                    className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1"
                  >
                    Your Name (optional)
                  </label>
                  <input
                    id="rating-name-input"
                    type="text"
                    maxLength={80}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Priya, Ravi, Alex..."
                    className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-[#0b1120] text-slate-900 dark:text-white border border-slate-200 dark:border-white/12 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="rating-comment-input"
                    className="text-[11px] font-semibold text-slate-600 dark:text-slate-400"
                  >
                    Short Review or Suggestion (optional)
                  </label>
                  <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                    {comment.length}/500
                  </span>
                </div>
                <textarea
                  id="rating-comment-input"
                  rows={2}
                  maxLength={500}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Tell us what you loved or what we can improve..."
                  className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-[#0b1120] text-slate-900 dark:text-white border border-slate-200 dark:border-white/12 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500 resize-none"
                />
              </div>

              {errorMsg && (
                <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{errorMsg}</p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {savedUserRating
                    ? `You previously rated ${savedUserRating.stars} stars`
                    : 'No login required · Instant live rating'}
                </span>
                <button
                  type="submit"
                  disabled={submitting || selectedStars < 1}
                  className="btn-3d-prominent inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-br from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 border border-white/20 shadow-[0_6px_18px_rgba(245,158,11,0.35)] disabled:opacity-50 disabled:cursor-not-allowed transition-all whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  {submitting
                    ? 'Saving Rating...'
                    : selectedStars > 0
                      ? `Submit ${selectedStars}-Star Rating`
                      : 'Select Stars to Submit'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Live Community Reviews Strip (only renders real submitted ratings) */}
      {recentRatings.length > 0 && (
        <div className="border-t border-slate-200/80 dark:border-white/[0.08] px-5 sm:px-6 py-4 bg-slate-50/75 dark:bg-[#0b1120]/50 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
            <MessageSquareHeart className="w-4 h-4 text-amber-500" />
            <span>Recent User Ratings</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {recentRatings.map((item) => (
              <div
                key={item.id}
                className="p-3.5 rounded-xl bg-white dark:bg-[#111c34] border border-slate-200/80 dark:border-white/[0.08] space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-0.5" aria-label={`${item.stars} out of 5 stars`}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`w-3.5 h-3.5 ${
                          n <= item.stars
                            ? 'fill-amber-400 text-amber-500'
                            : 'fill-transparent text-slate-300 dark:text-slate-600'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300 truncate max-w-[130px]">
                    {item.featureUsed}
                  </span>
                </div>
                {item.comment && (
                  <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed line-clamp-3">
                    &ldquo;{item.comment}&rdquo;
                  </p>
                )}
                <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 pt-0.5">
                  <span className="font-semibold truncate">{item.name || 'Verified Visitor'}</span>
                  <span className="shrink-0">{formatRelativeDate(item.createdAtMs)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
