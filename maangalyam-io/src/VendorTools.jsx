import { useState } from 'react';
import { supabase } from './lib/supabaseClient';

const input = 'rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800';
const button = 'rounded-lg px-3 py-1.5 text-xs font-medium disabled:opacity-50';

export function AddQuoteForm({ eventId, onAdded }) {
  const empty = { category: '', vendor_name: '', quoted_price: '' };
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { data, error: insertError } = await supabase
      .from('vendor_items')
      .insert({
        event_id: eventId,
        category: form.category.trim(),
        vendor_name: form.vendor_name.trim(),
        quoted_price: Number(form.quoted_price),
        status: 'draft',
      })
      .select()
      .single();

    if (insertError) setError(insertError.message);
    else {
      onAdded(data);
      setForm(empty);
    }
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className="mt-4 flex flex-wrap gap-2 border-t border-stone-100 pt-4">
      <input required placeholder="Category" value={form.category} onChange={set('category')} className={input} />
      <input required placeholder="Vendor name" value={form.vendor_name} onChange={set('vendor_name')} className={input} />
      <input required type="number" min="1" placeholder="Price (₹)" value={form.quoted_price} onChange={set('quoted_price')} className={input} />
      <button disabled={busy} className={`${button} bg-slate-800 text-white`}>
        {busy ? 'Adding...' : 'Add quote'}
      </button>
      {error && <p className="w-full text-xs text-red-600">{error}</p>}
    </form>
  );
}

export function QuoteActions({ quote, onChanged, onDeleted }) {
  const [price, setPrice] = useState(String(quote.quoted_price));
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  // Only drafts and revisions can be repriced or removed
  if (!['draft', 'revision_requested'].includes(quote.status)) return null;

  const run = async (query, onSuccess) => {
    setBusy(true);
    setError(null);
    const { data, error: queryError } = await query.eq('id', quote.id).select();
    setBusy(false);
    if (queryError) setError(queryError.message);
    else if (!data.length) setError('Nothing changed. Check the database policies.');
    else onSuccess(data[0]);
  };

  const table = () => supabase.from('vendor_items');

  return (
    <div className="flex flex-wrap items-center gap-2">
      <input type="number" min="1" value={price} onChange={(e) => setPrice(e.target.value)} className={`${input} w-32`} />
      <button
        disabled={busy || !(Number(price) > 0)}
        onClick={() => run(table().update({ quoted_price: Number(price) }), onChanged)}
        className={`${button} bg-slate-100 text-slate-800`}
      >
        Save price
      </button>
      <button
        disabled={busy}
        onClick={() => (confirming ? run(table().delete(), onDeleted) : setConfirming(true))}
        className={`${button} bg-rose-100 text-rose-800`}
      >
        {confirming ? 'Click again to delete' : 'Delete'}
      </button>
      {error && <p className="w-full text-xs text-red-600">{error}</p>}
    </div>
  );
}