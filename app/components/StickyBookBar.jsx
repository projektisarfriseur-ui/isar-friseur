'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useLang } from '../lib/i18n';
import { SALON } from '../lib/salon';

// Mobile-only bottom bar (brief 1.3). Hidden on /booking (own sticky bar) and
// /admin. On pages with a hero it appears once the hero has scrolled away.
export default function StickyBookBar() {
  const { t } = useLang();
  const pathname = usePathname() || '/';
  const hidden = pathname.startsWith('/booking') || pathname.startsWith('/admin');
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (hidden) return;
    const hero = document.getElementById('top');
    if (!hero) { setVisible(true); return; }
    const io = new IntersectionObserver(([e]) => setVisible(!e.isIntersecting), { threshold: 0 });
    io.observe(hero);
    return () => io.disconnect();
  }, [hidden, pathname]);

  if (hidden) return null;

  return (
    <div className={`sticky-book${visible ? ' is-visible' : ''}`} aria-hidden={!visible}>
      <a href="/booking" className="btn sticky-book-main" tabIndex={visible ? 0 : -1}>{t('cta.book')}</a>
      <a
        href={SALON.phoneHref}
        className="sticky-book-call"
        aria-label={t('cta.callAria')}
        tabIndex={visible ? 0 : -1}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>
        </svg>
      </a>
      <style>{`
        .sticky-book { display: none; }
        @media (max-width: 767px) {
          .sticky-book {
            display: flex; gap: 10px;
            position: fixed; left: 0; right: 0; bottom: 0; z-index: 40;
            padding: 10px 16px calc(10px + env(safe-area-inset-bottom));
            min-height: 56px;
            background: rgba(15, 13, 12, 0.96);
            backdrop-filter: blur(10px);
            border-top: 1px solid var(--border);
            transform: translateY(110%);
            transition: transform 260ms cubic-bezier(0.23, 1, 0.32, 1);
          }
          .sticky-book.is-visible { transform: none; }
          .sticky-book-main { flex: 1; text-align: center; display: flex; align-items: center; justify-content: center; }
          .sticky-book-call {
            width: 52px; min-height: 48px; flex-shrink: 0;
            display: flex; align-items: center; justify-content: center;
            border: 1px solid rgba(255, 255, 255, 0.5); color: var(--fg);
          }
          body { padding-bottom: calc(76px + env(safe-area-inset-bottom)); }
        }
        @media (max-width: 767px) and (prefers-reduced-motion: reduce) {
          .sticky-book { transition: none; }
        }
      `}</style>
    </div>
  );
}
