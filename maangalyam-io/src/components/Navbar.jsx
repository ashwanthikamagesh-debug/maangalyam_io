import { Sparkles, UserCheck, Heart } from 'lucide-react';

export default function Navbar({ role, setRole }) {
  return (
    
    <header className="bg-white border-b border-stone-200 sticky top-0 z-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-bold text-stone-900 leading-none">maangalyam.io</h1>
            <p className="text-xs text-stone-500 mt-0.5">Wedding Planning Workspace</p>
          </div>
        </div>

        {/* Role Switcher (Preview Mode) */}
        <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-xl">
          <button
            onClick={() => setRole('planner')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
              role === 'planner'
                ? 'bg-white text-stone-900 shadow-sm'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            Planner
          </button>
          <button
            onClick={() => setRole('couple')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
              role === 'couple'
                ? 'bg-white text-rose-600 shadow-sm'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Heart className="w-4 h-4" />
            Couple
          </button>
        </div>
      </div>
    </header>
  );
}