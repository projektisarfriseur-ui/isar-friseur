'use client';
import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const DICT = {
  de: {
    'nav.about': 'ÜBER UNS',
    'nav.location': 'STANDORT',
    'nav.services': 'PREISE',
    'nav.team': 'TEAM',
    'nav.contact': 'Kontakt',
    'nav.cta': 'Termin buchen',
    'nav.call': '089 800 39 037 anrufen',

    'cta.book': 'Termin buchen',
    'cta.callAria': 'Salon anrufen',

    'hero.eyebrow': 'FRISEUR & BARBER IN MÜNCHEN-ISARVORSTADT',
    'hero.title1': 'Dein Salon',
    'hero.title2': 'Isar Friseur',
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
    'loc.salon': 'UNSERE ZWEI SALONS',
    'loc.address': 'Fraunhoferstraße 14\n80469 München',
    'loc.address2': 'Fraunhoferstraße 11a\n80469 München',
    'loc.twoSalons': 'Zwei Salons direkt nebeneinander in der Isarvorstadt, gleiche Öffnungszeiten.',
    'loc.transit': 'U1/U2 Fraunhoferstraße (1 Min. zu Fuß)',
    'loc.parking': 'Keine Kundenparkplätze, nur Parkplätze auf der Straße. Am besten kommst du mit der U-Bahn oder dem Fahrrad.',
    'loc.access': 'Barrierefrei, auch mit Rollstuhl oder Kinderwagen gut erreichbar.',
    'loc.extras': 'Hunde sind willkommen. Fahrradständer vor der Tür.',
    'loc.hours': 'ÖFFNUNGSZEITEN',
    'loc.mf': 'Mo – Fr',
    'loc.sa': 'Sa',
    'loc.su': 'So',
    'loc.closed': 'geschlossen',
    'loc.holidays': 'Nur sonntags geschlossen. An Feiertagen normal geöffnet und buchbar.',
    'loc.payment': 'BEZAHLUNG',
    'loc.paymentText': 'Karte und Bar – du bezahlst bequem vor Ort.',
    'loc.contact': 'Kontakt',
    'loc.mapLoad': 'Karte laden',
    'loc.mapNote': 'Beim Laden der Karte werden Daten an Google übertragen.',
    'loc.mapOpen': 'In Google Maps öffnen',
    'loc.mapAlt': 'Kartenausschnitt: Isar Friseur, Fraunhoferstraße 14, München',
    'loc.to2': 'Mehr zum Salon',
    'loc2.eyebrow': 'ZWEITER SALON',
    'loc2.heading': 'Fraunhoferstraße 11a.',
    'loc2.text': 'Unser zweiter Salon, nur ein paar Schritte vom Hauptsalon entfernt. Gleiches Team, gleiche Öffnungszeiten, gleiche Preise.',
    'loc2.google': 'Google-Profil ansehen',
    'loc2.maps': 'In Google Maps öffnen',
    'loc2.photos': 'EINBLICKE',
    'loc2.back': 'Zurück zum Standort',

    'svc.eyebrow': 'PREISE',
    'svc.heading': 'Preise & Leistungen.',
    'svc.intro': 'Unsere Preise für eine Standardbehandlung. Bei sehr langem oder dichtem Haar sprechen wir vorher mit dir, falls es mehr Aufwand wird. Tippe auf eine Leistung, um sie direkt zu buchen.',
    'svc.bookAria': 'buchen',

    'team.eyebrow': 'TEAM',
    'team.heading': 'Die Hände hinter dem Schnitt.',
    'team.intro': 'Erfahren, ruhig, ehrlich. Jeder im Team hat einen klaren Schwerpunkt. Sag uns bei der Buchung, mit wem du arbeiten möchtest, oder lass dich vorschlagen.',
    'team.viewWork': 'Arbeiten ansehen',
    'team.bookWith': 'Termin buchen',
    'team.profileOf': 'Profil von',
    'team.close': 'Schließen',

    'ig.eyebrow': 'INSTAGRAM',
    'ig.heading': 'Folge uns auf Instagram.',
    'ig.intro': 'Aktuelle Arbeiten, Color-Transformationen und Salon-Momente. Tippe auf eine Kachel und schau auf unserem Profil vorbei.',
    'ig.handle': '@isar_friseur',
    'ig.cta': 'Profil ansehen',

    'contact.eyebrow': 'Kontakt',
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
    'foot.contact': 'Kontakt',
    'foot.payment': 'Karte und Bar vor Ort.',
    'foot.imprint': 'IMPRESSUM',
    'foot.privacy': 'DATENSCHUTZ',
  },
  en: {
    'nav.about': 'ABOUT',
    'nav.location': 'LOCATION',
    'nav.services': 'PRICES',
    'nav.team': 'TEAM',
    'nav.contact': 'Contact',
    'nav.cta': 'Book appointment',
    'nav.call': 'Call 089 800 39 037',

    'cta.book': 'Book appointment',
    'cta.callAria': 'Call the salon',

    'hero.eyebrow': 'HAIR SALON & BARBER IN MUNICH-ISARVORSTADT',
    'hero.title1': 'Your salon',
    'hero.title2': 'Isar Friseur',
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
    'loc.salon': 'OUR TWO SALONS',
    'loc.address': 'Fraunhoferstraße 14\n80469 Munich',
    'loc.address2': 'Fraunhoferstraße 11a\n80469 Munich',
    'loc.twoSalons': 'Two salons right next to each other in Isarvorstadt, same opening hours.',
    'loc.transit': 'U1/U2 Fraunhoferstraße (1 min walk)',
    'loc.parking': 'No customer parking, only street parking. The easiest way is by U-Bahn or by bike.',
    'loc.access': 'Step-free, easy to reach with a wheelchair or pram.',
    'loc.extras': 'Dogs are welcome. Bike racks right outside.',
    'loc.hours': 'OPENING HOURS',
    'loc.mf': 'Mon – Fri',
    'loc.sa': 'Sat',
    'loc.su': 'Sun',
    'loc.closed': 'closed',
    'loc.holidays': 'Closed on Sundays only. Open as usual on public holidays, and bookable online.',
    'loc.payment': 'PAYMENT',
    'loc.paymentText': 'Card or cash – pay at the salon.',
    'loc.contact': 'Contact',
    'loc.mapLoad': 'Load map',
    'loc.mapNote': 'Loading the map sends data to Google.',
    'loc.mapOpen': 'Open in Google Maps',
    'loc.mapAlt': 'Map: Isar Friseur, Fraunhoferstraße 14, Munich',
    'loc.to2': 'More about this salon',
    'loc2.eyebrow': 'SECOND SALON',
    'loc2.heading': 'Fraunhoferstraße 11a.',
    'loc2.text': 'Our second salon, just a few steps from the main one. Same team, same opening hours, same prices.',
    'loc2.google': 'View Google profile',
    'loc2.maps': 'Open in Google Maps',
    'loc2.photos': 'INSIDE',
    'loc2.back': 'Back to location',

    'svc.eyebrow': 'PRICES',
    'svc.heading': 'Pricing & services.',
    'svc.intro': 'Our prices for a standard treatment. With very long or thick hair we talk to you first if it takes more work. Tap a service to book it straight away.',
    'svc.bookAria': 'book',

    'team.eyebrow': 'TEAM',
    'team.heading': 'The hands behind the cut.',
    'team.intro': 'Experienced, calm, honest. Each stylist has a clear specialism. Tell us at booking who you want to work with, or let us suggest.',
    'team.viewWork': 'View work',
    'team.bookWith': 'Book appointment',
    'team.profileOf': 'Profile of',
    'team.close': 'Close',

    'ig.eyebrow': 'INSTAGRAM',
    'ig.heading': 'Follow us on Instagram.',
    'ig.intro': 'Latest work, colour transformations, salon moments. Tap a tile and meet us on the grid.',
    'ig.handle': '@isar_friseur',
    'ig.cta': 'Visit profile',

    'contact.eyebrow': 'Contact',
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
    'foot.contact': 'Contact',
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
