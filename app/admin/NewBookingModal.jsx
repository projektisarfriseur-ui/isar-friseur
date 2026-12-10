'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAdminT } from './i18n';

const KNOWN = ['slot_unavailable', 'invalid_time', 'staff_not_eligible', 'invalid_input', 'invalid_services', 'forbidden'];

const todayLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// Owner/admin adds a booking taken by phone or at the desk. Free times come
// from the public availability API as suggestions; any time can be typed in,
// the server still checks working hours and overlaps.
export default function NewBookingModal({ prefill, onClose, onCreated }) {
  const { t, lang } = useAdminT();
  const [catalog, setCatalog] = useState(null);
  const [serviceIds, setServiceIds] = useState([]);
  const [staffId, setStaffId] = useState(prefill?.staffId ? String(prefill.staffId) : 'any');
  const [date, setDate] = useState(prefill?.date || todayLocal());
  const [time, setTime] = useState(prefill?.time || '');
  const [slots, setSlots] = useState(null);
  const [source, setSource] = useState('phone');
  const [cust, setCust] = useState({ first_name: '', last_name: '', phone: '', email: '', message: '' });
  const [notify, setNotify] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const firstRef = useRef(null);

  useEffect(() => {
    fetch('/api/booking/catalog').then(r => r.json()).then(setCatalog).catch(() => setError(t('new.err.failed')));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    firstRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const name = (s) => (lang === 'en' && s.name_en) || s.name_de;
  const stylists = useMemo(() => (catalog?.stylists || []).filter(st =>
    serviceIds.every(id => st.service_ids.includes(id))), [catalog, serviceIds]);
  useEffect(() => {
    if (staffId !== 'any' && catalog && !stylists.some(st => String(st.id) === staffId)) setStaffId('any');
  }, [stylists, staffId, catalog]);

  // Free times for the chosen day (suggestions only).
  useEffect(() => {
    if (!serviceIds.length || !date) { setSlots(null); return; }
    let alive = true;
    const q = new URLSearchParams({ date, serviceIds: serviceIds.join(','), staffId });
    fetch(`/api/booking/availability?${q}`).then(r => r.ok ? r.json() : { slots: [] })
      .then(j => { if (alive) setSlots(j.slots || []); }).catch(() => alive && setSlots([]));
    return () => { alive = false; };
  }, [date, serviceIds, staffId]);

  const toggle = (id) => setServiceIds(ids => ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id]);
  const set = (k) => (e) => setCust(c => ({ ...c, [k]: e.target.value }));
  const ready = serviceIds.length > 0 && date && /^\d{2}:\d{2}$/.test(time) && cust.first_name.trim() && cust.last_name.trim();

  async function submit(e) {
    e.preventDefault();
    if (!ready) return;
    setBusy(true); setError('');
    const r = await fetch('/api/staff/appointments', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ date, time, serviceIds, staffId, source, notify, customer: { ...cust, lang } }),
    });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setError(t(KNOWN.includes(j.error) ? `new.err.${j.error}` : 'new.err.failed')); return; }
    onCreated(j);
  }

  const groups = useMemo(() => {
    const m = new Map();
    for (const s of catalog?.services || []) {
      if (!m.has(s.group_key)) m.set(s.group_key, []);
      m.get(s.group_key).push(s);
    }
    return [...m.values()];
  }, [catalog]);

  return (
    <div className="cal-modal-overlay" onClick={onClose}>
      <div className="cal-modal nb-modal" role="dialog" aria-modal="true" aria-labelledby="nb-title" onClick={e => e.stopPropagation()}>
        <div className="cal-modal-bar" />
        <form onSubmit={submit} style={{ padding: 24, maxHeight: '85vh', overflowY: 'auto', display: 'grid', gap: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
            <h2 id="nb-title" style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 400, margin: 0 }}>{t('new.title')}</h2>
            <button type="button" className="cal-x" onClick={onClose} aria-label={t('common.close')}>×</button>
          </div>

          <fieldset className="nb-set">
            <legend className="cal-label">{t('new.source')}</legend>
            <div style={{ display: 'flex', gap: 8 }}>
              {['phone', 'walk_in'].map(s => (
                <button key={s} type="button" className="cal-act" aria-pressed={source === s} data-on={source === s} onClick={() => setSource(s)}>
                  {t(`source.${s}`)}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="nb-set">
            <legend className="cal-label">{t('new.services')}</legend>
            {!catalog && <p style={{ color: 'var(--fg-2)', margin: 0 }}>{t('common.loading')}</p>}
            <div className="nb-services">
              {groups.map((g, gi) => (
                <div key={gi} style={{ display: 'grid', gap: 2 }}>
                  {g.map(s => (
                    <label key={s.id} className="nb-svc" data-on={serviceIds.includes(s.id)}>
                      <input type="checkbox" checked={serviceIds.includes(s.id)} onChange={() => toggle(s.id)} />
                      <span style={{ flex: 1 }}>{name(s)}</span>
                      <span style={{ color: 'var(--fg-3)', fontSize: 12, whiteSpace: 'nowrap' }}>{s.duration_min} min</span>
                    </label>
                  ))}
                </div>
              ))}
            </div>
          </fieldset>

          <div className="nb-grid">
            <label className="nb-field">
              <span className="cal-label" style={{ margin: 0 }}>{t('new.stylist')}</span>
              <select className="cal-textarea" value={staffId} onChange={e => setStaffId(e.target.value)}>
                <option value="any">{t('new.any')}</option>
                {stylists.map(st => <option key={st.id} value={String(st.id)}>{st.name}</option>)}
              </select>
            </label>
            <label className="nb-field">
              <span className="cal-label" style={{ margin: 0 }}>{t('new.date')}</span>
              <input type="date" className="cal-textarea" value={date} min={todayLocal()} onChange={e => setDate(e.target.value)} required />
            </label>
            <label className="nb-field">
              <span className="cal-label" style={{ margin: 0 }}>{t('new.time')}</span>
              <input type="time" step={300} className="cal-textarea" value={time} onChange={e => setTime(e.target.value)} required />
            </label>
          </div>

          {serviceIds.length > 0 && slots && (
            <div>
              <div className="cal-label">{t('new.freeTimes')}</div>
              {slots.length === 0
                ? <p style={{ fontSize: 13, color: 'var(--fg-3)', margin: 0 }}>{t('new.noFree')}</p>
                : (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {slots.map(s => (
                      <button key={s} type="button" className="nb-slot" data-on={time === s} onClick={() => setTime(s)}>{s}</button>
                    ))}
                  </div>
                )}
            </div>
          )}

          <fieldset className="nb-set">
            <legend className="cal-label">{t('new.customer')}</legend>
            <div className="nb-grid two">
              <label className="nb-field"><span className="nb-sub">{t('new.first')}</span>
                <input ref={firstRef} className="cal-textarea" value={cust.first_name} onChange={set('first_name')} maxLength={80} required autoComplete="off" /></label>
              <label className="nb-field"><span className="nb-sub">{t('new.last')}</span>
                <input className="cal-textarea" value={cust.last_name} onChange={set('last_name')} maxLength={80} required autoComplete="off" /></label>
              <label className="nb-field"><span className="nb-sub">{t('new.phone')}</span>
                <input type="tel" className="cal-textarea" value={cust.phone} onChange={set('phone')} maxLength={32} autoComplete="off" /></label>
              <label className="nb-field"><span className="nb-sub">{t('new.email')}</span>
                <input type="email" className="cal-textarea" value={cust.email} onChange={set('email')} maxLength={200} autoComplete="off" /></label>
            </div>
            <label className="nb-field" style={{ marginTop: 10 }}><span className="nb-sub">{t('new.note')}</span>
              <textarea className="cal-textarea" rows={2} value={cust.message} onChange={set('message')} maxLength={500} /></label>
            {cust.email.trim() && (
              <label style={{ display: 'flex', gap: 8, fontSize: 13, color: 'var(--fg-2)', alignItems: 'center', marginTop: 10 }}>
                <input type="checkbox" checked={notify} onChange={e => setNotify(e.target.checked)} /> {t('new.notify')}
              </label>
            )}
          </fieldset>

          <div role="alert" aria-live="assertive" style={{ color: '#ff8c66', fontSize: 13, minHeight: 1 }}>{error}</div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
            <button type="button" className="cal-act" onClick={onClose}>{t('common.cancel')}</button>
            <button type="submit" className="cal-save" data-dirty={Boolean(ready)} disabled={busy || !ready}>{busy ? '…' : t('new.submit')}</button>
          </div>
          {!serviceIds.length && <p style={{ fontSize: 12, color: 'var(--fg-3)', margin: 0, textAlign: 'right' }}>{t('new.pickServices')}</p>}
        </form>
      </div>
    </div>
  );
}

export const newBookingCss = `
  .nb-modal { max-width: 620px; }
  .nb-set { border: 0; padding: 0; margin: 0; min-width: 0; }
  .nb-services { display: grid; gap: 10px; max-height: 260px; overflow-y: auto; padding-right: 4px; scrollbar-width: thin; }
  .nb-svc { display: flex; align-items: center; gap: 10px; min-height: 38px; padding: 0 10px; border-radius: 8px; font-size: 14px; cursor: pointer; }
  .nb-svc input { width: 16px; height: 16px; accent-color: var(--ghg-copper); flex-shrink: 0; }
  .nb-svc[data-on="true"] { background: rgba(224,102,47,0.12); }
  @media (hover: hover) and (pointer: fine) { .nb-svc:hover { background: rgba(255,255,255,0.06); } }
  .nb-grid { display: grid; grid-template-columns: 1.4fr 1fr 0.8fr; gap: 12px; }
  .nb-grid.two { grid-template-columns: 1fr 1fr; }
  .nb-field { display: grid; gap: 6px; min-width: 0; }
  .nb-sub { font-size: 12px; color: var(--fg-2); }
  .nb-modal select.cal-textarea, .nb-modal input.cal-textarea { min-height: 44px; }
  .nb-modal select.cal-textarea option { background: #0d0d0d; }
  .nb-slot { background: transparent; border: 1px solid rgba(255,255,255,0.22); color: var(--ghg-paper); border-radius: 7px; min-height: 36px; padding: 0 10px; font-size: 13px; font-weight: 600; font-variant-numeric: tabular-nums; cursor: pointer; }
  .nb-slot[data-on="true"], .nb-modal .cal-act[data-on="true"] { background: var(--ghg-copper); border-color: var(--ghg-copper); color: #fff; }
  .nb-slot:focus-visible, .nb-svc:focus-within { outline: 2px solid var(--ghg-copper); outline-offset: 2px; }
  @media (max-width: 560px) { .nb-grid, .nb-grid.two { grid-template-columns: 1fr; } }
`;
