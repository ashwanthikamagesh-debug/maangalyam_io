import { useState } from 'react';
import { supabase } from './lib/supabaseClient';

const fields = [
  { key: 'title', label: 'Wedding title (e.g. Arun & Divya’s Wedding)' },
  { key: 'venue', label: 'Venue' },
  { key: 'city', label: 'City' },
  { key: 'budget', label: 'Total budget (₹)', type: 'number' },
];

export default function CreateWedding() {
  const [form, setForm] = useState({ title: '', venue: '', city: '', budget: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: createError } = await supabase.rpc('create_wedding', {
      p_title: form.title.trim(),
      p_venue: form.venue.trim(),
      p_city: form.city.trim(),
      p_budget: Number(form.budget),
    });
    if (createError) {
      setError(createError.message);
      setBusy(false);
    } else {
      window.location.reload();
    }
  };

  return (
    <form onSubmit={submit} className="max-w-md space-y-3">
      <h2 className="text-2xl font-bold text-stone-900">Create Your Wedding</h2>
      {fields.map((f) => (
        <input
          key={f.key}
          required
          type={f.type || 'text'}
          min={f.type === 'number' ? 1 : undefined}
          placeholder={f.label}
          value={form[f.key]}
          onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
          className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
        />
      ))}
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button disabled={busy} className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
        {busy ? 'Creating...' : 'Create wedding'}
      </button>
    </form>
  );
}