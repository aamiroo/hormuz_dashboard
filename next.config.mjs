/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Allow dev access from this machine's LAN addresses (HMR / _next resources).
  // Keep this explicit to local-network hosts only.
  allowedDevOrigins: [
    "localhost",
    "127.0.0.1",
    "192.168.100.69",
    "192.168.4.69",
    "192.168.1.69",
  ],
  // Next 16 uses Turbopack by default for both `next dev` and `next build`.
  // The old `webpack()` config hook only runs if you explicitly opt back
  // into webpack (`next build --webpack`), and MapLibre GL doesn't actually
  // need the fs-fallback that used to live here for client-side usage in
  // the App Router, so there's nothing to configure here for either bundler.
};

export default nextConfig;
