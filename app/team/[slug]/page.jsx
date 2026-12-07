import fs from 'node:fs';
import path from 'node:path';
import { notFound } from 'next/navigation';
import Nav from '../../components/Nav';
import Footer from '../../components/Footer';
import StylistView from './StylistView';
import { PEOPLE } from '../../lib/people';

// Single source: app/lib/people.js. Only people flagged `hidden` get a 404.
const BY_SLUG = Object.fromEntries(PEOPLE.filter(p => !p.hidden).map(p => [p.slug, p]));

const EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif']);

function readGallery(slug) {
  const dir = path.join(process.cwd(), 'public', 'team', 'galleries', slug);
  try {
    return fs.readdirSync(dir)
      .filter((f) => EXT.has(path.extname(f).toLowerCase()))
      .sort()
      .map((f) => `/team/galleries/${slug}/${f}`);
  } catch {
    return [];
  }
}

export function generateStaticParams() {
  return Object.keys(BY_SLUG).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const p = BY_SLUG[slug];
  if (!p) return { title: 'Isar Friseur' };
  return { title: `${p.name} | Isar Friseur` };
}

export default async function StylistGallery({ params }) {
  const { slug } = await params;
  const p = BY_SLUG[slug];
  if (!p) notFound();
  const images = readGallery(slug);

  return (
    <>
      <Nav/>
      <StylistView person={p} images={images}/>
      <Footer/>
    </>
  );
}
