'use client';
import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const DICT = {
  de: {
    'nav.about': 'ÜBER UNS',
    'nav.location': 'STANDORT',
    'nav.services': 'PREISE',
    'nav.team': 'TEAM',
    'nav.contact': 'KONTAKT',
    'nav.cta': 'Termin buchen',
    'nav.call': '089 800 39 037 anrufen',

    'cta.book': 'Termin buchen',
    'cta.callAria': 'Salon anrufen',

    'hero.eyebrow': 'FRISEUR & BARBER IN MÜNCHEN-ISARVORSTADT',
    'hero.title1': 'Dein Salon',
    'hero.title2': 'Isar Friseur',
    'hero.address': 'Fraunhoferstraße 14, 80469 München',
    'hero.bookBtn': 'Termin buchen',
    'hero.pricesBtn': 'Preisliste',

    'reviews.google': 'Google-Bewertungen',
    'reviews.treatwell': 'Treatwell-Bewertungen',
    'reviews.newTab': '(öffnet in neuem Tab)',

    'about.eyebrow': 'ÜBER UNS',
    'about.heading1': 'Wir bringen München',
    'about.heading2': 'jeden Tag zum Lächeln.',
    'about.body1': 'Seit über 10 Jahren schneiden, föhnen, färben und beraten wir in der Isarvorstadt – mit dem Anspruch, dass du danach besser aussiehst, als du es dir selbst zugetraut hast. Komm vorbei, setz dich, lass uns reden. Wir finden zusammen die Linie und Farbe, die zu deinem Leben passt.',
    'about.body2': 'Kaffee, Tee, ein Glas Wasser stehen bereit. Und ja, wir sprechen Deutsch, English, Türkçe.',

    'loc.eyebrow': 'STANDORT',
    'loc.heading': 'So findest du uns.',
    'loc.salon': 'SALON',
    'loc.address': 'Fraunhoferstraße 14\n80469 München\nLudwigsvorstadt-Isarvorstadt',
    'loc.transit': 'U1/U2 Fraunhoferstraße (1 Min. zu Fuß)',
    'loc.parking': '', // TODO [OPEN]: Parkhinweis vom Inhaber
    'loc.access': '', // TODO [OPEN]: Barrierefreiheit des Eingangs (Stufen?) – vom Inhaber bestätigen lassen
    'loc.hours': 'ÖFFNUNGSZEITEN',
    'loc.mf': 'Mo – Fr',
    'loc.sa': 'Sa',
    'loc.su': 'So',
    'loc.closed': 'geschlossen',
    'loc.holidays': 'Auch an Feiertagen geöffnet.',
    'loc.payment': 'BEZAHLUNG',
    'loc.paymentText': 'Karte und Bar – du bezahlst bequem vor Ort.',
    'loc.contact': 'KONTAKT',
    'loc.mapLoad': 'Karte laden',
    'loc.mapNote': 'Beim Laden der Karte werden Daten an Google übertragen.',
    'loc.mapOpen': 'In Google Maps öffnen',
    'loc.mapAlt': 'Kartenausschnitt: Isar Friseur, Fraunhoferstraße 14, München',

    'svc.eyebrow': 'PREISE',
    'svc.heading': 'Preise & Leistungen.',
    'svc.intro': 'Unsere Preise für eine Standardbehandlung. Bei sehr langem oder dichtem Haar sprechen wir vorher mit dir, falls es mehr Aufwand wird. Tippe auf eine Leistung, um sie direkt zu buchen.',
    'svc.bookAria': 'buchen',

    'team.eyebrow': 'TEAM',
    'team.heading': 'Die Hände hinter dem Schnitt.',
    'team.intro': 'Erfahren, ruhig, ehrlich. Jeder im Team hat einen klaren Schwerpunkt. Sag uns bei der Buchung, mit wem du arbeiten möchtest, oder lass dich vorschlagen.',
    'team.viewWork': 'Arbeiten ansehen',
    'team.bookWith': 'Bei {name} buchen',
    'team.profileOf': 'Profil von',
    'team.close': 'Schließen',

    'ig.eyebrow': 'INSTAGRAM',
    'ig.heading': 'Folge uns auf Instagram.',
    'ig.intro': 'Aktuelle Arbeiten, Color-Transformationen und Salon-Momente. Tippe auf eine Kachel und schau auf unserem Profil vorbei.',
    'ig.handle': '@isar_friseur',
    'ig.cta': 'Profil ansehen',

    'contact.eyebrow': 'KONTAKT',
    'contact.heading1': 'Schreib uns,',
    'contact.heading2': 'oder ruf einfach an.',
    'contact.intro': 'Am schnellsten buchst du online. Lieber persönlich? Ruf uns an. Für alle anderen Fragen nutze das Formular – wir antworten meist am selben Tag.',
    'contact.firstName': 'Vorname',
    'contact.lastName': 'Nachname',
    'contact.phone': 'Telefon',
    'contact.email': 'E-Mail',
    'contact.message': 'Nachricht',
    'contact.consentPre': 'Mit dem Absenden bestätige ich, dass ich die ',
    'contact.consentLink': 'Datenschutzerklärung',
    'contact.consentPost': ' zur Kenntnis genommen habe.',
    'contact.submit': 'Abschicken',
    'contact.sent': 'Danke, wir melden uns',

    'foot.tagline': 'Friseur und Barber mitten in der Isarvorstadt. Inhabergeführt, seit über 10 Jahren. Kein Filialcharakter, kein Druck.',
    'foot.salon': 'SALON',
    'foot.hours': 'ÖFFNUNG',
    'foot.hoursLines': 'Mo – Fr: 09:00 – 19:00 Uhr\nSa: 09:00 – 17:00 Uhr\nSo: geschlossen',
    'foot.contact': 'KONTAKT',
    'foot.payment': 'Karte und Bar vor Ort.',
    'foot.imprint': 'IMPRESSUM',
    'foot.privacy': 'DATENSCHUTZ',
  },
  en: {
    'nav.about': 'ABOUT',
    'nav.location': 'LOCATION',
    'nav.services': 'PRICES',
    'nav.team': 'TEAM',
    'nav.contact': 'CONTACT',
    'nav.cta': 'Book appointment',
    'nav.call': 'Call 089 800 39 037',

    'cta.book': 'Book appointment',
    'cta.callAria': 'Call the salon',

    'hero.eyebrow': 'HAIR SALON & BARBER IN MUNICH-ISARVORSTADT',
    'hero.title1': 'Your salon',
    'hero.title2': 'Isar Friseur',
    'hero.address': 'Fraunhoferstraße 14, 80469 Munich',
    'hero.bookBtn': 'Book appointment',
    'hero.pricesBtn': 'Price list',

    'reviews.google': 'Google reviews',
    'reviews.treatwell': 'Treatwell reviews',
    'reviews.newTab': '(opens in a new tab)',

    'about.eyebrow': 'ABOUT',
    'about.heading1': 'We make Munich smile',
    'about.heading2': 'every single day.',
    'about.body1': 'For more than 10 years we have been cutting, blow-drying, colouring and advising in Isarvorstadt – aiming for you to walk out looking better than you thought possible. Sit down, talk to us. Together we find the line and colour that fit your life.',
    'about.body2': 'Coffee, tea, water on the house. And yes, we speak German, English, Türkçe.',

    'loc.eyebrow': 'LOCATION',
    'loc.heading': 'How to find us.',
    'loc.salon': 'SALON',
    'loc.address': 'Fraunhoferstraße 14\n80469 Munich\nLudwigsvorstadt-Isarvorstadt',
    'loc.transit': 'U1/U2 Fraunhoferstraße (1 min walk)',
    'loc.parking': '',
    'loc.access': '',
    'loc.hours': 'OPENING HOURS',
    'loc.mf': 'Mon – Fri',
    'loc.sa': 'Sat',
    'loc.su': 'Sun',
    'loc.closed': 'closed',
    'loc.holidays': 'Open on public holidays.',
    'loc.payment': 'PAYMENT',
    'loc.paymentText': 'Card or cash – pay at the salon.',
    'loc.contact': 'CONTACT',
    'loc.mapLoad': 'Load map',
    'loc.mapNote': 'Loading the map sends data to Google.',
    'loc.mapOpen': 'Open in Google Maps',
    'loc.mapAlt': 'Map: Isar Friseur, Fraunhoferstraße 14, Munich',

    'svc.eyebrow': 'PRICES',
    'svc.heading': 'Pricing & services.',
    'svc.intro': 'Our prices for a standard treatment. With very long or thick hair we talk to you first if it takes more work. Tap a service to book it straight away.',
    'svc.bookAria': 'book',

    'team.eyebrow': 'TEAM',
    'team.heading': 'The hands behind the cut.',
    'team.intro': 'Experienced, calm, honest. Each stylist has a clear specialism. Tell us at booking who you want to work with, or let us suggest.',
    'team.viewWork': 'View work',
    'team.bookWith': 'Book with {name}',
    'team.profileOf': 'Profile of',
    'team.close': 'Close',

    'ig.eyebrow': 'INSTAGRAM',
    'ig.heading': 'Follow us on Instagram.',
    'ig.intro': 'Latest work, colour transformations, salon moments. Tap a tile and meet us on the grid.',
    'ig.handle': '@isar_friseur',
    'ig.cta': 'Visit profile',

    'contact.eyebrow': 'CONTACT',
    'contact.heading1': 'Write to us,',
    'contact.heading2': 'or just give us a call.',
    'contact.intro': 'Booking online is fastest. Prefer to talk? Give us a call. For anything else use the form – we usually reply the same day.',
    'contact.firstName': 'First name',
    'contact.lastName': 'Last name',
    'contact.phone': 'Phone',
    'contact.email': 'Email',
    'contact.message': 'Message',
    'contact.consentPre': 'By submitting I confirm that I have read the ',
    'contact.consentLink': 'privacy policy',
    'contact.consentPost': '.',
    'contact.submit': 'Send',
    'contact.sent': 'Thanks, we will be in touch',

    'foot.tagline': 'Hair salon and barber in the heart of Isarvorstadt. Independently owned for more than 10 years. No chain feel, no pressure.',
    'foot.salon': 'SALON',
    'foot.hours': 'HOURS',
    'foot.hoursLines': 'Mon – Fri: 9 am – 7 pm\nSat: 9 am – 5 pm\nSun: closed',
    'foot.contact': 'CONTACT',
    'foot.payment': 'Card or cash at the salon.',
    'foot.imprint': 'IMPRINT',
    'foot.privacy': 'PRIVACY',
  },
};

const LangCtx = createContext({ lang: 'de', setLang: () => {}, t: (k) => k });

export function LangProvider({ children }) {
  const [lang, setLangState] = useState('de');

  // Read the saved language once on mount. Never write here: under StrictMode
  // effects run twice, and writing from an effect overwrote the saved choice.
  useEffect(() => {
    let stored = null;
    try { stored = window.localStorage.getItem('lang'); } catch {}
    if (stored === 'de' || stored === 'en') setLangState(stored);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // Persist only when the user actually picks a language.
  const setLang = useCallback((next) => {
    if (next !== 'de' && next !== 'en') return;
    setLangState(next);
    try { window.localStorage.setItem('lang', next); } catch {}
  }, []);

  const t = (key, vars) => {
    let s = DICT[lang][key] ?? DICT.de[key] ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, v);
    return s;
  };

  return (
    <LangCtx.Provider value={{ lang, setLang, t }}>
      {children}
    </LangCtx.Provider>
  );
}

export function useLang() {
  return useContext(LangCtx);
}
