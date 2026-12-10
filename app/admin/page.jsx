'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import deLocale from '@fullcalendar/core/locales/de';
import enGbLocale from '@fullcalendar/core/locales/en-gb';
import AdminShell from './AdminShell';
import { useMe } from './useMe';
import { useAdminT } from './i18n';
import PaymentBox, { METHOD_ICON } from './PaymentBox';
import HistoryPanel from './HistoryPanel';
import NewBookingModal, { newBookingCss } from './NewBookingModal';
import NewStaffModal from './NewStaffModal';

const STATUS = {
  pending_approval: { color: '#f7b955' },
  confirmed: { color: '#6aa6ff' },
  arrived: { color: '#4fd1c5' },
  completed: { color: '#3FB37F' }, // Done = the whole card turns green
  no_show: { color: '#9aa0a6' },
  cancelled: { color: '#ff8c66' },
};

// One accent per stylist so the boss can tell calendars apart at a glance.
// Muted, earthy tones that sit with the dark ink + copper admin palette.
const STAFF_COLORS = ['#c98a68', '#8fa3bf', '#9bb08f', '#d4b98c', '#b39bbf', '#86aaa6', '#c9959f', '#a8a77e'];

const AFTER_START = new Set(['arrived', 'no_show', 'completed']);

const NEXT_ACTIONS = {
  pending_approval: [['confirmed', 'act.confirm', true]],
  confirmed: [['arrived', 'act.arrived'], ['no_show', 'act.no_show'], ['cancelled', 'act.cancel']],
  arrived: [['completed', 'act.completed'], ['cancelled', 'act.cancel', true]],
  completed: [['arrived', 'act.fixArrived', true]],
  no_show: [['confirmed', 'act.fixConfirmed', true]],
  cancelled: [],
};

const euro = (minor, estimate, t, locale) => minor == null ? '-'
  : `${estimate ? `${t('appt.from')} ` : ''}${(minor / 100).toLocaleString(locale, { minimumFractionDigits: minor % 100 ? 2 : 0 })} €`;

const serviceName = (item, lang) => (lang === 'en' && item.name_en) || item.name_de;

