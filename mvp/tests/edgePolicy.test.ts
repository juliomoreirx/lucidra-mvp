import { describe, expect, it } from 'vitest';
import { evaluateEdgeRequest } from '../src/server/edgePolicy';

describe('Edge policy — proteção gratuita, noindex e redirect 301', () => {
  it('bloqueia acesso sem credenciais quando PREVIEW_AUTH_PASS está ativa', () => {
    const req = new Request('https://lucidra.pages.dev/');
    const res = evaluateEdgeRequest(req, {
      ALLOW_INDEXING: 'false',
      PREVIEW_AUTH_USER: 'lucidra',
      PREVIEW_AUTH_PASS: 'segredo-validacao',
    });

    expect(res.action).toBe('unauthorized');
    if (res.action === 'unauthorized') {
      expect(res.response.status).toBe(401);
      expect(res.response.headers.get('WWW-Authenticate')).toContain('Basic');
      expect(res.response.headers.get('X-Robots-Tag')).toContain('noindex');
    }
  });

  it('libera acesso com Basic Auth válido e mantém X-Robots-Tag noindex no ambiente provisório', () => {
    const token = Buffer.from('lucidra:segredo-validacao').toString('base64');
    const req = new Request('https://lucidra.pages.dev/ar-condicionado/custo-real', {
      headers: { Authorization: `Basic ${token}` },
    });
    const res = evaluateEdgeRequest(req, {
      ALLOW_INDEXING: 'false',
      PREVIEW_AUTH_USER: 'lucidra',
      PREVIEW_AUTH_PASS: 'segredo-validacao',
    });

    expect(res).toEqual({ action: 'next', addNoIndexHeader: true });
  });

  it('redireciona 301 do subdomínio pages.dev para lucidra.com.br preservando parâmetros de link compartilhado', () => {
    const req = new Request(
      'https://lucidra.pages.dev/ar-condicionado/custo-real?v=1.0&modo=substituir&btu=18k&h=6&d=20&m=8&t=1.05&ref=share'
    );
    const res = evaluateEdgeRequest(req, {
      ALLOW_INDEXING: 'true',
      CANONICAL_REDIRECT_HOST: 'lucidra.com.br',
    });

    expect(res.action).toBe('redirect');
    if (res.action === 'redirect') {
      expect(res.response.status).toBe(301);
      expect(res.response.headers.get('Location')).toBe(
        'https://lucidra.com.br/ar-condicionado/custo-real?v=1.0&modo=substituir&btu=18k&h=6&d=20&m=8&t=1.05&ref=share'
      );
    }
  });

  it('não adiciona noindex nem redireciona quando já está no host oficial indexável', () => {
    const req = new Request('https://lucidra.com.br/ar-condicionado/custo-real');
    const res = evaluateEdgeRequest(req, {
      ALLOW_INDEXING: 'true',
      CANONICAL_REDIRECT_HOST: 'lucidra.com.br',
    });

    expect(res).toEqual({ action: 'next', addNoIndexHeader: false });
  });
});
