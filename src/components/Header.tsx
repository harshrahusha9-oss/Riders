import React from 'react';
import { AppWorkspace } from '../types';
import { useRiders } from '../context/RidersContext';

export const Header: React.FC = () => {
  const { workspace, setWorkspace } = useRiders();

  const navItems: { id: AppWorkspace; label: string }[] = [
    { id: 'customer', label: 'Customer App' },
    { id: 'partner', label: 'Partner Console' },
    { id: 'admin', label: 'Admin Panel' },
    { id: 'zones', label: 'Service Zones' },
  ];

  const handleBookNow = () => {
    setWorkspace('customer');
    setTimeout(() => {
      document.getElementById('booking-workspace')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => setWorkspace('customer')}
          className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 rounded"
        >
          RIDERS
        </button>

        {/* Zone 2: 4 concise single-line navigation links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          {navItems.map((item) => {
            const active = workspace === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setWorkspace(item.id)}
                className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                  active
                    ? 'border-amber-500 text-slate-900 font-semibold'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handleBookNow}
            className="min-h-[40px] px-4 py-2 text-sm font-semibold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
          >
            Book a Ride
          </button>
        </div>
      </div>

      {/* Mobile compact navigation row */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden border-t border-slate-100 px-3 py-1.5 flex items-center justify-between gap-1 overflow-x-auto bg-white"
      >
        {navItems.map((item) => {
          const active = workspace === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setWorkspace(item.id)}
              className={`min-h-[40px] px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                active ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