export default function AdminCalendarPage() {
  const [meKey, setMeKey] = useState(0);
  const me = useMe(meKey);
  const { t, lang } = useAdminT();
  const calRef = useRef(null);
  const [staffFilter, setStaffFilter] = useState('');
  const [showCancelled, setShowCancelled] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const [histKey, setHistKey] = useState(0);
  const [newBooking, setNewBooking] = useState(null);   // null | { date?, time?, staffId? }
  const [newStaff, setNewStaff] = useState(false);
  const [toast, setToast] = useState('');
  useEffect(() => { if (!toast) return; const id = setTimeout(() => setToast(''), 5000); return () => clearTimeout(id); }, [toast]);
  // ?as=<staffId>: boss previews the panel exactly as that employee sees it.
  // Display only — the boss stays signed in as themselves (no password, no
  // session switch); the server still applies the boss's own permissions.
  const [asId, setAsId] = useState(null);
  useEffect(() => { setAsId(new URLSearchParams(window.location.search).get('as')); }, []);
  const viewAs = me?.user?.isAdmin && asId ? me.staff.find(s => String(s.id) === asId) || null : null;
  const view = useMemo(() => (viewAs
    ? { ...me, user: { ...me.user, isAdmin: false, isOwner: false, name: viewAs.name, staffId: viewAs.id }, staff: [viewAs] }
    : me), [me, viewAs]);
  const effectiveFilter = viewAs ? String(viewAs.id) : staffFilter;

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 760px)');
    const on = () => setNarrow(mq.matches);
    on(); mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  const colorOf = useMemo(() => {
    const map = new Map((me?.staff || []).map((s, i) => [s.id, STAFF_COLORS[i % STAFF_COLORS.length]]));
    return (id) => map.get(id) || '#ffffff';
  }, [me]);
  const nameOf = useCallback((id) => me?.staff.find(s => s.id === id)?.name || '-', [me]);

  const fetchEvents = useCallback(async (info, success, failure) => {
    setLoading(true);
    try {
      const q = new URLSearchParams({ from: info.start.toISOString(), to: info.end.toISOString() });
      if (effectiveFilter) q.set('staffId', effectiveFilter);
      if (showCancelled) q.set('cancelled', '1');
      const r = await fetch(`/api/staff/appointments?${q}`);
      if (r.status === 401) { window.location.href = '/admin/login'; return; }
      const { appointments = [] } = await r.json();
      success(appointments.map(a => {
        const staffId = a.items[0]?.staff_id;
        const meta = STATUS[a.status] || STATUS.confirmed;
        const accent = a.status === 'completed' ? STATUS.completed.color : (view?.user?.isAdmin ? colorOf(staffId) : meta.color);
        const dim = a.status === 'cancelled' || a.status === 'no_show';
        return {
          id: a.id,
          start: a.starts_at,
          end: a.ends_at,
          title: `${a.first_name} ${a.last_name}`,
          backgroundColor: dim ? hexToRgba(accent, 0.22) : accent,
          borderColor: dim ? hexToRgba(accent, 0.6) : accent,
          textColor: dim ? '#fff' : readableOn(accent),
          classNames: dim ? ['cal-evt-dim'] : [],
          extendedProps: { appt: a, staffId },
        };
      }));
    } catch (e) {
      failure(e);
    } finally {
      setLoading(false);
    }
  }, [effectiveFilter, showCancelled, colorOf, view]);

  const refetch = useCallback(() => calRef.current?.getApi().refetchEvents(), []);

  // New online bookings appear without reloading (30 s, only while visible).
  useEffect(() => {
    const iv = setInterval(() => { if (document.visibilityState === 'visible') refetch(); }, 30000);
    return () => clearInterval(iv);
  }, [refetch]);

  useEffect(() => { refetch(); }, [effectiveFilter, showCancelled, refetch]);

  const openViewAs = (id) => {
    const u = new URL(window.location.href);
    if (id) u.searchParams.set('as', String(id)); else u.searchParams.delete('as');
    window.history.replaceState(null, '', u);
    setAsId(id ? String(id) : null);
  };

  if (!me) return <AdminShell me={null}><p style={{ color: 'var(--fg-2)' }}>{t('common.loading')}</p></AdminShell>;

  const isBoss = view.user.isAdmin;
  const canAddStaff = me.user.isOwner && !viewAs;
  const picked = isBoss && staffFilter ? me.staff.find(s => String(s.id) === staffFilter) : null;
  // Click on an empty slot: new appointment at that time (boss only).
  const onDateClick = (info) => {
    if (!isBoss) return;
    const d = info.date;
    const pad = (n) => String(n).padStart(2, '0');
    setNewBooking({
      date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
      time: info.allDay ? '' : `${pad(d.getHours())}:${pad(d.getMinutes())}`,
      staffId: staffFilter || undefined,
    });
  };
  return (
    <AdminShell me={me} wide viewAs={viewAs} onExitViewAs={() => openViewAs(null)}
      headerAction={isBoss ? (
        <button type="button" className="cal-new" onClick={() => setNewBooking({ staffId: staffFilter || undefined })}>
          <span aria-hidden="true">+</span> {t('new.btn')}
        </button>
      ) : null}>
      <style>{calendarCss + newBookingCss}</style>
      <div className={`cal-layout${isBoss ? ' side-hist' : ''}`}>
      <aside className="cal-side">
        {canAddStaff && (
          <button type="button" className="cal-new" onClick={() => setNewStaff(true)}>
            <span aria-hidden="true">+</span> {t('staffNew.add')}
          </button>
        )}
        {isBoss && (
          <StaffSelect staff={me.staff} value={staffFilter} onChange={setStaffFilter} colorOf={colorOf} t={t} />
        )}
        {picked && (
          <button type="button" className="cal-viewas" onClick={() => openViewAs(picked.id)}>
            {t('cal.viewAs', { name: picked.name })} →
          </button>
        )}
        <label className="cal-toggle">
          <input type="checkbox" checked={showCancelled} onChange={e => setShowCancelled(e.target.checked)} />
          {t('cal.showCancelled')}
        </label>
        {isBoss && <HistoryPanel refreshKey={histKey} onDeleted={refetch} />}
      </aside>

      <div className="cal-scroll" style={{ position: 'relative', minWidth: 0 }}>
        {loading && <div className="cal-loading" aria-live="polite"><span className="cal-spinner" /> {t('cal.loadingEvents')}</div>}
        <FullCalendar
          key={narrow ? 'narrow' : 'wide'}
          ref={calRef}
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          locale={lang === 'en' ? enGbLocale : deLocale}
          firstDay={1}
          initialView={narrow ? 'timeGridDay' : 'timeGridWeek'}
          headerToolbar={narrow
            ? { left: 'prev,next', center: 'title', right: 'today' }
            : { left: 'timeGridDay,timeGridWeek,dayGridMonth', center: 'title', right: 'prev,next today' }}
          events={fetchEvents}
          eventClick={(info) => setSelectedId(info.event.id)}
          dateClick={onDateClick}
          eventContent={(arg) => renderEvent(arg, isBoss, nameOf, t, lang)}
          height="auto"
          nowIndicator
          // Opening hours: Mon–Fri 9–19, Sat 9–17, Sun closed (Sat after 17:00 is shaded).
          slotMinTime="09:00:00"
          slotMaxTime="19:00:00"
          businessHours={[
            { daysOfWeek: [1, 2, 3, 4, 5], startTime: '09:00', endTime: '19:00' },
            { daysOfWeek: [6], startTime: '09:00', endTime: '17:00' },
          ]}
          scrollTime="09:00:00"
          allDaySlot={false}
          hiddenDays={[0]}
          eventDisplay="block"
          slotEventOverlap={false}
          eventMinHeight={34}
          dayMaxEvents={4}
        />
      </div>
      </div>

      {selectedId && (
        <AppointmentModal
          id={selectedId}
          me={view}
          nameOf={nameOf}
          actorName={me.user.staffId ? nameOf(me.user.staffId) : null}
          onClose={() => setSelectedId(null)}
          onChanged={() => { refetch(); setHistKey(k => k + 1); }}
        />
      )}

      {newBooking && (
        <NewBookingModal
          prefill={newBooking}
          onClose={() => setNewBooking(null)}
          onCreated={(res) => {
            setNewBooking(null);
            calRef.current?.getApi().gotoDate(res.start);
            refetch(); setHistKey(k => k + 1);
            setToast(t('new.done', { ref: res.reference }));
          }}
        />
      )}
      {newStaff && (
        <NewStaffModal
          onClose={() => setNewStaff(false)}
          onCreated={(st) => { setNewStaff(false); setMeKey(k => k + 1); setToast(t('staffNew.done', { name: st.name })); }}
        />
      )}
      {toast && <div role="status" className="cal-toast">{toast}</div>}
    </AdminShell>
  );
}

