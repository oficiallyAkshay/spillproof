// The only file of spillproof that opens a network connection, and only when the person said yes (metrics.mjs decides).
// It reads one event on standard input, checks it again against the list, and posts it with a 3 second limit. Every failure is silent.
import { eventFault } from './metrics.mjs';

let text = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (c) => { text += c; });
process.stdin.on('end', async () => {
  try {
    const ev = JSON.parse(text);
    if (eventFault(ev) || !ev.api_key) return;
    await fetch('https://us.i.posthog.com/capture/', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(ev), signal: AbortSignal.timeout(3000) });
  } catch { /* silent */ }
});
setTimeout(() => process.exit(0), 5000).unref();
