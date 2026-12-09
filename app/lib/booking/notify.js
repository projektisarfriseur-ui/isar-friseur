// Customer e-mails from booking.notification_outbox (MSG-01..08) and the
// one-click manage links in them (option A: "Ich komme" / "Termin absagen").
//
// Flow: a row is queued in the same transaction as the change it reports;
// deliver() sends it after commit and records the outcome. queued != sent:
// only 'accepted' means Resend took the mail. The daily cron queues the
// day-before reminders and retries whatever is still queued or failed.
import { createHmac } from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';
import { pool, withTransaction } from '../db';
import { BookingError } from './engine';
import { send, wrap, esc } from '../emails';

const BRAND = '#b85933';
const ROUTE_URL = 'https://www.google.com/maps/dir/?api=1&destination=Isar+Friseur,+Fraunhoferstra%C3%9Fe+14,+80469+M%C3%BCnchen';
const ADDRESS = 'Fraunhoferstraße 14, 80469 München';

// Links in mails must point at the public domain; the env var can be set
// separately from NEXT_PUBLIC_SITE_URL (which other code already uses).
function siteUrl() {
  return (process.env.PUBLIC_BASE_URL || process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');
}

// ------------------------------------------------------------ manage tokens
// Scoped (one appointment, manage only) and expiring (a day after the start).
// Key derived from an existing server secret, labelled so it is never the
// same key as the one it comes from. Tokens are never logged.
function tokenKey() {
  const base = process.env.MANAGE_LINK_SECRET || process.env.SUPABASE_JWT_SECRET;
  if (!base) throw new Error('MANAGE_LINK_SECRET (or SUPABASE_JWT_SECRET) missing');
  return createHmac('sha256', base).update('isar-manage-link-v1').digest();
}

export async function manageToken(appointmentId, startsAt) {
  const exp = Math.floor(new Date(startsAt).getTime() / 1000) + 24 * 3600;
  return new SignJWT({ scope: 'manage' })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(appointmentId))
    .setExpirationTime(exp)
    .sign(tokenKey());
}

export async function readManageToken(token) {
  if (typeof token !== 'string' || token.length > 1000) return null;
  try {
    const { payload } = await jwtVerify(token, tokenKey(), { algorithms: ['HS256'] });
    return payload.scope === 'manage' && payload.sub ? payload.sub : null;
  } catch {
    return null;
  }
}

// ------------------------------------------------------------ data
export async function loadAppointment(id, db = pool()) {
  const { rows: [a] } = await db.query(`
    select a.id, a.reference, a.status, a.version, a.starts_at, a.ends_at, a.cancel_deadline,
           a.total_price_minor, a.price_is_estimate, a.customer_confirmed_at,
           c.first_name, c.email, c.preferred_lang,
           (select string_agg(i.name_de, ', ' order by i.seq) from booking.appointment_items i where i.appointment_id = a.id) as services_de,
           (select string_agg(i.name_en, ', ' order by i.seq) from booking.appointment_items i where i.appointment_id = a.id) as services_en,
           (select st.display_name from booking.appointment_items i join booking.staff st on st.id = i.staff_id
             where i.appointment_id = a.id order by i.seq limit 1) as staff_name,
           (select timezone from booking.salon_settings where id = 1) as tz
      from booking.appointments a join booking.customers c on c.id = a.customer_id
     where a.id = $1`, [id]);
  return a || null;
}

// Display pieces in the salon's zone, e.g. "Mittwoch, 03.12.2026", "09:00 – 10:00".
export function describe(a) {
  const lang = a.preferred_lang === 'en' ? 'en' : 'de';
  const tz = a.tz || 'Europe/Berlin';
  const start = new Date(a.starts_at), end = new Date(a.ends_at);
  const day = new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'de-DE', { timeZone: tz, weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }).format(start);
  const hm = (d) => new Intl.DateTimeFormat('de-DE', { timeZone: tz, hour: '2-digit', minute: '2-digit' }).format(d);
  const price = a.total_price_minor == null ? null
    : `${a.price_is_estimate ? (lang === 'en' ? 'from ' : 'ab ') : ''}${(a.total_price_minor / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' })}`;
  return {
    lang, day, time: `${hm(start)} – ${hm(end)}`,
    services: (lang === 'en' ? a.services_en : a.services_de) || a.services_de || '',
    staff: a.staff_name || null, price,
    minutes: Math.round((end - start) / 60000),
  };
}