// Collapsible single-choice stylist picker: the trigger shows the current
// choice; the list slides open below it and closes again after a pick.
function StaffSelect({ staff, value, onChange, colorOf, t }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const current = staff.find(s => String(s.id) === value);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (!rootRef.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const pick = (v) => { onChange(v); setOpen(false); };
  const opts = [{ v: '', label: t('cal.all'), color: null }, ...staff.map(s => ({ v: String(s.id), label: s.name, color: colorOf(s.id) }))];

  return (
    <div ref={rootRef} className="cal-select" data-open={open}>
      <span className="cal-select-label">{t('cal.filter')}</span>
      <button type="button" className="cal-select-trigger" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        <span className="cal-dot" style={{ background: current ? colorOf(current.id) : 'transparent', borderColor: current ? colorOf(current.id) : 'rgba(255,255,255,0.4)' }} />
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{current ? current.name : t('cal.all')}</span>
        <span className="cal-chevron" aria-hidden="true">▾</span>
      </button>
      <div className="cal-select-panel" inert={!open}>
        <ul role="listbox" aria-label={t('cal.filter')} className="cal-select-list">
          {opts.map(o => {
            const sel = o.v === value;
            return (
              <li key={o.v || 'all'} role="option" aria-selected={sel}>
                <button type="button" className="cal-select-opt" data-selected={sel} onClick={() => pick(o.v)}>
                  <span className="cal-dot" style={{ background: o.color || 'transparent', borderColor: o.color || 'rgba(255,255,255,0.4)' }} />
                  <span>{o.label}</span>
                  {sel && <span aria-hidden="true" style={{ marginLeft: 'auto', color: 'var(--ghg-copper)', fontWeight: 700 }}>✓</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}


// "Vom Kunden abgesagt" when the customer cancelled via the e-mail link.
const statusText = (appt, t) =>
  appt.status === 'cancelled' && appt.cancelled_by_customer ? t('status.cancelledByCustomer') : t(`status.${appt.status}`);
const customerConfirmed = (appt) => appt.status === 'confirmed' && Boolean(appt.customer_confirmed_at);

function renderEvent(arg, isBoss, nameOf, t, lang) {
  const { appt, staffId } = arg.event.extendedProps;
  const meta = STATUS[appt.status];
  // Short slots (< 35 min in day/week view) put time + name on one line so
  // nothing is cut off; the status pill always sits in the top row, right side.
  // Week view: colour + start time + a check when done. Full details on hover / click.
  if (arg.view.type === 'timeGridWeek') {
    const done = appt.status === 'completed';
    const [from, to] = (arg.timeText || '').split(/ [-–] /);
    const pay = appt.payment_method;
    const tip = `${arg.timeText}, ${arg.event.title}${isBoss ? `, ${nameOf(staffId)}` : ''}, ${appt.items.map(i => serviceName(i, lang)).join(', ')}`;
    return (
      <div className="cal-evt cal-evt-week" title={tip}>
        <span className="cal-evt-time">
          <span>{from}</span>{to && <> - <span>{to}</span></>}
        </span>
        <span className="cal-evt-wstatus">
          {done ? '✓ ' : ''}{customerConfirmed(appt) ? t('appt.customerConfirmed') : statusText(appt, t)}
          {pay && <span className="cal-evt-wpay">, {METHOD_ICON[pay]} {t(`pay.method.${pay}`)}</span>}
        </span>
      </div>
    );
  }
  const minutes = arg.event.end ? (arg.event.end - arg.event.start) / 60000 : 60;
  const short = arg.view.type.startsWith('timeGrid') && minutes < 35;
  const status = appt.status !== 'confirmed' ? (
    <span className="cal-evt-status">
      <span style={{ width: 7, height: 7, borderRadius: '50%', background: meta?.color }} />
      {statusText(appt, t)}
    </span>
  ) : customerConfirmed(appt) && (
    <span className="cal-evt-status" style={{ color: '#3FB37F' }}>{t('appt.customerConfirmed')}</span>
  );
  const sub = (
    <div className="cal-evt-sub">
      {isBoss ? `${nameOf(staffId)}: ` : ''}{appt.items.map(i => serviceName(i, lang)).join(', ')}
    </div>
  );
  if (short) {
    return (
      <div className="cal-evt cal-evt-short">
        <div className="cal-evt-top">
          {arg.timeText ? <span className="cal-evt-time">{arg.timeText}</span> : <span />}
          {status}
        </div>
        <div className="cal-evt-name">{arg.event.title}</div>
      </div>
    );
  }
  return (
    <div className="cal-evt">
      <div className="cal-evt-top">
        {arg.timeText ? <span className="cal-evt-time">{arg.timeText}</span> : <span />}
        {status}
      </div>
      <div className="cal-evt-name">{arg.event.title}</div>
      {sub}
    </div>
  );
}

function AppointmentModal({ id, me, nameOf, actorName, onClose, onChanged }) {
  const [appt, setAppt] = useState(null);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState(null);   // status awaiting a reason
  const [reason, setReason] = useState('');
  const [notify, setNotify] = useState(true);
  const [note, setNote] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const closeRef = useRef(null);
  const { t, lang, locale } = useAdminT();

  const load = useCallback(async () => {
    const r = await fetch(`/api/staff/appointments/${id}`);
    if (!r.ok) { setError(t('appt.err.load')); return; }
    setAppt((await r.json()).appointment);
  }, [id]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  async function setStatus(status) {
    setBusy(true); setError(''); setInfo('');
    const notifyNow = status === 'cancelled' && notify && Boolean(appt.email);
    const r = await fetch(`/api/staff/appointments/${id}`, {
      method: 'PATCH', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ status, version: appt.version, reason: reason || undefined, notifyCustomer: notifyNow }),
    });
    setBusy(false);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      const known = ['stale_version', 'reason_required', 'forbidden', 'invalid_transition'];
      setError(t(known.includes(j.error) ? `appt.err.${j.error}` : 'appt.err.save'));
      if (j.error === 'stale_version') load();
      return;
    }
    setPending(null); setReason('');
    if (notifyNow) {
      if (j.emailSent) setInfo(t('cancel.sent', { email: appt.email }));
      else setError(t('cancel.mailFailed'));
    }
    await load();
    onChanged();
  }

  async function addNote(e) {
    e.preventDefault();
    if (!note.trim()) return;
    setBusy(true);
    const r = await fetch(`/api/staff/appointments/${id}/notes`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ body: note }),
    });
    setBusy(false);
    if (r.ok) { setNote(''); load(); onChanged(); } else setError(t('appt.err.note'));
  }

  async function deleteAppt() {
    setBusy(true); setError('');
    const r = await fetch(`/api/staff/appointments/${id}`, { method: 'DELETE' });
    setBusy(false);
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      setError(t(j.error === 'forbidden' ? 'del.err.forbidden' : 'del.err.failed'));
      return;
    }
    onChanged();
    onClose();
  }

  const meta = appt ? STATUS[appt.status] : null;
  // Arrived / no-show / done only once the appointment has started (a client
  // booked for next week cannot have "not shown up" yet).
  const started = appt ? new Date(appt.starts_at).getTime() <= Date.now() : false;
  const actions = appt ? (NEXT_ACTIONS[appt.status] || [])
    .filter(([, , adminOnly]) => !adminOnly || me.user.isAdmin)
    .filter(([status]) => started || !AFTER_START.has(status)) : [];
  const fmt = (iso, opts) => new Date(iso).toLocaleString(locale, { timeZone: me.timezone, ...opts });

  return (
    <div className="cal-modal-overlay" onClick={onClose}>
      <div className="cal-modal" role="dialog" aria-modal="true" aria-labelledby="appt-title" onClick={e => e.stopPropagation()}>
        <div className="cal-modal-bar" />
        <div style={{ padding: 24, maxHeight: '85vh', overflowY: 'auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <h2 id="appt-title" style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 400, margin: 0 }}>
                {appt ? `${appt.first_name} ${appt.last_name}` : t('appt.fallbackTitle')}
              </h2>
              {meta && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 8, fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: meta.color }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: meta.color }} />{statusText(appt, t)}, #{appt.reference}
                </span>
              )}
              {appt && customerConfirmed(appt) && (
                <div style={{ marginTop: 6, fontSize: 13, fontWeight: 600, color: '#3FB37F' }}>{t('appt.customerConfirmed')}</div>
              )}
            </div>
            <button ref={closeRef} className="cal-x" onClick={onClose} aria-label={t('common.close')}>×</button>
          </div>

          {!appt && !error && <p style={{ color: 'var(--fg-2)' }}>{t('common.loading')}</p>}
          {appt && (
            <>
              <div className="cal-rows">
                <Row label={t('appt.date')} value={fmt(appt.starts_at, { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })} />
                <Row label={t('appt.time')} value={`${fmt(appt.starts_at, { hour: '2-digit', minute: '2-digit' })} - ${fmt(appt.ends_at, { hour: '2-digit', minute: '2-digit' })}`} />
                <Row label={t('appt.stylist')} value={nameOf(appt.items[0]?.staff_id)} />
                <Row label={t('appt.services')} value={appt.items.map(i => `${serviceName(i, lang)} (${i.duration_min} min)`).join(', ')} />
                <Row label={t('appt.price')} value={euro(appt.total_price_minor, appt.price_is_estimate, t, locale)} />
                {appt.phone && <Row label={t('appt.phone')} value={<a className="cal-link" href={`tel:${appt.phone}`}>{appt.phone}</a>} />}
                {appt.email && <Row label={t('common.email')} value={<a className="cal-link" href={`mailto:${appt.email}`}>{appt.email}</a>} />}
                {appt.customer_message && <Row label={t('appt.message')} value={<em style={{ color: 'var(--fg-2)' }}>„{appt.customer_message}“</em>} />}
                {appt.cancel_reason && <Row label={t('appt.cancelReason')} value={appt.cancel_reason} />}
                <Row label={t('appt.source')} value={['online', 'phone', 'walk_in', 'admin', 'waitlist'].includes(appt.source) ? t(`source.${appt.source}`) : appt.source} />
              </div>

              {actions.length > 0 && (
                <div className="cal-section">
                  <div className="cal-label">{t('appt.status')}</div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {actions.map(([status, label]) => {
                      const needsReason = status === 'cancelled' || appt.status === 'completed' || appt.status === 'no_show';
                      return (
                        <button key={status} disabled={busy} className={`cal-act${status === 'cancelled' ? ' danger' : ''}`}
                          onClick={() => needsReason ? setPending(status) : setStatus(status)}>{t(label)}</button>
                      );
                    })}
                  </div>
                  {pending === 'cancelled' && (
                    <div className="cal-cancel">
                      <label htmlFor="cancel-note" className="cal-label" style={{ margin: 0 }}>{t('cancel.noteLabel')}</label>
                      <textarea id="cancel-note" value={reason} onChange={e => setReason(e.target.value)} maxLength={500} rows={3}
                        className="cal-textarea" placeholder={t('cancel.notePlaceholder')} autoFocus />
                      {appt.email ? (
                        <>
                          <label style={{ display: 'flex', gap: 8, fontSize: 13, color: 'var(--fg-2)', alignItems: 'center' }}>
                            <input type="checkbox" checked={notify} onChange={e => setNotify(e.target.checked)} /> {t('cancel.notify', { email: appt.email })}
                          </label>
                          {notify && (
                            <div className="cal-cancel-preview">
                              <div style={{ fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--fg-3)', marginBottom: 6 }}>{t('cancel.preview')}</div>
                              <div>{actorName ? t('cancel.previewBy', { name: actorName }) : t('cancel.previewSalon')}</div>
                              {reason.trim() && <div style={{ marginTop: 6, color: 'var(--fg-2)', whiteSpace: 'pre-wrap' }}>„{reason.trim()}“</div>}
                            </div>
                          )}
                        </>
                      ) : (
                        <p style={{ fontSize: 13, color: 'var(--fg-3)', margin: 0 }}>{t('cancel.noEmail')}</p>
                      )}
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button className="cal-act" onClick={() => { setPending(null); setReason(''); }}>{t('common.cancel')}</button>
                        <button className="cal-delete" disabled={busy || !reason.trim()} onClick={() => setStatus('cancelled')}>
                          {busy ? '…' : t(notify && appt.email ? 'cancel.submitSend' : 'cancel.submit')}
                        </button>
                      </div>
                    </div>
                  )}
                  {pending && pending !== 'cancelled' && (
                    <div style={{ marginTop: 12, display: 'grid', gap: 8 }}>
                      <label htmlFor="reason" className="cal-label" style={{ margin: 0 }}>{t('appt.reason')}</label>
                      <input id="reason" value={reason} onChange={e => setReason(e.target.value)} maxLength={300} className="cal-textarea" />
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button className="cal-act" onClick={() => { setPending(null); setReason(''); }}>{t('common.cancel')}</button>
                        <button className="cal-save" data-dirty={Boolean(reason.trim())} disabled={busy || !reason.trim()} onClick={() => setStatus(pending)}>{t('common.confirm')}</button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <PaymentBox appt={appt} onSaved={() => { load(); onChanged(); }} />

              <div className="cal-section">
                <div className="cal-label">{t('appt.notes', { n: appt.notes.length })}</div>
                {appt.notes.length === 0 && <p style={{ fontSize: 13, color: 'var(--fg-3)', margin: '0 0 10px' }}>{t('appt.noNotes')}</p>}
                <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 12px', display: 'grid', gap: 10 }}>
                  {appt.notes.map(n => (
                    <li key={n.id} style={{ background: 'rgba(255,255,255,0.04)', borderRadius: 8, padding: '10px 12px' }}>
                      <div style={{ fontSize: 11, color: 'var(--fg-3)', marginBottom: 4 }}>
                        {n.author_name}, {fmt(n.created_at, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </div>
                      <div style={{ fontSize: 14, whiteSpace: 'pre-wrap' }}>{n.body}</div>
                    </li>
                  ))}
                </ul>
                <form onSubmit={addNote} style={{ display: 'grid', gap: 8 }}>
                  <label htmlFor="note" className="cal-label" style={{ margin: 0 }}>{t('appt.newNote')}</label>
                  <textarea id="note" rows={3} value={note} onChange={e => setNote(e.target.value)} maxLength={2000}
                    className="cal-textarea" placeholder={t('appt.notePlaceholder')} />
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 11, color: 'var(--fg-3)' }}>{t('appt.noteHint')}</span>
                    <button className="cal-save" data-dirty={Boolean(note.trim())} disabled={busy || !note.trim()}>{t('common.save')}</button>
                  </div>
                </form>
              </div>

              {me.user.isAdmin && (
                <div className="cal-section">
                  <div className="cal-label">{t('del.label')}</div>
                  {!confirmDelete ? (
                    <button className="cal-act danger" disabled={busy} onClick={() => setConfirmDelete(true)}>
                      {t('del.btn')}
                    </button>
                  ) : (
                    <div style={{ display: 'grid', gap: 10 }}>
                      <p style={{ margin: 0, fontSize: 13, fontWeight: 500, color: '#ff8c66' }}>
                        {t('del.warn')}
                      </p>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button className="cal-act" disabled={busy} onClick={() => setConfirmDelete(false)}>{t('common.cancel')}</button>
                        <button className="cal-delete" disabled={busy} onClick={deleteAppt}>{t('del.confirm')}</button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
          {info && <div role="status" style={{ color: '#9bb08f', fontSize: 13, marginTop: 12 }}>{info}</div>}
          <div role="alert" aria-live="assertive" style={{ color: '#ff8c66', fontSize: 13, marginTop: 12 }}>{error}</div>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="cal-row">
      <span className="cal-row-k">{label}</span>
      <span className="cal-row-v">{value}</span>
    </div>
  );
}

// Dark text on light fills (yellow, green, teal), white on darker ones.
function readableOn(hex) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.32 ? '#141414' : '#ffffff';
}

function hexToRgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

const calendarCss = `
  .fc { font-family: var(--font-body); font-variant-numeric: tabular-nums; --fc-border-color: rgba(255,255,255,0.10); --fc-page-bg-color: transparent; --fc-neutral-bg-color: rgba(255,255,255,0.02); --fc-today-bg-color: rgba(255,90,31,0.07); }
  .fc .fc-toolbar-title { font-family: var(--font-body); font-size: 1.3rem; font-weight: 700; letter-spacing: 0.01em; color: var(--ghg-paper); }
  .fc .fc-toolbar { flex-wrap: wrap; gap: 8px; }
  .fc .fc-button { background: transparent !important; border: 1px solid rgba(255,255,255,0.22) !important; color: var(--ghg-paper) !important; box-shadow: none !important; font-family: var(--font-body) !important; font-size: 0.76rem !important; font-weight: 700 !important; letter-spacing: 0.1em !important; text-transform: uppercase !important; padding: 0.55rem 0.8rem !important; min-height: 44px; border-radius: 6px !important; }
  @media (hover: hover) and (pointer: fine) { .fc .fc-button:hover { background: rgba(255,255,255,0.07) !important; } }
  .fc .fc-button-primary:not(:disabled).fc-button-active, .fc .fc-button-primary:not(:disabled):active { background: var(--ghg-copper) !important; border-color: var(--ghg-copper) !important; color: #fff !important; }
  .fc .fc-button-primary:disabled { opacity: 0.4 !important; }
  .fc .fc-col-header-cell-cushion { color: var(--ghg-paper); font-size: 0.8rem; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; padding: 8px 4px; text-decoration: none !important; }
  .fc .fc-daygrid-day-number { color: var(--ghg-paper); font-size: 0.85rem; font-weight: 700; text-decoration: none !important; }
  .fc-theme-standard td, .fc-theme-standard th, .fc-theme-standard .fc-scrollgrid { border-color: rgba(255,255,255,0.08); }
  .fc .fc-timegrid-slot { height: 5rem; }
  .fc .fc-timegrid-slot-label-cushion { color: var(--fg-2); font-size: 0.8rem; font-weight: 600; }
  .fc-event { cursor: pointer; border-radius: 10px !important; border-width: 1px !important; box-shadow: 0 4px 14px -6px rgba(0,0,0,0.6) !important; }
  .fc .fc-timegrid-event-harness { padding: 3px 4px; box-sizing: border-box; }
  .fc .fc-timegrid-event-harness-inset .fc-timegrid-event { box-shadow: 0 4px 14px -6px rgba(0,0,0,0.6) !important; }
  .fc .fc-timegrid-col-events { margin: 0 4px 0 2px; }
  .fc .fc-daygrid-event { margin: 2px 4px !important; padding: 2px 0; }
  .cal-evt-dim { border-style: dashed !important; }
  .cal-evt-dim .cal-evt-name { text-decoration: line-through; opacity: 0.85; }
  @media (hover: hover) and (pointer: fine) { .fc-event:hover { filter: brightness(1.25); } }
  .fc .fc-non-business { background: repeating-linear-gradient(135deg, rgba(255,255,255,0.03) 0 6px, rgba(255,255,255,0.07) 6px 12px); }
  .fc-timegrid-now-indicator-line { border-color: var(--ghg-copper) !important; }
  .cal-evt { padding: 7px 10px; overflow: hidden; line-height: 1.3; height: 100%; display: flex; flex-direction: column; gap: 3px; }
  .cal-evt-top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 8px; min-width: 0; }
  .cal-evt-short { padding: 5px 10px; gap: 1px; }
  .cal-evt-week { padding: 4px 5px; gap: 1px; line-height: 1.2; }
  .cal-evt-week .cal-evt-time { font-size: 12px; opacity: 1; white-space: normal; }
  .cal-evt-week .cal-evt-time span { white-space: nowrap; }
  .cal-evt-wstatus, .cal-evt-wpay { font-size: 11px; font-weight: 700; line-height: 1.25; overflow-wrap: normal; word-break: keep-all; hyphens: none; }
  .cal-evt-wpay { font-weight: 600; opacity: 0.9; }
  .cal-evt-done { flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center; width: 18px; height: 18px; border-radius: 50%; background: rgba(0,0,0,0.6); color: #fff; font-size: 11px; font-weight: 700; line-height: 1; }
  .cal-evt-short .cal-evt-top { flex-wrap: nowrap; }
  .cal-evt-short .cal-evt-name { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .cal-evt-time { font-size: 12px; font-weight: 700; opacity: 0.85; white-space: nowrap; }
  .cal-evt-name { font-size: 14.5px; font-weight: 700; white-space: normal; overflow-wrap: break-word; }
  .cal-evt-status { flex-shrink: 0; display: inline-flex; align-items: center; gap: 5px; padding: 2px 8px; border-radius: 999px; background: rgba(0,0,0,0.55); color: #fff; font-size: 11px; font-weight: 700; letter-spacing: 0.02em; }
  .cal-evt-sub { font-size: 12.5px; font-weight: 600; opacity: 0.9; white-space: normal; overflow-wrap: break-word; }
  .cal-layout { display: grid; grid-template-columns: 160px minmax(0, 1fr); gap: 20px; align-items: start; }
  /* Left column stays put while the calendar scrolls. top = header + main padding,
     i.e. exactly where it already sits, so it never shifts when scrolling starts. */
  .cal-side { position: sticky; top: calc(var(--admin-head, 73px) + 32px); display: grid; gap: 14px; min-width: 0; align-content: start;
    max-height: calc(100vh / 0.9 - var(--admin-head, 73px) - 48px); overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin;
    /* The scrollbar sits in the middle of the 20px gap to the calendar, not on top of the buttons. */
    margin-right: -15px; padding-right: 5px; scrollbar-gutter: stable; }
  /* Boss: customer history sits in the left column under the filters. */
  .cal-layout.side-hist { grid-template-columns: 280px minmax(0, 1fr); }
  .cal-side .hist { position: static; max-height: none; }
  .cal-viewas { justify-self: start; background: transparent; border: 0; padding: 4px 0; min-height: 32px; color: var(--ghg-copper); font-size: 12px; font-weight: 600; cursor: pointer; text-align: left; }
  @media (hover: hover) and (pointer: fine) { .cal-viewas:hover { text-decoration: underline; } }
  .cal-viewas:focus-visible { outline: 2px solid var(--ghg-copper); outline-offset: 2px; }
  .cal-select { display: grid; gap: 6px; }
  .cal-new { display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; min-height: 44px; padding: 0 14px; border: 0; border-radius: 10px; background: var(--ghg-copper); color: #fff; font-family: var(--font-body); font-size: 12px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; cursor: pointer; transition: transform 120ms var(--e-brand), filter 150ms var(--e-brand); }
  .cal-new span { font-size: 18px; line-height: 1; font-weight: 600; }
  .cal-new:active { transform: scale(0.97); }
  @media (hover: hover) and (pointer: fine) { .cal-new:hover { filter: brightness(1.1); } }
  header .cal-new { width: auto; }
  .cal-new:focus-visible { outline: 2px solid var(--ghg-copper); outline-offset: 2px; }
  .cal-toast { position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); z-index: 70; background: #1d1a18; border: 1px solid rgba(155,176,143,0.6); color: var(--ghg-paper); padding: 12px 18px; border-radius: 10px; font-size: 14px; box-shadow: 0 12px 40px rgba(0,0,0,0.5); animation: cal-fade 180ms var(--e-brand); }
  .cal-select-label { font-size: 10.5px; font-weight: 600; letter-spacing: 0.16em; text-transform: uppercase; color: var(--fg-3); }
  .cal-select-trigger, .cal-select-opt { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 40px; padding: 0 12px; border-radius: 10px; font-size: 13px; font-weight: 600; color: var(--ghg-paper); cursor: pointer; text-align: left; }
  .cal-select-trigger { border: 1px solid rgba(255,255,255,0.2); background: rgba(255,255,255,0.03); transition: border-color 150ms var(--e-brand); }
  .cal-select[data-open="true"] .cal-select-trigger { border-color: var(--ghg-copper); }
  .cal-chevron { margin-left: auto; font-size: 12px; color: var(--fg-2); transition: transform 200ms var(--e-brand); }
  .cal-select[data-open="true"] .cal-chevron { transform: rotate(180deg); }
  .cal-dot { flex-shrink: 0; width: 12px; height: 12px; border-radius: 50%; border: 1.5px solid; }
  .cal-select-panel { display: grid; grid-template-rows: 0fr; opacity: 0; transition: grid-template-rows 220ms var(--e-brand), opacity 180ms var(--e-brand); }
  .cal-select[data-open="true"] .cal-select-panel { grid-template-rows: 1fr; opacity: 1; }
  .cal-select-list { overflow: hidden; min-height: 0; list-style: none; margin: 0; padding: 0; border-radius: 10px; }
  .cal-select[data-open="true"] .cal-select-list { border: 1px solid rgba(255,255,255,0.12); padding: 4px; }
  .cal-select-opt { border: 0; background: transparent; min-height: 38px; }
  .cal-select-opt[data-selected="true"] { background: rgba(255,255,255,0.06); }
  @media (hover: hover) and (pointer: fine) { .cal-select-opt:hover { background: rgba(255,255,255,0.08); } .cal-select-trigger:hover { border-color: rgba(255,255,255,0.4); } }
  .cal-select-trigger:focus-visible, .cal-select-opt:focus-visible { outline: 2px solid var(--ghg-copper); outline-offset: 2px; }
  @media (prefers-reduced-motion: reduce) { .cal-select-panel, .cal-chevron { transition: none; } }
  .cal-toggle { display: inline-flex; align-items: center; gap: 8px; font-size: 11.5px; font-weight: 600; color: var(--ghg-paper); cursor: pointer; min-height: 35px; }
  .cal-toggle input { width: 14px; height: 14px; accent-color: var(--ghg-copper); }
  @media (max-width: 760px) {
    .cal-layout { grid-template-columns: 1fr; gap: 16px; }
    .cal-layout.side-hist { grid-template-columns: 1fr; }
    .cal-side { position: static; max-height: none; overflow: visible; margin-right: 0; padding-right: 0; }
  }
  .cal-act:focus-visible, .cal-save:focus-visible, .cal-x:focus-visible { outline: 2px solid var(--ghg-copper); outline-offset: 2px; }
  .cal-loading { position: absolute; inset: 0; z-index: 5; display: flex; align-items: flex-start; justify-content: center; padding-top: 4rem; background: rgba(2,2,2,0.4); color: var(--fg-2); font-size: 13px; gap: 10px; pointer-events: none; }
  .cal-spinner { width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.25); border-top-color: var(--ghg-copper); border-radius: 50%; animation: cal-spin 0.7s linear infinite; }
  @keyframes cal-spin { to { transform: rotate(360deg); } }
  .cal-modal-overlay { position: fixed; inset: 0; z-index: 60; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(2,2,2,0.6); animation: cal-fade 180ms var(--e-brand); }
  .cal-modal { width: 100%; max-width: 480px; background: #0d0d0d; border: 1px solid rgba(255,255,255,0.12); border-radius: 16px; overflow: hidden; box-shadow: 0 30px 80px rgba(0,0,0,0.6); animation: cal-pop 200ms var(--e-brand); }
  .cal-modal-bar { height: 3px; background: linear-gradient(90deg, var(--ghg-copper), var(--ghg-rust)); }
  @keyframes cal-fade { from { opacity: 0; } to { opacity: 1; } }
  @keyframes cal-pop { from { opacity: 0; transform: scale(0.96) translateY(8px); } to { opacity: 1; transform: none; } }
  @media (prefers-reduced-motion: reduce) { .cal-modal-overlay, .cal-modal, .cal-spinner, .cal-toast { animation: none; } .cal-new { transition: none; } }
  .cal-x { background: transparent; border: 0; color: var(--fg-2); font-size: 28px; line-height: 1; cursor: pointer; min-width: 44px; min-height: 44px; }
  .cal-rows { margin-top: 18px; display: grid; gap: 10px; }
  .cal-row { display: grid; grid-template-columns: 100px 1fr; gap: 12px; font-size: 14px; font-weight: 500; }
  .cal-row-k { color: var(--fg-3); font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; padding-top: 2px; }
  .cal-link { color: var(--ghg-copper); }
  .cal-section { margin-top: 20px; padding-top: 16px; border-top: 1px solid rgba(255,255,255,0.08); }
  .cal-label { font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--fg-3); margin-bottom: 10px; display: block; }
  .cal-act { background: transparent; border: 1px solid rgba(255,255,255,0.25); color: var(--ghg-paper); min-height: 44px; padding: 0 14px; font-size: 11px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; border-radius: 7px; cursor: pointer; }
  .cal-act:active { transform: scale(0.97); }
  .cal-act.danger { border-color: rgba(255,140,102,0.5); color: #ff8c66; }
  .cal-delete { background: #d93a1a; color: #fff; border: 0; min-height: 44px; padding: 0 16px; font-size: 11px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; border-radius: 7px; cursor: pointer; }
  .cal-delete:disabled, .cal-act:disabled { opacity: 0.5; cursor: default; }
  .cal-delete:focus-visible { outline: 2px solid var(--ghg-copper); outline-offset: 2px; }
  .cal-cancel { margin-top: 12px; display: grid; gap: 10px; padding: 14px; border: 1px solid rgba(255,140,102,0.35); border-radius: 10px; background: rgba(255,140,102,0.05); }
  .cal-cancel-preview { font-size: 13px; padding: 10px 12px; border-left: 3px solid var(--ghg-copper); background: rgba(255,255,255,0.03); }
  .cal-delete:disabled { opacity: 0.45; cursor: not-allowed; }
  .cal-textarea { width: 100%; padding: 10px 12px; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.15); border-radius: 8px; color: var(--ghg-paper); font-family: var(--font-body); font-size: 14px; resize: vertical; }
  .cal-textarea:focus { border-color: var(--ghg-copper); outline: none; }
  .cal-save { background: rgba(255,255,255,0.08); color: var(--fg-2); border: 0; min-height: 44px; padding: 0 16px; font-size: 11px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; border-radius: 7px; cursor: pointer; }
  .cal-save[data-dirty="true"] { background: var(--ghg-copper); color: #fff; }
  @media (max-width: 520px) { .cal-row { grid-template-columns: 1fr; gap: 2px; } }
`;
