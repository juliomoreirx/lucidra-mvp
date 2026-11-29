export type TelemetryEventName =
  | 'tool_viewed'
  | 'simulation_started'
  | 'simulation_completed'
  | 'product_searched'
  | 'manual_price_entered'
  | 'share_initiated'
  | 'share_visit_received'
  | 'commercial_click'
  | 'error_reported';

export interface TelemetryEvent {
  name: TelemetryEventName;
  timestamp: string;
  payload: Record<string, string | number | boolean>;
}

const localLog: TelemetryEvent[] = [];

/**
 * Telemetria mínima privacy-first (LGPD): zero cookies, zero PII, zero fingerprinting.
 * No protótipo local, apenas registra em memória para inspeção técnica sem envio externo.
 */
export function trackEvent(
  name: TelemetryEventName,
  payload: Record<string, string | number | boolean> = {}
): TelemetryEvent {
  const evt: TelemetryEvent = {
    name,
    timestamp: new Date().toISOString(),
    payload,
  };
  localLog.push(evt);
  if (typeof window !== 'undefined') {
    (window as unknown as { __criterioTelemetry?: TelemetryEvent[] }).__criterioTelemetry = localLog;
    // Envio opcional para /api/event somente quando explicitamente habilitado em produção
    const enableApi =
      (import.meta as unknown as { env?: Record<string, string> }).env?.PUBLIC_ENABLE_API === 'true';
    if (enableApi && typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      try {
        const blob = new Blob([JSON.stringify({ name, payload })], { type: 'application/json' });
        navigator.sendBeacon('/api/event', blob);
      } catch {
        // Falha silenciosa para nunca degradar a experiência do usuário
      }
    }
  }
  return evt;
}

export function getTelemetryLog(): readonly TelemetryEvent[] {
  return localLog;
}

export function clearTelemetryLog(): void {
  localLog.length = 0;
}
