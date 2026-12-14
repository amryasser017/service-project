import type { NextConfig } from 'next';

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  output: 'standalone',
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default config;
