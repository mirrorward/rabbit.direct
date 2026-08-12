// ==========================================================================
// Directory registry domain logic.
//
// rabbithole.directory does NOT accept announcements from individual
// Burrows. Burrows announce to a Looking Glass (the official one lives at
// tracker.rabbit.direct — the glass.rabbit.direct project). Looking Glass
// instances — official and community-run — publish their verified index
// views here via POST /api/publish, and this registry aggregates them.
//
// Two layers of Ed25519 signatures are verified on every publish:
//   1. the Looking Glass signs the publish payload (glass identity), and
//   2. each relayed burrow entry carries the burrow's own signed
//      descriptor envelope (self-certifying names, first-key-wins).
// ==========================================================================

import crypto from 'node:crypto';
import { trackerSnapshot, TRACKER_GLASS_NAME } from './tracker.js';

// A glass (and the burrows it reports online) is fresh within this window.
// Glasses publish every ~60s; allow two missed publishes.
export const GLASS_WINDOW_MS = 180_000;
// Minimum interval between accepted publishes per (glass, key).
export const MIN_PUBLISH_INTERVAL_S = 10;
// Publish timestamps must be within this skew of server time.
export const MAX_CLOCK_SKEW_MS = 300_000;
// Relayed burrow descriptors may be up to this old (signed when the burrow
// last announced to its glass).
export const MAX_DESCRIPTOR_AGE_MS = 900_000;
// Presence is tracked in 2-hour slots over a rolling 7 days.
const SLOT_MS = 2 * 60 * 60 * 1000;
const SLOTS_PER_DAY = 12;
const SLOT_RETENTION = 7 * SLOTS_PER_DAY;
// Sources (per-glass reports) older than this are pruned from burrow records.
const SOURCE_RETENTION_MS = 60 * 60 * 1000;
// Caps to keep the open endpoint bounded.
export const MAX_GLASSES = 50;
export const MAX_BURROWS = 500;
export const MAX_BURROWS_PER_PUBLISH = 200;

export const KNOWN_LISTENERS = ['quic', 'ws', 'tunnels', 'telnet', 'hotline', 'finger', 'radio', 'nntp'];

// The official Looking Glass coordinator. Community glasses are welcome to
// publish too; they are labeled COMMUNITY in the directory.
export const OFFICIAL_GLASS_NAMES = (process.env.OFFICIAL_GLASS_NAMES || 'tracker.rabbit.direct')
  .split(',').map(s => s.trim().toLowerCase()).filter(Boolean);

export function isOfficialGlass(name) {
  return OFFICIAL_GLASS_NAMES.includes(String(name).toLowerCase());
}

/* The original showcase burrows remain as seeds so the directory is never
   empty. A glass publish relaying the same burrow name takes the entry over. */
