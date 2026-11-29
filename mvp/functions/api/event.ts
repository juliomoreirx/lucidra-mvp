import {
  SlidingWindowRateLimiter,
  handleTelemetryIntake,
  type IntakeStorageAdapter,
  type StoredErrorReport,
  type StoredTelemetryEvent,
} from '../../src/server/intake';

interface D1DatabaseLike {
  prepare(query: string): {
    bind(...values: unknown[]): { run(): Promise<unknown> };
  };
}

interface Env {
  DB?: D1DatabaseLike;
  ALLOWED_ORIGINS?: string;
}

const rateLimiter = new SlidingWindowRateLimiter(60, 60_000);

function createD1Adapter(db?: D1DatabaseLike): IntakeStorageAdapter {
  return {
    async saveEvent(event: StoredTelemetryEvent) {
      if (!db) return;
      await db
        .prepare('INSERT INTO telemetry_events (event_name, payload_json, created_at) VALUES (?, ?, ?)')
        .bind(event.name, JSON.stringify(event.payload), event.createdAt)
        .run();
    },
    async saveReport(_report: StoredErrorReport) {
      // Não utilizado neste endpoint
    },
  };
}

export async function onRequestPost(context: { request: Request; env: Env }): Promise<Response> {
  const rawBody = await context.request.text();
  const origin = context.request.headers.get('Origin');
  const allowedOrigins = (context.env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const clientKey = context.request.headers.get('CF-Connecting-IP') ?? 'edge-anon';

  const result = await handleTelemetryIntake({
    rawBody,
    origin,
    allowedOrigins,
    clientKey,
    rateLimiter,
    store: createD1Adapter(context.env.DB),
  });

  return new Response(JSON.stringify(result.body), {
    status: result.status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}
