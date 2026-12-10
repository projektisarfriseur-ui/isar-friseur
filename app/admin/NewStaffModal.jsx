'use client';
import { useEffect, useRef, useState } from 'react';
import { useAdminT } from './i18n';

// German role -> English, so the owner usually types the role only once.
const ROLES = [
  ['Friseur', 'Stylist'],
  ['Friseurin', 'Stylist'],
  ['Friseurmeister', 'Master Stylist'],
  ['Friseurmeisterin', 'Master Stylist'],
  ['Barber', 'Barber'],
  ['Auszubildende:r', 'Apprentice'],
];

export default function NewStaffModal({ onClose, onCreated }) {
  const { t } = useAdminT();
  const [form, setForm] = useState({ name: '', title_de: '', title_en: '', bio_de: '', bio_en: '', bookable: true });
  const [showEn, setShowEn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const nameRef = useRef(null);

  useEffect(() => {
    nameRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    if (!form.name.trim()) return;
    setBusy(true); setError('');
    const titleEn = form.title_en.trim() || ROLES.find(([de]) => de === form.title_de.trim())?.[1] || '';
    const r = await fetch('/api/staff/team', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...form, title_en: titleEn }),
    });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setError(t(['invalid_input', 'forbidden'].includes(j.error) ? `staffNew.err.${j.error}` : 'staffNew.err.failed')); return; }
    onCreated(j.staff);
  }

  return (
    <div className="cal-modal-overlay" onClick={onClose}>
      <div className="cal-modal" role="dialog" aria-modal="true" aria-labelledby="ns-title" onClick={e => e.stopPropagation()}>
        <div className="cal-modal-bar" />
        <form onSubmit={submit} style={{ padding: 24, maxHeight: '85vh', overflowY: 'auto', display: 'grid', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
            <h2 id="ns-title" style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 400, margin: 0 }}>{t('staffNew.title')}</h2>
            <button type="button" className="cal-x" onClick={onClose} aria-label={t('common.close')}>×</button>
          </div>

          <label className="nb-field"><span className="cal-label" style={{ margin: 0 }}>{t('staffNew.name')}</span>
            <input ref={nameRef} className="cal-textarea" value={form.name} onChange={set('name')} maxLength={60} required autoComplete="off" style={{ minHeight: 44 }} /></label>

          <label className="nb-field"><span className="cal-label" style={{ margin: 0 }}>{t('staffNew.role')}</span>
            <input className="cal-textarea" list="ns-roles" value={form.title_de} onChange={set('title_de')} maxLength={60} autoComplete="off" style={{ minHeight: 44 }} />
            <datalist id="ns-roles">{ROLES.map(([de]) => <option key={de} value={de} />)}</datalist>
          </label>

          <label className="nb-field"><span className="cal-label" style={{ margin: 0 }}>{t('staffNew.bio')}</span>
            <textarea className="cal-textarea" rows={3} value={form.bio_de} onChange={set('bio_de')} maxLength={600} placeholder={t('staffNew.bioPlaceholder')} /></label>

          {!showEn ? (
            <button type="button" className="cal-viewas" onClick={() => setShowEn(true)}>+ English</button>
          ) : (
            <>
              <label className="nb-field"><span className="cal-label" style={{ margin: 0 }}>{t('staffNew.roleEn')}</span>
                <input className="cal-textarea" value={form.title_en} onChange={set('title_en')} maxLength={60} autoComplete="off" style={{ minHeight: 44 }} /></label>
              <label className="nb-field"><span className="cal-label" style={{ margin: 0 }}>{t('staffNew.bioEn')}</span>
                <textarea className="cal-textarea" rows={3} value={form.bio_en} onChange={set('bio_en')} maxLength={600} /></label>
            </>
          )}

          <label style={{ display: 'flex', gap: 8, fontSize: 14, alignItems: 'center' }}>
            <input type="checkbox" checked={form.bookable} onChange={e => setForm(f => ({ ...f, bookable: e.target.checked }))} style={{ width: 16, height: 16, accentColor: 'var(--ghg-copper)' }} />
            {t('staffNew.bookable')}
          </label>
          <p style={{ fontSize: 12, color: 'var(--fg-3)', margin: 0, lineHeight: 1.5 }}>{t('staffNew.hint')}</p>

          <div role="alert" aria-live="assertive" style={{ color: '#ff8c66', fontSize: 13 }}>{error}</div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button type="button" className="cal-act" onClick={onClose}>{t('common.cancel')}</button>
            <button type="submit" className="cal-save" data-dirty={Boolean(form.name.trim())} disabled={busy || !form.name.trim()}>{busy ? '…' : t('staffNew.submit')}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
