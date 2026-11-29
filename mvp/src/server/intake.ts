import type { TelemetryEventName } from '../domain/telemetry';

export const ALLOWED_EVENTS: ReadonlySet<TelemetryEventName> = new Set([
  'tool_viewed',
  'simulation_started',
  'simulation_completed',
  'product_searched',
  'manual_price_entered',
  'share_initiated',
  'share_visit_received',
  'commercial_click',
  'error_reported',
]);

export const MAX_PAYLOAD_BYTES = 2048;
export const MAX_REPORT_LENGTH = 500;
export const TELEMETRY_RETENTION_DAYS = 180;
export const REPORT_RETENTION_DAYS = 90;

export interface StoredTelemetryEvent {
  name: TelemetryEventName;
  payload: Record<string, string | number | boolean>;
  createdAt: string;
}

export interface StoredErrorReport {
  target: string;
  description: string;
  createdAt: string;
}

export interface IntakeStorageAdapter {
  saveEvent(event: StoredTelemetryEvent): Promise<void>;
  saveReport(report: StoredErrorReport): Promise<void>;
}

/**
 * Adaptador em memória para testes automatizados e ambiente de desenvolvimento local.
 */
export class InMemoryIntakeStore implements IntakeStorageAdapter {
  events: StoredTelemetryEvent[] = [];
  reports: StoredErrorReport[] = [];

  async saveEvent(event: StoredTelemetryEvent): Promise<void> {
    this.events.push(event);
  }

  async saveReport(report: StoredErrorReport): Promise<void> {
    this.reports.push(report);
  }
}

/**
 * Limitador de taxa simples por janela de tempo (em memória para testes/edge isolado;
 * em produção complementado por Cloudflare WAF Rate Limiting na borda).
 */
export class SlidingWindowRateLimiter {
  private hits = new Map<string, number[]>();
  private readonly maxHits: number;
  private readonly windowMs: number;

  constructor(maxHits: number, windowMs: number) {
    this.maxHits = maxHits;
    this.windowMs = windowMs;
  }

  allow(key: string, nowMs = Date.now()): boolean {
    const cutoff = nowMs - this.windowMs;
    const list = (this.hits.get(key) ?? []).filter((t) => t > cutoff);
    if (list.length >= this.maxHits) {
      this.hits.set(key, list);
      return false;
    }
    list.push(nowMs);
    this.hits.set(key, list);
    return true;
  }
}

export interface IntakeResponse {
  status: number;
  body: { ok: boolean; error?: string };
}

const FORBIDDEN_PII_KEYS = /email|cpf|cnpj|nome|name|phone|telefone|endereco|address|ip|cookie|token/i;

export function isAllowedOrigin(
  originHeader: string | null | undefined,
  allowedOrigins: string[]
): boolean {
  if (!originHeader) return true; // requisições same-origin sem header Origin (ex.: alguns browsers)
  if (allowedOrigins.length === 0) return true;
  return allowedOrigins.includes(originHeader);
}

export function sanitizePlainText(input: string, maxLen: number): string {
  return input
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export async function handleTelemetryIntake(params: {
  rawBody: string;
  origin?: string | null;
  allowedOrigins?: string[];
  clientKey?: string;
  rateLimiter?: SlidingWindowRateLimiter;
  store: IntakeStorageAdapter;
}): Promise<IntakeResponse> {
  const { rawBody, origin, allowedOrigins = [], clientKey = 'anon', rateLimiter, store } = params;

  if (!isAllowedOrigin(origin, allowedOrigins)) {
    return { status: 403, body: { ok: false, error: 'origin_not_allowed' } };
  }
  if (Buffer.byteLength(rawBody, 'utf8') > MAX_PAYLOAD_BYTES) {
    return { status: 413, body: { ok: false, error: 'payload_too_large' } };
  }
  if (rateLimiter && !rateLimiter.allow(clientKey)) {
    return { status: 429, body: { ok: false, error: 'rate_limited' } };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return { status: 400, body: { ok: false, error: 'invalid_json' } };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { status: 400, body: { ok: false, error: 'invalid_payload' } };
  }

  const obj = parsed as Record<string, unknown>;
  const name = obj.name;
  if (typeof name !== 'string' || !ALLOWED_EVENTS.has(name as TelemetryEventName)) {
    return { status: 400, body: { ok: false, error: 'invalid_event_name' } };
  }

  const cleanPayload: Record<string, string | number | boolean> = {};
  if (obj.payload && typeof obj.payload === 'object' && !Array.isArray(obj.payload)) {
    const entries = Object.entries(obj.payload as Record<string, unknown>).slice(0, 10);
    for (const [k, v] of entries) {
      if (FORBIDDEN_PII_KEYS.test(k)) {
        return { status: 400, body: { ok: false, error: 'pii_field_rejected' } };
      }
      if (typeof v === 'string') {
        cleanPayload[k.slice(0, 40)] = sanitizePlainText(v, 80);
      } else if (typeof v === 'number' && Number.isFinite(v)) {
        cleanPayload[k.slice(0, 40)] = v;
      } else if (typeof v === 'boolean') {
        cleanPayload[k.slice(0, 40)] = v;
      }
    }
  }

  await store.saveEvent({
    name: name as TelemetryEventName,
    payload: cleanPayload,
    createdAt: new Date().toISOString(),
  });

  return { status: 202, body: { ok: true } };
}

export async function handleErrorReportIntake(params: {
  rawBody: string;
  origin?: string | null;
  allowedOrigins?: string[];
  clientKey?: string;
  rateLimiter?: SlidingWindowRateLimiter;
  store: IntakeStorageAdapter;
}): Promise<IntakeResponse> {
  const { rawBody, origin, allowedOrigins = [], clientKey = 'anon', rateLimiter, store } = params;

  if (!isAllowedOrigin(origin, allowedOrigins)) {
    return { status: 403, body: { ok: false, error: 'origin_not_allowed' } };
  }
  if (Buffer.byteLength(rawBody, 'utf8') > MAX_PAYLOAD_BYTES) {
    return { status: 413, body: { ok: false, error: 'payload_too_large' } };
  }
  if (rateLimiter && !rateLimiter.allow(clientKey)) {
    return { status: 429, body: { ok: false, error: 'rate_limited' } };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return { status: 400, body: { ok: false, error: 'invalid_json' } };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { status: 400, body: { ok: false, error: 'invalid_payload' } };
  }

  const obj = parsed as Record<string, unknown>;

  // Honeypot anti-spam: bots que preenchem campo oculto "website" recebem 202 silencioso sem gravar
  if (typeof obj.website === 'string' && obj.website.trim().length > 0) {
    return { status: 202, body: { ok: true } };
  }

  const target = typeof obj.target === 'string' ? sanitizePlainText(obj.target, 80) : 'geral';
  const description =
    typeof obj.description === 'string' ? sanitizePlainText(obj.description, MAX_REPORT_LENGTH) : '';

  if (description.length < 5) {
    return { status: 400, body: { ok: false, error: 'description_too_short' } };
  }

  await store.saveReport({
    target: target || 'geral',
    description,
    createdAt: new Date().toISOString(),
  });

  return { status: 201, body: { ok: true } };
}
