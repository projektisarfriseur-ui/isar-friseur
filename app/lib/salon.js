// Single source of truth for salon facts (design brief v3, section 0).
// The price list, opening status, hours tables and booking calendar all read
// from here, so they cannot drift apart again.

export const SALON = {
  name: 'Isar Friseur',
  street: 'Fraunhoferstraße 14',
  zip: '80469',
  city: { de: 'München', en: 'Munich' },
  district: 'Ludwigsvorstadt-Isarvorstadt',
  phone: '089 800 39 037',
  phoneHref: 'tel:+498980039037',
  // Owner answer 6.1: also the sender of booking emails (mailbox still to be created).
  email: 'info@isar-friseur.de',
  instagram: 'https://www.instagram.com/isar_friseur',
  mapsLink: 'https://www.google.com/maps/search/?api=1&query=Isar+Friseur+Fraunhoferstra%C3%9Fe+14+80469+M%C3%BCnchen',
  mapsEmbed: 'https://www.google.com/maps?q=Fraunhoferstra%C3%9Fe+14,+80469+M%C3%BCnchen&z=15&output=embed',
  geo: { lat: 48.1305995, lng: 11.5727882 },
  // The second Treatwell listing (isar-friseur-ll) is being closed; salon 11a
  // has its own page at /location/11a.
  treatwell: [
    'https://www.treatwell.de/en/place/isar-friseur/',
  ],
  // Owner answer 3.1 (7 Dec 2026). A direct "write a review" link follows once
  // the owner has access to the profile.
  googleProfile: 'https://share.google/2ajuslUbQ0I51I8NF',
  // Second salon next door, same hours (owner answer 9).
  street2: 'Fraunhoferstraße 11a',
  // Second salon: its own Google profile (null hides the button until the owner sends it).
  googleProfile2: null,
  mapsLink2: 'https://www.google.com/maps/search/?api=1&query=Fraunhoferstra%C3%9Fe+11a+80469+M%C3%BCnchen',
};

// Photos of the second salon (public/location/salon-2/, from its Treatwell page).
// Empty hides the gallery.
export const SALON2_PHOTOS = Array.from({ length: 9 }, (_, i) => `/location/salon-2/${String(i + 1).padStart(2, '0')}.webp`);

export const TIMEZONE = 'Europe/Berlin';

// 0 = Sunday (closed). Open on public holidays with normal hours.
export const HOURS = {
  1: ['09:00', '19:00'],
  2: ['09:00', '19:00'],
  3: ['09:00', '19:00'],
  4: ['09:00', '19:00'],
  5: ['09:00', '19:00'],
  6: ['09:00', '17:00'],
};

// One-off closures announced by the owner, as 'YYYY-MM-DD'. Empty by default.
export const CLOSED_DATES = [];

export const SOON_MINUTES = 120;

// Update monthly (numbers as of Dec 2026).
export const REVIEWS = {
  google: { rating: 4.9, count: 230, url: 'https://share.google/2ajuslUbQ0I51I8NF' },
  treatwell: { rating: 4.9, count: 3072, url: 'https://www.treatwell.de/en/place/isar-friseur/reviews/' },
};

// Treatwell menu (regular prices, Dec 2026). Slugs match booking.services.
export const SERVICE_CATEGORIES = [
  { key: 'women',      de: 'Damen',                 en: 'Women' },
  { key: 'color',      de: 'Farbe',                 en: 'Colour' },
  { key: 'highlights', de: 'Strähnen & Balayage',   en: 'Highlights & balayage' },
  { key: 'men',        de: 'Herren',                en: 'Men' },
  { key: 'care',       de: 'Pflege & Sonstiges',    en: 'Care & more' },
];

