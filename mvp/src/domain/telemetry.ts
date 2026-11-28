export type TelemetryEventName =
  | 'tool_viewed'
  | 'simulation_started'
  | 'simulation_completed'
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
    // Exposto apenas para inspeção no protótipo local
    (window as unknown as { __criterioTelemetry?: TelemetryEvent[] }).__criterioTelemetry = localLog;
  }
  return evt;
}

export function getTelemetryLog(): readonly TelemetryEvent[] {
  return localLog;
}

export function clearTelemetryLog(): void {
  localLog.length = 0;
}
