import type { NextConfig } from 'next';

// Fail the deployment early instead of shipping a site that calls localhost.
if (process.env.VERCEL && !process.env.NEXT_PUBLIC_API_URL?.startsWith('https://')) {
  throw new Error('NEXT_PUBLIC_API_URL must be set to the https:// URL of the API');
}

const config: NextConfig = {};

export default config;
