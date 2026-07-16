import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  outputFileTracingRoot: path.join(__dirname, '../../'),
  transpilePackages: [
    '@jadwalh-field/api',
    '@jadwalh-field/hooks',
    '@jadwalh-field/utils',
    '@jadwalh-field/ui',
  ],
};

export default nextConfig;