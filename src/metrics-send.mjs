// The background sender of the anonymous numbers: reads one request from its environment, sends at most one event, says nothing.
import { send, SEND_LIMIT_MS } from './metrics.mjs';

setTimeout(() => process.exit(0), SEND_LIMIT_MS + 2000).unref();
try {
  const raw = process.env.SPILLPROOF_METRICS_PAYLOAD; delete process.env.SPILLPROOF_METRICS_PAYLOAD;
  if (raw) { const { kind, props } = JSON.parse(raw); await send(kind, props); }
} catch { /* nothing to report */ }
