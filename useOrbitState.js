import { captureLearningActivity } from './learning-activity.mjs';
import { upgradeCurricula } from './curriculum-upgrade.mjs';
import { useState, useRef, useEffect, useCallback } from 'react';
import { bootstrapAccount, accountCacheKey, createSyncController } from './sync-core.mjs';
import { loadOrbitState, saveOrbitState } from './cloudStore.js';

export function useOrbitState(userId, seeds, fluencySeed) {
  const [loaded] = useState(() => {
    try { return bootstrapAccount(window.localStorage, userId, seeds); }
    catch { return bootstrapAccount({ getItem() { throw new Error(); } }, userId, seeds); }
  });
  const [state, renderState] = useState(loaded.state);
  const latest = useRef(loaded.state), cacheMeta = useRef(loaded), controller = useRef(null);
  const [blocked, setBlocked] = useState(loaded.recovery !== null);
  const [storageError, setStorageError] = useState(loaded.error);
  const [sync, setSync] = useState({ phase: 'loading', error: null, dirty: false, ready: false });

  const setState = useCallback((value, { recordActivity = false } = {}) => {
    const before = latest.current;
    let next = typeof value === 'function' ? value(before) : value;
    if (recordActivity) next = captureLearningActivity(before, next);
    if (next === latest.current) return;
    latest.current = next; renderState(next);
    if (!controller.current) cacheMeta.current = { ...cacheMeta.current, localChanges: true };
    controller.current?.changed();
  }, []);

  useEffect(() => {
    if (blocked) { setSync({ phase: 'blocked', error: null, dirty: false, ready: true }); return; }
    const instance = createSyncController({
      userId,
      upgrade: value => upgradeCurricula(value, fluencySeed),
      initial: cacheMeta.current,
      getLocal: () => latest.current,
      replaceLocal: next => { latest.current = next; renderState(next); },
      load: loadOrbitState,
      save: saveOrbitState,
      writeCache: value => {
        cacheMeta.current = value;
        try { window.localStorage.setItem(accountCacheKey(userId), JSON.stringify(value)); setStorageError(null); }
        catch { setStorageError('Local saving is unavailable. Keep this page open and download a backup of pending changes.'); }
      },
      archiveLocal: value => {
        try { window.localStorage.setItem(`orbit.recovery.${userId}.${Date.now()}`, JSON.stringify(value)); }
        catch { throw new Error('Could not keep a local recovery copy. Download a backup and free browser storage before loading the cloud copy.'); }
      },
      onStatus: setSync,
    });
    controller.current = instance;
    void instance.start();
    const refresh = () => { if (document.visibilityState === 'visible') void instance.refresh(); };
    const interval = setInterval(refresh, 15000);
    window.addEventListener('focus', refresh);
    window.addEventListener('online', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('online', refresh);
      document.removeEventListener('visibilitychange', refresh);
      instance.dispose(); if (controller.current === instance) controller.current = null;
    };
  }, [userId, blocked, fluencySeed]);

  return {
    loaded, state, setState, blocked, setBlocked, storageError, sync,
    retrySync: () => controller.current?.retry(),
    useCloudCopy: () => controller.current?.useCloud(),
  };
}

