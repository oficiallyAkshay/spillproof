// The background writer of the activity record: reads one payload from its environment, writes one line, and says nothing.
import { writeActivity } from './activity.mjs';
try {
  const raw = process.env.SPILLPROOF_ACTIVITY_PAYLOAD; delete process.env.SPILLPROOF_ACTIVITY_PAYLOAD;
  if (raw) writeActivity(JSON.parse(raw));
} catch { /* nothing to report */ }
