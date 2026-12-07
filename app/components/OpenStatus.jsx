'use client';
import { useEffect, useState } from 'react';
import { useLang } from '../lib/i18n';
import { openStatus, statusText } from '../lib/openStatus';

const DOT = { open: '#3FB37F', soon: '#E8B53C', closed: '#E0564B' };

// Client-only: a cached/static page must never show a stale status, so nothing
// renders on the server and the state is re-evaluated every 60 s.
export default function OpenStatus({ style }) {
  const { lang } = useLang();
  const [status, setStatus] = useState(null);

  useEffect(() => {
    const tick = () => setStatus(openStatus());
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, []);

  if (!status) return <span className="open-pill is-pending" style={style} aria-hidden="true"/>;
  const { label, detail } = statusText(status, lang);

  return (
    <span className="open-pill" style={style}>
      <span aria-hidden="true" className="open-dot" style={{ background: DOT[status.state] }}/>
      <strong>{label}</strong>
      {detail && <span className="open-detail"> · {detail}</span>}
    </span>
  );
}
