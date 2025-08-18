/** @type {import('next').NextConfig} */
const nextConfig = {
    reactStrictMode: true,
    experimental: { typedRoutes: true },
    // Let `next build` succeed even if ESLint errors exist (use as a temporary workaround)
    eslint: { ignoreDuringBuilds: true },
};

export default nextConfig;