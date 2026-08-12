#!/usr/bin/env node
// ==========================================================================
// glass-publish — Looking Glass → rabbithole.directory publisher
// (zero dependencies; reference implementation of the publish protocol).
//
// Burrows do NOT announce to rabbithole.directory. They announce to a
// Looking Glass (the official coordinator at tracker.rabbit.direct — the
// glass.rabbit.direct project). A Looking Glass then publishes its verified
// index view here on a heartbeat loop. This script is what a community
// Looking Glass operator runs (and documents exactly what the official
// glass sends).
//
//   node scripts/glass-publish.mjs --name glass.your-domain.net \
//     --operator "You" --url https://glass.your-domain.net \
//     --burrows ./my-index.json --directory https://rabbithole.directory
//
// Options:
//   --name       hostname-like glass identity, e.g. glass.example.net (required)
//   --directory  directory base URL          (default: https://rabbithole.directory)
//   --operator   operator display name       (default: glass name)
//   --url        public URL of your glass
//   --burrows    JSON file with the burrow envelopes your glass has verified:
//                [ { "descriptor": {...}, "publicKey": "hex", "signature": "hex",
//                    "observed": { "status": "online" } }, ... ]
//                The file is re-read before every publish, so your glass can
//                keep it fresh. Descriptors must be recently signed (<15 min).
//   --demo N     simulate N locally-signed burrows instead of --burrows
//                (their keypairs persist, so identities are stable)
//   --key        path to glass identity key file
//                (default: ~/.config/rabbithole/glass-keys/<name>.json)
//   --interval   publish cadence seconds     (default: 60)
//   --once       publish a single time and exit
// ==========================================================================

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const green = s => `\x1b[32m${s}\x1b[0m`;
const purple = s => `\x1b[35m${s}\x1b[0m`;
const cyan = s => `\x1b[36m${s}\x1b[0m`;
const dim = s => `\x1b[2m${s}\x1b[0m`;
const red = s => `\x1b[31m${s}\x1b[0m`;

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) continue;
    const key = a.slice(2);
    if (key === 'once') { args.once = true; continue; }
    args[key] = argv[++i];
  }
  return args;
}

// Canonical JSON must match the directory's encoding exactly: keys sorted
// recursively, no whitespace. Both the glass publish payload and each
// burrow descriptor are signed over these bytes.
function canonicalJson(value) {
  if (Array.isArray(value)) return '[' + value.map(canonicalJson).join(',') + ']';
  if (value && typeof value === 'object') {
    const keys = Object.keys(value).sort();
    return '{' + keys.map(k => JSON.stringify(k) + ':' + canonicalJson(value[k])).join(',') + '}';
  }
  return JSON.stringify(value);
}

function rawPublicHex(publicKey) {
  const spki = publicKey.export({ format: 'der', type: 'spki' });
  return spki.subarray(spki.length - 32).toString('hex');
}

function loadOrCreateIdentity(keyPath, comment) {
  if (fs.existsSync(keyPath)) {
    const saved = JSON.parse(fs.readFileSync(keyPath, 'utf8'));
    return {
      privateKey: crypto.createPrivateKey({ key: saved.privateKeyPem }),
      publicKeyHex: saved.publicKeyHex,
      created: false
    };
  }
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const publicKeyHex = rawPublicHex(publicKey);
  fs.mkdirSync(path.dirname(keyPath), { recursive: true });
  fs.writeFileSync(keyPath, JSON.stringify({
    comment,
    publicKeyHex,
    privateKeyPem: privateKey.export({ format: 'pem', type: 'pkcs8' }).toString()
  }, null, 2), { mode: 0o600 });
  return { privateKey, publicKeyHex, created: true };
}

const signHex = (payload, privateKey) =>
  crypto.sign(null, Buffer.from(canonicalJson(payload), 'utf8'), privateKey).toString('hex');

const args = parseArgs(process.argv.slice(2));

if (!args.name || !/^[a-z0-9.-]{4,253}$/i.test(args.name) || !args.name.includes('.')) {
  console.error(red("error: --name is required and must be hostname-like, e.g. 'glass.example.net'"));
  process.exit(1);
}
if (!args.burrows && !args.demo) {
  console.error(red('error: provide --burrows <file.json> (your verified index) or --demo <N> (simulated burrows)'));
  process.exit(1);
}

const glassName = args.name.toLowerCase();
const directory = (args.directory || 'https://rabbithole.directory').replace(/\/$/, '');
const interval = Math.max(10, Number(args.interval || 60));
const keyDir = path.join(os.homedir(), '.config', 'rabbithole', 'glass-keys');
const keyPath = args.key || path.join(keyDir, glassName.replace(/[^a-z0-9.-]/gi, '_') + '.json');

const glass = loadOrCreateIdentity(
  keyPath,
  'RabbitHole Looking Glass identity — keep secret; it IS your glass name ownership on the directory.'
);

console.log(purple('┌──────────────────────────────────────────────────┐'));
console.log(purple('│  🪞 Looking Glass → Directory Publisher          │'));
console.log(purple('└──────────────────────────────────────────────────┘'));
console.log(`  glass:     ${green(glassName)}`);
console.log(`  directory: ${cyan(directory)}`);
console.log(`  identity:  ${dim('Ed25519:' + glass.publicKeyHex.slice(0, 16) + '…')} ${glass.created ? green('(new keypair generated)') : dim('(loaded)')}`);
console.log(`  key file:  ${dim(keyPath)}`);
console.log(`  index:     ${args.demo ? green(`demo mode (${args.demo} simulated burrows)`) : cyan(args.burrows)}`);
console.log('');