export const SERVICES = [
  { slug: 'damen-waschen-schneiden',          cat: 'women', min: 40,  price: 41,  de: 'Waschen & Schneiden',                         en: 'Wash & cut' },
  { slug: 'damen-waschen-foehnen',            cat: 'women', min: 40,  price: 45,  de: 'Waschen & Föhnen',                            en: 'Wash & blow-dry' },
  { slug: 'damen-waschen-schneiden-foehnen',  cat: 'women', min: 60,  price: 66,  de: 'Waschen, Schneiden & Föhnen',                 en: 'Wash, cut & blow-dry' },

  { slug: 'ansatzfarbe-schneiden',            cat: 'color', min: 100, price: 118, de: 'Ansatzfarbe & Schneiden',                     en: 'Root colour & cut' },
  { slug: 'ansatzfarbe-foehnen',              cat: 'color', min: 100, price: 122, de: 'Ansatzfarbe & Föhnen',                        en: 'Root colour & blow-dry' },
  { slug: 'glossing-foehnen',                 cat: 'color', min: 100, price: 132, de: 'Glossing & Föhnen',                           en: 'Glossing & blow-dry' },
  { slug: 'ansatzfarbe-schneiden-foehnen',    cat: 'color', min: 120, price: 143, de: 'Ansatzfarbe, Schneiden & Föhnen',             en: 'Root colour, cut & blow-dry' },
  { slug: 'glossing-schneiden-foehnen',       cat: 'color', min: 120, price: 153, de: 'Glossing, Schneiden & Föhnen',                en: 'Glossing, cut & blow-dry' },
  { slug: 'globalfarbe-schneiden-foehnen',    cat: 'color', min: 120, price: 173, de: 'Globalfarbe, Schneiden & Föhnen',             en: 'All-over colour, cut & blow-dry' },

  { slug: 'straehnen-halber-kopf',            cat: 'highlights', min: 180, price: 280, de: 'Strähnen halber Kopf, Glossing & Föhnen',          en: 'Half-head highlights, glossing & blow-dry' },
  { slug: 'straehnen-ganzer-kopf',            cat: 'highlights', min: 210, price: 330, de: 'Strähnen ganzer Kopf, Schnitt, Glossing & Föhnen', en: 'Full-head highlights, cut, glossing & blow-dry' },
  { slug: 'global-blondierung',               cat: 'highlights', min: 150, price: 330, de: 'Global-Blondierung, Glossing, Schneiden & Föhnen', en: 'All-over bleach, glossing, cut & blow-dry' },
  { slug: 'balayage-ganzer-kopf',             cat: 'highlights', min: 180, price: 350, de: 'Balayage ganzer Kopf, Schnitt, Glossing & Föhnen', en: 'Full-head balayage, cut, glossing & blow-dry' },

  { slug: 'herren-waschen-schneiden-foehnen', cat: 'men', min: 30, price: 36, de: 'Waschen, Schneiden & Föhnen',                    en: 'Wash, cut & blow-dry' },
  { slug: 'herren-vip',                       cat: 'men', min: 45, price: 55, de: 'VIP – Waschen, Schneiden & Föhnen',              en: 'VIP – wash, cut & blow-dry' },
  { slug: 'bart-nassrasur',                   cat: 'men', min: 20, price: 30, de: 'Bart Nassrasur',                                 en: 'Wet beard shave' },
  { slug: 'herren-wellness-classic',          cat: 'men', min: 60, price: 66, de: 'Wellness-Paket Classic (Haarschnitt & Rasur)',   en: 'Classic wellness package (haircut & shave)' },

  { slug: 'extensions-beratung',              cat: 'care', min: 30,  price: 25,  de: 'Damen – Extensions-Beratung',                  en: 'Women – extensions consultation' },
  { slug: 'herren-dauerwelle',                cat: 'care', min: 150, price: 128, de: 'Herren – Dauerwelle, Schneiden & Föhnen',      en: 'Men – perm, cut & blow-dry' },
  { slug: 'damen-dauerwelle',                 cat: 'care', min: 180, price: 203, de: 'Damen – Dauerwelle, Schneiden & Föhnen',       en: 'Women – perm, cut & blow-dry' },
  { slug: 'keratinbehandlung',                cat: 'care', min: 180, price: 300, de: 'Damen – Keratinbehandlung',                    en: 'Women – keratin treatment' },
];

export function formatDuration(min, lang = 'de') {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (lang === 'en') {
    if (!h) return `${m} min`;
    return m ? `${h} h ${m} min` : `${h} h`;
  }
  if (!h) return `${m} Min.`;
  return m ? `${h} Std. ${m} Min.` : `${h} Std.`;
}

export function formatPrice(eur) {
  return `${eur} €`;
}

export function formatRating(n, lang = 'de') {
  return lang === 'de' ? String(n).replace('.', ',') : String(n);
}

export function formatCount(n, lang = 'de') {
  return n.toLocaleString(lang === 'de' ? 'de-DE' : 'en-GB');
}
