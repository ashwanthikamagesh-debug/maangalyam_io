import { useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import { supabase } from './lib/supabaseClient';
import { AddQuoteForm, QuoteActions } from './VendorTools';
import CeremonyForm from './CeremonyForm';
import CreateWedding from './CreateWedding';
import InvitePlanner from './InvitePlanner';


const STATUS_STYLES = {
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  pending_approval: 'bg-amber-50 text-amber-700 border-amber-200',
  revision_requested: 'bg-rose-50 text-rose-700 border-rose-200',
  draft: 'bg-stone-100 text-stone-600 border-stone-200',
};

const STATUS_LABELS = {
  approved: 'Approved',
  pending_approval: 'Pending Approval',
  revision_requested: 'Revision Requested',
  draft: 'Draft',
};

export default function App() {
  const [role, setRole] = useState('couple');
  const [wedding, setWedding] = useState(null);
  const [events, setEvents] = useState([]);
  const [vendorItems, setVendorItems] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('all');
  const [onlyNeedsAction, setOnlyNeedsAction] = useState(false);
  const [draftNotes, setDraftNotes] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function loadWeddingData() {
      setLoading(true);
      setError(null);

      await supabase.rpc('claim_invite');
      const { data: weddingData, error: wError } = await supabase
        .from('weddings')
        .select('*')
        .limit(1)
        .maybeSingle();

      if (wError) {
        setError(wError.message);
        setLoading(false);
        return;
      }

      if (weddingData) {
        setWedding(weddingData);
        const { data: { user } } = await supabase.auth.getUser();
setRole(weddingData.planner_id === user.id ? 'planner' : 'couple');

        const { data: eventsData, error: eError } = await supabase
          .from('events')
          .select('*')
          .eq('wedding_id', weddingData.id)
          .order('event_date', { ascending: true });

        if (eError) {
          setError(eError.message);
          setLoading(false);
          return;
        }

        const loadedEvents = eventsData || [];
        setEvents(loadedEvents);

        if (loadedEvents.length > 0) {
          const eventIds = loadedEvents.map((ev) => ev.id);
          const { data: vendorsData, error: vError } = await supabase
            .from('vendor_items')
            .select('*')
            .in('event_id', eventIds)
            .order('category', { ascending: true });

          if (vError) {
            setError(vError.message);
          } else {
            const list = vendorsData || [];
            setVendorItems(list);
            const initialNotes = {};
            list.forEach((v) => {
              initialNotes[v.id] = {
                planner_notes: v.planner_notes || '',
                couple_feedback: v.couple_feedback || '',
              };
            });
            setDraftNotes(initialNotes);
          }
        }
      }

      setLoading(false);
    }

    loadWeddingData();
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleVendorUpdate = async (vendorId, patch, successMsg) => {
    setSavingId(vendorId);
    const { data, error: uError } = await supabase
      .from('vendor_items')
      .update(patch)
      .eq('id', vendorId)
      .select();

    if (uError) {
      showToast(`Save failed: ${uError.message}`);
    } else if (!data || data.length === 0) {
      showToast('Save failed: no row was updated. Check the RLS update policy.');
    } else {
      setVendorItems((prev) =>
        prev.map((item) => (item.id === vendorId ? { ...item, ...patch } : item))
      );
      showToast(successMsg);
    }
    setSavingId(null);
  };

  const formatINR = (amount) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount || 0);

  const totalBudget = Number(wedding?.total_budget || 0);
  const allocatedTotal = events.reduce((sum, ev) => sum + Number(ev.allocated_budget || 0), 0);
  const quotedTotal = vendorItems.reduce((sum, v) => sum + Number(v.quoted_price || 0), 0);
  const approvedTotal = vendorItems
    .filter((v) => v.status === 'approved')
    .reduce((sum, v) => sum + Number(v.quoted_price || 0), 0);
  const remainingBudget = totalBudget - approvedTotal;
  const approvedPercent =
    totalBudget > 0 ? Math.min(100, Math.round((approvedTotal / totalBudget) * 100)) : 0;

  const pendingCount = vendorItems.filter((v) => v.status === 'pending_approval').length;
  const revisionCount = vendorItems.filter((v) => v.status === 'revision_requested').length;
  const draftCount = vendorItems.filter((v) => v.status === 'draft').length;

  const visibleEvents =
    selectedEventId === 'all' ? events : events.filter((ev) => ev.id === selectedEventId);

  const isPlanner = role === 'planner';
  const saveEvent = (row) =>
  setEvents((prev) =>
    [...prev.filter((e) => e.id !== row.id), row].sort((a, b) =>
      String(a.event_date).localeCompare(String(b.event_date))
    )
  );

  return (
    <div className={`min-h-screen text-stone-900 ${isPlanner ? 'bg-slate-50' : 'bg-rose-50/30'}`}>
      <Navbar role={role} setRole={() => {}} />


      {toast && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4">
          <div className="rounded-xl bg-stone-900 text-white text-sm px-4 py-2.5 shadow">
            {toast}
          </div>
        </div>
      )}

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div
          className={`rounded-2xl border p-6 shadow-sm ${
            isPlanner
              ? 'bg-white border-slate-200'
              : 'bg-gradient-to-r from-rose-50 to-amber-50/70 border-rose-200/80'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <span
              className={`inline-block text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full ${
                isPlanner ? 'bg-slate-900 text-white' : 'bg-rose-600 text-white'
              }`}
            >
              {isPlanner ? 'Planner Ops Mode' : 'Couple Approval Mode'}
            </span>
            <span className="text-xs text-stone-500">
              {isPlanner
                ? 'Manage quotes, drafts & coordinator notes'
                : 'Review quotes, leave feedback & approve vendors'}
            </span>
          </div>

          {loading ? (
            <p className="text-stone-500">Loading wedding data from Supabase...</p>
          ) : error ? (
            <p className="text-red-600 text-sm">Supabase error: {error}</p>
          ) : !wedding ? (
           <CreateWedding />
          ) : (
            <>
              <h2 className="text-2xl font-bold text-stone-900">{wedding.title}</h2>
              <p className="text-stone-500 mt-1">
                {wedding.venue_name} • {wedding.city} • {events.length} ceremonies • {vendorItems.length} vendor quotes
              </p>
              {!isPlanner && !wedding.planner_id && (
  <InvitePlanner invited={wedding.invited_planner_email} />
)}

              {isPlanner ? (
                <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                    <p className="text-xs text-slate-500">Total Quoted</p>
                    <p className="text-lg font-bold text-slate-900 mt-0.5">{formatINR(quotedTotal)}</p>
                  </div>
                  <div className="rounded-xl bg-stone-50 border border-stone-200 p-3.5">
                    <p className="text-xs text-stone-500">Draft Quotes</p>
                    <p className="text-lg font-bold text-stone-900 mt-0.5">{draftCount}</p>
                  </div>
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5">
                    <p className="text-xs text-amber-700">Awaiting Couple</p>
                    <p className="text-lg font-bold text-amber-800 mt-0.5">{pendingCount}</p>
                  </div>
                  <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5">
                    <p className="text-xs text-rose-700">Revisions Needed</p>
                    <p className="text-lg font-bold text-rose-800 mt-0.5">{revisionCount}</p>
                  </div>
                </div>
              ) : (
                <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="rounded-xl bg-white/90 border border-rose-100 p-4">
                    <p className="text-xs font-medium uppercase tracking-wider text-stone-500">
                      Approved Spend
                    </p>
                    <p className="text-xl font-bold text-stone-900 mt-1">{formatINR(approvedTotal)}</p>
                    <p className="text-xs text-stone-500 mt-0.5">of {formatINR(totalBudget)} total budget</p>
                  </div>
                  <div className="rounded-xl bg-white/90 border border-amber-200 p-4">
                    <p className="text-xs font-medium uppercase tracking-wider text-amber-700">
                      Needs Your Decision
                    </p>
                    <p className="text-xl font-bold text-amber-800 mt-1">
                      {pendingCount + revisionCount} vendors
                    </p>
                    <p className="text-xs text-stone-500 mt-0.5">
                      {pendingCount} pending • {revisionCount}{' '}
                      {revisionCount === 1 ? 'revision' : 'revisions'}
                    </p>
                  </div>
                  <div className="rounded-xl bg-white/90 border border-emerald-200 p-4">
                    <p className="text-xs font-medium uppercase tracking-wider text-emerald-700">
                      Budget Headroom
                    </p>
                    <p className="text-xl font-bold text-emerald-800 mt-1">
                      {formatINR(remainingBudget)}
                    </p>
                    <p className="text-xs text-stone-500 mt-0.5">{approvedPercent}% committed</p>
                  </div>
                </div>
              )}

              <div className="mt-4">
                <div className="flex justify-between text-xs text-stone-500 mb-1">
                  <span>
                    {isPlanner
                      ? `Allocated: ${formatINR(allocatedTotal)} • Approved: ${formatINR(approvedTotal)}`
                      : 'Approved Spend vs. Total Budget'}
                  </span>
                  <span>{approvedPercent}% approved</span>
                </div>
                <div className="w-full h-2.5 bg-stone-200/70 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isPlanner ? 'bg-slate-800' : 'bg-rose-600'
                    }`}
                    style={{ width: `${approvedPercent}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 mt-6 border-t border-stone-200/70 pt-5">
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setSelectedEventId('all')}
                    className={`px-3.5 py-1.5 rounded-full text-sm font-medium transition ${
                      selectedEventId === 'all'
                        ? 'bg-stone-900 text-white'
                        : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-100'
                    }`}
                  >
                    All Events ({events.length})
                  </button>
                  {events.map((ev) => (
                    <button
                      key={ev.id}
                      onClick={() => setSelectedEventId(ev.id)}
                      className={`px-3.5 py-1.5 rounded-full text-sm font-medium transition ${
                        selectedEventId === ev.id
                          ? isPlanner
                            ? 'bg-slate-800 text-white'
                            : 'bg-rose-600 text-white'
                          : 'bg-white text-stone-700 border border-stone-200 hover:bg-stone-100'
                      }`}
                    >
                      {ev.name}
                    </button>
                  ))}
                </div>

                {!isPlanner && (
                  <button
                    onClick={() => setOnlyNeedsAction((v) => !v)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
                      onlyNeedsAction
                        ? 'bg-amber-600 text-white border-amber-600'
                        : 'bg-white text-amber-800 border-amber-300 hover:bg-amber-50'
                    }`}
                  >
                    {onlyNeedsAction ? 'Showing Needs Decision Only' : 'Filter: Needs My Decision'}
                  </button>
                )}
              </div>
            </>
          )}
        </div>

        {!loading && !error && wedding && (
          <div className="space-y-5">
            {visibleEvents.map((ev) => {
              const rawVendors = vendorItems.filter((v) => v.event_id === ev.id);
              const eventVendors =
                !isPlanner && onlyNeedsAction
                  ? rawVendors.filter(
                      (v) => v.status === 'pending_approval' || v.status === 'revision_requested'
                    )
                  : rawVendors;

              const formattedDate = ev.event_date
                ? new Date(ev.event_date).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })
                : 'Date TBD';

              return (
                <section
                  key={ev.id}
                  className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between border-b border-stone-100 pb-4 mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-stone-900">{ev.name}</h3>
                      <p className="text-sm text-stone-500 mt-0.5">
                        {formattedDate} • {eventVendors.length} vendor{eventVendors.length === 1 ? '' : 's'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs uppercase tracking-wider text-stone-400">Allocated</p>
                      <p className="text-lg font-bold text-stone-900">
                        {formatINR(ev.allocated_budget)}
                      </p>
                    </div>
                  </div>
                  {isPlanner && <CeremonyForm event={ev} onSaved={saveEvent} />}

                  {eventVendors.length === 0 ? (
                    <p className="text-sm text-stone-400">
                      {!isPlanner && onlyNeedsAction
                        ? 'No pending decisions for this ceremony.'
                        : 'No vendor quotes added yet.'}
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {eventVendors.map((v) => {
                        const draft = draftNotes[v.id] || {
                          planner_notes: v.planner_notes || '',
                          couple_feedback: v.couple_feedback || '',
                        };
                        const busy = savingId === v.id;

                        return (
                          <div
                            key={v.id}
                            className="rounded-xl border border-stone-200 p-4 flex flex-col justify-between gap-3 bg-stone-50/40"
                          >
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <p className="text-xs font-medium uppercase tracking-wider text-stone-400">
                                    {v.category}
                                  </p>
                                  <h4 className="font-semibold text-stone-900">{v.vendor_name}</h4>
                                </div>
                                <span
                                  className={`text-xs font-medium px-2.5 py-0.5 rounded-full border ${
                                    STATUS_STYLES[v.status] || STATUS_STYLES.draft
                                  }`}
                                >
                                  {STATUS_LABELS[v.status] || v.status}
                                </span>
                              </div>

                              <p className="text-lg font-bold text-stone-900 mt-2">
                                {formatINR(v.quoted_price)}
                              </p>
                            </div>

                            {isPlanner ? (
                              <div className="space-y-2">
                                <label className="block text-xs font-medium text-slate-600">
                                  Notes for the couple
                                </label>
                                <textarea
                                  rows={2}
                                  value={draft.planner_notes}
                                  onChange={(e) =>
                                    setDraftNotes((prev) => ({
                                      ...prev,
                                      [v.id]: { ...draft, planner_notes: e.target.value },
                                    }))
                                  }
                                  className="w-full text-xs rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-800"
                                />
                                <div className="flex flex-wrap gap-2">
                                  <button
                                    disabled={busy}
                                    onClick={() =>
                                      handleVendorUpdate(
                                        v.id,
                                        { planner_notes: draft.planner_notes },
                                        'Planner note saved'
                                      )
                                    }
                                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 text-white hover:bg-slate-900 disabled:opacity-50"
                                  >
                                    Save Note
                                  </button>
                                  {['draft', 'revision_requested'].includes(v.status) && (
                                    <button
                                      disabled={busy}
                                      onClick={() =>
                                        handleVendorUpdate(
                                          v.id,
                                          {
                                            status: 'pending_approval',
                                            planner_notes: draft.planner_notes,
                                          },
                                          'Sent to couple for approval'
                                        )
                                      }
                                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-100 text-amber-900 hover:bg-amber-200 disabled:opacity-50"
                                    >
                                      {v.status === 'draft' ? 'Send for Approval' : 'Resubmit'}
                                    </button>
                                  )}
                                </div>
                                <QuoteActions
  quote={v}
  onChanged={(row) => setVendorItems((prev) => prev.map((i) => (i.id === row.id ? row : i)))}
  onDeleted={(row) => setVendorItems((prev) => prev.filter((i) => i.id !== row.id))}
/>
                                {v.couple_feedback && (
                                  <p className="text-[11px] text-stone-500">
                                    Couple said: “{v.couple_feedback}”
                                  </p>
                                )}
                              </div>
                            ) : (
                              <div className="space-y-2">
                                <label className="block text-xs font-medium text-rose-800">
                                  Your Feedback
                                </label>
                                <textarea
                                  rows={2}
                                  value={draft.couple_feedback}
                                  onChange={(e) =>
                                    setDraftNotes((prev) => ({
                                      ...prev,
                                      [v.id]: { ...draft, couple_feedback: e.target.value },
                                    }))
                                  }
                                  className="w-full text-xs rounded-lg border border-rose-200 bg-white px-3 py-2 text-stone-800"
                                />
                                <div className="flex flex-wrap gap-2">
                                  <button
                                    disabled={busy}
                                    onClick={() =>
                                      handleVendorUpdate(
                                        v.id,
                                        {
                                          status: 'approved',
                                          couple_feedback: draft.couple_feedback,
                                        },
                                        `${v.vendor_name} approved`
                                      )
                                    }
                                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    disabled={busy}
                                    onClick={() =>
                                      handleVendorUpdate(
                                        v.id,
                                        {
                                          status: 'revision_requested',
                                          couple_feedback: draft.couple_feedback,
                                        },
                                        `Revision requested for ${v.vendor_name}`
                                      )
                                    }
                                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-rose-100 text-rose-800 hover:bg-rose-200 disabled:opacity-50"
                                  >
                                    Request Revision
                                  </button>
                                </div>
                                {v.planner_notes && (
                                  <p className="text-[11px] text-stone-500">
                                    Planner note: {v.planner_notes}
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {isPlanner && (
  <AddQuoteForm
    eventId={ev.id}
    onAdded={(row) => setVendorItems((prev) => [...prev, row])}
  />
)}
                </section>
              );
            })}
          </div>
        )}
        {isPlanner && wedding && <CeremonyForm weddingId={wedding.id} onSaved={saveEvent} />}
      </main>
    </div>
  );
}