/* ---- demo mode: simulate the burrows a real glass would have indexed ---- */

let demoBurrows = null;
if (args.demo) {
  const count = Math.min(20, Math.max(1, Number(args.demo) || 1));
  const demoKeyPath = args.key
    ? args.key.replace(/\.json$/, '') + '.demo-burrows.json'
    : path.join(keyDir, glassName.replace(/[^a-z0-9.-]/gi, '_') + '.demo-burrows.json');
  const personas = ['dodo', 'lorina', 'caterpillar', 'gryphon', 'mock-turtle', 'duchess', 'knave', 'tweedledee', 'tweedledum', 'jabberwock'];
  demoBurrows = Array.from({ length: count }, (_, i) => {
    const persona = personas[i % personas.length] + (i >= personas.length ? `-${i}` : '');
    return { name: `${persona}@${glassName}`, persona, i };
  });
  const saved = fs.existsSync(demoKeyPath) ? JSON.parse(fs.readFileSync(demoKeyPath, 'utf8')) : {};
  for (const b of demoBurrows) {
    if (!saved[b.name]) {
      const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
      saved[b.name] = {
        publicKeyHex: rawPublicHex(publicKey),
        privateKeyPem: privateKey.export({ format: 'pem', type: 'pkcs8' }).toString()
      };
    }
    b.publicKeyHex = saved[b.name].publicKeyHex;
    b.privateKey = crypto.createPrivateKey({ key: saved[b.name].privateKeyPem });
  }
  fs.mkdirSync(path.dirname(demoKeyPath), { recursive: true });
  fs.writeFileSync(demoKeyPath, JSON.stringify(saved, null, 2), { mode: 0o600 });
}

function buildBurrowEntries() {
  if (demoBurrows) {
    const listenerSets = [['quic', 'ws'], ['quic', 'ws', 'telnet'], ['quic', 'ws', 'radio'], ['quic', 'tunnels', 'finger']];
    return demoBurrows.map(b => {
      const descriptor = {
        name: b.name,
        ts: Date.now(),
        sysop: b.persona.replace(/(^|-)([a-z])/g, (_, s, c) => (s ? ' ' : '') + c.toUpperCase()),
        description: `Simulated burrow relayed by Looking Glass ${glassName} (demo mode).`,
        listeners: listenerSets[b.i % listenerSets.length],
        wsUri: `ws://${b.persona}.${glassName}:4654`
      };
      return {
        descriptor,
        publicKey: b.publicKeyHex,
        signature: signHex(descriptor, b.privateKey),
        observed: { status: 'online' }
      };
    });
  }
  // Real mode: relay the signed envelopes your glass has verified.
  return JSON.parse(fs.readFileSync(args.burrows, 'utf8'));
}

async function publishOnce() {
  let entries;
  try {
    entries = buildBurrowEntries();
    if (!Array.isArray(entries)) throw new Error('burrows file must contain a JSON array');
  } catch (err) {
    console.log(`${dim(new Date().toISOString())} ${red('INDEX ERROR')} ${err.message}`);
    return;
  }

  const publish = {
    glass: {
      name: glassName,
      ts: Date.now(),
      ...(args.operator ? { operator: args.operator } : {}),
      ...(args.url ? { url: args.url } : {})
    },
    burrows: entries
  };
  const envelope = {
    publish,
    publicKey: glass.publicKeyHex,
    signature: signHex(publish, glass.privateKey)
  };

  try {
    const resp = await fetch(new URL('/api/publish', directory), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(envelope)
    });
    const json = await resp.json().catch(() => ({ ok: false, error: `HTTP ${resp.status}` }));
    const stamp = dim(new Date().toISOString());
    if (json.ok) {
      const badge = json.official ? green('[OFFICIAL]') : purple('[COMMUNITY]');
      const rej = json.rejected?.length ? red(` ${json.rejected.length} rejected`) : '';
      const fresh = json.newBurrows?.length ? green(` +${json.newBurrows.length} new`) : '';
      const durability = json.durable === false ? dim(' [directory in ephemeral mode]') : '';
      console.log(`${stamp} ${green('PUBLISHED')} ${badge} ${json.accepted} burrows${fresh}${rej} version=${json.version}${durability}`);
      for (const r of json.rejected || []) {
        console.log(`${stamp}   ${red('rejected')} ${r.name}: ${r.reason}`);
      }
    } else {
      console.log(`${stamp} ${red('REJECTED')} HTTP ${resp.status}: ${json.error}`);
    }
  } catch (err) {
    console.log(`${dim(new Date().toISOString())} ${red('UNREACHABLE')} ${err.message}`);
  }
}

await publishOnce();
if (args.once) process.exit(0);

console.log(dim(`\nPublishing every ${interval}s — Ctrl-C to stop.\n`));
const timer = setInterval(publishOnce, interval * 1000);

process.on('SIGINT', () => {
  clearInterval(timer);
  console.log(dim("\nStopped publishing. The directory marks this glass's burrows offline after ~180s."));
  process.exit(0);
});
