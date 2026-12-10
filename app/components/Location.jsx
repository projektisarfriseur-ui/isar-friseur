'use client';
import { useState } from 'react';
import Eyebrow from './Eyebrow';
import OpenStatus from './OpenStatus';
import { useLang } from '../lib/i18n';
import { SALON } from '../lib/salon';

const label = {
  fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: 13, letterSpacing: '0.1em',
  color: 'var(--fg-2)', marginBottom: 14, textTransform: 'uppercase',
};
const block = { marginTop: 32, borderTop: '1px solid var(--border)', paddingTop: 26 };

export default function Location() {
  const { t } = useLang();
  // DSGVO (brief 1.4): Google Maps loads only after an explicit click.
  const [mapLoaded, setMapLoaded] = useState(false);

  return (
    <section id="location" style={{ background: 'var(--ghg-graphite)', padding: '120px 0' }}>
      <div className="container">
        <div className="loc-grid" style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1.6fr',
          gap: 80,
          alignItems: 'start',
        }}>
          <div className="loc-left">
            <Eyebrow num="02" label={t('loc.eyebrow')}/>
            <h2 className="section-heading">{t('loc.heading')}</h2>
            <div className="copper-rule"/>

            <div style={{ marginTop: 36 }}>
              <div style={{ ...label, color: 'var(--ghg-copper)' }}>{t('loc.salon')}</div>
              <div className="loc-addresses" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                <div style={{ fontSize: 19, lineHeight: 1.6, whiteSpace: 'pre-line', color: 'var(--fg)' }}>
                  {t('loc.address')}
                </div>
                <div style={{ fontSize: 19, lineHeight: 1.6, whiteSpace: 'pre-line', color: 'var(--fg)' }}>
                  {t('loc.address2')}
                  <div>
                    <a href="/location/11a" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, fontSize: 15, textDecoration: 'underline', textUnderlineOffset: 4, color: 'var(--ghg-copper)' }}>
                      {t('loc.to2')} →
                    </a>
                  </div>
                </div>
              </div>
              <div style={{ marginTop: 10, fontSize: 16, color: 'var(--fg-2)' }}>{t('loc.twoSalons')}</div>
              <div style={{ marginTop: 12, fontSize: 16, color: 'var(--fg-2)' }}>{t('loc.transit')}</div>
              <div style={{ marginTop: 6, fontSize: 16, color: 'var(--fg-2)' }}>{t('loc.parking')}</div>
              <div style={{ marginTop: 6, fontSize: 16, color: 'var(--fg-2)' }}>{t('loc.access')}</div>
              <div style={{ marginTop: 6, fontSize: 16, color: 'var(--fg-2)' }}>{t('loc.extras')}</div>
            </div>

            <div style={block}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap', marginBottom: 10 }}>
                <div style={{ ...label, marginBottom: 0 }}>{t('loc.hours')}</div>
                <OpenStatus/>
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 16 }}>
                <tbody>
                  <tr><td style={{ padding: '9px 0', color: 'var(--fg-2)' }}>{t('loc.mf')}</td><td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>09:00 – 19:00</td></tr>
                  <tr><td style={{ padding: '9px 0', color: 'var(--fg-2)' }}>{t('loc.sa')}</td><td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>09:00 – 17:00</td></tr>
                  <tr><td style={{ padding: '9px 0', color: 'var(--fg-2)' }}>{t('loc.su')}</td><td style={{ textAlign: 'right', color: 'var(--fg-2)' }}>{t('loc.closed')}</td></tr>
                </tbody>
              </table>
              <div style={{ marginTop: 8, fontSize: 14, color: 'var(--fg-2)' }}>{t('loc.holidays')}</div>
            </div>

            <div style={block}>
              <div style={label}>{t('loc.payment')}</div>
              <div style={{ fontSize: 16 }}>{t('loc.paymentText')}</div>
            </div>

            <div style={block}>
              <div style={label}>{t('loc.contact')}</div>
              <a href={SALON.phoneHref} style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, fontSize: 22, fontWeight: 500 }}>{SALON.phone}</a>
            </div>
          </div>

          <div className="loc-map" style={{ position: 'relative', minHeight: 560, background: 'var(--ghg-ink)', alignSelf: 'stretch' }}>
            {mapLoaded ? (
              <iframe
                src={SALON.mapsEmbed}
                title="Isar Friseur, Fraunhoferstraße 14"
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
                referrerPolicy="no-referrer-when-downgrade"
              />
            ) : (
              <>
                <img
                  src="/location/map.webp"
                  alt={t('loc.mapAlt')}
                  width={1200} height={900}
                  loading="lazy"
                  style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <div style={{
                  position: 'absolute', left: 0, right: 0, bottom: 0,
                  padding: '20px 20px 40px',
                  background: 'linear-gradient(to top, rgba(15,13,12,0.92), rgba(15,13,12,0))',
                  display: 'grid', gap: 10, justifyItems: 'center', textAlign: 'center',
                }}>
                  <button type="button" className="btn" onClick={() => setMapLoaded(true)}>{t('loc.mapLoad')}</button>
                  <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.85)' }}>{t('loc.mapNote')}</div>
                </div>
              </>
            )}
          </div>
        </div>
        <div className="loc-open-link" style={{ marginTop: 16, textAlign: 'right' }}>
          <a href={SALON.mapsLink} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, fontSize: 15, textDecoration: 'underline', textUnderlineOffset: 4 }}>
            {t('loc.mapOpen')} ↗
          </a>
        </div>
      </div>
      <style>{`
        @media (max-width: 900px) {
          .loc-grid {
            grid-template-columns: 1fr !important;
            gap: 32px !important;
          }
          .loc-map { min-height: 340px !important; }
          .loc-open-link { text-align: left !important; }
        }
      `}</style>
    </section>
  );
}
