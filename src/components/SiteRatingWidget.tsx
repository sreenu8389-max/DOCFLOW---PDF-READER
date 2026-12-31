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
      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-[#FFFFFF] hover:border-[#1D4ED8] dark:bg-[#111827] dark:hover:border-[#60A5FA] border border-[var(--line)] font-mono text-[10.5px] uppercase tracking-[0.06em] text-[#0F172A] dark:text-[#EDF2F7] transition-all"
      title="Rate 123PDFWORLD with 5 Stars"
    >
      <span className="inline-flex items-center gap-0.5" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => (
          <Star
            key={n}
            className={`w-3 h-3 ${
              n <= filledCount
                ? 'fill-[#1D4ED8] text-[#1D4ED8] dark:fill-[#60A5FA] dark:text-[#60A5FA]'
                : 'fill-transparent text-[#0F172A]/25 dark:text-[#EDF2F7]/25'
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
      className="bg-[#FFFFFF] dark:bg-[#111827] border border-[var(--line)] overflow-hidden"
    >
      <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Live Average Score & 5-Star Breakdown */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#0F172A] dark:bg-[#EDF2F7] text-[#EDF2F7] dark:text-[#0F172A] flex items-center justify-center shrink-0">
              <Star className="w-5 h-5 fill-current" />
            </div>
            <div>
              <h2
                id="site-rating-heading"
                className="font-display text-lg font-medium text-[#0F172A] dark:text-[#EDF2F7] leading-tight"
              >
                Rate 123PDFWORLD
              </h2>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                Help others discover our free privacy-first PDF suite
              </p>
            </div>
          </div>

          <div className="flex items-center gap-5 p-4 bg-[#EDF2F7] dark:bg-[#0F172A] border border-[var(--line)]">
            <div className="text-center shrink-0 min-w-[84px]">
              <div className="font-display text-4xl font-medium tracking-tight text-[#0F172A] dark:text-[#EDF2F7] tabular-nums">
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
                          ? 'fill-[#1D4ED8] text-[#1D4ED8] dark:fill-[#60A5FA] dark:text-[#60A5FA]'
                          : 'fill-transparent text-[#0F172A]/25 dark:text-[#EDF2F7]/25'
                      }`}
                    />
                  );
                })}
              </div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8] mt-1 tabular-nums">
                {summary.totalRatings > 0
                  ? `${summary.totalRatings} ${summary.totalRatings === 1 ? 'rating' : 'ratings'}`
                  : 'Be the first'}
              </div>
            </div>

            {/* 5-to-1 Star Distribution Bars */}
            <div className="flex-1 space-y-1.5 min-w-0">
              {starBuckets.map(({ tier, count }) => {
                const pct =
                  summary.totalRatings > 0 ? Math.round((count / summary.totalRatings) * 100) : 0;
                return (
                  <div key={tier} className="flex items-center gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-0.5 font-mono font-semibold text-[#0F172A] dark:text-[#EDF2F7] w-7 shrink-0 tabular-nums">
                      {tier}
                      <Star className="w-2.5 h-2.5 fill-[#1D4ED8] text-[#1D4ED8] dark:fill-[#60A5FA] dark:text-[#60A5FA]" />
                    </span>
                    <div className="flex-1 h-1.5 bg-[#0F172A]/12 dark:bg-[#EDF2F7]/12 overflow-hidden">
                      <div
                        className="h-full bg-[#1D4ED8] dark:bg-[#60A5FA] transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="font-mono text-[10px] text-[#64748B] dark:text-[#94A3B8] w-7 text-right tabular-nums shrink-0">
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
            <div className="p-5 bg-[#EDF2F7] dark:bg-[#0F172A] border border-[#0F172A]/30 dark:border-[#EDF2F7]/25 space-y-3">
              <div className="flex items-center gap-2.5 text-[#0F172A] dark:text-[#EDF2F7]">
                <CheckCircle2 className="w-5 h-5 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0" />
                <h3 className="font-display text-base font-medium">
                  Thank you for your {savedUserRating.stars}-Star rating!
                </h3>
              </div>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={`w-5 h-5 ${
                      n <= savedUserRating.stars
                        ? 'fill-[#1D4ED8] text-[#1D4ED8] dark:fill-[#60A5FA] dark:text-[#60A5FA]'
                        : 'fill-transparent text-[#0F172A]/25 dark:text-[#EDF2F7]/25'
                    }`}
                  />
                ))}
                <span className="ml-2 font-mono text-[11px] uppercase tracking-wider text-[#1D4ED8] dark:text-[#60A5FA]">
                  {STAR_LABELS[savedUserRating.stars]}
                </span>
              </div>
              <p className="text-xs text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                Your rating is now live and helps visitors trust 123PDFWORLD as a free, private PDF workspace.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[#334155] dark:text-[#CBD5E1] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
                  Tap a star to rate your experience
                </span>
                {activeStars > 0 && (
                  <span className="font-mono text-[11px] font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                    {activeStars} / 5 &mdash; {STAR_LABELS[activeStars]}
                  </span>
                )}
              </div>

              {/* 5 Interactive Tactile Stars */}
              <div
                className="flex items-center gap-2 sm:gap-2.5"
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
                      className={`group p-2 sm:p-2.5 border transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/50 ${
                        isFilled
                          ? 'bg-[#1D4ED8]/10 border-[#1D4ED8] dark:bg-[#60A5FA]/15 dark:border-[#60A5FA]'
                          : 'bg-[#EDF2F7] border-[var(--line)] hover:border-[#1D4ED8] dark:bg-[#0F172A]'
                      }`}
                    >
                      <Star
                        className={`w-6 h-6 sm:w-7 sm:h-7 transition-transform duration-150 group-hover:scale-105 ${
                          isFilled
                            ? 'fill-[#1D4ED8] text-[#1D4ED8] dark:fill-[#60A5FA] dark:text-[#60A5FA]'
                            : 'fill-transparent text-[#0F172A]/30 dark:text-[#EDF2F7]/30'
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
                    className="block font-mono text-[10px] uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8] mb-1"
                  >
                    Favorite Feature
                  </label>
                  <select
                    id="rating-feature-select"
                    value={featureUsed}
                    onChange={(e) => setFeatureUsed(e.target.value as RatingFeature)}
                    className="w-full px-3 py-2 text-xs font-medium bg-[#EDF2F7] dark:bg-[#0F172A] text-[#0F172A] dark:text-[#EDF2F7] border border-[var(--line)] focus:outline-none focus:border-[#1D4ED8]"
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
                    className="block font-mono text-[10px] uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8] mb-1"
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
                    className="w-full px-3 py-2 text-xs bg-[#EDF2F7] dark:bg-[#0F172A] text-[#0F172A] dark:text-[#EDF2F7] border border-[var(--line)] placeholder:text-[#64748B] focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label
                    htmlFor="rating-comment-input"
                    className="font-mono text-[10px] uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]"
                  >
                    Short Review or Suggestion (optional)
                  </label>
                  <span className="text-[10px] font-mono text-[#64748B] tabular-nums">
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
                  className="w-full px-3 py-2 text-xs bg-[#EDF2F7] dark:bg-[#0F172A] text-[#0F172A] dark:text-[#EDF2F7] border border-[var(--line)] placeholder:text-[#64748B] focus:outline-none focus:border-[#1D4ED8] resize-none"
                />
              </div>

              {errorMsg && (
                <p className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA]">{errorMsg}</p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="font-mono text-[10.5px] text-[#64748B] dark:text-[#94A3B8]">
                  {savedUserRating
                    ? `You previously rated ${savedUserRating.stars} stars`
                    : 'No login required · Instant live rating'}
                </span>
                <button
                  type="submit"
                  disabled={submitting || selectedStars < 1}
                  className="btn-3d-prominent inline-flex items-center gap-2 px-5 py-2 text-xs font-medium bg-[#0F172A] text-[#EDF2F7] border border-[#0F172A] hover:bg-[#1D4ED8] hover:border-[#1D4ED8] dark:bg-[#EDF2F7] dark:text-[#0F172A] dark:border-[#EDF2F7] dark:hover:bg-[#60A5FA] dark:hover:border-[#60A5FA] dark:hover:text-white disabled:opacity-45 disabled:cursor-not-allowed transition-all whitespace-nowrap"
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
        <div className="border-t border-[var(--line)] px-5 sm:px-6 py-4 bg-[#EDF2F7]/70 dark:bg-[#0F172A]/60 space-y-3">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-[#334155] dark:text-[#CBD5E1]">
            <MessageSquareHeart className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
            <span>Recent Reader Reviews</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {recentRatings.map((item) => (
              <div
                key={item.id}
                className="p-3.5 bg-[#FFFFFF] dark:bg-[#111827] border border-[var(--line)] space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-0.5" aria-label={`${item.stars} out of 5 stars`}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`w-3 h-3 ${
                          n <= item.stars
                            ? 'fill-[#1D4ED8] text-[#1D4ED8] dark:fill-[#60A5FA] dark:text-[#60A5FA]'
                            : 'fill-transparent text-[#0F172A]/20 dark:text-[#EDF2F7]/20'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="font-mono text-[9.5px] uppercase tracking-wider px-1.5 py-0.5 bg-[#EDF2F7] dark:bg-[#0F172A] border border-[var(--line-subtle)] text-[#334155] dark:text-[#CBD5E1] truncate max-w-[130px]">
                    {item.featureUsed}
                  </span>
                </div>
                {item.comment && (
                  <p className="text-xs text-[#0F172A] dark:text-[#EDF2F7] leading-relaxed line-clamp-3 italic">
                    &ldquo;{item.comment}&rdquo;
                  </p>
                )}
                <div className="flex items-center justify-between font-mono text-[10px] text-[#64748B] dark:text-[#94A3B8] pt-0.5">
                  <span className="font-medium truncate">{item.name || 'Verified Visitor'}</span>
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