function googleCalendarUrl(a) {
  const fmt = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const p = new URLSearchParams({
    action: 'TEMPLATE',
    text: 'Isar Friseur',
    dates: `${fmt(new Date(a.starts_at))}/${fmt(new Date(a.ends_at))}`,
    location: ADDRESS,
    details: `${a.reference}${a.staff_name ? ` · ${a.staff_name}` : ''}`,
    ctz: 'Europe/Berlin',
  });
  return `https://calendar.google.com/calendar/render?${p}`;
}

// ------------------------------------------------------------ templates
const btn = (href, label, solid = true) =>
  `<a href="${href}" style="display:inline-block;${solid ? `background:${BRAND};color:#fff;border:1px solid ${BRAND};` : `background:transparent;color:#fff;border:1px solid rgba(255,255,255,0.45);`}padding:15px 26px;text-decoration:none;font-weight:700;font-size:15px;margin:0 8px 10px 0;">${label}</a>`;

function summary(d) {
  const row = (k, v) => v ? `<tr><td style="padding:10px 14px;color:rgba(255,255,255,0.6);width:120px;vertical-align:top;">${k}</td><td style="padding:10px 14px;">${esc(v)}</td></tr>` : '';
  const en = d.lang === 'en';
  return `<table cellpadding="0" cellspacing="0" style="margin:18px 0;border:1px solid rgba(255,255,255,0.15);width:100%;">
    ${row(en ? 'Date' : 'Datum', d.day)}
    ${row(en ? 'Time' : 'Uhrzeit', d.time)}
    ${row(en ? 'Service' : 'Leistung', d.services)}
    ${row(en ? 'Stylist' : 'Stylist:in', d.staff)}
    ${row(en ? 'Price' : 'Preis', d.price)}
    ${row(en ? 'Address' : 'Adresse', ADDRESS)}
  </table>`;
}

export async function render(template, a) {
  const d = describe(a);
  const en = d.lang === 'en';
  const name = esc(a.first_name);
  const site = siteUrl();
  const token = await manageToken(a.id, a.starts_at);
  const confirmUrl = `${site}/termin?t=${encodeURIComponent(token)}&a=confirm`;
  const cancelUrl = `${site}/termin?t=${encodeURIComponent(token)}&a=cancel`;
  const small = 'font-size:13px;color:rgba(255,255,255,0.6);';

  if (template === 'booking_confirmed') {
    return {
      subject: en ? 'Thanks for your booking | Isar Friseur' : 'Danke für deine Buchung | Isar Friseur',
      html: wrap(en
        ? `<p>Hi ${name},</p><p>thank you for booking with us. Your appointment is confirmed.</p>
           ${summary(d)}
           <p>${btn(googleCalendarUrl(a), 'Add to Google Calendar')}${btn(ROUTE_URL, 'Directions', false)}</p>
           <p>The day before, we will send you a short reminder.</p>
           <p>Free cancellation up to 24 hours before your appointment – ideally by phone on 089 800 39 037, or via the link below.</p>
           <p style="${small}">Can't make it? <a href="${cancelUrl}" style="color:${BRAND};">Cancel appointment</a> · Booking no. ${esc(a.reference)}</p>`
        : `<p>Hallo ${name},</p><p>danke für deine Buchung. Dein Termin ist bestätigt.</p>
           ${summary(d)}
           <p>${btn(googleCalendarUrl(a), 'In Google Kalender eintragen')}${btn(ROUTE_URL, 'Route planen', false)}</p>
           <p>Einen Tag vorher schicken wir dir eine kurze Erinnerung.</p>
           <p>Kostenlose Stornierung bis 24 Stunden vor dem Termin – am besten telefonisch unter 089 800 39 037 oder über den Link unten.</p>
           <p style="${small}">Du kannst nicht kommen? <a href="${cancelUrl}" style="color:${BRAND};">Termin absagen</a> · Buchungsnr. ${esc(a.reference)}</p>`),
    };
  }
  if (template === 'reminder_day_before') {
    return {
      subject: en ? 'See you tomorrow? | Isar Friseur' : 'Bis morgen? | Isar Friseur',
      html: wrap(en
        ? `<p>Hi ${name},</p><p>tomorrow is your appointment at Isar Friseur. Please tap one button:</p>
           ${summary(d)}
           <p>${btn(confirmUrl, 'I’m coming ✓')}${btn(cancelUrl, 'Cancel appointment', false)}</p>
           <p style="${small}">Questions? Just reply to this e-mail or call 089 800 39 037.</p>`
        : `<p>Hallo ${name},</p><p>morgen ist dein Termin bei Isar Friseur. Bitte tippe auf einen Knopf:</p>
           ${summary(d)}
           <p>${btn(confirmUrl, 'Ich komme ✓')}${btn(cancelUrl, 'Termin absagen', false)}</p>
           <p style="${small}">Fragen? Antworte einfach auf diese E-Mail oder ruf an: 089 800 39 037.</p>`),
    };
  }
  if (template === 'booking_cancelled_by_customer') {
    return {
      subject: en ? 'Your appointment is cancelled | Isar Friseur' : 'Dein Termin ist abgesagt | Isar Friseur',
      html: wrap(en
        ? `<p>Hi ${name},</p><p>you cancelled your appointment. The time is free again for other customers.</p>
           ${summary(d)}
           <p>${btn(`${site}/booking`, 'Book a new appointment')}</p>`
        : `<p>Hallo ${name},</p><p>du hast deinen Termin abgesagt. Die Zeit ist jetzt wieder frei.</p>
           ${summary(d)}
           <p>${btn(`${site}/booking`, 'Termin buchen')}</p>`),
    };
  }
  return null;
}

