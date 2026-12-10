'use client';
import { useLang } from '../lib/i18n';
import { REVIEWS, formatRating, formatCount } from '../lib/salon';

function Part({ href, rating, count, label, source, lang, newTab, mark, compact }) {
  // Compact (hero): "★ 4,9 Google" – the count stays available to screen readers.
  const body = compact ? (
    <>
      <span className="rv-star" aria-hidden="true">★</span>
      <strong>{formatRating(rating, lang)}</strong>
      <span>{source}</span>
      <span className="sr-only"> ({formatCount(count, lang)} {label})</span>
    </>
  ) : (
    <>
      {mark && <span className="rv-mark" aria-hidden="true">{mark}</span>}
      <span className="rv-star" aria-hidden="true">★</span>
      <strong>{formatRating(rating, lang)}</strong>
      <span className="rv-sep" aria-hidden="true">·</span>
      <span>{formatCount(count, lang)} {label}</span>
    </>
  );
  if (!href) return <span className="rv-part">{body}</span>;
  return (
    <a className="rv-part" href={href} target="_blank" rel="noopener noreferrer">
      {body}
      <span className="sr-only"> {newTab}</span>
    </a>
  );
}

// Google first, then Treatwell (brief 2.3). Numbers live in salon.js → REVIEWS.
export default function ReviewBadge({ compact = false }) {
  const { t, lang } = useLang();
  return (
    <div className={`rv-badge${compact ? ' rv-compact' : ''}`}>
      <Part href={REVIEWS.google.url} rating={REVIEWS.google.rating} count={REVIEWS.google.count}
        label={t('reviews.google')} source="Google" lang={lang} newTab={t('reviews.newTab')} mark="G" compact={compact}/>
      <span className="rv-divider" aria-hidden="true"/>
      <Part href={REVIEWS.treatwell.url} rating={REVIEWS.treatwell.rating} count={REVIEWS.treatwell.count}
        label={t('reviews.treatwell')} source="Treatwell" lang={lang} newTab={t('reviews.newTab')} compact={compact}/>
      <style>{`
        .rv-badge {
          display: inline-flex; align-items: center; flex-wrap: wrap; gap: 6px 16px;
          font-family: var(--font-body); font-size: 14px; line-height: 1.4; color: var(--fg);
        }
        .rv-part { display: inline-flex; align-items: center; gap: 6px; min-height: 32px; color: inherit; }
        a.rv-part { text-decoration: underline; text-decoration-color: rgba(255,255,255,0.3); text-underline-offset: 4px; }
        @media (hover: hover) and (pointer: fine) { a.rv-part:hover { text-decoration-color: var(--ghg-copper); } }
        .rv-part strong { font-weight: 600; }
        .rv-mark { font-weight: 700; font-size: 13px; width: 20px; height: 20px; border-radius: 50%; border: 1px solid rgba(255,255,255,0.6); display: inline-flex; align-items: center; justify-content: center; }
        .rv-star { color: #E8B53C; }
        .rv-sep { color: var(--fg-2); }
        .rv-divider { width: 1px; height: 18px; background: rgba(255,255,255,0.3); }
        .rv-compact { gap: 6px 12px; flex-wrap: nowrap; }
        @media (max-width: 520px) {
          .rv-badge:not(.rv-compact) { flex-direction: column; align-items: flex-start; gap: 2px; }
          .rv-badge:not(.rv-compact) .rv-divider { display: none; }
        }
        .sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; border: 0; }
      `}</style>
    </div>
  );
}