export const SEED_BURROWS = [
  {
    name: 'alice@wonderland', sysop: 'Alice Liddell', status: 'online', uptime: '99.8%',
    sparkline: [99.8, 100, 99.7, 99.9, 100, 99.8, 99.9],
    description: 'The flagship central sanctuary Burrow. Reconnecting the physical to the rabbit hole.',
    listeners: ['quic', 'ws', 'telnet', 'hotline', 'finger', 'radio', 'nntp'],
    identity: '7d6cf4a1c5e8b9d2a0e4f3c7b2a95c8e1d0f6a2b5c7d8e9f0a1b2c3d4e5f6a7b',
    plan: 'Project: engineering the looking-glass routing fabric.\nPlan:\n- Wire E2EE tunnels for cross-burrow flood-fill.\n- Follow the white rabbit.\n"Curiouser and curiouser!"',
    quicUri: 'quic://wonderland.co:4653', wsUri: 'ws://wonderland.co:4654'
  },
  {
    name: 'mad-hatter@tea-party', sysop: 'Mad Hatter', status: 'online', uptime: '94.2%',
    sparkline: [90.5, 92.1, 95.0, 93.8, 96.2, 92.0, 94.2],
    description: 'Dedicated discussions, retro radio broadcasts, and tea-time logistics.',
    listeners: ['quic', 'ws', 'radio', 'telnet'],
    identity: '2b8a7c9d6e4f3a0c1b9d8e7f6a5b4c3d2e1f0a9b8c7d6e5f4a3b2c1d0e9f8a7b',
    plan: 'Project: Synching tea pot heat sensors over the Warren Swarm DHT.\nPlan:\n- Calibrate temperature metrics.\n- Re-toss FidoNet mail bundles.\n- Keep it always 6:00 PM.',
    quicUri: 'quic://tea-party.net:4653', wsUri: 'ws://tea-party.net:4654'
  },
  {
    name: 'chesire@woods', sysop: 'Cheshire Cat', status: 'online', uptime: '91.5%',
    sparkline: [100, 95.4, 0, 98.2, 100, 99.1, 91.5],
    description: 'Cryptic bulletin boards, ephemeral chat corridors, and ghost services.',
    listeners: ['quic', 'ws', 'nntp', 'finger'],
    identity: '9f8e7d6c5b4a3c2b1a0f9e8d7c6b5a4b3c2d1e0f9a8b7c6d5e4f3a2b1c0d9e8f',
    plan: 'Project: Disappearing routing endpoints (Ephemeral Tunnels).\nPlan:\n- Go invisible when rate limits are exceeded.\n- Leave only a smiling trace on the Finger daemon.\n"We\'re all mad here."',
    quicUri: 'quic://chesire-woods.org:4653', wsUri: 'ws://chesire-woods.org:4654'
  },
  {
    name: 'neo@zion', sysop: 'Thomas Anderson', status: 'online', uptime: '99.9%',
    sparkline: [99.9, 100, 99.8, 100, 100, 99.9, 100],
    description: 'Decentralized file swarms (The Warren), cryptographic key exchanges, and proxy relays.',
    listeners: ['quic', 'ws', 'tunnels', 'finger'],
    identity: 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2',
    plan: 'Project: Bypassing the Agent-scanning firewalls on port 80.\nPlan:\n- Feed the Warren torrent queue with raw source ISO codes.\n- Run load testing harness (warren-stampede).\n- Wake up, Neo.',
    quicUri: 'quic://zion-gate.net:4653', wsUri: 'ws://zion-gate.net:4654'
  },
  {
    name: 'red-queen@court', sysop: 'Iracebeth', status: 'online', uptime: '99.1%',
    sparkline: [98.5, 99.0, 99.5, 99.2, 98.8, 99.4, 99.1],
    description: 'Highly moderated, invite-only Burrow. Enforced role ACLs and strict bandwidth caps.',
    listeners: ['quic', 'telnet', 'finger'],
    identity: 'f0e9d8c7b6a5f4e3d2c1b0a9f8e7d6c5b4a3c2b1a0d9e8f7a6b5c4d3e2f1a0b9',
    plan: 'Project: Sandboxing guest personas inside Telnet door games.\nPlan:\n- Instantly ban nodes querying unlicensed directories.\n- Crop header icons that aren\'t painted Red.\n"Off with their heads!"',
    quicUri: 'quic://queen-court.co:4653', wsUri: 'ws://queen-court.co:4654'
  },
  {
    name: 'white-rabbit@late-run', sysop: 'Nivens McTwisp', status: 'online', uptime: '93.4%',
    sparkline: [95.0, 89.2, 91.4, 94.0, 96.1, 95.8, 93.4],
    description: 'Time synchronization relays, network gossip beacons, and high-frequency ping nodes.',
    listeners: ['quic', 'ws', 'tunnels'],
    identity: '0f9e8d7c6b5a4b3c2d1e0f9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b9c',
    plan: 'Project: Compressing anti-entropy gossip packets over UDP.\nPlan:\n- Sync clocks with the Mad Hatter.\n- Run late queue audits.\n"Oh dear! Oh dear! I shall be too late!"',
    quicUri: 'quic://late-run.net:4653', wsUri: 'ws://late-run.net:4654'
  },
  {
    name: 'keymaker@source', sysop: 'The Keymaker', status: 'online', uptime: '100%',
    sparkline: [100, 100, 100, 100, 100, 100, 100],
    description: 'E2EE double-ratchet key distribution, X3DH handshakes, and sealed sender groups.',
    listeners: ['quic', 'tunnels'],
    identity: '7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b',
    plan: 'Project: Generating temporary tunnel keypairs.\nPlan:\n- Open short-lived S2S tunnels.\n- Provide the door, select the key.\n"One door leads to the source. The others to oblivion."',
    quicUri: 'quic://keymaker.source:4653', wsUri: 'ws://keymaker.source:4654'
  },
  {
    name: 'trinity@matrix-dock', sysop: 'Trinity', status: 'online', uptime: '98.7%',
    sparkline: [98.0, 99.1, 98.5, 99.0, 98.8, 98.7, 98.7],
    description: 'Secure chat corridors, encrypted newsreaders, and S2S tunnels.',
    listeners: ['quic', 'ws', 'tunnels', 'hotline', 'finger'],
    identity: 'e7a9c1e2f3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0',
    plan: 'Project: High-frequency tunnel key rotation.\nPlan:\n- Re-key all inbound S2S lines every hour.\n- Keep tabs on Zion gates.\n"I know why you\'re here, Neo. I know what you\'ve been doing."',
    quicUri: 'quic://matrix-dock.net:4653', wsUri: 'ws://matrix-dock.net:4654'
  },
  {
    name: 'morpheus@nebuchadnezzar', sysop: 'Morpheus', status: 'online', uptime: '95.6%',
    sparkline: [93.2, 94.8, 96.1, 95.9, 95.0, 96.5, 95.6],
    description: 'Broadcast networks, news feeds, and global operator relays.',
    listeners: ['quic', 'ws', 'finger', 'radio'],
    identity: 'f8d9c1b2a3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0',
    plan: 'Project: Global broadcasting over Icecast radio.\nPlan:\n- Stream operator instruction records.\n- Locate active personas in wonderland.\n"Fate, it seems, is not without a sense of irony."',
    quicUri: 'quic://ship.nebuchadnezzar.net:4653', wsUri: 'ws://ship.nebuchadnezzar.net:4654'
  },
  {
    name: 'march-hare@unbirthday', sysop: 'March Hare', status: 'online', uptime: '89.9%',
    sparkline: [88.5, 91.2, 90.0, 89.1, 88.0, 90.5, 89.9],
    description: 'Chaos channels, unbirthday countdown tables, and BBS legacy door games.',
    listeners: ['quic', 'ws', 'telnet', 'radio'],
    identity: 'c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4',
    plan: 'Project: Door games optimization.\nPlan:\n- Load cp437 files into cache.\n- Clean up teacup stacks.\n"Take some more tea!"',
    quicUri: 'quic://march-hare.net:4653', wsUri: 'ws://march-hare.net:4654'
  },
  {
    name: 'dormouse@teapot', sysop: 'Dormouse', status: 'offline', uptime: '12.4%',
    sparkline: [22.0, 14.5, 8.0, 0, 0, 0, 12.4],
    description: 'Low-power swarm storage cache. Sleep-state listener.',
    listeners: ['quic', 'ws'],
    identity: 'e1d2c3b4a5f6e7d8c9b0a1f2e3d4c5b6a7f8e9d0c1b2a3f4e5d6c7b8a9f0e1d2',
    plan: 'Project: Sleeping.\nPlan:\n- Wake up briefly to serve cached Warren manifests.\n- Sleep again.\n"Twinkle, twinkle, little bat..."',
    quicUri: 'quic://dormouse-sleep.net:4653', wsUri: 'ws://dormouse-sleep.net:4654'
  }
];

