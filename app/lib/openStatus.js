import { HOURS, CLOSED_DATES, SOON_MINUTES, TIMEZONE } from './salon';

const toMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };

// Wall-clock parts of `date` in the salon's time zone, whatever the visitor's zone is.
export function salonNow(date = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short',
  }).formatToParts(date).map(x => [x.type, x.value]));
  const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
  return { ymd: `${p.year}-${p.month}-${p.day}`, weekday: wd, minutes: Number(p.hour) * 60 + Number(p.minute) };
}

function addDaysYmd(ymd, n) {
  const d = new Date(`${ymd}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function isOpenDay(ymd, weekday) {
  return Boolean(HOURS[weekday]) && !CLOSED_DATES.includes(ymd);
}

// -> { state: 'open'|'soon'|'closed', close?: 'HH:MM', open?: 'HH:MM', dayOffset?: number, weekday?: number }
export function openStatus(date = new Date()) {
  const now = salonNow(date);
  const today = isOpenDay(now.ymd, now.weekday) ? HOURS[now.weekday] : null;
  if (today) {
    const [o, c] = today.map(toMin);
    if (now.minutes >= o && now.minutes < c) {
      return { state: c - now.minutes <= SOON_MINUTES ? 'soon' : 'open', close: today[1] };
    }
    if (now.minutes < o) return { state: 'closed', open: today[0], dayOffset: 0, weekday: now.weekday };
  }
  for (let i = 1; i <= 14; i++) {
    const wd = (now.weekday + i) % 7;
    const ymd = addDaysYmd(now.ymd, i);
    if (isOpenDay(ymd, wd)) return { state: 'closed', open: HOURS[wd][0], dayOffset: i, weekday: wd };
  }
  return { state: 'closed' };
}

const DAY_SHORT = {
  de: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
};

function enTime(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'pm' : 'am';
  const h12 = h % 12 || 12;
  return m ? `${h12}:${String(m).padStart(2, '0')} ${suffix}` : `${h12} ${suffix}`;
}

// -> { label, detail } for the pill. The label always states the status in words.
export function statusText(s, lang = 'de') {
  if (lang === 'en') {
    if (s.state === 'open') return { label: 'Open', detail: `until ${enTime(s.close)}` };
    if (s.state === 'soon') return { label: 'Closing soon', detail: `at ${enTime(s.close)}` };
    if (!s.open) return { label: 'Closed', detail: '' };
    const day = s.dayOffset === 0 ? 'today' : s.dayOffset === 1 ? 'tomorrow' : DAY_SHORT.en[s.weekday];
    return { label: 'Closed', detail: `opens ${day} at ${enTime(s.open)}` };
  }
  if (s.state === 'open') return { label: 'Geöffnet', detail: `bis ${s.close} Uhr` };
  if (s.state === 'soon') return { label: 'Schließt bald', detail: `um ${s.close} Uhr` };
  if (!s.open) return { label: 'Geschlossen', detail: '' };
  const day = s.dayOffset === 0 ? 'heute' : s.dayOffset === 1 ? 'morgen' : DAY_SHORT.de[s.weekday];
  return { label: 'Geschlossen', detail: `öffnet ${day} um ${s.open} Uhr` };
}
