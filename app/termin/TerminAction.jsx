'use client';
import { useState } from 'react';

const T = {
  de: {
    confirmQ: 'Kommst du zu deinem Termin?',
    cancelQ: 'Termin wirklich absagen?',
    confirmBtn: 'Ja, ich komme ✓',
    cancelBtn: 'Ja, Termin absagen',
    switchToCancel: 'Ich kann doch nicht kommen',
    switchToConfirm: 'Ich komme doch',
    confirmed: 'Danke! Wir freuen uns auf dich.',
    cancelled: 'Dein Termin ist abgesagt. Die Zeit ist wieder frei.',
    alreadyConfirmed: 'Du hast schon bestätigt. Bis bald!',
    busy: 'Einen Moment …',
    error: 'Das hat nicht geklappt. Bitte ruf uns an: 089 800 39 037',
    book: 'Neuen Termin buchen',
    date: 'Datum', time: 'Uhrzeit', service: 'Leistung', staff: 'Stylist:in',
  },
  en: {
    confirmQ: 'Are you coming to your appointment?',
    cancelQ: 'Really cancel your appointment?',
    confirmBtn: 'Yes, I’m coming ✓',
    cancelBtn: 'Yes, cancel appointment',
    switchToCancel: 'I can’t make it after all',
    switchToConfirm: 'I’m coming after all',
    confirmed: 'Thank you! See you soon.',
    cancelled: 'Your appointment is cancelled. The time is free again.',
    alreadyConfirmed: 'You already confirmed. See you soon!',
    busy: 'One moment …',
    error: 'That didn’t work. Please call us: 089 800 39 037',
    book: 'Book a new appointment',
    date: 'Date', time: 'Time', service: 'Service', staff: 'Stylist',
  },
};

export default function TerminAction({ token, initialAction, lang, alreadyConfirmed, details }) {
  const t = T[lang] || T.de;
  const [action, setAction] = useState(initialAction);
  const [state, setState] = useState(alreadyConfirmed && initialAction === 'confirm' ? 'alreadyConfirmed' : 'ask');
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    try {
      const res = await fetch('/api/booking/manage', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ t: token, action }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setState('error'); return; }
      setState(data.state === 'cancelled' ? 'cancelled' : 'confirmed');
    } catch {
      setState('error');
    } finally {
      setBusy(false);
    }
  }

  const done = state !== 'ask';
  const isCancel = action === 'cancel';

  return (
    <div style={{ textAlign: 'center' }}>
      <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 400, fontSize: 36, lineHeight: 1.15, margin: 0 }} aria-live="polite">
        {done ? t[state] : (isCancel ? t.cancelQ : t.confirmQ)}
      </h1>

      <dl style={{
        margin: '28px 0 0', padding: '6px 18px', textAlign: 'left',
        border: '1px solid var(--border)', display: 'grid', gridTemplateColumns: 'auto 1fr', columnGap: 18,
      }}>
        {[[t.date, details.day], [t.time, details.time], [t.service, details.services], [t.staff, details.staff]]
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <div key={k} style={{ display: 'contents' }}>
              <dt style={{ padding: '10px 0', color: 'var(--fg-2)', fontSize: 15 }}>{k}</dt>
              <dd style={{ padding: '10px 0', margin: 0, fontSize: 16 }}>{v}</dd>
            </div>
          ))}
      </dl>

      {!done && (
        <>
          <button
            type="button"
            onClick={submit}
            disabled={busy}
            className={isCancel ? 'btn-ghost' : 'btn'}
            style={{ marginTop: 28, width: '100%', minHeight: 60, fontSize: 18, justifyContent: 'center' }}
          >
            {busy ? t.busy : (isCancel ? t.cancelBtn : t.confirmBtn)}
          </button>
          <button
            type="button"
            onClick={() => setAction(isCancel ? 'confirm' : 'cancel')}
            disabled={busy}
            style={{ marginTop: 14, minHeight: 44, background: 'none', border: 0, color: 'var(--fg-2)', fontSize: 15, textDecoration: 'underline', textUnderlineOffset: 4, cursor: 'pointer' }}
          >
            {isCancel ? t.switchToConfirm : t.switchToCancel}
          </button>
        </>
      )}

      {(state === 'confirmed' || state === 'alreadyConfirmed') && (
        <button
          type="button"
          onClick={() => { setAction('cancel'); setState('ask'); }}
          style={{ marginTop: 22, minHeight: 44, background: 'none', border: 0, color: 'var(--fg-2)', fontSize: 15, textDecoration: 'underline', textUnderlineOffset: 4, cursor: 'pointer' }}
        >
          {t.switchToCancel}
        </button>
      )}

      {state === 'cancelled' && (
        <a href="/booking" className="btn" style={{ marginTop: 28, display: 'inline-block' }}>{t.book}</a>
      )}
    </div>
  );
}