/* ---------------- Canonical encoding & signatures ---------------- */

// Deterministic JSON: object keys sorted recursively. Glasses sign the
// canonical bytes of their publish payload; burrows sign the canonical
// bytes of their descriptor (see scripts/glass-publish.mjs).
export function canonicalJson(value) {
  if (Array.isArray(value)) {
    return '[' + value.map(canonicalJson).join(',') + ']';
  }
  if (value && typeof value === 'object') {
    const keys = Object.keys(value).sort();
    return '{' + keys.map(k => JSON.stringify(k) + ':' + canonicalJson(value[k])).join(',') + '}';
  }
  return JSON.stringify(value);
}

const ED25519_SPKI_PREFIX = Buffer.from('302a300506032b6570032100', 'hex');

export function verifySignature(payload, publicKeyHex, signatureHex) {
  try {
    const raw = Buffer.from(publicKeyHex, 'hex');
    const sig = Buffer.from(signatureHex, 'hex');
    if (raw.length !== 32 || sig.length !== 64) return false;
    const key = crypto.createPublicKey({
      key: Buffer.concat([ED25519_SPKI_PREFIX, raw]),
      format: 'der',
      type: 'spki'
    });
    return crypto.verify(null, Buffer.from(canonicalJson(payload), 'utf8'), key, sig);
  } catch {
    return false;
  }
}

