import { cloneElement, useEffect, useState } from 'react';import { supabase } from './supabaseClient.js';
import AuthScreen from './AuthScreen.jsx';

export default function AuthGate({ children }) {
  const [session, setSession] = useState(undefined);

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (session === undefined) {
    return (
      <div
        className="app ink"
        style={{
          minHeight: '100svh',
          display: 'grid',
          placeItems: 'center',
        }}
      >
        <p role="status">Opening your little universe…</p>
      </div>
    );
  }

  if (!session) {
    return <AuthScreen />;
  }

  return cloneElement(children, {
  key: session.user.id,
  user: session.user,
});
}