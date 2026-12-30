// The background writer of the activity record: reads one payload from its environment, writes one line, and says nothing. When the
// person said yes to anonymous numbers, it then sends the day's counts, if the day has none yet (src/metrics.mjs).
import { writeActivity } from './activity.mjs';
import { send } from './metrics.mjs';
try {
  const raw = process.env.SPILLPROOF_ACTIVITY_PAYLOAD; delete process.env.SPILLPROOF_ACTIVITY_PAYLOAD;
  if (raw) { writeActivity(JSON.parse(raw)); await send('daily'); }
} catch { /* nothing to report */ }
