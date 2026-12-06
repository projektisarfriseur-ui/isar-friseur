'use client';
import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import Eyebrow from './Eyebrow';
import { useLang } from '../lib/i18n';
import { PEOPLE } from '../lib/people';

// Everyone who has ever been on the website stays listed until the owner decides
// (2026-12-06). People without a photo show a "Coming soon" tile.
const VISIBLE = PEOPLE.filter(p => !p.hidden);

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function Team() {
  const { t, lang } = useLang();
  const [active, setActive] = useState(null);
  const [mounted, setMounted] = useState(false);
  const dialogRef = useRef(null);
  const returnFocusRef = useRef(null);
  useEffect(() => { setMounted(true); }, []);

  function open(i, e) {
    returnFocusRef.current = e.currentTarget;
    setActive(i);
  }
  function close() {
    setActive(null);
  }

  useEffect(() => {
    if (active === null) return;
    const dialog = dialogRef.current;
    const first = dialog?.querySelector(FOCUSABLE);
    first?.focus();

    function onKey(e) {
      if (e.key === 'Escape') { close(); return; }
      if (e.key !== 'Tab' || !dialog) return;
      const items = [...dialog.querySelectorAll(FOCUSABLE)];
      if (!items.length) return;
      const firstEl = items[0];
      const lastEl = items[items.length - 1];
      if (e.shiftKey && document.activeElement === firstEl) { e.preventDefault(); lastEl.focus(); }
      else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); firstEl.focus(); }
    }
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const returnTo = returnFocusRef.current;
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
      returnTo?.focus?.();
    };
  }, [active]);

  const person = active !== null ? VISIBLE[active] : null;

  return (
    <section id="team" style={{ background: 'var(--ghg-graphite)', padding: '120px 0' }}>
      <div className="container">
        <Eyebrow num="04" label={t('team.eyebrow')}/>
        <h2 className="section-heading">{t('team.heading')}</h2>
        <div className="copper-rule"/>
        <p style={{ maxWidth: 640, fontSize: 18, color: 'var(--fg-2)', marginBottom: 60 }}>
          {t('team.intro')}
        </p>

        <div className="team-grid">
          {VISIBLE.map((p, i) => (
            <button
              key={p.slug}
              type="button"
              onClick={(e) => open(i, e)}
              className="team-card"
              aria-label={`${t('team.profileOf')} ${p.name}`}
              aria-haspopup="dialog"
            >
              <div className="team-photo">
                {p.photo ? <img src={p.photo} alt="" width={360} height={450} loading="lazy"/> : <div className="team-soon" style={{ width: '100%', height: '100%', display: 'grid', placeItems: 'center', background: 'linear-gradient(160deg, #2a2420 0%, #171412 100%)', color: 'var(--fg-2)', fontFamily: 'var(--font-display)', fontStyle: 'italic', fontSize: 28 }}>Coming soon</div>}
              </div>
              <div className="team-meta">
                <div className="team-name">{p.name}</div>
                <div className="team-role">{p.role[lang] || p.role.de}</div>
                {p.specialty && <div className="team-spec">{p.specialty[lang] || p.specialty.de}</div>}
              </div>
            </button>
          ))}
        </div>
      </div>

      {mounted && person && createPortal(
        <div
          onClick={close}
          style={{
            position: 'fixed', inset: 0, zIndex: 100,
            background: 'rgba(20,20,20,0.55)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: 24, backdropFilter: 'blur(6px)',
          }}
        >
          <div
            ref={dialogRef}
            onClick={(e) => e.stopPropagation()}
            className="team-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="team-modal-name"
            style={{
              background: 'var(--ghg-graphite)',
              border: '1px solid var(--border)',
              maxWidth: 1080, width: '100%', maxHeight: '92vh', overflow: 'auto',
              display: 'grid', gridTemplateColumns: '420px 1fr',
              gap: 56, padding: 56,
              position: 'relative',
              boxShadow: '0 30px 80px rgba(0,0,0,0.18)',
            }}
          >
            <div className="team-modal-photo" style={{
              width: 420, aspectRatio: '4 / 5', overflow: 'hidden',
              background: 'linear-gradient(160deg, #2a2420 0%, #171412 100%)',
              alignSelf: 'start',
            }}>
              {person.photo ? (
                <img
                  src={person.photo}
                  alt={person.name}
                  width={420} height={525}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
              ) : <div className="team-soon" style={{ width: '100%', height: '100%', display: 'grid', placeItems: 'center', background: 'linear-gradient(160deg, #2a2420 0%, #171412 100%)', color: 'var(--fg-2)', fontFamily: 'var(--font-display)', fontStyle: 'italic', fontSize: 28 }}>Coming soon</div>}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{
                fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: 13, letterSpacing: '0.1em',
                color: 'var(--ghg-copper)', textTransform: 'uppercase',
              }}>
                {person.role[lang] || person.role.de}
              </div>
              <h3 id="team-modal-name" style={{
                fontFamily: 'var(--font-display)', fontWeight: 400, fontSize: 64, margin: '14px 0 20px',
                lineHeight: 1,
              }}>
                {person.name}
              </h3>
              <div style={{ width: 64, height: 2, background: 'var(--ghg-copper)', marginBottom: 28 }}/>
              <p style={{ fontSize: 18, lineHeight: 1.7, color: 'var(--fg)', margin: 0 }}>
                {person.bio[lang] || person.bio.de}
              </p>
              <div className="team-modal-ctas" style={{ marginTop: 36, display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                <a href={`/booking?stylist=${person.slug}`} className="btn">
                  {t('team.bookWith', { name: person.name })}
                </a>
                <Link href={`/team/${person.slug}`} onClick={close} className="btn-ghost">
                  {t('team.viewWork')}
                </Link>
              </div>
            </div>

            <button
              type="button"
              onClick={close}
              aria-label={t('team.close')}
              className="team-modal-close"
              style={{
                position: 'absolute', top: 12, right: 12,
                width: 48, height: 48,
                background: 'transparent', border: 0, color: 'var(--fg-2)',
                fontSize: 34, cursor: 'pointer', lineHeight: 1,
              }}
            >
              ×
            </button>
          </div>
        </div>,
        document.body,
      )}

      <style>{`
        .team-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 56px 32px;
        }
        .team-card {
          background: transparent; border: 0; padding: 0;
          color: inherit; cursor: pointer; text-align: left;
        }
        .team-photo {
          position: relative; aspect-ratio: 4 / 5; overflow: hidden;
          background: linear-gradient(160deg, #2a2420 0%, #171412 100%);
          box-shadow: inset 0 0 0 1px rgba(255,255,255,0.06);
        }
        .team-photo img {
          width: 100%; height: 100%; object-fit: cover; display: block;
          transition: transform 700ms cubic-bezier(0.16, 1, 0.3, 1), filter 700ms cubic-bezier(0.16, 1, 0.3, 1);
          filter: saturate(0.9);
        }
        .team-meta {
          display: grid; gap: 4px;
          margin-top: 16px; padding-top: 12px; border-top: 1px solid var(--border);
        }
        .team-name { font-family: var(--font-display); font-weight: 400; font-size: 26px; line-height: 1.1; }
        .team-role {
          font-family: var(--font-body); font-weight: 600; font-size: 13px;
          letter-spacing: 0.1em; text-transform: uppercase; color: var(--ghg-copper);
        }
        .team-spec { font-size: 15px; color: var(--fg-2); }
        @media (hover: hover) and (pointer: fine) {
          .team-card:hover .team-photo img { transform: scale(1.04); filter: saturate(1.05); }
        }
        .team-card:focus-visible { outline: 2px solid var(--ghg-copper); outline-offset: 6px; }
        @media (prefers-reduced-motion: reduce) {
          .team-photo img { transition: none; }
        }
        @media (max-width: 1000px) {
          .team-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 40px 20px; }
        }
        @media (max-width: 480px) {
          .team-grid { gap: 32px 14px; }
          .team-name { font-size: 22px; }
        }
        @media (max-width: 760px) {
          .team-modal {
            grid-template-columns: 1fr !important;
            gap: 20px !important;
            padding: 56px 20px 24px !important;
          }
          .team-modal-photo { margin: 0 auto; width: 200px !important; }
          .team-modal h3 { font-size: 44px !important; margin: 8px 0 12px !important; }
          .team-modal p { font-size: 16px !important; line-height: 1.6 !important; }
          .team-modal-ctas { display: grid !important; grid-template-columns: 1fr; }
          .team-modal-ctas a { text-align: center; }
        }
      `}</style>
    </section>
  );
}
