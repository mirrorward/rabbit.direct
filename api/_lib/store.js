// ==========================================================================
// Looking Glass registry store — three backends, best available wins:
//
//  1. Upstash Redis (Vercel Marketplace, env-injected)  → durable, atomic
//  2. Vercel Runtime Cache (deployed previews/prod)     → shared across
//     functions per region, ephemeral (LRU) — degraded but functional
//     before the KV integration is attached
//  3. Shared tmp file (vercel dev on a laptop)          → local full-stack dev
//
// All backends implement the same primitive interface used by registry.js.
// ==========================================================================

import { Redis } from '@upstash/redis';
import { getCache } from '@vercel/functions';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const KEY_BURROWS = 'rh:burrows';       // map: burrow name -> record
const KEY_GLASSES = 'rh:glasses';       // map: looking-glass name -> record
const KEY_VERSION = 'rh:version';       // integer, bumped on every change
const KEY_LOG = 'rh:log';               // recent gossip events (newest first)
const LOG_LIMIT = 50;
const CACHE_TTL_S = 7 * 24 * 3600;
// Runtime Cache entries carry this tag so the ephemeral registry can be
// reset with: vercel cache dangerously-delete --tag looking-glass
const CACHE_TAG = 'looking-glass';

function redisEnv() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  return url && token ? { url, token } : null;
}

class RedisStore {
  constructor(env) {
    this.redis = new Redis(env);
    this.durable = true;
  }

  async getAllBurrows() {
    const all = await this.redis.hgetall(KEY_BURROWS);
    return all ? Object.values(all) : [];
  }

  async getBurrow(name) {
    return await this.redis.hget(KEY_BURROWS, name);
  }

  async putBurrow(record) {
    await this.redis.hset(KEY_BURROWS, { [record.name]: record });
  }

  async getAllGlasses() {
    const all = await this.redis.hgetall(KEY_GLASSES);
    return all ? Object.values(all) : [];
  }

  async getGlass(name) {
    return await this.redis.hget(KEY_GLASSES, name);
  }

  async putGlass(record) {
    await this.redis.hset(KEY_GLASSES, { [record.name]: record });
  }

  async getVersion() {
    return (await this.redis.get(KEY_VERSION)) || 0;
  }

  async bumpVersion() {
    return await this.redis.incr(KEY_VERSION);
  }

  async pushLog(entry) {
    await this.redis.lpush(KEY_LOG, entry);
    await this.redis.ltrim(KEY_LOG, 0, LOG_LIMIT - 1);
  }

  async getLog(count = 20) {
    return (await this.redis.lrange(KEY_LOG, 0, count - 1)) || [];
  }

  // Returns true if the lock was acquired (i.e. no announce within ttl).
  async rateLimit(name, ttlSeconds) {
    const ok = await this.redis.set(`rh:ratelimit:${name}`, 1, { nx: true, ex: ttlSeconds });
    return ok === 'OK' || ok === true;
  }
}

// Vercel Runtime Cache: shared across this project's functions per region.
// Operations are not atomic — acceptable for degraded mode; worst case is a
// briefly delayed SSE update or an extra allowed announce.
class RuntimeCacheStore {
  constructor() {
    this.cache = getCache({ namespace: 'looking-glass' });
    this.durable = false;
  }

  async #burrowMap() {
    return (await this.cache.get(KEY_BURROWS)) || {};
  }

  async getAllBurrows() {
    return Object.values(await this.#burrowMap());
  }

  async getBurrow(name) {
    return (await this.#burrowMap())[name] ?? null;
  }

  async putBurrow(record) {
    const map = await this.#burrowMap();
    map[record.name] = record;
    await this.cache.set(KEY_BURROWS, map, { ttl: CACHE_TTL_S, name: 'burrow-registry', tags: [CACHE_TAG] });
  }

  async #glassMap() {
    return (await this.cache.get(KEY_GLASSES)) || {};
  }

  async getAllGlasses() {
    return Object.values(await this.#glassMap());
  }

  async getGlass(name) {
    return (await this.#glassMap())[name] ?? null;
  }

  async putGlass(record) {
    const map = await this.#glassMap();
    map[record.name] = record;
    await this.cache.set(KEY_GLASSES, map, { ttl: CACHE_TTL_S, name: 'glass-registry', tags: [CACHE_TAG] });
  }

  async getVersion() {
    return (await this.cache.get(KEY_VERSION)) || 0;
  }

  async bumpVersion() {
    const next = ((await this.cache.get(KEY_VERSION)) || 0) + 1;
    await this.cache.set(KEY_VERSION, next, { ttl: CACHE_TTL_S, name: 'registry-version', tags: [CACHE_TAG] });
    return next;
  }

  async pushLog(entry) {
    const log = (await this.cache.get(KEY_LOG)) || [];
    log.unshift(entry);
    await this.cache.set(KEY_LOG, log.slice(0, LOG_LIMIT), { ttl: CACHE_TTL_S, name: 'gossip-log', tags: [CACHE_TAG] });
  }

  async getLog(count = 20) {
    return ((await this.cache.get(KEY_LOG)) || []).slice(0, count);
  }

  async rateLimit(name, ttlSeconds) {
    const key = `rh:rl:${name}`;
    if (await this.cache.get(key)) return false;
    await this.cache.set(key, 1, { ttl: ttlSeconds, name: 'announce-ratelimit' });
    return true;
  }
}

// Local `vercel dev`: each API invocation is a separate process, so share
// state through a tmp file instead of process memory.
class FileStore {
  constructor() {
    this.file = path.join(os.tmpdir(), 'rabbithole-looking-glass-store.json');
    this.durable = false;
  }

  #read() {
    try {
      const state = JSON.parse(fs.readFileSync(this.file, 'utf8'));
      state.glasses ||= {};
      return state;
    } catch {
      return { burrows: {}, glasses: {}, version: 0, log: [], locks: {} };
    }
  }

  #write(state) {
    const tmp = this.file + '.' + process.pid + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(state));
    fs.renameSync(tmp, this.file);
  }

  async getAllBurrows() {
    return Object.values(this.#read().burrows);
  }

  async getBurrow(name) {
    return this.#read().burrows[name] ?? null;
  }

  async putBurrow(record) {
    const state = this.#read();
    state.burrows[record.name] = record;
    this.#write(state);
  }

  async getAllGlasses() {
    return Object.values(this.#read().glasses);
  }

  async getGlass(name) {
    return this.#read().glasses[name] ?? null;
  }

  async putGlass(record) {
    const state = this.#read();
    state.glasses[record.name] = record;
    this.#write(state);
  }

  async getVersion() {
    return this.#read().version;
  }

  async bumpVersion() {
    const state = this.#read();
    state.version++;
    this.#write(state);
    return state.version;
  }

  async pushLog(entry) {
    const state = this.#read();
    state.log.unshift(entry);
    state.log = state.log.slice(0, LOG_LIMIT);
    this.#write(state);
  }

  async getLog(count = 20) {
    return this.#read().log.slice(0, count);
  }

  async rateLimit(name, ttlSeconds) {
    const state = this.#read();
    const now = Date.now();
    if ((state.locks[name] || 0) > now) return false;
    state.locks[name] = now + ttlSeconds * 1000;
    this.#write(state);
    return true;
  }
}

let cached = null;

export function getStore() {
  if (!cached) {
    const env = redisEnv();
    const deployed = process.env.VERCEL_ENV === 'production' || process.env.VERCEL_ENV === 'preview';
    cached = env ? new RedisStore(env) : deployed ? new RuntimeCacheStore() : new FileStore();
  }
  return cached;
}
