// ==========================================================================
// GET /api/events — Server-Sent Events stream of Looking Glass updates.
// Emits a full `directory` snapshot immediately, then again whenever the
// registry version changes (checked every 2.5s). Clients reconnect via
// native EventSource retry when the function's execution window ends.
// ==========================================================================

import { getStore } from './_lib/store.js';
import { directorySnapshot } from './_lib/registry.js';

const POLL_MS = 2500;
const PING_MS = 15_000;
const MAX_LIFETIME_MS = 270_000; // stay under the 300s function ceiling

export default async function handler(req, res) {
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const store = getStore();
  let open = true;
  req.on('close', () => { open = false; });

  const send = (event, data) => {
    if (!open) return;
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  res.write('retry: 3000\n\n');

  let lastVersion = -1;
  try {
    const snapshot = await directorySnapshot(store);
    lastVersion = snapshot.version;
    send('directory', snapshot);
  } catch (err) {
    send('feed-error', { error: 'snapshot failed' });
  }

  const started = Date.now();
  let lastPing = Date.now();

  while (open && Date.now() - started < MAX_LIFETIME_MS) {
    await new Promise(r => setTimeout(r, POLL_MS));
    if (!open) break;
    try {
      const version = await store.getVersion();
      if (version !== lastVersion) {
        const snapshot = await directorySnapshot(store);
        lastVersion = snapshot.version;
        send('directory', snapshot);
      } else if (Date.now() - lastPing > PING_MS) {
        res.write(`: gossip-ping ${Date.now()}\n\n`);
        lastPing = Date.now();
      }
    } catch {
      // transient store hiccup — keep the stream alive and retry next poll
    }
  }

  if (open) {
    send('rotate', { reason: 'stream window elapsed — reconnect' });
    res.end();
  }
}
