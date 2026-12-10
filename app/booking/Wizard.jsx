'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useLang } from '../lib/i18n';
import { PEOPLE, findPerson } from '../lib/people';
import { SALON, HOURS, CLOSED_DATES, formatDuration } from '../lib/salon';

const GROUP_LABELS = {
  women:      { de: 'DAMEN', en: 'WOMEN' },
  color:      { de: 'FARBE', en: 'COLOUR' },
  highlights: { de: 'STRÄHNEN & BALAYAGE', en: 'HIGHLIGHTS & BALAYAGE' },
  men:        { de: 'HERREN', en: 'MEN' },
  care:       { de: 'PFLEGE & SONSTIGES', en: 'CARE & MORE' },
};

// Left the team (brief 2.7) or hidden on the website until a photo exists.
// Removing them from booking.staff happens in migration 0007.
const HIDDEN_STAFF = new Set(['haji', 'sascha', 'dezho', ...PEOPLE.filter(p => p.hidden).map(p => p.slug)]);

const ROUTE_URL = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${SALON.street}, ${SALON.zip} München`)}`;

function fmtDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// 'YYYY-MM-DD' -> 'DD.MM.YYYY'
function displayDate(v) {
  if (!v) return '';
  const [y, m, d] = v.split('-');
  return `${d}.${m}.${y}`;
}

