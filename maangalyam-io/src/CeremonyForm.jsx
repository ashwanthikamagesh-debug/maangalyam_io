import { useState } from 'react';
import { supabase } from './lib/supabaseClient';

const input = 'rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800';

// Pass `event` to edit a ceremony, or `weddingId` to add one
export default function CeremonyForm({ event, weddingId, onSaved }) {
  const current = () => ({
    name: event?.name || '',
    event_date: event?.event_date?.slice(0, 10) || '',
    allocated_budget: event?.allocated_budget ?? '',
  });
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(current);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const toggle = () => {
    setForm(current());
    setError(null);
    setOpen(!open);
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const values = {
      name: form.name.trim(),
      event_date: form.event_date,
      allocated_budget: Number(form.allocated_budget),
    };
    const table = supabase.from('events');
    const query = event
      ? table.update(values).eq('id', event.id)
      : table.insert({ ...values, wedding_id: weddingId });
    const { data, error: saveError } = await query.select();
    setBusy(false);

    if (saveError) setError(saveError.message);
    else if (!data.length) setError('Nothing saved. Check the database policies.');
    else {
      onSaved(data[0]);
      setOpen(false);
    }
  };

  return (
    <div className="my-2">
      <button type="button" onClick={toggle} className="text-xs font-semibold text-slate-700 underline">
        {open ? 'Cancel' : event ? 'Edit ceremony' : '+ Add ceremony'}
      </button>
      {open && (
        <form onSubmit={submit} className="mt-2 flex flex-wrap gap-2">
          <input required placeholder="Ceremony name" value={form.name} onChange={set('name')} className={input} />
          <input required type="date" value={form.event_date} onChange={set('event_date')} className={input} />
          <input required type="number" min="0" placeholder="Budget (₹)" value={form.allocated_budget} onChange={set('allocated_budget')} className={input} />
          <button disabled={busy} className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50">
            {busy ? 'Saving...' : 'Save'}
          </button>
          {error && <p className="w-full text-xs text-red-600">{error}</p>}
        </form>
      )}
    </div>
  );
}