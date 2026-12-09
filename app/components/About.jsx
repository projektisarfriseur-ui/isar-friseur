'use client';
import Image from 'next/image';
import Eyebrow from './Eyebrow';
import { useLang } from '../lib/i18n';

export default function About() {
  const { t } = useLang();
  return (
    <section id="about" className="about" style={{ background: 'var(--ghg-ink)' }}>
      <div className="container about-grid">
        {/* Image height follows the viewport, so photo + full text fit on one screen */}
        <div className="about-photo" style={{ position: 'relative', overflow: 'hidden' }}>
          <Image
            src="/team/about-team-5.webp"
            alt="Isar Friseur Team im Salon"
            fill
            sizes="(max-width: 900px) 100vw, 50vw"
            style={{ objectFit: 'cover', objectPosition: 'center 45%' }}
            priority
          />
        </div>
        <div className="about-text">
          <Eyebrow num="01" label={t('about.eyebrow')}/>
          <h2 className="section-heading">{t('about.heading1')}<br/>{t('about.heading2')}</h2>
          <div className="copper-rule"/>
          <p style={{ fontSize: 18, lineHeight: 1.6, color: 'var(--fg)', fontWeight: 400 }}>
            {t('about.body1')}
          </p>
          <p style={{ marginTop: 18, fontSize: 17, color: 'rgba(255,255,255,0.85)', fontWeight: 400 }}>
            {t('about.body2')}
          </p>
        </div>
      </div>
      <style>{`
        .about { padding: clamp(48px, 9svh, 120px) 0; }
        .about-grid {
          display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
          gap: 72px; align-items: center;
        }
        .about-photo { height: clamp(380px, calc(100svh - 220px), 720px); }
        .about-text .section-heading { margin-top: 0; }
        @media (max-width: 900px) {
          .about-grid { grid-template-columns: 1fr; gap: 32px; }
          .about-photo { height: clamp(220px, 42svh, 380px); }
        }
      `}</style>
    </section>
  );
}
