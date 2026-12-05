import { useState } from 'react';
import { supabase } from './supabaseClient.js';
import { Icon, Mascot } from './illustrations.jsx';

export default function AuthScreen() {
  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const signingUp = mode === 'signup';

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;

    setBusy(true);
    setMessage('');
    setError('');

    try {
      const credentials = {
        email: email.trim(),
        password,
      };

      const result = signingUp
        ? await supabase.auth.signUp({
            ...credentials,
            options: {
              emailRedirectTo: window.location.origin,
            },
          })
        : await supabase.auth.signInWithPassword(credentials);

      if (result.error) throw result.error;

      if (signingUp && !result.data.session) {
        setMessage(
          'Check your email for a confirmation link, then return to sign in.'
        );
      }

      setPassword('');
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  function switchMode() {
    setMode(signingUp ? 'signin' : 'signup');
    setMessage('');
    setError('');
    setPassword('');
  }

  return (
    <div className="app ink">
      <main className="auth-layout">
        <section className="auth-art">
          <div className="brand">
            <span className="brand-symbol">
              <Icon name="orbit" size={38} />
            </span>
            orbit
          </div>

          <h1>
            Your pace.
            <br />
            <em>Your orbit.</em>
          </h1>

          <p>Learn in your own rhythm.</p>
          <Mascot />
        </section>

        <section className="auth-card">
          <p className="eyebrow">YOUR OWN LITTLE LEARNING UNIVERSE</p>

          <h2>{signingUp ? 'Make yourself at home.' : 'Welcome back, human.'}</h2>

          <p>
            {signingUp
              ? 'A little space for your curiosity.'
              : 'Your next little discovery is waiting.'}
          </p>

          <form onSubmit={handleSubmit}>
            <fieldset disabled={busy} className="auth-fields">
              <label className="field-label">
                Email
                <input
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </label>

              <label className="field-label">
                Password
                <input
                  type="password"
                  autoComplete={signingUp ? 'new-password' : 'current-password'}
                  minLength={signingUp ? 8 : undefined}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </label>

              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}

              {message && (
                <p className="auth-message" role="status">
                  {message}
                </p>
              )}

              <button className="solid-button auth-submit" type="submit">
                {busy
                  ? 'One moment…'
                  : signingUp
                    ? 'Create my account'
                    : 'Step into Orbit'}
              </button>

              <button
                className="text-button auth-switch"
                type="button"
                onClick={switchMode}
              >
                {signingUp
                  ? 'Already have an account? Sign in'
                  : 'New here? Create an account'}
              </button>
            </fieldset>
          </form>
        </section>
      </main>
    </div>
  );
}