/* ---------------- Validation ---------------- */

const BURROW_NAME_RE = /^[a-z0-9._-]{1,32}@[a-z0-9.-]{1,63}$/i;
const GLASS_NAME_RE = /^(?=.{4,253}$)[a-z0-9]([a-z0-9-]{0,62}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,62}[a-z0-9])?)+$/i;
const HEX_RE = /^[0-9a-f]+$/i;

function isHexKey(v) { return typeof v === 'string' && v.length === 64 && HEX_RE.test(v); }
function isHexSig(v) { return typeof v === 'string' && v.length === 128 && HEX_RE.test(v); }

export function validateBurrowDescriptor(descriptor) {
  if (!descriptor || typeof descriptor !== 'object' || Array.isArray(descriptor)) {
    return 'descriptor must be an object';
  }
  const d = descriptor;
  if (typeof d.name !== 'string' || !BURROW_NAME_RE.test(d.name)) {
    return "descriptor.name must look like 'persona@burrow'";
  }
  if (typeof d.ts !== 'number' || !Number.isFinite(d.ts)) {
    return 'descriptor.ts must be a unix-milliseconds number';
  }
  const now = Date.now();
  if (now - d.ts > MAX_DESCRIPTOR_AGE_MS) return 'descriptor.ts is too old (max relay age 15 minutes)';
  if (d.ts - now > MAX_CLOCK_SKEW_MS) return 'descriptor.ts is in the future';
  const strField = (field, max) => {
    const v = d[field];
    if (v === undefined || v === null) return null;
    if (typeof v !== 'string') return `descriptor.${field} must be a string`;
    if (v.length > max) return `descriptor.${field} exceeds ${max} characters`;
    return null;
  };
  const err =
    strField('sysop', 64) ||
    strField('description', 240) ||
    strField('plan', 1200) ||
    strField('quicUri', 160) ||
    strField('wsUri', 160);
  if (err) return err;
  if (d.listeners !== undefined) {
    if (!Array.isArray(d.listeners) || d.listeners.length > KNOWN_LISTENERS.length) {
      return 'descriptor.listeners must be a small array';
    }
    for (const l of d.listeners) {
      if (!KNOWN_LISTENERS.includes(l)) return `descriptor.listeners contains unknown service '${l}'`;
    }
  }
  return null;
}

