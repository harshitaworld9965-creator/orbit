import React from 'react';
export function syncLabel(sync) {
  return { loading: 'Opening cloud roadmap…', pending: 'Changes waiting to sync', saving: 'Saving to cloud…', synced: 'Saved to your account', conflict: 'Sync paused · Copies differ', error: 'Cloud unavailable · Changes kept here', blocked: 'Saving paused' }[sync.phase] || 'Checking sync…';
}
export default function SyncPanel({ sync, onBackup, onRetry, onUseCloud }) {
  if (!['error','conflict'].includes(sync.phase)) return null;
  return <section className="save-warning" role="alert">
    <p>{sync.error}</p>
    <div>
      <button className="text-button" onClick={onBackup}>Save this copy as a backup</button>
      {sync.phase === 'conflict' ? <button className="text-button" onClick={async () => { onBackup(); await onUseCloud(); }}>Back up and load cloud copy</button> : <button className="text-button" onClick={onRetry}>Retry cloud connection</button>}
    </div>
  </section>;
}
