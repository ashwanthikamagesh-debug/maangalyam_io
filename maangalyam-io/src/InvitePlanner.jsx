import { useState } from 'react';
import { supabase } from './lib/supabaseClient';

export default function InvitePlanner({ invited }) {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(invited);
  const [error, setError] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    const value = email.trim().toLowerCase();
    const { error: inviteError } = await supabase.rpc('invite_planner', { p_email: value });
    if (inviteError) setError(inviteError.message);
    else {
      setSent(value);
      setEmail('');
    }
  };

  return (
    <form onSubmit={submit} className="mt-4 flex flex-wrap items-center gap-2">
      <input
        required
        type="email"
        placeholder="Your planner’s email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm"
      />
      <button className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white">
        Invite planner
      </button>
      {sent && (
        <p className="w-full text-xs text-stone-600">
          Invited {sent}. No email is sent, so ask them to log in with this address.
        </p>
      )}
      {error && <p className="w-full text-xs text-red-600">{error}</p>}
    </form>
  );
}