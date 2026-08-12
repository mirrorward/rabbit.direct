// ==========================================================================
// Live view of the official tracker (tracker.rabbit.direct) read directly
// from the SHARED Upstash Redis database. Burrows announce to the tracker;
// this module folds those records into the directory's snapshot at read
// time, so the tracker and the directory can never be out of sync.
//
// Tracker key namespace (written by the glass.rabbit.direct project):
//   burrows:index   set of burrow fingerprints
//   burrow:<fp>     announce record { descriptor, signature, slug, ttl,
//                   firstSeen, lastSeen, announceCount, slots }
//   name:<name>     burrow name -> fingerprint binding
//   tracker:meta    { firstSeen, lastAnnounce, announceCount }
//
// Presence-slot math mirrors registry.js exactly.
// ==========================================================================

import { Redis } from '@upstash/redis';

export const TRACKER_GLASS_NAME = 'tracker.rabbit.direct';
const TRACKER_URL = 'https://glass.rabbit.direct';
const TRACKER_OPERATOR = 'RabbitHole (official tracker)';

const INDEX_KEY = 'burrows:index';
const META_KEY = 'tracker:meta';
const burrowKey = fp => `burrow:${fp}`;
const nameKey = name => `name:${String(name).toLowerCase()}`;

const SLOT_MS = 2 * 60 * 60 * 1000;
const SLOTS_PER_DAY = 12;
const SLOT_RETENTION = 7 * SLOTS_PER_DAY;

function redisEnv() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  return url && token ? { url, token } : null;
}

let client = null;
function getRedis() {
  if (client) return client;
  const env = redisEnv();
  if (!env) return null;
  client = new Redis(env);
  return client;
}

// Same daily-presence math as registry.js observedUptime, applied to the
// tracker's per-announce slots.
function observedUptime(record, now) {
  const slots = record.slots || {};
  const current = Math.floor(now / SLOT_MS);
  const firstSlot = Math.floor(record.firstSeen / SLOT_MS);
  const days = [];
  for (let day = 6; day >= 0; day--) {
    const dayEnd = current - day * SLOTS_PER_DAY;
    const dayStart = dayEnd - SLOTS_PER_DAY + 1;
    if (dayEnd < firstSlot) { days.push(0); continue; }
    let present = 0, observed = 0;
    for (let s = dayStart; s <= dayEnd; s++) {
      if (s < firstSlot || s > current) continue;
      observed++;
      if (slots[s]) present++;
    }
    days.push(observed === 0 ? 0 : Math.round((present / observed) * 1000) / 10);
  }
  const elapsed = Math.max(1, Math.min(current - firstSlot + 1, SLOT_RETENTION));
  const presentTotal = Object.keys(slots).filter(s => Number(s) >= current - SLOT_RETENTION).length;
  const ratio = Math.min(100, Math.round((presentTotal / elapsed) * 1000) / 10);
  return { sparkline: days, uptime: `${ratio}%` };
}

// Tracker records go offline after 2×ttl (+slack), matching the tracker's
// own /api/resolve semantics rather than the directory's publish window.
function isOnline(record, now) {
  return now - record.lastSeen <= record.ttl * 2 * 1000 + 30_000;
}

function toDirectoryBurrow(record, now) {
  const d = record.descriptor;
  const online = isOnline(record, now);
  const { sparkline, uptime } = observedUptime(record, now);
  return {
    name: d.name,
    sysop: d.sysop || d.name.split('@')[0],
    status: online ? 'online' : 'offline',
    uptime,
    sparkline,
    description: d.description || 'A sovereign Burrow announcing to the official tracker.',
    listeners: d.listeners?.length ? d.listeners : ['quic'],
    identity: d.publicKey.toLowerCase(),
    plan: d.plan || '(no .plan published)',
    quicUri: d.endpoints?.quic || '',
    wsUri: d.endpoints?.ws || '',
    seed: false,
    live: true,
    firstSeen: record.firstSeen,
    lastSeen: record.lastSeen,
    reportCount: record.announceCount,
    sources: [{ glass: TRACKER_GLASS_NAME, official: true, status: online ? 'online' : 'offline', t: record.lastSeen }],
    descriptor: d,
    publicKey: d.publicKey.toLowerCase(),
    signature: record.signature,
    directUrl: record.slug ? `https://${record.slug}.glass.rabbit.direct` : ''
  };
}

/**
 * The tracker's current index as directory-shaped public burrows, plus the
 * tracker's glass card. Returns empty when the shared Redis isn't attached
 * (local dev without env vars) so callers degrade gracefully.
 */
export async function trackerSnapshot(now = Date.now()) {
  const redis = getRedis();
  if (!redis) return { burrows: [], glass: null };

  const [fps, meta] = await Promise.all([
    redis.smembers(INDEX_KEY),
    redis.get(META_KEY)
  ]);
  const records = fps.length ? await redis.mget(...fps.map(burrowKey)) : [];
  const burrows = records.filter(Boolean).map(r => toDirectoryBurrow(r, now));

  const lastAnnounce = meta?.lastAnnounce ?? Math.max(0, ...burrows.map(b => b.lastSeen));
  const glass = {
    name: TRACKER_GLASS_NAME,
    operator: TRACKER_OPERATOR,
    url: TRACKER_URL,
    official: true,
    firstSeen: meta?.firstSeen ?? (burrows.length ? Math.min(...burrows.map(b => b.firstSeen)) : now),
    lastPublish: lastAnnounce,
    publishCount: meta?.announceCount ?? 0,
    burrowsReported: burrows.length,
    // The tracker shares this database — its view is live by construction.
    fresh: burrows.some(b => b.status === 'online') || now - lastAnnounce < 180_000
  };

  return { burrows, glass: burrows.length || meta ? glass : null };
}

/**
 * First-key-wins across the whole network: returns the Ed25519 public key
 * bound to a burrow name on the tracker, or null if unclaimed there.
 */
export async function trackerNameBinding(name) {
  const redis = getRedis();
  if (!redis) return null;
  const fp = await redis.get(nameKey(name));
  if (!fp) return null;
  const record = await redis.get(burrowKey(fp));
  return record?.descriptor?.publicKey?.toLowerCase() ?? null;
}