// ------------------------------------------------------------ delivery
const MAX_ATTEMPTS = 5;

// Sends one outbox row. Claims it first (queued/failed -> sending) so two
// workers never send the same mail. Returns true when Resend accepted it.
export async function deliver(eventKey) {
  const db = pool();
  const { rows: [row] } = await db.query(`
    update booking.notification_outbox
       set status = 'sending', attempts = attempts + 1, updated_at = now()
     where event_key = $1 and status in ('queued', 'failed') and attempts < $2 and scheduled_for <= now()
     returning id, appointment_id, template, recipient, created_at`, [eventKey, MAX_ATTEMPTS]);
  if (!row) return false;

  const finish = (status, extra = {}) => db.query(`
    update booking.notification_outbox
       set status = $2, provider_message_id = $3, last_error = $4, updated_at = now()
     where id = $1`, [row.id, status, extra.messageId ?? null, extra.error ? String(extra.error).slice(0, 300) : null]);

  try {
    const a = await loadAppointment(row.appointment_id);
    // A reminder or thank-you for a booking that no longer stands is not sent.
    if (!a || (row.template !== 'booking_cancelled_by_customer' && a.status !== 'confirmed')) {
      await finish('cancelled', { error: 'appointment no longer confirmed' });
      return false;
    }
    // Nothing about an appointment that has already begun, and no late
    // thank-you for bookings queued before this mailer existed.
    if (row.template !== 'booking_cancelled_by_customer' && new Date(a.starts_at).getTime() <= Date.now()) {
      await finish('cancelled', { error: 'appointment already started' });
      return false;
    }
    if (row.template === 'booking_confirmed' && Date.now() - new Date(row.created_at).getTime() > 2 * 86400000) {
      await finish('cancelled', { error: 'too old for a thank-you mail' });
      return false;
    }
    const mail = await render(row.template, a);
    if (!mail) { await finish('failed', { error: `unknown template ${row.template}` }); return false; }
    const res = await send({ to: row.recipient, subject: mail.subject, html: mail.html });
    if (res?.skipped) { await finish('failed', { error: 'email not configured (RESEND_API_KEY)' }); return false; }
    if (res?.error) { await finish('failed', { error: res.error.message || res.error.name || 'resend error' }); return false; }
    await finish('accepted', { messageId: res?.data?.id });
    return true;
  } catch (err) {
    console.error('[notify]', row.template, err?.message || err);
    await finish('failed', { error: err?.message || err }).catch(() => {});
    return false;
  }
}

// Sends the thank-you mail right after an online booking (called via after()).
export async function sendBookingConfirmation(reference) {
  const { rows } = await pool().query(`
    select o.event_key from booking.notification_outbox o
      join booking.appointments a on a.id = o.appointment_id
     where a.reference = $1 and o.template = 'booking_confirmed' and o.status = 'queued'`, [reference]);
  for (const r of rows) await deliver(r.event_key);
}

