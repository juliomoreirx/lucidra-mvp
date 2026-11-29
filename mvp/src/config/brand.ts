/**
 * Configuração centralizada de identidade da marca Lucidra.
 * Evita duplicação de nome, slogan, domínio, metadados SEO e caminhos de ativos visuais.
 */
export const BRAND = {
  name: 'Lucidra',
  wordmark: 'lucidra.',
  slogan: 'Descubra o valor real.',
  positioning: 'Plataforma independente de inteligência de consumo',
  mission: 'Transformar dados complexos em decisões de compra simples.',
  domain: 'lucidra.com.br',
  defaultSiteUrl: 'https://lucidra.com.br',
  locale: 'pt_BR',
  faviconPath: '/favicon.svg',
  ogImagePath: '/og-default.png',
  ogImageSvgPath: '/og-default.svg',
  ogImageAlt: 'Lucidra — Descubra o valor real. Plataforma independente de inteligência de consumo.',
  colors: {
    bg: '#F8F9F6',
    ink: '#142B39',
    accent: '#167568',
    accentOnDark: '#28B5A0',
  },
  assets: {
    logoLight: '/brand/logo-light.svg',
    logoDark: '/brand/logo-dark.svg',
    logoMonoDark: '/brand/logo-mono-dark.svg',
    logoMonoLight: '/brand/logo-mono-light.svg',
    appIcon: '/brand/app-icon.svg',
    socialAvatar: '/brand/social-avatar.svg',
  },
} as const;

export function formatPageTitle(pageTitle: string): string {
  return `${pageTitle} — ${BRAND.name}`;
}

export function resolveSiteUrl(astroSite?: URL | string, publicSiteUrl?: string): string {
  const raw = astroSite?.toString() || publicSiteUrl || BRAND.defaultSiteUrl;
  return raw.replace(/\/$/, '');
}

export function isIndexingAllowed(appEnv?: string, allowIndexingFlag?: string): boolean {
  return appEnv === 'production' && allowIndexingFlag === 'true';
}
