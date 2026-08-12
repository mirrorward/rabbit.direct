// ==========================================================================
// POST /api/publish — Looking Glass publish gateway.
//
// Burrows never talk to this endpoint. They announce to a Looking Glass
// (the official coordinator at tracker.rabbit.direct). Looking Glass
// instances — official and community-run — publish their verified index
// views here, and the directory aggregates them into the live index.
//
// Verified per publish:
//   - the glass's Ed25519 signature over the canonical publish payload
//     (glass names are self-certifying, first-key-wins), and
//   - each relayed burrow's own signed descriptor envelope, so burrow
//     identity continuity holds across glasses (first-key-wins per name).
// ==========================================================================

import { getStore } from './_lib/store.js';
import {
  ensureSeeded,
  validatePublishEnvelope,
  validateBurrowEntry,
  verifySignature,
  markPresence,
  pruneSources,
  isOfficialGlass,
  MIN_PUBLISH_INTERVAL_S,
  GLASS_WINDOW_MS,
  MAX_GLASSES,
  MAX_BURROWS
} from './_lib/registry.js';
import { trackerNameBinding } from './_lib/tracker.js';

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') {
    return res.status(405).json({
      ok: false,
      error: 'method not allowed — Looking Glass instances POST signed publish envelopes here'
    });
  }

  const body = req.body;
  const invalid = validatePublishEnvelope(body);
  if (invalid) {
    return res.status(400).json({ ok: false, error: invalid });
  }

  const { publish, publicKey, signature } = body;
  const glassName = publish.glass.name.toLowerCase();
  const store = getStore();
  await ensureSeeded(store);

  // Throttle per (glass, key) so an imposter publishing under someone
  // else's glass name can never starve the real operator.
  if (!(await store.rateLimit(`glass:${glassName}:${publicKey.slice(0, 16)}`, MIN_PUBLISH_INTERVAL_S))) {
    return res.status(429).json({
      ok: false,
      error: `publish throttled — one publish per ${MIN_PUBLISH_INTERVAL_S}s per glass`
    });
  }

  if (!verifySignature(publish, publicKey, signature)) {
    return res.status(401).json({ ok: false, error: 'Ed25519 signature verification failed for publish payload' });
  }

  const existingGlass = await store.getGlass(glassName);
  if (existingGlass && existingGlass.identityKey !== publicKey.toLowerCase()) {
    return res.status(409).json({
      ok: false,
      error: `glass '${glassName}' is already registered under a different Ed25519 identity (first-key-wins)`
    });
  }
  if (!existingGlass && (await store.getAllGlasses()).length >= MAX_GLASSES) {
    return res.status(507).json({ ok: false, error: 'directory is at Looking Glass capacity' });
  }

  const now = Date.now();
  const official = isOfficialGlass(glassName);
  const newGlass = !existingGlass;

  // Fold each relayed burrow envelope into the registry.
  const accepted = [];
  const rejected = [];
  const joined = [];
  let burrowCount = (await store.getAllBurrows()).length;

  for (const entry of publish.burrows) {
    const name = entry?.descriptor?.name;
    const entryInvalid = validateBurrowEntry(entry);
    if (entryInvalid) {
      rejected.push({ name: typeof name === 'string' ? name : '(invalid)', reason: entryInvalid });
      continue;
    }
    if (!verifySignature(entry.descriptor, entry.publicKey, entry.signature)) {
      rejected.push({ name, reason: 'burrow Ed25519 signature verification failed' });
      continue;
    }

    const existing = await store.getBurrow(name);
    const identityKey = entry.publicKey.toLowerCase();
    if (existing && !existing.seed && existing.identityKey !== identityKey) {
      rejected.push({ name, reason: 'name already bound to a different burrow identity (first-key-wins)' });
      continue;
    }
    // Names claimed on the official tracker (shared Redis) are bound to
    // that identity network-wide.
    const trackerKey = await trackerNameBinding(name);
    if (trackerKey && trackerKey !== identityKey) {
      rejected.push({ name, reason: 'name is bound to a different identity on the official tracker (first-key-wins)' });
      continue;
    }
    const isNew = !existing || existing.seed;
    if (isNew && burrowCount >= MAX_BURROWS) {
      rejected.push({ name, reason: 'directory is at burrow capacity' });
      continue;
    }
    const prior = existing && !existing.seed ? existing : null;

    const online = entry.observed?.status !== 'offline';
    const d = entry.descriptor;
    // Keep the freshest descriptor if another glass already relayed a newer one.
    const useEntryDescriptor = !prior || (prior.descriptor?.ts ?? 0) <= d.ts;

    const record = {
      name,
      identityKey,
      sysop: useEntryDescriptor ? d.sysop : prior.sysop,
      description: useEntryDescriptor ? d.description : prior.description,
      plan: useEntryDescriptor ? d.plan : prior.plan,
      listeners: useEntryDescriptor ? d.listeners : prior.listeners,
      quicUri: useEntryDescriptor ? d.quicUri : prior.quicUri,
      wsUri: useEntryDescriptor ? d.wsUri : prior.wsUri,
      descriptor: useEntryDescriptor ? d : prior.descriptor,
      signature: useEntryDescriptor ? entry.signature.toLowerCase() : prior.signature,
      firstSeen: prior?.firstSeen ?? now,
      lastSeen: online ? now : prior?.lastSeen ?? 0,
      reportCount: (prior?.reportCount ?? 0) + 1,
      slots: online ? markPresence(prior?.slots ?? {}, now) : prior?.slots ?? {},
      sources: pruneSources({
        ...(prior?.sources ?? {}),
        [glassName]: { t: now, status: online ? 'online' : 'offline' }
      }, now)
    };

    await store.putBurrow(record);
    accepted.push(name);
    if (isNew) { joined.push(name); burrowCount++; }
  }

  await store.putGlass({
    name: glassName,
    identityKey: publicKey.toLowerCase(),
    operator: publish.glass.operator,
    url: publish.glass.url,
    firstSeen: existingGlass?.firstSeen ?? now,
    lastPublish: now,
    publishCount: (existingGlass?.publishCount ?? 0) + 1,
    burrowsReported: accepted.length
  });

  // Log sparingly: glass arrivals and new burrows, not every heartbeat.
  const label = official ? 'OFFICIAL' : 'COMMUNITY';
  if (newGlass) {
    await store.pushLog({
      t: now,
      type: 'glass-join',
      name: glassName,
      msg: `Looking Glass '${glassName}' connected to the directory (${label}, sig VALID)`
    });
  }
  for (const name of joined) {
    await store.pushLog({
      t: now,
      type: 'join',
      name,
      msg: `Burrow '${name}' surfaced in the index via glass '${glassName}' (sig VALID)`
    });
  }
  const version = await store.bumpVersion();

  return res.status(200).json({
    ok: true,
    glass: glassName,
    official,
    accepted: accepted.length,
    rejected,
    newBurrows: joined,
    version,
    serverTime: now,
    freshWindowMs: GLASS_WINDOW_MS,
    hint: `publish again within ${Math.floor(GLASS_WINDOW_MS / 1000)}s to keep your reported burrows listed online`,
    durable: store.durable
  });
}
