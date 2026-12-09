import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  turbopack: {
    root: __dirname,
  },
  // Haji, Sascha and Dezho left the team (owner, 7 Dec 2026); old profile links go to /team.
  async redirects() {
    return [
      { source: '/team/:name(haji|sascha|dezho)', destination: '/team', permanent: true },
    ];
  },
  // Old .jpg team photo paths (e.g. stored in DB before migration 0005) -> .webp
  async rewrites() {
    return [
      { source: '/team/:name(gulay|paula|karam|gjent|about-team).jpg', destination: '/team/:name.webp' },
    ];
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
    ],
  },
};

export default nextConfig;
