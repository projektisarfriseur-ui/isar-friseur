'use client';
import { useEffect, useRef } from 'react';
import Eyebrow from './Eyebrow';
import { useLang } from '../lib/i18n';
import { SERVICES, SERVICE_CATEGORIES, formatDuration, formatPrice } from '../lib/salon';

// Treatwell menu, regular prices (brief 2.6). Same data as the booking catalogue
// (slugs in app/lib/salon.js = booking.services.slug); every row books directly.
export default function Services() {
  const { t, lang } = useLang();
  const gridRef = useRef(null);
  // Mobile (brief 1.8, page ≤ ~9,000 px): categories collapse, the first stays open.
  useEffect(() => {
    if (!window.matchMedia('(max-width: 760px)').matches) return;
    gridRef.current?.querySelectorAll('details').forEach((d, i) => { d.open = i === 0; });
  }, []);
  return (
    <section id="services" style={{ background: 'var(--ghg-graphite)', padding: '120px 0' }}>
      <div className="container">
        <Eyebrow num="03" label={t('svc.eyebrow')}/>
        <h2 className="section-heading">{t('svc.heading')}</h2>
        <div className="copper-rule"/>
        <p style={{ maxWidth: 640, fontSize: 18, color: 'var(--fg-2)', marginBottom: 56 }}>
          {t('svc.intro')}
        </p>

        <div className="svc-grid" ref={gridRef}>
          {SERVICE_CATEGORIES.map((c) => {
            const rows = SERVICES.filter(s => s.cat === c.key);
            if (!rows.length) return null;
            return (
              <details key={c.key} className="svc-group" open>
                <summary className="svc-sum"><h3 style={{
                  fontFamily: 'var(--font-display)', fontStyle: 'italic', fontWeight: 400, fontSize: 30,
                  color: 'var(--ghg-copper)', marginBottom: 8, lineHeight: 1.2,
                }}>{c[lang] || c.de}</h3><span className="svc-chev" aria-hidden="true"/></summary>
                <div style={{ height: 1, background: 'var(--border)' }}/>
                <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                  {rows.map(r => (
                    <li key={r.slug} style={{ borderBottom: '1px solid var(--border)' }}>
                      <a
                        href={`/booking?service=${r.slug}`}
                        className="svc-row"
                        aria-label={`${r[lang] || r.de}, ${formatDuration(r.min, lang)}, ${formatPrice(r.price)} – ${t('svc.bookAria')}`}
                      >
                        <span className="svc-name">{r[lang] || r.de}</span>
                        <span className="svc-dur">{formatDuration(r.min, lang)}</span>
                        <span className="svc-price">{formatPrice(r.price)}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </details>
            );
          })}
        </div>
      </div>
      <style>{`
        .svc-sum { list-style: none; display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 48px; }
        .svc-sum::-webkit-details-marker { display: none; }
        .svc-chev { display: none; }
        @media (min-width: 761px) { .svc-sum { pointer-events: none; } }
        @media (max-width: 760px) {
          .svc-sum { cursor: pointer; border-bottom: 1px solid var(--border); padding-bottom: 6px; }
          .svc-sum h3 { margin-bottom: 0 !important; font-size: 26px !important; }
          .svc-chev { display: block; width: 10px; height: 10px; border-right: 2px solid var(--ghg-copper); border-bottom: 2px solid var(--ghg-copper); transform: rotate(45deg); transition: transform 200ms var(--e-out); margin-right: 4px; }
          details[open] > .svc-sum .svc-chev { transform: rotate(-135deg); }
          .svc-group > div[style] { display: none; }
        }
        .svc-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 56px 60px; }
        .svc-row {
          display: grid; grid-template-columns: 1fr auto auto; align-items: baseline; gap: 6px 18px;
          padding: 14px 0; min-height: 48px; font-size: 16px; color: var(--fg);
          transition: color 160ms cubic-bezier(0.23, 1, 0.32, 1);
        }
        .svc-dur { color: var(--fg-2); font-size: 14px; white-space: nowrap; font-variant-numeric: tabular-nums; }
        .svc-price { white-space: nowrap; font-weight: 600; font-variant-numeric: tabular-nums; min-width: 56px; text-align: right; }
        @media (hover: hover) and (pointer: fine) {
          .svc-row:hover .svc-name { color: var(--ghg-copper); }
        }
        @media (max-width: 900px) {
          .svc-grid { grid-template-columns: 1fr; gap: 40px; }
        }
        @media (max-width: 760px) {
          .svc-grid { gap: 14px; }
        }
        @media (max-width: 480px) {
          .svc-row { grid-template-columns: 1fr auto; }
          .svc-dur { grid-column: 1; grid-row: 2; }
          .svc-price { grid-column: 2; grid-row: 1 / span 2; align-self: center; }
        }
      `}</style>
    </section>
  );
}
