import { describe, expect, it } from 'vitest';
import {
  InMemoryIntakeStore,
  MAX_PAYLOAD_BYTES,
  SlidingWindowRateLimiter,
  handleErrorReportIntake,
  handleTelemetryIntake,
} from '../src/server/intake';

describe('Endpoints mínimos de produção — Telemetria e Reporte R06 (intake)', () => {
  it('aceita evento válido da allowlist e persiste no adaptador sem PII', async () => {
    const store = new InMemoryIntakeStore();
    const res = await handleTelemetryIntake({
      rawBody: JSON.stringify({
        name: 'simulation_completed',
        payload: { mode: 'novo', btu_bucket: '12k', has_price: true },
      }),
      origin: 'https://criterio.exemplo.br',
      allowedOrigins: ['https://criterio.exemplo.br'],
      store,
    });

    expect(res.status).toBe(202);
    expect(res.body.ok).toBe(true);
    expect(store.events).toHaveLength(1);
    expect(store.events[0].name).toBe('simulation_completed');
  });

  it('rejeita eventos fora da allowlist, campos de PII, origem não autorizada e payload > 2KB', async () => {
    const store = new InMemoryIntakeStore();

    const invalidEvent = await handleTelemetryIntake({
      rawBody: JSON.stringify({ name: 'hack_event', payload: {} }),
      store,
    });
    expect(invalidEvent.status).toBe(400);

    const piiAttempt = await handleTelemetryIntake({
      rawBody: JSON.stringify({ name: 'tool_viewed', payload: { email: 'a@b.com' } }),
      store,
    });
    expect(piiAttempt.status).toBe(400);
    expect(piiAttempt.body.error).toBe('pii_field_rejected');

    const badOrigin = await handleTelemetryIntake({
      rawBody: JSON.stringify({ name: 'tool_viewed', payload: {} }),
      origin: 'https://evil.example',
      allowedOrigins: ['https://criterio.exemplo.br'],
      store,
    });
    expect(badOrigin.status).toBe(403);

    const huge = await handleTelemetryIntake({
      rawBody: 'x'.repeat(MAX_PAYLOAD_BYTES + 10),
      store,
    });
    expect(huge.status).toBe(413);
    expect(store.events).toHaveLength(0);
  });

  it('aplica rate limiting e protege /api/report com honeypot e sanitização HTML', async () => {
    const store = new InMemoryIntakeStore();
    const limiter = new SlidingWindowRateLimiter(2, 60_000);

    // Honeypot preenchido por bot: retorna 202 silencioso mas NÃO grava no banco
    const bot = await handleErrorReportIntake({
      rawBody: JSON.stringify({
        target: 'geral',
        description: 'spam message',
        website: 'http://spam.example',
      }),
      clientKey: 'bot-1',
      rateLimiter: limiter,
      store,
    });
    expect(bot.status).toBe(202);
    expect(store.reports).toHaveLength(0);

    // Reporte legítimo com tags HTML é sanitizado e gravado
    const valid = await handleErrorReportIntake({
      rawBody: JSON.stringify({
        target: 'elgin-hjfi12c2wb',
        description: '<b>Preço</b> mudou para R$ 2.290 na loja X',
      }),
      clientKey: 'user-1',
      rateLimiter: limiter,
      store,
    });
    expect(valid.status).toBe(201);
    expect(store.reports).toHaveLength(1);
    expect(store.reports[0].description).toBe('Preço mudou para R$ 2.290 na loja X');

    // Estoura rate limit na 3ª tentativa da mesma chave
    await handleErrorReportIntake({
      rawBody: JSON.stringify({ target: 'geral', description: 'Segundo reporte valido' }),
      clientKey: 'user-1',
      rateLimiter: limiter,
      store,
    });
    const blocked = await handleErrorReportIntake({
      rawBody: JSON.stringify({ target: 'geral', description: 'Terceiro reporte bloqueado' }),
      clientKey: 'user-1',
      rateLimiter: limiter,
      store,
    });
    expect(blocked.status).toBe(429);
  });
});
