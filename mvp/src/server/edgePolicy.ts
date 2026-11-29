/**
 * Política de borda (Cloudflare Pages Functions Middleware) — 100% gratuita e portável.
 * 1. Redirecionamento 301 futuro para o domínio oficial (preservando pathname + querystring dos links compartilhados).
 * 2. Proteção gratuita do ambiente provisório via HTTP Basic Auth (sem cartão de crédito / Zero Trust).
 * 3. Bloqueio de indexação via cabeçalho HTTP X-Robots-Tag fora da produção indexável.
 */
export interface EdgePolicyEnv {
  ALLOW_INDEXING?: string;
  PREVIEW_AUTH_USER?: string;
  PREVIEW_AUTH_PASS?: string;
  CANONICAL_REDIRECT_HOST?: string;
}

function timingSafeEqual(a: string, b: string): boolean {
  const len = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < len; i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

function decodeBase64(input: string): string | null {
  try {
    if (typeof atob === 'function') {
      return atob(input);
    }
    return Buffer.from(input, 'base64').toString('utf8');
  } catch {
    return null;
  }
}

export function evaluateEdgeRequest(
  request: Request,
  env: EdgePolicyEnv
): { action: 'redirect' | 'unauthorized'; response: Response } | { action: 'next'; addNoIndexHeader: boolean } {
  const url = new URL(request.url);
  const allowIndexing = env.ALLOW_INDEXING === 'true';

  // 1. Redirecionamento 301 futuro (ex.: lucidra.pages.dev -> lucidra.com.br preservando querystring)
  const targetHost = env.CANONICAL_REDIRECT_HOST?.trim().toLowerCase();
  if (targetHost && url.hostname.toLowerCase() !== targetHost) {
    const dest = new URL(url.pathname + url.search, `https://${targetHost}`);
    return {
      action: 'redirect',
      response: Response.redirect(dest.toString(), 301),
    };
  }

  // 2. Proteção gratuita do ambiente provisório (ativa somente quando PREVIEW_AUTH_PASS estiver configurada)
  const expectedPass = env.PREVIEW_AUTH_PASS?.trim();
  if (expectedPass) {
    const expectedUser = (env.PREVIEW_AUTH_USER?.trim() || 'lucidra');
    const authHeader = request.headers.get('Authorization') || '';
    let authorized = false;

    if (authHeader.startsWith('Basic ')) {
      const decoded = decodeBase64(authHeader.slice(6).trim());
      if (decoded !== null) {
        const sep = decoded.indexOf(':');
        if (sep !== -1) {
          const user = decoded.slice(0, sep);
          const pass = decoded.slice(sep + 1);
          authorized = timingSafeEqual(user, expectedUser) && timingSafeEqual(pass, expectedPass);
        }
      }
    }

    if (!authorized) {
      return {
        action: 'unauthorized',
        response: new Response('Acesso restrito ao ambiente de validação da Lucidra.', {
          status: 401,
          headers: {
            'WWW-Authenticate': 'Basic realm="Lucidra - Ambiente de Validacao", charset="UTF-8"',
            'X-Robots-Tag': 'noindex, nofollow, noarchive',
            'Cache-Control': 'no-store',
            'Content-Type': 'text/plain; charset=utf-8',
          },
        }),
      };
    }
  }

  return {
    action: 'next',
    addNoIndexHeader: !allowIndexing,
  };
}
