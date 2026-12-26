import { useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import { supabase } from './lib/supabaseClient';

export default function App() {
  const [role, setRole] = useState('planner');
  const [wedding, setWedding] = useState(null);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function loadWeddingData() {
      setLoading(true);
      setError(null);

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

        const { data: eventsData, error: eError } = await supabase
          .from('events')
          .select('*')
          .eq('wedding_id', weddingData.id)
          .order('name');

        if (eError) setError(eError.message);
        else setEvents(eventsData || []);
      }

      setLoading(false);
    }

    loadWeddingData();
  }, []);

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <Navbar role={role} setRole={setRole} />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm">
          <span className="inline-block text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-rose-50 text-rose-600 mb-3">
            {role === 'planner' ? 'Planner Workspace' : 'Couple Workspace'}
          </span>

          {loading ? (
            <p className="text-stone-500">Loading wedding data from Supabase...</p>
          ) : error ? (
            <p className="text-red-600 text-sm">Supabase error: {error}</p>
          ) : !wedding ? (
            <p className="text-stone-500">No wedding found yet. Run the seed SQL in Supabase!</p>
          ) : (
            <>
              <h2 className="text-2xl font-bold text-stone-900">
                {wedding.title}
              </h2>
              <p className="text-stone-500 mt-1">
                {wedding.venue_name} • {wedding.city} • {events.length} ceremonies loaded live from Supabase
              </p>
              <div className="flex flex-wrap gap-2 mt-4">
                {events.map((ev) => (
                  <span
                    key={ev.id}
                    className="px-3 py-1 rounded-full bg-stone-100 text-sm font-medium text-stone-700"
                  >
                    {ev.name}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}