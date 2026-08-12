// ==========================================================================
// GET /api/burrows — full Looking Glass directory snapshot.
// ==========================================================================

import { getStore } from './_lib/store.js';
import { directorySnapshot } from './_lib/registry.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'method not allowed' });
  }
  const snapshot = await directorySnapshot(getStore());
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({ ok: true, ...snapshot });
}
