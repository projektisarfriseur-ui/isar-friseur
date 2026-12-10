'use client';
import Eyebrow from './Eyebrow';
import { useLang } from '../lib/i18n';
import { SALON, SALON2_PHOTOS } from '../lib/salon';

const label = {
  fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: 13, letterSpacing: '0.1em',
  color: 'var(--ghg-copper)', marginBottom: 14, textTransform: 'uppercase',
};
const link = { display: 'inline-flex', alignItems: 'center', minHeight: 44, fontSize: 15, textDecoration: 'underline', textUnderlineOffset: 4 };

export default function Salon2() {
  const { t } = useLang();
  return (
    <section style={{ background: 'var(--ghg-graphite)', padding: '120px 0' }}>
      <div className="container">
        <Eyebrow num="02" label={t('loc2.eyebrow')}/>
        <h1 className="section-heading">{t('loc2.heading')}</h1>
        <div className="copper-rule"/>

        <p style={{ marginTop: 28, maxWidth: 560, fontSize: 18, lineHeight: 1.6, color: 'var(--fg-2)' }}>
          {t('loc2.text')}
        </p>
        <div style={{ marginTop: 20, fontSize: 19, lineHeight: 1.6, whiteSpace: 'pre-line' }}>
          {t('loc.address2')}
        </div>

        <div style={{ marginTop: 28, display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
          {SALON.googleProfile2 && (
            <a href={SALON.googleProfile2} target="_blank" rel="noopener noreferrer" className="btn">
              {t('loc2.google')} ↗
            </a>
          )}
          <a href={SALON.mapsLink2} target="_blank" rel="noopener noreferrer" className="btn-ghost">
            {t('loc2.maps')} ↗
          </a>
        </div>

        {SALON2_PHOTOS.length > 0 && (
          <div style={{ marginTop: 64 }}>
            <div style={label}>{t('loc2.photos')}</div>
            <div className="salon2-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
              {SALON2_PHOTOS.map((src, i) => (
                <img
                  key={src}
                  src={src}
                  alt={`Isar Friseur, Fraunhoferstraße 11a – ${i + 1}`}
                  loading="lazy"
                  style={{ width: '100%', aspectRatio: '3 / 2', objectFit: 'cover', display: 'block' }}
                />
              ))}
            </div>
          </div>
        )}

        <div style={{ marginTop: 48 }}>
          <a href="/location" style={link}>← {t('loc2.back')}</a>
        </div>
      </div>
      <style>{`
        @media (max-width: 900px) {
          .salon2-grid { grid-template-columns: 1fr 1fr !important; }
          .salon2-grid > img:first-child { grid-column: 1 / -1; }
        }
      `}</style>
    </section>
  );
}
