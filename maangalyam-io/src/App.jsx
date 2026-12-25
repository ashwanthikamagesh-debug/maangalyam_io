import { useState } from 'react';
import Navbar from './components/Navbar';

export default function App() {
  const [role, setRole] = useState('planner');

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <Navbar role={role} setRole={setRole} />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm">
          <span className="inline-block text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-rose-50 text-rose-600 mb-3">
            {role === 'planner' ? 'Planner Workspace' : 'Couple Workspace'}
          </span>
          <h2 className="text-2xl font-bold text-stone-900">
            Karthik & Ananya&apos;s Wedding
          </h2>
          <p className="text-stone-500 mt-1">
            {role === 'planner'
              ? 'Add vendor quotes, manage ceremonies, and send items for approval.'
              : 'Review quotes, approve vendors, and request revisions in real time.'}
          </p>
        </div>
      </main>
    </div>
  );
}