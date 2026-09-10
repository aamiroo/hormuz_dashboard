/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Next 16 uses Turbopack by default for both `next dev` and `next build`.
  // The old `webpack()` config hook only runs if you explicitly opt back
  // into webpack (`next build --webpack`), and MapLibre GL doesn't actually
  // need the fs-fallback that used to live here for client-side usage in
  // the App Router, so there's nothing to configure here for either bundler.
};

export default nextConfig;