export function validateBurrowEntry(entry) {
  if (!entry || typeof entry !== 'object') return 'entry must be an object';
  if (!isHexKey(entry.publicKey)) return 'entry.publicKey must be a 64-char hex Ed25519 public key';
  if (!isHexSig(entry.signature)) return 'entry.signature must be a 128-char hex Ed25519 signature';
  if (entry.observed !== undefined) {
    const o = entry.observed;
    if (!o || typeof o !== 'object') return 'entry.observed must be an object';
    if (o.status !== undefined && !['online', 'offline'].includes(o.status)) {
      return "entry.observed.status must be 'online' or 'offline'";
    }
    if (o.lastSeen !== undefined && typeof o.lastSeen !== 'number') {
      return 'entry.observed.lastSeen must be a unix-milliseconds number';
    }
  }
  return validateBurrowDescriptor(entry.descriptor);
}

// Validates the publish envelope shape and the glass block. Individual
// burrow entries are validated per-entry so one bad relay doesn't reject
// an entire publish.
export function validatePublishEnvelope(body) {
  if (!body || typeof body !== 'object') return 'body must be a JSON object';
  if (!isHexKey(body.publicKey)) return 'publicKey must be a 64-char hex Ed25519 public key';
  if (!isHexSig(body.signature)) return 'signature must be a 128-char hex Ed25519 signature';
  const p = body.publish;
  if (!p || typeof p !== 'object' || Array.isArray(p)) return 'publish must be an object';
  const g = p.glass;
  if (!g || typeof g !== 'object') return 'publish.glass must be an object';
  if (typeof g.name !== 'string' || !GLASS_NAME_RE.test(g.name)) {
    return "publish.glass.name must be a hostname-like identifier (e.g. 'glass.example.net')";
  }
  if (typeof g.ts !== 'number' || !Number.isFinite(g.ts) || Math.abs(Date.now() - g.ts) > MAX_CLOCK_SKEW_MS) {
    return 'publish.glass.ts must be unix milliseconds within 5 minutes of server time';
  }
  if (g.operator !== undefined && (typeof g.operator !== 'string' || g.operator.length > 64)) {
    return 'publish.glass.operator must be a string of at most 64 characters';
  }
  if (g.url !== undefined && (typeof g.url !== 'string' || g.url.length > 160 || !/^https?:\/\//.test(g.url))) {
    return 'publish.glass.url must be an http(s) URL of at most 160 characters';
  }
  if (!Array.isArray(p.burrows)) return 'publish.burrows must be an array';
  if (p.burrows.length > MAX_BURROWS_PER_PUBLISH) {
    return `publish.burrows exceeds ${MAX_BURROWS_PER_PUBLISH} entries`;
  }
  return null;
}

/* ---------------- Presence slots (observed uptime) ---------------- */

export function markPresence(slots, now) {
  const current = Math.floor(now / SLOT_MS);
  const next = { ...slots, [current]: 1 };
  for (const key of Object.keys(next)) {
    if (Number(key) < current - SLOT_RETENTION) delete next[key];
  }
  return next;
}

export function pruneSources(sources, now) {
  const next = {};
  for (const [glass, s] of Object.entries(sources || {})) {
    if (now - s.t <= SOURCE_RETENTION_MS) next[glass] = s;
  }
  return next;
}

// Builds a 7-entry (oldest→newest) daily presence percentage series and a
// lifetime observed-uptime label.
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

/* ---------------- Public directory views ---------------- */

export function toPublicBurrow(record, now) {
  if (record.seed) {
    return {
      name: record.name,
      sysop: record.sysop,
      status: record.status,
      uptime: record.uptime,
      sparkline: record.sparkline,
      description: record.description,
      listeners: record.listeners,
      identity: record.identity,
      plan: record.plan,
      quicUri: record.quicUri,
      wsUri: record.wsUri,
      seed: true,
      live: false
    };
  }
  const sources = Object.entries(record.sources || {})
    .map(([glass, s]) => ({
      glass,
      official: isOfficialGlass(glass),
      status: s.status,
      t: s.t
    }))
    .sort((a, b) => (a.official !== b.official ? (a.official ? -1 : 1) : b.t - a.t));
  const online = sources.some(s => s.status === 'online' && now - s.t < GLASS_WINDOW_MS);
  const { sparkline, uptime } = observedUptime(record, now);
  return {
    name: record.name,
    sysop: record.sysop || record.name.split('@')[0],
    status: online ? 'online' : 'offline',
    uptime,
    sparkline,
    description: record.description || 'A sovereign Burrow gossiping on the RabbitHole network.',
    listeners: record.listeners?.length ? record.listeners : ['quic'],
    identity: record.identityKey,
    plan: record.plan || '(no .plan published)',
    quicUri: record.quicUri || '',
    wsUri: record.wsUri || '',
    seed: false,
    live: true,
    firstSeen: record.firstSeen,
    lastSeen: record.lastSeen,
    reportCount: record.reportCount,
    sources,
    descriptor: record.descriptor,
    publicKey: record.identityKey,
    signature: record.signature
  };
}

export function toPublicGlass(record, now) {
  return {
    name: record.name,
    operator: record.operator || record.name,
    url: record.url || '',
    official: isOfficialGlass(record.name),
    firstSeen: record.firstSeen,
    lastPublish: record.lastPublish,
    publishCount: record.publishCount,
    burrowsReported: record.burrowsReported || 0,
    fresh: now - record.lastPublish < GLASS_WINDOW_MS
  };
}

export async function ensureSeeded(store) {
  // Seed on actual emptiness, not version: the official tracker bumps
  // rh:version from the shared Redis before the directory's first read.
  const existing = await store.getAllBurrows();
  if (existing.length > 0) return;
  for (const seed of SEED_BURROWS) {
    await store.putBurrow({ ...seed, seed: true });
  }
  await store.pushLog({
    t: Date.now(),
    type: 'boot',
    name: 'directory',
    msg: 'Directory index initialized. Seeded showcase burrows; awaiting Looking Glass publishes.'
  });
  await store.bumpVersion();
}

export async function directorySnapshot(store) {
  await ensureSeeded(store);
  const now = Date.now();
  const [burrowRecords, glassRecords, version, log, tracker] = await Promise.all([
    store.getAllBurrows(),
    store.getAllGlasses(),
    store.getVersion(),
    store.getLog(20),
    trackerSnapshot(now)
  ]);

  // Fold the official tracker's live records (read from the shared Redis)
  // into the published view. Same-name resolution: a tracker record replaces
  // seeds and same-identity publishes (merging their sources); when
  // identities differ, the earlier-registered record wins (first-key-wins).
  const byName = new Map();
  for (const record of burrowRecords) {
    byName.set(record.name.toLowerCase(), toPublicBurrow(record, now));
  }
  for (const tb of tracker.burrows) {
    const key = tb.name.toLowerCase();
    const existing = byName.get(key);
    if (!existing || existing.seed) {
      byName.set(key, tb);
      continue;
    }
    if (existing.identity === tb.identity) {
      byName.set(key, {
        ...tb,
        status: existing.status === 'online' || tb.status === 'online' ? 'online' : 'offline',
        firstSeen: Math.min(existing.firstSeen ?? tb.firstSeen, tb.firstSeen),
        sources: [...tb.sources, ...(existing.sources || [])]
      });
    } else if (tb.firstSeen < (existing.firstSeen ?? Infinity)) {
      byName.set(key, tb);
    }
  }

  const burrows = [...byName.values()]
    .sort((a, b) => {
      if ((a.status === 'online') !== (b.status === 'online')) {
        return a.status === 'online' ? -1 : 1;
      }
      if (a.live !== b.live) return a.live ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

  const glasses = glassRecords
    .filter(r => r.name !== TRACKER_GLASS_NAME || !tracker.glass)
    .map(r => toPublicGlass(r, now))
    .concat(tracker.glass ? [tracker.glass] : [])
    .sort((a, b) => (a.official !== b.official ? (a.official ? -1 : 1) : a.name.localeCompare(b.name)));

  return { version, now, durable: store.durable, burrows, glasses, log };
}
