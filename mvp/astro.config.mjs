// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

const rawSiteUrl =
  process.env.SITE_URL ||
  process.env.PUBLIC_SITE_URL ||
  process.env.CF_PAGES_URL ||
  'https://lucidra.com.br';
const siteUrl = rawSiteUrl.replace(/\/$/, '');

export default defineConfig({
  site: siteUrl,
  output: 'static',
  integrations: [react(), sitemap()],
  vite: {
    plugins: [tailwindcss()],
  },
});