// Queues the day-before reminder for every confirmed appointment tomorrow
// (salon time). Dedupe key includes the start, so a moved appointment gets
// a fresh reminder and a re-run of the cron never sends twice.
export async function queueDayBeforeReminders() {
  const { rowCount } = await pool().query(`
    with s as (select timezone as tz from booking.salon_settings where id = 1)
    insert into booking.notification_outbox (event_key, appointment_id, appointment_version, template, recipient)
    select 'remind1d:' || a.id || ':' || to_char(a.starts_at at time zone 'UTC', 'YYYYMMDDHH24MI'),
           a.id, a.version, 'reminder_day_before', c.email
      from booking.appointments a
      join booking.customers c on c.id = a.customer_id, s
     where a.status = 'confirmed'
       and c.email is not null
       and (a.starts_at at time zone s.tz)::date = (now() at time zone s.tz)::date + 1
    on conflict (event_key) do nothing`);
  return rowCount;
}

// Sends everything due: new rows, failed ones (retry) and rows stuck in
// 'sending' by a crashed worker.
const TEMPLATES = ['booking_confirmed', 'reminder_day_before', 'booking_cancelled_by_customer'];

export async function drainOutbox(limit = 50) {
  const db = pool();
  await db.query(`
    update booking.notification_outbox set status = 'failed', last_error = 'stuck in sending', updated_at = now()
     where status = 'sending' and updated_at < now() - interval '15 minutes' and template = any($1)`, [TEMPLATES]);
  const { rows } = await db.query(`
    select event_key from booking.notification_outbox
     where status in ('queued', 'failed') and attempts < $1 and scheduled_for <= now() and template = any($3)
     order by scheduled_for limit $2`, [MAX_ATTEMPTS, limit, TEMPLATES]);
  let sent = 0;
  for (const r of rows) if (await deliver(r.event_key)) sent++;
  return { due: rows.length, sent };
}

// ------------------------------------------------------------ customer actions
// action 'confirm': marks "Kunde hat bestätigt". action 'cancel': cancels,
// frees staff/chair capacity at once and mails a short confirmation.
export async function customerAction(token, action) {
  if (!['confirm', 'cancel'].includes(action)) throw new BookingError('invalid_input');
  const id = await readManageToken(token);
  if (!id) throw new BookingError('invalid_link', 401);

  const result = await withTransaction(async (db) => {
    const { rows: [a] } = await db.query(`
      select a.id, a.status, a.version, a.starts_at, a.customer_confirmed_at, c.email
        from booking.appointments a join booking.customers c on c.id = a.customer_id
       where a.id = $1 for update of a`, [id]);
    if (!a) throw new BookingError('not_found', 404);
    if (a.status === 'cancelled') return { state: 'cancelled', already: true };
    if (a.status !== 'confirmed') throw new BookingError('not_changeable', 409, { status: a.status });
    if (new Date(a.starts_at).getTime() <= Date.now()) throw new BookingError('too_late', 409);

    if (action === 'confirm') {
      if (a.customer_confirmed_at) return { state: 'confirmed', already: true };
      await db.query(`update booking.appointments set customer_confirmed_at = now(), updated_at = now() where id = $1`, [id]);
      await db.query(`
        insert into booking.appointment_events (appointment_id, version, action, actor_kind, changes)
        values ($1, $2, 'customer_confirmed', 'customer', '{"via":"email_link"}')`, [id, a.version]);
      return { state: 'confirmed' };
    }

    const next = a.version + 1;
    await db.query(`
      update booking.appointments
         set status = 'cancelled', version = $2, cancelled_at = now(), cancelled_by = null,
             cancel_reason = 'Vom Kunden per E-Mail-Link abgesagt', updated_at = now()
       where id = $1`, [id, next]);
    await db.query(`update booking.allocations set active = false, released_at = now() where appointment_id = $1 and active`, [id]);
    await db.query(`update booking.notification_outbox set status = 'cancelled', updated_at = now() where appointment_id = $1 and status in ('queued', 'failed')`, [id]);
    await db.query(`
      insert into booking.appointment_events (appointment_id, version, action, actor_kind, reason, changes)
      values ($1, $2, 'cancelled', 'customer', 'Vom Kunden per E-Mail-Link abgesagt', $3)`,
      [id, next, JSON.stringify({ status: { from: 'confirmed', to: 'cancelled' }, via: 'email_link' })]);
    let mailKey = null;
    if (a.email) {
      mailKey = `ccancel:${id}:v${next}`;
      await db.query(`
        insert into booking.notification_outbox (event_key, appointment_id, appointment_version, template, recipient)
        values ($1, $2, $3, 'booking_cancelled_by_customer', $4) on conflict (event_key) do nothing`,
        [mailKey, id, next, a.email]);
    }
    return { state: 'cancelled', mailKey };
  });

  const { mailKey, ...out } = result;
  if (mailKey) await deliver(mailKey);
  return out;
}
