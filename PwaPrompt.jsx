import React, { useEffect, useRef, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import './PwaPrompt.css';

export default function PwaPrompt() {
  const [error, setError] = useState('');
  const [updating, setUpdating] = useState(false);
  const registration = useRef(null);
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    immediate: true,
    onRegisteredSW(_url, value) { registration.current = value; },
    onRegisterError() {
      setError('Orbit could not prepare offline access. You can keep using it online.');
    },
  });

  useEffect(() => {
    const check = () => {
      if (navigator.onLine && document.visibilityState === 'visible') {
        registration.current?.update().catch(() => {});
      }
    };
    window.addEventListener('focus', check);
    window.addEventListener('online', check);
    return () => { window.removeEventListener('focus', check); window.removeEventListener('online', check); };
  }, []);

  async function update() {
    setUpdating(true); setError('');
    try { await updateServiceWorker(true); }
    catch { setError('The update could not finish. Please try again when connected.'); }
    finally { setUpdating(false); }
  }
  function close() { setOfflineReady(false); setNeedRefresh(false); setError(''); }
  if (!offlineReady && !needRefresh && !error) return null;
  return <aside className="pwa-prompt" aria-label="Orbit app status">
    <div role="status">
      <strong>{error ? 'A little connection hiccup.' : needRefresh ? 'A fresh Orbit is ready.' : 'Your little universe, to go.'}</strong>
      <p>{error || (needRefresh ? 'Save any open edits, then update whenever you’re ready.' : 'App files are saved for offline opening. Signing in and syncing need a connection.')}</p>
    </div>
    <div className="pwa-actions">
      {needRefresh && <button type="button" onClick={update} disabled={updating}>{updating ? 'Updating…' : 'Update Orbit'}</button>}
      <button type="button" onClick={close} disabled={updating}>{needRefresh ? 'Later' : 'Got it'}</button>
    </div>
  </aside>;
}
