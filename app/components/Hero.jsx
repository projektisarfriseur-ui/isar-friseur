'use client';
import { useLang } from '../lib/i18n';
import OpenStatus from './OpenStatus';
import ReviewBadge from './ReviewBadge';

// Salon interiors (Fraunhoferstraße 11a), photos 01-07. The two product
// close-ups (08, 09) stay on the salon page only.
// 03, 05, 06, 07 were AI-upscaled from 720px; all served at up to 2160px.
const PHOTOS = [1, 2, 3, 4, 5, 6, 7].map(n => `/hero/salon-0${n}.webp`);

// Crossfade timing: each photo holds PER seconds; the next one fades in on top
// before the previous one fades out, so the dark background never shows through.
const PER = 6, FADE = 1.2, CYCLE = PHOTOS.length * PER;
const pct = (s) => `${((s / CYCLE) * 100).toFixed(2)}%`;

// Hero = one screen, no scroll pinning (brief 2.1). Text is visible on first
// paint; only the background photos crossfade, and not at all with reduced motion.
export default function Hero() {
  const { t } = useLang();

  return (
    <section
      id="top"
      className="hero"
      style={{
        position: 'relative', height: '100svh', maxHeight: '100svh', minHeight: 620,
        overflow: 'hidden', background: 'var(--ghg-ink)',
      }}
    >
      <div className="hero-photos" aria-hidden="true">
        {PHOTOS.map((src, i) => (
          <div key={src} className="hero-photo" style={{
            background: `url(${src}) center/cover no-repeat`,
            animationDelay: `${i * PER - FADE}s`,
          }}/>
        ))}
      </div>

      {/* Directional fade: dark on the text side, the salon stays visible on the right */}
      <div className="hero-fade" style={{
        position: 'absolute', inset: 0, pointerEvents: 'none',
        background: 'linear-gradient(90deg, rgba(15,13,12,0.94) 0%, rgba(15,13,12,0.84) 38%, rgba(15,13,12,0.38) 68%, rgba(15,13,12,0.15) 100%)',
      }}/>
      <div style={{
        position: 'absolute', left: 0, right: 0, bottom: 0, height: '38%', pointerEvents: 'none',
        background: 'linear-gradient(to top, rgba(15,13,12,0.85), transparent)',
      }}/>

      <div className="container hero-inner" style={{
        position: 'relative', height: '100%',
        display: 'flex', alignItems: 'center',
      }}>
        <div className="hero-content" style={{ color: 'var(--ghg-paper)', paddingTop: 40, maxWidth: 720 }}>
          <div className="hero-eyebrow" style={{
            display: 'flex', alignItems: 'center', gap: 14,
            fontFamily: 'var(--font-body)', fontWeight: 600,
            fontSize: 13, letterSpacing: '0.12em',
            color: 'var(--ghg-copper)',
            marginBottom: 22,
            textTransform: 'uppercase',
          }}>
            <span aria-hidden="true" style={{ width: 36, height: 1, background: 'var(--ghg-copper)' }}/>
            {t('hero.eyebrow')}
          </div>
          <h1 className="display" style={{
            fontFamily: 'var(--font-display)',
            fontSize: 'var(--t-h1)',
            lineHeight: 1.1,
            margin: 0,
            fontWeight: 400,
            color: '#ffffff',
          }}>
            {t('hero.title1')}<br/>
            <em style={{ fontStyle: 'italic', fontWeight: 400, color: 'rgba(255,255,255,0.9)' }}>{t('hero.title2')}</em>
          </h1>
          {/* One quiet meta row: status + review proof. Address lives in Location + footer. */}
          <div className="hero-meta" style={{
            marginTop: 26, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px 18px',
          }}>
            <OpenStatus/>
            <span className="hero-meta-div" aria-hidden="true"/>
            <ReviewBadge compact/>
          </div>

          <div className="hero-ctas" style={{ marginTop: 34, display: 'flex', gap: 14, flexWrap: 'wrap' }}>
            <a href="/booking" className="btn">{t('hero.bookBtn')}</a>
            <a href="#services" className="btn-ghost">{t('hero.pricesBtn')}</a>
          </div>
        </div>
      </div>

      <div className="copper-divider" style={{ position: 'absolute', bottom: 0, left: 0, right: 0 }}/>

      <style>{`
        .hero-photos { position: absolute; inset: 0; }
        .hero-photo { position: absolute; inset: 0; opacity: 0; animation: hero-xfade ${CYCLE}s linear infinite both; }
        @keyframes hero-xfade {
          0% { opacity: 0; }
          ${pct(FADE)}, ${pct(PER + FADE)} { opacity: 1; }
          ${pct(PER + 2 * FADE)}, 100% { opacity: 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          .hero-photo { animation: none; }
          .hero-photo:first-child { opacity: 1; }
        }
        .hero-meta-div { width: 1px; height: 18px; background: rgba(255,255,255,0.3); }
        @media (max-width: 760px) {
          .hero-meta-div { display: none; }
          .hero { height: calc(100svh - 64px) !important; max-height: calc(100svh - 64px) !important; min-height: 560px !important; }
          .hero-inner { align-items: flex-end !important; padding-bottom: 36px !important; }
          .hero-content { padding-top: 0 !important; }
          .hero-eyebrow { font-size: 11px !important; letter-spacing: 0.08em !important; margin-bottom: 16px !important; }
          .hero-eyebrow > span { display: none; }
          .hero-meta { margin-top: 20px !important; gap: 6px 14px !important; }
          .hero-fade { background: linear-gradient(to top, rgba(15,13,12,0.96) 0%, rgba(15,13,12,0.78) 50%, rgba(15,13,12,0.35) 100%) !important; }
          /* Both buttons side by side, so "Preisliste" is above the fold too */
          .hero-ctas { display: grid !important; grid-template-columns: 1fr 1fr; gap: 10px !important; margin-top: 24px !important; width: 100%; }
          .hero-ctas a { text-align: center; padding-left: 10px; padding-right: 10px; display: flex; align-items: center; justify-content: center; }
        }
      `}</style>
    </section>
  );
}
