/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@monorepo/api', '@monorepo/hooks', '@monorepo/utils'],
};

export default nextConfig;