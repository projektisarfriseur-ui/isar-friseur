import { Fraunces, Manrope } from 'next/font/google';
import './globals.css';
import { LangProvider } from './lib/i18n';
import { SALON, HOURS } from './lib/salon';
import StickyBookBar from './components/StickyBookBar';

// Self-hosted by next/font (no requests to fonts.googleapis.com at runtime).
const fraunces = Fraunces({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  axes: ['opsz', 'SOFT'],
  variable: '--font-fraunces',
  display: 'swap',
  adjustFontFallback: true,
});

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-manrope',
  display: 'swap',
  adjustFontFallback: true,
});

const SITE_URL = 'https://isar-friseur.de';
const TITLE = 'Isar Friseur – Friseur & Barber in der Isarvorstadt, München';
const DESCRIPTION = 'Schneiden, Pflegen, Färben. Fraunhoferstraße 14, 80469 München. Warm, aufmerksam, freundlich. Termin online oder telefonisch.';

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    type: 'website',
    locale: 'de_DE',
    url: SITE_URL,
    siteName: 'Isar Friseur',
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: '/og.jpg', width: 1200, height: 630, alt: 'Isar Friseur in der Isarvorstadt, München' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
    images: ['/og.jpg'],
  },
};

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'HairSalon',
  '@id': `${SITE_URL}/#salon`,
  name: SALON.name,
  url: SITE_URL,
  image: `${SITE_URL}/og.jpg`,
  telephone: '+49 89 80039037',
  priceRange: '€€',
  paymentAccepted: 'Cash, Credit Card',
  currenciesAccepted: 'EUR',
  address: {
    '@type': 'PostalAddress',
    streetAddress: SALON.street,
    postalCode: SALON.zip,
    addressLocality: 'München',
    addressCountry: 'DE',
  },
  geo: { '@type': 'GeoCoordinates', latitude: SALON.geo.lat, longitude: SALON.geo.lng },
  openingHoursSpecification: Object.entries(HOURS).map(([d, [opens, closes]]) => ({
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: `https://schema.org/${DAY_NAMES[Number(d)]}`,
    opens,
    closes,
  })),
  // TODO [OPEN]: add the Google Business Profile URL once known.
  sameAs: [SALON.instagram, ...SALON.treatwell, ...(SALON.googleProfile ? [SALON.googleProfile] : [])],
};

export default function RootLayout({ children }) {
  return (
    <html lang="de" className={`${fraunces.variable} ${manrope.variable}`}>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
        />
        <LangProvider>
          {children}
          <StickyBookBar/>
        </LangProvider>
      </body>
    </html>
  );
}
