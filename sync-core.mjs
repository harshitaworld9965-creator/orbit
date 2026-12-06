import { stableStringify } from './stable-json.mjs';
import { createInitialState, validateState, STORAGE_KEY } from './model.mjs';

export const accountCacheKey = userId => `orbit.sync.v1.${userId}`;
export function bootstrapAccount(storage, userId, seeds) {
  const fresh = createInitialState(seeds);
  const fallback = { state: fresh, baseline: null, revision: null, localChanges: false, error: null, recovery: null };
  try {
    const raw = storage.getItem(accountCacheKey(userId));
    if (raw !== null) {
      try {
        const value = JSON.parse(raw); validateState(value.state);
        if (typeof value.localChanges !== 'boolean' || (value.baseline === null && value.revision !== null)) throw new Error();
        if (value.baseline !== null) {
          if (typeof value.baseline !== 'string' || !Number.isSafeInteger(value.revision) || value.revision < 0) throw new Error();
          validateState(JSON.parse(value.baseline));
        }
        return { ...fallback, ...value, error: null, recovery: null };
      } catch { return { ...fallback, error: 'This account’s local save could not be read. Download its recovery copy before starting fresh.', recovery: raw }; }
    }
    // Claim the pre-login local roadmap for the first account only. Keep the original.
    const ownerKey = `${STORAGE_KEY}.owner`;
    const owner = storage.getItem(ownerKey);
    const legacy = storage.getItem(STORAGE_KEY);
    if (legacy !== null && (!owner || owner === userId)) {
      try {
        const state = validateState(JSON.parse(legacy));
        const localChanges = stableStringify(state.curricula) !== stableStringify(fresh.curricula) || state.palette !== 'ink' || state.paused || state.checkIn.energy !== null;
        storage.setItem(ownerKey, userId);
        const result = { state, baseline: null, revision: null, localChanges };
        storage.setItem(accountCacheKey(userId), JSON.stringify(result));
        return { ...fallback, ...result };
      } catch { return { ...fallback, error: 'Your pre-login roadmap could not be imported. The original is still kept on this device.', recovery: legacy }; }
    }
    return fallback;
  } catch { return { ...fallback, error: 'This browser is blocking local saving. Keep a downloaded backup of your changes.' }; }
}

export function createSyncController({ userId, initial, getLocal, replaceLocal, load, save, writeCache, archiveLocal, onStatus, debounceMs = 600, requestTimeoutMs = 20000, upgrade = state => state }) {
  let baseline = initial.baseline === null ? null : stableStringify(JSON.parse(initial.baseline)), revision = initial.revision;
  let localChanges = initial.localChanges, loaded = false, busy = false, conflict = false, disposed = false, timer;
  let phase = 'loading', lastError = null;
  const initialJSON = stableStringify(getLocal());
  const encode = () => stableStringify(getLocal());
  const dirty = () => baseline === null ? localChanges || encode() !== initialJSON : encode() !== baseline;
  function emit(next, error = null) {
    phase = next; lastError = error;
    if (!disposed) onStatus({ phase, error, dirty: dirty(), ready: next !== 'loading' });
  }
  function cache() {
    if (disposed) return;
    writeCache({ state: getLocal(), baseline, revision, localChanges: dirty() });
  }
  function acknowledge(row, apply) {
    validateState(row.state);
    if (!Number.isSafeInteger(row.revision) || row.revision < 0) throw new Error('Invalid cloud revision.');
    if (apply) replaceLocal(row.state);
    baseline = stableStringify(row.state); revision = row.revision; loaded = true; localChanges = false;
    cache();
  }
  function applyUpgrade() {
    const before = getLocal(), next = upgrade(before);
    if (next !== before) {
      validateState(next);
      archiveLocal(before);
      replaceLocal(next); localChanges = true;
    }
    cache(); return dirty();
  }
  async function request(work) {
    let timeout;
    try {
      return await Promise.race([
        Promise.resolve().then(work),
        new Promise((_, reject) => { timeout = setTimeout(() => reject(new Error('The cloud request took too long. Your local copy is kept; please retry.')), requestTimeoutMs); }),
      ]);
    } finally { clearTimeout(timeout); }
  }
  function schedule() {
    clearTimeout(timer);
    if (!disposed && !conflict && loaded) timer = setTimeout(() => { void flush(); }, debounceMs);
  }
  async function refresh(force = false) {
    if (disposed || busy || (conflict && !force)) return;
    busy = true; let followUp = false;
    if (!loaded) emit('loading');
    try {
      const row = await request(() => load(userId));
      if (disposed) return;
      if (!row) {
        if (force) throw new Error('There is no cloud copy to load. Your local copy has been kept.');
        loaded = true; revision = null; baseline = null; localChanges = true;
        applyUpgrade(); emit('pending'); followUp = true;
      } else {
        validateState(row.state);
        const remoteJSON = stableStringify(row.state), localJSON = encode();
        if (force || !dirty() || remoteJSON === localJSON) {
          conflict = false; acknowledge(row, remoteJSON !== localJSON); followUp = applyUpgrade(); emit(followUp ? 'pending' : 'synced');
        } else if (baseline !== null && remoteJSON === baseline) {
          // Only this device changed; retain its pending work and use the current server revision.
          revision = row.revision; loaded = true; applyUpgrade(); emit('pending'); followUp = true;
        } else {
          conflict = true; emit('conflict', 'Both this device and the cloud have changes. Your local copy is kept; automatic saving is paused.');
        }
      }
    } catch (error) { if (!disposed) emit('error', error.message || 'Cloud loading failed. Your local copy is kept.'); }
    finally { busy = false; if (followUp && !disposed) schedule(); }
  }
  async function flush() {
    if (disposed || busy || conflict || !loaded) return;
    if (!dirty()) { emit('synced'); return; }
    busy = true; let followUp = false;
    const snapshot = structuredClone(getLocal()); emit('saving');
    try {
      const row = await request(() => save(userId, snapshot, revision));
      if (disposed) return;
      acknowledge(row, false); // Never replace edits made while the request was in flight.
      followUp = dirty(); emit(followUp ? 'pending' : 'synced');
    } catch (error) {
      if (disposed) return;
      if (error.code === 'ORBIT_CONFLICT' || error.code === '23505') {
        conflict = true; emit('conflict', 'The cloud changed while this device was saving. Your local changes are kept; automatic saving is paused.');
      } else emit('error', error.message || 'Cloud saving failed. Your changes are kept on this device.');
    } finally { busy = false; if (followUp && !disposed) schedule(); }
  }
  return {
    start: () => refresh(),
    refresh: () => refresh(),
    retry: () => refresh(),
    changed() {
      if (disposed) return;
      localChanges = true; cache();
      if (conflict) { emit('conflict', lastError); return; }
      if (loaded && dirty()) { emit('pending'); schedule(); }
    },
    async useCloud() {
      if (disposed || busy) return;
      try {
        // Keep a separate recovery record before replacing a conflicting local copy.
        archiveLocal(getLocal());
        await refresh(true);
      } catch (error) { emit('error', error.message || 'Could not keep a recovery copy. Download a backup first.'); }
    },
    flush,
    dispose() { disposed = true; clearTimeout(timer); },
    inspect: () => ({ baseline, revision, phase, dirty: dirty(), loaded, conflict }),
  };
}

