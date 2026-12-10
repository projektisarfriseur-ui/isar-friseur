'use client';
import { useLang } from '../lib/i18n';
import OpenStatus from './OpenStatus';
import { SALON } from '../lib/salon';

const heading = {
  fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: 13, letterSpacing: '0.1em',
  color: 'var(--ghg-copper)', marginBottom: 14, textTransform: 'uppercase',
};
const text = { fontSize: 16, color: 'var(--fg-2)', lineHeight: 1.7 };
const tap = { display: 'inline-flex', alignItems: 'center', minHeight: 44 };

export default function Footer() {
  const { t, lang } = useLang();
  return (
    <footer style={{ background: 'var(--ghg-ink)', borderTop: '1px solid var(--border)' }}>
      <div className="copper-divider"/>
      <div className="container" style={{ paddingTop: 60, paddingBottom: 40 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: 40 }} className="foot-grid">
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontWeight: 400, fontSize: 34 }}>Isar Friseur</div>
            <p style={{ ...text, marginTop: 14, maxWidth: 320 }}>
              {t('foot.tagline')}
            </p>
          </div>
          <div>
            <div style={heading}>{t('foot.salon')}</div>
            <p style={text}>
              {SALON.street}<br/>
              <a href="/location/11a" style={{ textDecoration: 'underline', textUnderlineOffset: 4 }}>{SALON.street2}</a><br/>
              {SALON.zip} {SALON.city[lang] || SALON.city.de}
            </p>
            <p style={{ ...text, marginTop: 8 }}>{t('foot.payment')}</p>
          </div>
          <div>
            <div style={heading}>{t('foot.hours')}</div>
            <div style={{ marginBottom: 10 }}><OpenStatus/></div>
            <p style={{ ...text, whiteSpace: 'pre-line' }}>
              {t('foot.hoursLines')}
            </p>
          </div>
          <div>
            {/* No heading: phone, email and the Kontakt button, stacked; the
                first line sits level with the other columns' headings. */}
            <div style={{ display: 'grid', justifyItems: 'start', fontSize: 16, marginTop: -14 }}>
              <a href={SALON.phoneHref} style={tap}>{SALON.phone}</a>
              <a href={`mailto:${SALON.email}`} style={tap}>{SALON.email}</a>
              <a href="/contact" className="btn-ghost" style={{ textTransform: 'none', marginTop: 12 }}>
                {t('nav.contact')}
              </a>
            </div>
          </div>
        </div>
        <div style={{
          marginTop: 50, paddingTop: 12,
          borderTop: '1px solid var(--border)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap',
          fontSize: 13, letterSpacing: '0.1em', color: 'var(--fg-3)',
          fontFamily: 'var(--font-body)', fontWeight: 600, textTransform: 'uppercase',
        }}>
          <span>© {new Date().getFullYear()} ISAR FRISEUR, MÜNCHEN</span>
          <span style={{ display: 'inline-flex', gap: 24 }}>
            <a href="/imprint" style={tap}>{t('foot.imprint')}</a>
            <a href="/privacy" style={tap}>{t('foot.privacy')}</a>
          </span>
        </div>
      </div>
      <style>{`
        @media (max-width: 900px) {
          .foot-grid { grid-template-columns: 1fr 1fr !important; }
        }
        @media (max-width: 560px) {
          .foot-grid { grid-template-columns: 1fr 1fr !important; gap: 28px 20px !important; }
          .foot-grid > div:first-child { grid-column: 1 / -1; }
          .foot-grid > div:last-child { grid-column: 1 / -1; }
        }
      `}</style>
    </footer>
  );
}