// ISO instant -> { weekday, date: 'DD.MM.YYYY', time: 'HH:MM' } in the salon's timezone
function zonedParts(iso, tz, lang) {
  const locale = lang === 'de' ? 'de-DE' : 'en-GB';
  const parts = Object.fromEntries(new Intl.DateTimeFormat(locale, {
    timeZone: tz, weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date(iso)).map(p => [p.type, p.value]));
  return { weekday: parts.weekday, date: `${parts.day}.${parts.month}.${parts.year}`, time: `${parts.hour}:${parts.minute}` };
}

const isSalonOpenDay = (d) => Boolean(HOURS[d.getDay()]) && !CLOSED_DATES.includes(fmtDate(d));

const priceText = (s, lang) => s.is_fixed_price ? `${s.price_from} €` : `${lang === 'de' ? 'ab' : 'from'} ${s.price_from} €`;

const STORE_KEY = 'isar_booking_v2';

const ERROR_TEXT = {
  slot_unavailable: { de: 'Diese Zeit ist gerade vergeben worden. Bitte wähle eine andere.', en: 'That time was just taken. Please pick another one.' },
  hold_expired: { de: 'Die Reservierung ist abgelaufen. Bitte wähle die Zeit erneut.', en: 'Your reservation expired. Please pick the time again.' },
  policy_min_notice: { de: 'Diese Zeit ist zu kurzfristig für eine Online-Buchung. Ruf uns gern an.', en: 'That time is too soon to book online. Please give us a call.' },
  policy_horizon: { de: 'So weit im Voraus können wir noch nicht buchen.', en: 'We cannot book that far ahead yet.' },
  invalid_input: { de: 'Bitte prüfe Name und E-Mail.', en: 'Please check your name and email.' },
  too_many_holds: { de: 'Zu viele Versuche. Bitte warte einen Moment.', en: 'Too many attempts. Please wait a moment.' },
};
const errText = (code, lang) => ERROR_TEXT[code]?.[lang] || (lang === 'de' ? 'Etwas ist schiefgelaufen. Bitte versuch es noch einmal.' : 'Something went wrong. Please try again.');

function newKey() {
  return (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

// .ics for the confirmation screen (brief 3.7)
function icsFile({ startIso, minutes, reference, staffName, lang }) {
  const stamp = (ms) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const start = new Date(startIso).getTime();
  const end = start + minutes * 60000;
  const title = lang === 'de' ? `Friseurtermin bei ${staffName} – Isar Friseur` : `Hair appointment with ${staffName} – Isar Friseur`;
  const esc = (s) => String(s).replace(/([,;\\])/g, '\\$1');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Isar Friseur//Booking//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${reference}@isar-friseur.de`,
    `DTSTAMP:${stamp(Date.now())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${esc(title)}`,
    `LOCATION:${esc(`Isar Friseur, ${SALON.street}, ${SALON.zip} München`)}`,
    `DESCRIPTION:${esc(`${lang === 'de' ? 'Buchungsnummer' : 'Reference'} ${reference} · ${SALON.phone}`)}`,
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
}

// "Add to Google Calendar" link: opens Google Calendar with the event filled in.
function googleCalendarUrl({ startIso, minutes, reference, staffName, lang }) {
  const stamp = (ms) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/.d{3}/, '');
  const start = new Date(startIso).getTime();
  const q = new URLSearchParams({
    action: 'TEMPLATE',
    text: lang === 'de' ? `Friseurtermin bei ${staffName} – Isar Friseur` : `Hair appointment with ${staffName} – Isar Friseur`,
    dates: `${stamp(start)}/${stamp(start + minutes * 60000)}`,
    location: `Isar Friseur, ${SALON.street}, ${SALON.zip} München`,
    details: `${lang === 'de' ? 'Buchungsnummer' : 'Reference'} ${reference} · ${SALON.phone}`,
    ctz: 'Europe/Berlin',
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}

function timeGroup(hhmm) {
  const h = Number(hhmm.slice(0, 2));
  return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
}
const TIME_GROUPS = [
  ['morning', { de: 'Vormittag', en: 'Morning' }],
  ['afternoon', { de: 'Nachmittag', en: 'Afternoon' }],
  ['evening', { de: 'Abend', en: 'Evening' }],
];

export default function Wizard() {
  const { lang } = useLang();
  const de = lang === 'de';
  const [step, setStep] = useState(1);
  const [services, setServices] = useState([]);
  const [stylists, setStylists] = useState([]);
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [stylistId, setStylistId] = useState('any');
  const [date, setDate] = useState('');
  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [monthDays, setMonthDays] = useState(null);   // { 'YYYY-MM-DD': freeSlotCount }
  const [time, setTime] = useState('');
  const [form, setForm] = useState({ first_name: '', last_name: '', phone: '', email: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(null);
  const [error, setError] = useState('');
  const [hold, setHold] = useState(null);        // { holdId, expiresAt, staff }
  const [holding, setHolding] = useState(false);
  const [slotsVersion, setSlotsVersion] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const idemKey = useRef(null);                  // one key per confirmation attempt (SCH-13)
  const deepLink = useRef(null);                 // { service, stylist } from the URL
  const [monthCursor, setMonthCursor] = useState(() => {
    const d = new Date(); d.setDate(1); d.setHours(12, 0, 0, 0); return d;
  });
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    fetch('/api/booking/catalog').then(r => r.json()).then(d => {
      setServices(d.services || []);
      setStylists((d.stylists || []).filter(st => !HIDDEN_STAFF.has(st.slug || findPerson(st.name)?.slug)));
    }).catch(() => {}).finally(() => setCatalogLoaded(true));
  }, []);

  // Restore saved progress, unless the URL carries a deep link (brief 3.2):
  // /booking?service=<slug> and/or /booking?stylist=<slug> start a fresh booking.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const service = params.get('service');
    const stylist = params.get('stylist');
    if (service || stylist) {
      deepLink.current = { service, stylist };
    } else {
      try {
        const raw = localStorage.getItem(STORE_KEY);
        if (raw) {
          const s = JSON.parse(raw);
          // Resume at most at the stylist step, so the choice of stylist is always seen again.
          if (s.step) setStep(Math.min(s.step, 2));
          if (Array.isArray(s.selectedIds)) setSelectedIds(s.selectedIds);
          if (s.stylistId) setStylistId(s.stylistId);
          if (s.date) setDate(s.date);
          if (s.time) setTime(s.time);
          if (s.form) setForm(f => ({ ...f, ...s.form }));
          if (s.monthCursor) { const d = new Date(s.monthCursor); if (!isNaN(d.getTime())) setMonthCursor(d); }
        }
      } catch {}
    }
    setHydrated(true);
  }, []);

  // Saved progress may point at services that no longer exist (menu changed in
  // migration 0007) or at stylists who left: drop those, restart if nothing is left.
  const validated = useRef(false);
  useEffect(() => {
    if (!hydrated || !catalogLoaded || validated.current) return;
    validated.current = true;
    const known = new Set(services.map(s => s.id));
    const kept = selectedIds.filter(id => known.has(id));
    if (kept.length !== selectedIds.length) setSelectedIds(kept);
    if (!kept.length) setStep(1);
    if (stylistId !== 'any' && !stylists.some(st => String(st.id) === stylistId)) setStylistId('any');
  }, [hydrated, catalogLoaded, services, stylists, selectedIds, stylistId]);

  // Apply the deep link once the catalogue is there.
  useEffect(() => {
    const dl = deepLink.current;
    if (!dl || !catalogLoaded) return;
    deepLink.current = null;
    const svc = dl.service && services.find(s => s.slug === dl.service);
    const st = dl.stylist && stylists.find(x => (x.slug || findPerson(x.name)?.slug) === dl.stylist);
    if (svc) setSelectedIds([svc.id]);
    if (st) setStylistId(String(st.id));
    // A service link opens the stylist step (preselected if the link names one);
    // a stylist-only link starts with the services.
    if (svc) setStep(2);
  }, [catalogLoaded, services, stylists]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        step, selectedIds, stylistId, date, time, form,
        monthCursor: monthCursor.toISOString(),
      }));
    } catch {}
  }, [hydrated, step, selectedIds, stylistId, date, time, form, monthCursor]);

  const grouped = useMemo(() => {
    const g = {};
    for (const s of services) {
      g[s.group_key] = g[s.group_key] || [];
      g[s.group_key].push(s);
    }
    return g;
  }, [services]);

  const chosen = services.filter(s => selectedIds.includes(s.id));
  const totalDur = chosen.reduce((sum, s) => sum + s.duration_min, 0);
  const totalFrom = chosen.reduce((sum, s) => sum + s.price_from, 0);
  const allFixed = chosen.every(s => s.is_fixed_price);
  const priceLabel = chosen.length === 0 ? ''
    : allFixed ? `${totalFrom} €` : `${de ? 'ab' : 'from'} ${totalFrom} €`;

  // Only stylists who perform every chosen service (brief 3.3)
  const eligible = useMemo(() => stylists.filter(st =>
    !st.service_ids || selectedIds.every(id => st.service_ids.includes(id))), [stylists, selectedIds]);
  const chosenStylist = stylists.find(st => String(st.id) === stylistId) || null;

  useEffect(() => {
    if (!catalogLoaded || stylistId === 'any') return;
    if (!eligible.some(st => String(st.id) === stylistId)) setStylistId('any');
  }, [catalogLoaded, eligible, stylistId]);

  const serviceKey = selectedIds.join(',');
  const monthKey = `${monthCursor.getFullYear()}-${String(monthCursor.getMonth() + 1).padStart(2, '0')}`;

  // Month overview for the calendar dots (brief 3.4)
  useEffect(() => {
    if (step !== 3 || !serviceKey) return;
    let alive = true;
    setMonthDays(null);
    const q = new URLSearchParams({ month: monthKey, serviceIds: serviceKey, staffId: stylistId });
    fetch(`/api/booking/availability/month?${q}`)
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (alive) setMonthDays(d?.days || {}); })
      .catch(() => { if (alive) setMonthDays({}); });
    return () => { alive = false; };
  }, [step, monthKey, serviceKey, stylistId, slotsVersion]);

  useEffect(() => {
    if (!date || !serviceKey) { setSlots([]); return; }
    let alive = true;
    setSlotsLoading(true);
    const q = new URLSearchParams({ date, serviceIds: serviceKey, staffId: stylistId });
    fetch(`/api/booking/availability?${q}`)
      .then(r => r.json())
      .then(d => { if (alive) { setSlots(d.slots || []); setSlotsLoading(false); } })
      .catch(() => { if (alive) { setSlots([]); setSlotsLoading(false); } });
    return () => { alive = false; };
  }, [date, serviceKey, stylistId, slotsVersion]);

  // Any change to the chosen slot invalidates the current hold.
  useEffect(() => { setHold(null); idemKey.current = null; }, [date, time, serviceKey, stylistId]);

  // Hold countdown (brief 3.6)
  useEffect(() => {
    if (!hold) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [hold]);
  const holdLeftMs = hold ? new Date(hold.expiresAt).getTime() - now : 0;

  async function reserve() {
    setHolding(true); setError('');
    const r = await fetch('/api/booking/holds', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ date, time, serviceIds: selectedIds, staffId: stylistId }),
    }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    setHolding(false);
    if (!r || !r.ok) {
      setError(errText(j.error, lang));
      if (j.error === 'slot_unavailable') { setTime(''); setSlotsVersion(v => v + 1); }
      return null;
    }
    setHold(j);
    setNow(Date.now());
    idemKey.current = newKey();
    return j;
  }

  async function goToDetails() {
    if (await reserve()) setStep(4);
  }

  const today = useMemo(() => {
    const d = new Date(); d.setHours(0, 0, 0, 0); return d;
  }, []);

  async function submit(e) {
    e?.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError('');
    let current = hold;
    if (!current || new Date(current.expiresAt).getTime() <= Date.now()) {
      current = await reserve();
      if (!current) { setSubmitting(false); return; }
    }
    const body = JSON.stringify({
      first_name: form.first_name, last_name: form.last_name,
      phone: form.phone, email: form.email, message: form.message,
      lang,
    });
    // Retry once on a dropped connection with the SAME key: the server returns
    // the original booking instead of creating a second one (UX-07).
    let r, j;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        r = await fetch(`/api/booking/holds/${current.holdId}/confirm`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'idempotency-key': idemKey.current },
          body,
        });
        j = await r.json().catch(() => ({}));
        break;
      } catch {
        if (attempt === 1) { setSubmitting(false); setError(errText('network', lang)); return; }
      }
    }
    setSubmitting(false);
    if (!r.ok) {
      setError(errText(j.error, lang));
      if (j.error === 'hold_expired' || j.error === 'hold_not_found') { setHold(null); }
      return;
    }
    try { localStorage.removeItem(STORE_KEY); } catch {}
    setDone({ ...j, minutes: totalDur });
  }

  if (done) {
    const wp = zonedParts(done.start, done.timezone || 'Europe/Berlin', lang);
    const when = `${wp.weekday}, ${wp.date}`;
    const ics = `data:text/calendar;charset=utf-8,${encodeURIComponent(icsFile({
      startIso: done.start, minutes: done.minutes || 60, reference: done.reference, staffName: done.staff.name, lang,
    }))}`;
    return (
      <div className="container" role="status" style={{ textAlign: 'center', maxWidth: 640, paddingTop: 80, paddingBottom: 80 }}>
        <div style={{ fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: 14, letterSpacing: '0.1em', color: 'var(--ghg-copper)' }}>
          {de ? 'TERMIN GEBUCHT' : 'APPOINTMENT BOOKED'}
        </div>
        <h1 className="section-heading" style={{ marginTop: 18 }}>{when}</h1>
        <p style={{ color: 'var(--fg-2)', marginTop: 8, fontSize: 20 }}>
          {de ? `${wp.time} Uhr bei ${done.staff.name}` : `${wp.time} with ${done.staff.name}`}
        </p>
        <p style={{ color: 'var(--fg-2)', marginTop: 12 }}>
          {de ? 'Buchungsnummer ' : 'Reference '}
          <strong style={{ color: 'var(--ghg-paper)', letterSpacing: '0.08em' }}>{done.reference}</strong>
        </p>
        <p style={{ color: 'var(--fg-2)', marginTop: 12, fontSize: 16 }}>
          {de ? 'Du erhältst eine Bestätigung per E-Mail.' : 'You will get a confirmation by email.'}
        </p>
        <p style={{ color: 'var(--fg-2)', marginTop: 12, fontSize: 16 }}>
          {SALON.street}, {SALON.zip} {de ? 'München' : 'Munich'}
        </p>
        <p style={{ color: 'var(--fg-2)', marginTop: 12, fontSize: 15 }}>
          {de
            ? 'Kostenlose Stornierung bis 24 Stunden vor dem Termin – am besten telefonisch unter 089 800 39 037 oder über den Link in der Bestätigungs-E-Mail.'
            : 'Free cancellation up to 24 hours before your appointment – ideally by phone on 089 800 39 037, or via the link in your confirmation email.'}
        </p>
        <div style={{ marginTop: 28, display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <a className="btn" target="_blank" rel="noopener noreferrer" href={googleCalendarUrl({
            startIso: done.start, minutes: done.minutes || 60, reference: done.reference, staffName: done.staff.name, lang,
          })}>
            {de ? 'In Google Kalender eintragen' : 'Add to Google Calendar'}
          </a>
          <a className="btn-ghost" href={ics} download={`isar-friseur-${done.reference}.ics`}>
            {de ? 'Apple / Outlook' : 'Apple / Outlook'}
          </a>
          <a className="btn-ghost" href={ROUTE_URL} target="_blank" rel="noopener noreferrer">
            {de ? 'Route planen' : 'Get directions'} ↗
          </a>
        </div>
      </div>
    );
  }

  const stepCanOpen = (n) => n < step && n <= 3;

  return (
    <div className="container" style={{ maxWidth: 980 }}>
      <Steps step={step} lang={lang} onGo={(n) => stepCanOpen(n) && setStep(n)} canOpen={stepCanOpen}/>

      {/* STEP 1: SERVICE */}
      {step === 1 && (
        <div>
          <h2 className="section-heading">{de ? 'Wähle deine Leistungen.' : 'Pick your services.'}</h2>
          <div className="copper-rule"/>
          {!catalogLoaded ? <ServiceSkeleton/> : Object.keys(GROUP_LABELS).map(gk => grouped[gk] && (
            <div key={gk} style={{ marginBottom: 36 }}>
              <h3 style={{ fontFamily: 'var(--font-body)', fontSize: 14, fontWeight: 600, letterSpacing: '0.1em', color: 'var(--ghg-copper)', margin: '0 0 12px', textTransform: 'uppercase' }}>
                {GROUP_LABELS[gk][lang]}
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(260px, 100%), 1fr))', gap: 10 }}>
                {grouped[gk].map(s => {
                  const sel = selectedIds.includes(s.id);
                  return (
                    <button key={s.id} type="button" aria-pressed={sel}
                      onClick={() => setSelectedIds(sel ? selectedIds.filter(id => id !== s.id) : [...selectedIds, s.id])}
                      className="bk-choice"
                      style={{
                        textAlign: 'left',
                        background: sel ? 'var(--btn-bg)' : 'transparent',
                        color: sel ? '#fff' : 'var(--ghg-paper)',
                        border: `1px solid ${sel ? 'var(--btn-bg)' : 'rgba(255,255,255,0.18)'}`,
                        padding: '16px 20px',
                        cursor: 'pointer',
                      }}>
                      <div style={{ fontFamily: 'var(--font-display)', fontSize: 21, fontWeight: 400, lineHeight: 1.25 }}>{de ? s.name_de : s.name_en}</div>
                      <div style={{ display: 'flex', gap: 16, fontSize: 15, color: sel ? 'rgba(255,255,255,0.9)' : 'var(--fg-2)', marginTop: 6 }}>
                        <span>{priceText(s, lang)}</span>
                        <span>{formatDuration(s.duration_min, lang)}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          <SummaryBar lang={lang} chosen={chosen} totalDur={totalDur} priceLabel={priceLabel}>
            <button className="btn" disabled={!selectedIds.length} onClick={() => setStep(2)}>
              {de ? 'Weiter' : 'Next'}
            </button>
          </SummaryBar>
        </div>
      )}

      {/* STEP 2: STYLIST */}
      {step === 2 && (
        <div>
          <h2 className="section-heading">{de ? 'Bei wem möchtest du buchen?' : 'Who would you like to book with?'}</h2>
          <div className="copper-rule"/>
          <p style={{ maxWidth: 720, fontSize: 16, color: 'var(--fg-2)', marginBottom: 28, lineHeight: 1.6 }}>
            {de
              ? 'Hier siehst du alle, die deine gewählten Leistungen machen. Mit „Egal" bekommst du die meisten freien Zeiten.'
              : 'These are everyone who does your chosen services. “No preference” gives you the most free times.'}
          </p>
          <div className="stylist-grid" role="radiogroup" aria-label={de ? 'Stylist:in' : 'Stylist'}>
            <StylistCard
              active={stylistId === 'any'}
              onClick={() => setStylistId('any')}
              name={de ? 'Egal' : 'No preference'}
              subtitle={de ? 'Wer gerade frei ist' : 'Whoever is free'}
              placeholder="✶"
              lang={lang}
            />
            {eligible.map(st => {
              const person = findPerson(st.slug) || findPerson(st.name);
              const photo = person?.photo || st.photo_url || null;
              return (
                <StylistCard key={st.id}
                  active={stylistId === String(st.id)}
                  onClick={() => setStylistId(String(st.id))}
                  name={st.name}
                  subtitle={person ? (person.role[lang] || person.role.de) : null}
                  photo={photo}
                  slug={person?.slug || null}
                  lang={lang}
                />
              );
            })}
          </div>
          <SummaryBar lang={lang} chosen={chosen} totalDur={totalDur} priceLabel={priceLabel}>
            <button className="btn-ghost" onClick={() => setStep(1)}>{de ? 'Zurück' : 'Back'}</button>
            <button className="btn" onClick={() => setStep(3)}>{de ? 'Weiter' : 'Next'}</button>
          </SummaryBar>
        </div>
      )}

      {/* STEP 3: DATE + TIME */}
      {step === 3 && (
        <div>
          <h2 className="section-heading">{de ? 'Wann passt es?' : 'When works for you?'}</h2>
          <div className="copper-rule"/>
          <p style={{ fontSize: 16, color: 'var(--fg-2)', margin: '0 0 24px' }}>
            {de ? 'Stylist:in: ' : 'Stylist: '}
            <strong style={{ color: 'var(--fg)', fontWeight: 600 }}>{chosenStylist ? chosenStylist.name : (de ? 'Egal – wer frei ist' : 'No preference')}</strong>
            {' · '}
            <button type="button" onClick={() => setStep(2)} style={{ background: 'none', border: 0, padding: '10px 0', color: 'var(--ghg-paper)', textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer', font: 'inherit' }}>
              {de ? 'ändern' : 'change'}
            </button>
          </p>
          <Calendar
            lang={lang}
            today={today}
            monthCursor={monthCursor}
            setMonthCursor={setMonthCursor}
            monthDays={monthDays}
            value={date}
            onChange={(v) => { setDate(v); setTime(''); }}
          />

          {date && (
            <div aria-live="polite">
              <h3 style={{ fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: 14, letterSpacing: '0.1em', color: 'var(--fg-2)', margin: '0 0 12px', textTransform: 'uppercase' }}>
                {de ? `Freie Zeiten am ${displayDate(date)}` : `Free times on ${displayDate(date)}`}
              </h3>
              {slotsLoading
                ? <SlotSkeleton/>
                : slots.length === 0
                  ? <div style={{ color: 'var(--fg-2)', fontSize: 16, maxWidth: 560 }}>
                      {chosenStylist
                        ? (de
                          ? `Bei ${chosenStylist.name} ist an diesem Tag nichts frei. Wähle einen anderen Tag oder `
                          : `${chosenStylist.name} has nothing free that day. Pick another day or `)
                        : (de ? 'An diesem Tag ist nichts frei. Bitte wähle einen anderen Tag.' : 'Nothing free that day. Please pick another day.')}
                      {chosenStylist && (
                        <button type="button" onClick={() => setStylistId('any')} style={{ background: 'none', border: 0, padding: 0, color: 'var(--ghg-paper)', textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer', font: 'inherit' }}>
                          {de ? '„Egal" (wer frei ist)' : '“No preference”'}
                        </button>
                      )}
                      {chosenStylist && '.'}
                    </div>
                  : TIME_GROUPS.map(([key, label]) => {
                      const group = slots.filter(s => timeGroup(s) === key);
                      if (!group.length) return null;
                      return (
                        <div key={key} role="group" aria-label={label[lang]} style={{ marginBottom: 18 }}>
                          <div style={{ fontSize: 14, color: 'var(--fg-2)', marginBottom: 8 }}>{label[lang]}</div>
                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                            {group.map(s => {
                              const sel = time === s;
                              return (
                                <button key={s} type="button" onClick={() => setTime(s)} className="tnum bk-slot"
                                  aria-pressed={sel}
                                  aria-label={de ? `${s} Uhr am ${displayDate(date)}` : `${s} on ${displayDate(date)}`}
                                  style={{
                                    background: sel ? 'var(--btn-bg)' : 'transparent',
                                    color: sel ? '#fff' : 'var(--ghg-paper)',
                                    border: `1px solid ${sel ? 'var(--btn-bg)' : 'rgba(255,255,255,0.18)'}`,
                                  }}>{s}</button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })
              }
            </div>
          )}
          {error && <div role="alert" style={{ color: '#ff8c66', fontSize: 15, marginTop: 12 }}>{error}</div>}

          <SummaryBar lang={lang} chosen={chosen} totalDur={totalDur} priceLabel={priceLabel}>
            <button className="btn-ghost" onClick={() => setStep(2)}>{de ? 'Zurück' : 'Back'}</button>
            <button className="btn" disabled={!date || !time || holding} onClick={goToDetails} aria-busy={holding}>
              {holding ? <><Spinner/> {de ? 'Termin wird reserviert …' : 'Reserving your time …'}</> : (de ? 'Weiter' : 'Next')}
            </button>
          </SummaryBar>
        </div>
      )}

      {/* STEP 4: DETAILS */}
      {step === 4 && (
        <form onSubmit={submit} method="post">
          <h2 className="section-heading">{de ? 'Deine Daten.' : 'Your details.'}</h2>
          <div className="copper-rule"/>
          <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 50, alignItems: 'start' }} className="bk-grid">
            <div style={{ display: 'grid', gap: 16 }}>
              <div className="bk-names" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <label className="field">
                  <span className="field-label">{de ? 'Vorname' : 'First name'}</span>
                  <input autoComplete="given-name" value={form.first_name} onChange={e => setForm({ ...form, first_name: e.target.value })} required/>
                </label>
                <label className="field">
                  <span className="field-label">{de ? 'Nachname' : 'Last name'}</span>
                  <input autoComplete="family-name" value={form.last_name} onChange={e => setForm({ ...form, last_name: e.target.value })} required/>
                </label>
              </div>
              <label className="field">
                <span className="field-label">{de ? 'E-Mail' : 'Email'}</span>
                <input type="email" inputMode="email" autoComplete="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required/>
              </label>
              <label className="field">
                <span className="field-label">{de ? 'Telefon (optional)' : 'Phone (optional)'}</span>
                <input type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })}/>
              </label>
              <label className="field">
                <span className="field-label">{de ? 'Nachricht (optional)' : 'Message (optional)'}</span>
                <textarea value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} style={{ minHeight: 110, resize: 'vertical' }}/>
              </label>
              <p style={{ fontSize: 15, color: 'var(--fg-2)', lineHeight: 1.5, margin: 0 }}>
                {de ? 'Wie wir deine Daten verwenden, steht in unserer ' : 'How we use your data is explained in our '}
                <a href="/privacy" target="_blank" rel="noopener" style={{ color: 'var(--fg)', textDecoration: 'underline', textUnderlineOffset: 3 }}>
                  {de ? 'Datenschutzerklärung' : 'privacy policy'}
                </a>.
              </p>
              {error && <div role="alert" style={{ color: '#ff8c66', fontSize: 15 }}>{error}</div>}
            </div>

            <aside className="bk-aside" style={{ background: 'rgba(255,255,255,0.04)', padding: 22, border: '1px solid rgba(255,255,255,0.1)' }}>
              <div style={{ fontFamily: 'var(--font-body)', fontWeight: 600, fontSize: 13, letterSpacing: '0.1em', color: 'var(--fg-2)', marginBottom: 14 }}>
                {de ? 'ZUSAMMENFASSUNG' : 'SUMMARY'}
              </div>
              {hold?.staff && (
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, marginBottom: 14 }}>
                  {stylistId === 'any'
                    ? (de ? `${hold.staff.name} hat Zeit für dich.` : `${hold.staff.name} has time for you.`)
                    : (de ? `Bei ${hold.staff.name}` : `With ${hold.staff.name}`)}
                </div>
              )}
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 6 }}>
                {chosen.map(s => (
                  <li key={s.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, gap: 8 }}>
                    <span>{de ? s.name_de : s.name_en}</span>
                    <span style={{ color: 'var(--fg-2)', whiteSpace: 'nowrap' }}>{priceText(s, lang)}</span>
                  </li>
                ))}
              </ul>
              <div style={{ height: 1, background: 'rgba(255,255,255,0.12)', margin: '14px 0' }}/>
              <div style={{ fontSize: 15, color: 'var(--fg-2)', display: 'grid', gap: 6 }}>
                <div>{displayDate(date)}, {time}{de ? ' Uhr' : ''} · {formatDuration(totalDur, lang)}</div>
                <div style={{ color: 'var(--ghg-copper)', fontWeight: 600 }}>{priceLabel}</div>
                <div>{de ? 'Bezahlung vor Ort mit Karte oder bar.' : 'Pay at the salon by card or cash.'}</div>
                <div>{de ? 'Du erhältst eine Bestätigung per E-Mail.' : 'You will get a confirmation by email.'}</div>
                <div>{de
                  ? 'Kostenlose Stornierung bis 24 Stunden vor dem Termin – am besten telefonisch unter 089 800 39 037 oder über den Link in der Bestätigungs-E-Mail.'
                  : 'Free cancellation up to 24 hours before your appointment – ideally by phone on 089 800 39 037, or via the link in your confirmation email.'}</div>
                {hold && (
                  <div className="tnum" role="timer" aria-live="off" style={{ marginTop: 6, fontSize: 14, color: holdLeftMs < 60000 ? '#ff8c66' : 'var(--fg-3)' }}>
                    {holdLeftMs > 0
                      ? `${de ? 'Für dich reserviert: noch ' : 'Held for you: '}${Math.floor(holdLeftMs / 60000)}:${String(Math.floor(holdLeftMs / 1000) % 60).padStart(2, '0')} ${de ? 'Min.' : 'min'}`
                      : (de ? 'Reservierung abgelaufen – beim Buchen versuchen wir es erneut.' : 'Reservation expired – we will try again when you book.')}
                  </div>
                )}
              </div>
            </aside>
          </div>
          <SummaryBar lang={lang} chosen={chosen} totalDur={totalDur} priceLabel={priceLabel}>
            <button type="button" className="btn-ghost" onClick={() => setStep(3)}>{de ? 'Zurück' : 'Back'}</button>
            <button type="submit" className="btn" disabled={submitting || !form.first_name || !form.last_name || !form.email} aria-busy={submitting}>
              {submitting ? <><Spinner/> {de ? 'Termin wird gebucht …' : 'Booking …'}</> : (de ? 'Termin buchen' : 'Book appointment')}
            </button>
          </SummaryBar>
        </form>
      )}

      <style>{`
        .bk-choice { transition: background-color 200ms var(--e-out), border-color 200ms var(--e-out); }
        .bk-slot { min-width: 76px; min-height: 44px; padding: 8px 14px; font-size: 16px; cursor: pointer; transition: background-color 200ms var(--e-out), border-color 200ms var(--e-out); }
        .stylist-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(220px, 100%), 1fr)); gap: 12px; }
        .bk-aside { position: sticky; top: 100px; }
        @keyframes bk-pulse { 0%, 100% { opacity: 0.5; } 50% { opacity: 0.9; } }
        .bk-skel { background: rgba(255,255,255,0.07); animation: bk-pulse 1.4s ease-in-out infinite; }
        @keyframes bk-spin { to { transform: rotate(360deg); } }
        .bk-spin { display: inline-block; width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.4); border-top-color: #fff; border-radius: 50%; animation: bk-spin 800ms linear infinite; vertical-align: -2px; }
        @media (prefers-reduced-motion: reduce) { .bk-skel, .bk-spin { animation: none; } .bk-choice, .bk-slot { transition: none; } }
        @media (max-width: 900px) { .bk-grid { grid-template-columns: 1fr !important; gap: 28px !important; } .bk-aside { position: static; } }
        @media (max-width: 480px) { .bk-names { grid-template-columns: 1fr !important; } }
      `}</style>
    </div>
  );
}

function Spinner() {
  return <span className="bk-spin" aria-hidden="true"/>;
}

function ServiceSkeleton() {
  return (
    <div aria-hidden="true">
      {[0, 1].map(g => (
        <div key={g} style={{ marginBottom: 36 }}>
          <div className="bk-skel" style={{ width: 120, height: 14, marginBottom: 14 }}/>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(260px, 100%), 1fr))', gap: 10 }}>
            {[0, 1, 2, 3].map(i => <div key={i} className="bk-skel" style={{ height: 82 }}/>)}
          </div>
        </div>
      ))}
    </div>
  );
}

function SlotSkeleton() {
  return (
    <div aria-hidden="true" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      {Array.from({ length: 8 }).map((_, i) => <div key={i} className="bk-skel" style={{ width: 76, height: 44 }}/>)}
    </div>
  );
}

function Steps({ step, lang, onGo, canOpen }) {
  const labels = lang === 'de'
    ? ['Leistung', 'Stylist', 'Zeit', 'Details']
    : ['Service', 'Stylist', 'Time', 'Details'];
  const progress = ((step - 1) / (labels.length - 1)) * 100;
  return (
    <nav className="bk-steps" aria-label={lang === 'de' ? 'Buchungsschritte' : 'Booking steps'} style={{ marginBottom: 48 }}>
      <style>{`
        .bk-step-btn { background: none; border: 0; padding: 0; min-height: 44px; font: inherit; color: inherit; text-align: left; }
        .bk-step-btn:not(:disabled) { cursor: pointer; text-decoration: underline; text-decoration-color: rgba(255,255,255,0.3); text-underline-offset: 6px; }
        @media (max-width: 560px) {
          .bk-steps { margin-bottom: 32px !important; }
          .bk-step-label { letter-spacing: 0.06em !important; }
          .bk-step-check { display: none; }
        }
      `}</style>
      <ol style={{
        listStyle: 'none', margin: '0 0 10px', padding: 0,
        display: 'grid', gridTemplateColumns: `repeat(${labels.length}, 1fr)`, gap: 14,
      }}>
        {labels.map((l, i) => {
          const n = i + 1;
          const active = n === step;
          const done = n < step;
          return (
            <li key={l} aria-current={active ? 'step' : undefined} style={{
              color: active ? 'var(--ghg-copper)' : done ? 'var(--ghg-paper)' : 'rgba(255,255,255,0.6)',
            }}>
              <button type="button" className="bk-step-btn" disabled={!canOpen(n)} onClick={() => onGo(n)}>
                <span className="bk-step-label" style={{
                  fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 600,
                  letterSpacing: '0.1em', textTransform: 'uppercase',
                }}>{done && <span className="bk-step-check" aria-hidden="true">✓ </span>}{l}</span>
              </button>
            </li>
          );
        })}
      </ol>
      <div style={{ position: 'relative', height: 2, background: 'rgba(255,255,255,0.10)' }}>
        <div style={{
          position: 'absolute', top: 0, left: 0, bottom: 0,
          width: `${progress}%`,
          background: 'var(--ghg-copper)',
          transition: 'width 320ms var(--e-brand)',
        }}/>
      </div>
    </nav>
  );
}

// Compact card (brief 3.3): small round photo next to the name.
function StylistCard({ active, onClick, name, photo, placeholder, lang, slug, subtitle }) {
  return (
    <div
      role="radio"
      aria-checked={active}
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } }}
      style={{
        display: 'flex', alignItems: 'center', gap: 14,
        cursor: 'pointer', color: 'var(--ghg-paper)', padding: 14, minHeight: 92,
        border: `1px solid ${active ? 'var(--ghg-copper)' : 'rgba(255,255,255,0.14)'}`,
        boxShadow: active ? 'inset 0 0 0 1px var(--ghg-copper)' : 'none',
        background: active ? 'rgba(224,102,47,0.08)' : 'transparent',
        transition: 'border-color 200ms var(--e-out), background-color 200ms var(--e-out)',
      }}>
      <div style={{
        width: 64, height: 64, flexShrink: 0, borderRadius: '50%', overflow: 'hidden',
        background: photo ? '#1a1410' : 'linear-gradient(135deg, #1a1410, #5a3220)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: 'var(--ghg-copper)', fontFamily: 'var(--font-display)', fontSize: 28,
      }}>
        {photo
          ? <img src={photo} alt="" width={64} height={64} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}/>
          : (placeholder ?? (name ? name[0] : '?'))}
      </div>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontFamily: 'var(--font-display)', fontWeight: 400, fontSize: 22, lineHeight: 1.15 }}>{name}</div>
        {subtitle && <div style={{ marginTop: 2, fontSize: 14, color: 'var(--fg-2)' }}>{subtitle}</div>}
        {slug && (
          <Link
            href={`/team/${slug}?from=booking`}
            onClick={(e) => e.stopPropagation()}
            style={{ display: 'inline-block', marginTop: 4, fontSize: 14, color: 'var(--fg-2)', textDecoration: 'underline', textUnderlineOffset: 3 }}
          >
            {lang === 'de' ? 'Profil ansehen' : 'View profile'}
          </Link>
        )}
      </div>
    </div>
  );
}

