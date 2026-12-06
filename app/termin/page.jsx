import Nav from '../components/Nav';
import Footer from '../components/Footer';
import TerminAction from './TerminAction';
import { readManageToken, loadAppointment, describe } from '../lib/booking/notify';

// One-click page behind the "Ich komme ✓" / "Termin absagen" buttons in the
// reminder e-mail. Opening it changes nothing (mail scanners open links);
// only the big button does.
export const metadata = { title: 'Dein Termin | Isar Friseur', robots: { index: false, follow: false } };

const T = {
  de: {
    invalid: 'Dieser Link ist ungültig oder abgelaufen.',
    call: 'Ruf uns bitte an: 089 800 39 037',
    gone: 'Dieser Termin ist bereits abgesagt.',
    started: 'Dieser Termin hat schon begonnen oder ist vorbei.',
    book: 'Neuen Termin buchen',
  },
  en: {
    invalid: 'This link is invalid or has expired.',
    call: 'Please call us: 089 800 39 037',
    gone: 'This appointment is already cancelled.',
    started: 'This appointment has already started or is over.',
    book: 'Book a new appointment',
  },
};

export default async function TerminPage({ searchParams }) {
  const sp = await searchParams;
  const token = typeof sp?.t === 'string' ? sp.t : '';
  const action = sp?.a === 'cancel' ? 'cancel' : 'confirm';
  const id = await readManageToken(token);
  const appt = id ? await loadAppointment(id) : null;
  const d = appt ? describe(appt) : null;
  const lang = d?.lang || 'de';
  const t = T[lang];

  let body;
  if (!appt) {
    body = <Message title={t.invalid} text={t.call}/>;
  } else if (appt.status === 'cancelled') {
    body = <Message title={t.gone} link={{ href: '/booking', label: t.book }}/>;
  } else if (appt.status !== 'confirmed' || new Date(appt.starts_at).getTime() <= Date.now()) {
    body = <Message title={t.started} text={t.call}/>;
  } else {
    body = (
      <TerminAction
        token={token}
        initialAction={action}
        lang={lang}
        alreadyConfirmed={Boolean(appt.customer_confirmed_at)}
        details={{ name: appt.first_name, day: d.day, time: d.time, services: d.services, staff: d.staff }}
      />
    );
  }

  return (
    <>
      <Nav/>
      <main style={{ minHeight: '70vh', padding: '120px 0 80px', background: 'var(--ghg-ink)' }}>
        <div className="container" style={{ maxWidth: 560 }}>{body}</div>
      </main>
      <Footer/>
    </>
  );
}

function Message({ title, text, link }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 400, fontSize: 34, lineHeight: 1.2, margin: 0 }}>{title}</h1>
      {text && <p style={{ color: 'var(--fg-2)', fontSize: 17, marginTop: 14 }}>{text}</p>}
      {link && <a href={link.href} className="btn" style={{ marginTop: 28, display: 'inline-block' }}>{link.label}</a>}
    </div>
  );
}
