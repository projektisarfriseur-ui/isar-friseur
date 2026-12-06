'use client';
import Eyebrow from './Eyebrow';
import HorizontalImageStack from './HorizontalImageStack';
import { useLang } from '../lib/i18n';
import { SALON } from '../lib/salon';

const IG_URL = SALON.instagram;

const IMAGES = [
  { id: 2, src: '/instagram/ig-2.webp', alt: { de: 'Salonbereich mit Waschplatz und Pflanzen bei Isar Friseur', en: 'Salon area with wash station and plants at Isar Friseur' }, fallback: 'linear-gradient(135deg, #2b2b2b 0%, #ff5a1f 100%)' },
  { id: 3, src: '/instagram/ig-3.webp', alt: { de: 'Zwei Kundinnen machen ein Spiegel-Selfie im Salon', en: 'Two clients taking a mirror selfie in the salon' }, fallback: 'linear-gradient(135deg, #020202 0%, #3c4043 100%)' },
  { id: 4, src: '/instagram/ig-4.webp', alt: { de: 'Kurzer, strukturierter Herrenschnitt im Profil', en: 'Short textured men’s cut, side view' }, fallback: 'linear-gradient(135deg, #1a1410 0%, #69727d 100%)' },
  { id: 5, src: '/instagram/ig-5.webp', alt: { de: 'Lockiger Mullet-Schnitt mit Undercut im Profil', en: 'Curly mullet cut with undercut, side view' }, fallback: 'linear-gradient(135deg, #ff5a1f 0%, #2b2b2b 100%)' },
  { id: 7, src: '/instagram/ig-7.webp', alt: { de: 'Blick in den Salon mit Bedienplätzen und Spiegeln', en: 'View of the salon with styling chairs and mirrors' }, fallback: '#0a0a0a', fit: 'contain' },
];

export default function Instagram() {
  const { t, lang } = useLang();
  const images = IMAGES.map(i => ({ ...i, alt: i.alt[lang] || i.alt.de }));
  return (
    <section id="instagram" style={{ background: 'var(--ghg-ink)', padding: '120px 0' }}>
      <div className="container">
        <Eyebrow num="05" label={t('ig.eyebrow')}/>
        <h2 className="section-heading">{t('ig.heading')}</h2>
        <div className="copper-rule"/>
        <div style={{
          display: 'flex', alignItems: 'baseline', justifyContent: 'space-between',
          flexWrap: 'wrap', gap: 24, marginBottom: 36,
        }}>
          <p style={{ maxWidth: 640, fontSize: 18, color: 'var(--fg-2)', margin: 0 }}>
            {t('ig.intro')}
          </p>
          <a
            href={IG_URL}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex', alignItems: 'center', minHeight: 44,
              fontFamily: 'var(--font-display)',
              fontWeight: 400, fontStyle: 'italic',
              fontSize: 30, letterSpacing: '0.01em',
              color: 'var(--ghg-copper)', textDecoration: 'none',
            }}
          >
            {t('ig.handle')}
          </a>
        </div>

        <HorizontalImageStack
          images={images}
          href={IG_URL}
          cardWidth={360}
          cardHeight={360}
          height={460}
        />

        <div style={{ marginTop: 48, display: 'flex', justifyContent: 'center' }}>
          <a
            href={IG_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 12 }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="5"/>
              <circle cx="12" cy="12" r="4"/>
              <circle cx="17.5" cy="6.5" r="0.9" fill="currentColor"/>
            </svg>
            {t('ig.cta')}
          </a>
        </div>
      </div>

      <style>{`
        @media (max-width: 700px) {
          #instagram .stack-hint { display: none !important; }
        }
      `}</style>
    </section>
  );
}