function Calendar({ lang, today, monthCursor, setMonthCursor, monthDays, value, onChange }) {
  const locale = lang === 'de' ? 'de-DE' : 'en-GB';
  const year = monthCursor.getFullYear();
  const month = monthCursor.getMonth();
  const monthLabel = monthCursor.toLocaleDateString(locale, { month: 'long', year: 'numeric' });

  const firstDay = new Date(year, month, 1);
  const startWeekday = (firstDay.getDay() + 6) % 7; // Mon=0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
  while (cells.length % 7 !== 0) cells.push(null);

  const dowLabels = lang === 'de'
    ? ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']
    : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  function shift(delta) {
    const d = new Date(monthCursor); d.setMonth(d.getMonth() + delta); setMonthCursor(d);
  }

  const minMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const canPrev = monthCursor > minMonth;
  const navBtn = {
    background: 'transparent', border: '1px solid rgba(255,255,255,0.22)',
    width: 44, height: 44, fontFamily: 'var(--font-body)', fontSize: 18,
  };

  return (
    <div style={{ maxWidth: 520, marginBottom: 36 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
        <button type="button" onClick={() => canPrev && shift(-1)} disabled={!canPrev}
          aria-label={lang === 'de' ? 'Vorheriger Monat' : 'Previous month'}
          style={{ ...navBtn, color: canPrev ? 'var(--ghg-paper)' : 'rgba(255,255,255,0.25)', cursor: canPrev ? 'pointer' : 'not-allowed' }}>‹</button>
        <div aria-live="polite" style={{ fontFamily: 'var(--font-display)', fontSize: 22, color: 'var(--ghg-paper)', textTransform: 'capitalize' }}>{monthLabel}</div>
        <button type="button" onClick={() => shift(1)}
          aria-label={lang === 'de' ? 'Nächster Monat' : 'Next month'}
          style={{ ...navBtn, color: 'var(--ghg-paper)', cursor: 'pointer' }}>›</button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6, marginBottom: 8 }} aria-hidden="true">
        {dowLabels.map(l => (
          <div key={l} style={{
            textAlign: 'center', fontFamily: 'var(--font-body)', fontWeight: 600,
            fontSize: 13, letterSpacing: '0.08em', textTransform: 'uppercase',
            color: 'var(--fg-2)', padding: '6px 0',
          }}>{l}</div>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
        {cells.map((d, i) => {
          if (!d) return <div key={i}/>;
          const v = fmtDate(d);
          const sel = value === v;
          const past = d < today;
          const closed = !isSalonOpenDay(d);
          const count = monthDays ? monthDays[v] : undefined;
          // Fully booked = we know the day and it has 0 free start times.
          const full = !past && !closed && monthDays != null && (count === 0 || count === undefined);
          const free = count > 0;
          const disabled = past || closed || full;
          const isToday = d.getTime() === today.getTime();
          const long = d.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });
          const status = closed
            ? (lang === 'de' ? 'geschlossen' : 'closed')
            : past ? (lang === 'de' ? 'vergangen' : 'past')
            : full ? (count === 0 ? (lang === 'de' ? 'ausgebucht' : 'fully booked') : (lang === 'de' ? 'nicht online buchbar' : 'not bookable online'))
            : free ? (lang === 'de' ? 'freie Zeiten' : 'free times') : '';
          return (
            <button
              key={v}
              type="button"
              onClick={() => !disabled && onChange(v)}
              disabled={disabled}
              aria-pressed={sel}
              aria-label={status ? `${long}, ${status}` : long}
              style={{
                position: 'relative',
                aspectRatio: '1 / 1', minHeight: 40,
                background: sel ? 'var(--btn-bg)' : 'transparent',
                color: sel ? '#fff' : disabled ? 'rgba(255,255,255,0.28)' : 'var(--ghg-paper)',
                border: `1px solid ${sel ? 'var(--btn-bg)' : isToday ? 'var(--ghg-copper)' : disabled ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.18)'}`,
                fontFamily: 'var(--font-body)', fontSize: 16, fontWeight: 500,
                textDecoration: full && count === 0 ? 'line-through' : 'none',
                cursor: disabled ? 'not-allowed' : 'pointer',
                padding: 0,
              }}>
              {d.getDate()}
              {free && !sel && (
                <span aria-hidden="true" style={{
                  position: 'absolute', left: '50%', bottom: '16%', transform: 'translateX(-50%)',
                  width: 5, height: 5, borderRadius: '50%', background: '#3FB37F',
                }}/>
              )}
            </button>
          );
        })}
      </div>
      <div style={{ marginTop: 12, display: 'flex', gap: 18, flexWrap: 'wrap', fontSize: 14, color: 'var(--fg-2)' }}>
        <span><span aria-hidden="true" style={{ display: 'inline-block', width: 6, height: 6, borderRadius: '50%', background: '#3FB37F', marginRight: 8, verticalAlign: 2 }}/>{lang === 'de' ? 'freie Zeiten' : 'free times'}</span>
        <span>{lang === 'de' ? 'Sonntag geschlossen' : 'Closed on Sundays'}</span>
        {monthDays == null && <span>{lang === 'de' ? 'Verfügbarkeit wird geladen …' : 'Loading availability …'}</span>}
      </div>
    </div>
  );
}

function SummaryBar({ lang, chosen, totalDur, priceLabel, children }) {
  return (
    <div className="bk-summary" style={{
      marginTop: 36, display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      gap: 14, flexWrap: 'wrap',
    }}>
      <div style={{ fontSize: 15, color: 'var(--fg-2)', display: 'flex', gap: 14, flexWrap: 'wrap' }}>
        {chosen.length === 0
          ? <span>{lang === 'de' ? 'Noch keine Leistung gewählt' : 'No service selected yet'}</span>
          : <>
              <span>{chosen.length} {lang === 'de' ? (chosen.length === 1 ? 'Leistung' : 'Leistungen') : (chosen.length === 1 ? 'service' : 'services')}</span>
              <span>{formatDuration(totalDur, lang)}</span>
              <span style={{ color: 'var(--ghg-copper)' }}>{priceLabel}</span>
            </>}
      </div>
      <div className="bk-summary-actions" style={{ display: 'flex', gap: 10 }}>{children}</div>
      <style>{`
        /* Sticky summary (brief 3.1): always reachable at the bottom of the viewport */
        .bk-summary {
          position: sticky; bottom: 0; z-index: 20;
          padding: 16px 0 calc(16px + env(safe-area-inset-bottom));
          background: rgba(10, 10, 10, 0.96);
          backdrop-filter: blur(10px);
          border-top: 1px solid rgba(255,255,255,0.1);
        }
        .bk-summary-actions > button { display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
        @media (max-width: 640px) {
          .bk-summary { margin-left: -20px; margin-right: -20px; padding-left: 20px; padding-right: 20px; }
          .bk-summary-actions { width: 100%; }
          .bk-summary-actions > button { flex: 1; min-height: 48px; }
        }
      `}</style>
    </div>
  );
}
