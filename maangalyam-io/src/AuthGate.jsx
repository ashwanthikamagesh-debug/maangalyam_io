import { useEffect, useState } from 'react';
import { supabase } from './lib/supabaseClient';

export default function AuthGate({ children }) {
  const [session, setSession] = useState(null);
  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // Fires once with the saved session, then on every login and logout
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setChecking(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: loginError } = await supabase.auth.signInWithPassword({ email, password });
    if (loginError) setError(loginError.message);
    else setPassword('');
    setBusy(false);
  };

  if (checking) {
    return <p className="p-8 text-stone-500">Loading...</p>;
  }

  if (session) {
    return (
      <>
        {children}
        <button
          onClick={() => supabase.auth.signOut()}
          className="fixed bottom-4 right-4 rounded-full bg-stone-900 px-4 py-2 text-sm font-medium text-white shadow-lg"
        >
          Log out
        </button>
      </>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-rose-50/40 px-4">
      <form
        onSubmit={handleLogin}
        className="w-full max-w-sm rounded-2xl border border-rose-200 bg-white p-6 shadow-sm space-y-4"
      >
        <div>
          <h1 className="text-xl font-bold text-stone-900">maangalyam.io</h1>
          <p className="text-sm text-stone-500">Log in to your wedding workspace</p>
        </div>

        <label className="block text-sm font-medium text-stone-700">
          Email
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
          />
        </label>

        <label className="block text-sm font-medium text-stone-700">
          Password
          <input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
          />
        </label>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-lg bg-rose-600 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
        >
          {busy ? 'Logging in...' : 'Log in'}
        </button>
      </form>
    </div>
  );
}