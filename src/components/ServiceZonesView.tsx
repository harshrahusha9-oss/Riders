import React from 'react';
import { ArrowRight, MapPin, ShieldCheck } from 'lucide-react';
import { useRiders } from '../context/RidersContext';
import { RidersMap } from './maps/RidersMap';
import { TownName } from '../types';

export const ServiceZonesView: React.FC = () => {
  const { zones, selectedTown, setSelectedTown, setWorkspace, pricingRules } = useRiders();

  const handleBookInTown = (town: TownName) => {
    setSelectedTown(town);
    setWorkspace('customer');
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="border-b border-slate-200 pb-5">
        <p className="text-xs font-medium text-amber-700">Maharashtra Launch Corridor</p>
        <h1 className="font-display text-3xl font-bold text-slate-900 mt-1">
          Active Service Areas: Ambernath, Badlapur, Ulhasnagar &amp; Kalyan
        </h1>
        <p className="text-sm text-slate-600 mt-2 max-w-2xl">
          Every zone connects railway stations, MIDC industrial hubs, residential wards, and local
          markets under unified Bike, Auto, Cab, Food, Grocery, and Parcel coverage.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7">
          <RidersMap
            mode="zones"
            zones={zones}
            selectedTown={selectedTown}
            onSelectTown={setSelectedTown}
            heightClass="h-[420px] lg:h-[500px]"
          />
        </div>

        <div className="lg:col-span-5 space-y-4">
          {zones.map((zone) => {
            const isSelected = zone.town === selectedTown;
            return (
              <div
                key={zone.town}
                onClick={() => setSelectedTown(zone.town)}
                className={`cursor-pointer rounded-2xl border p-5 transition-colors ${
                  isSelected
                    ? 'bg-white border-slate-900 shadow-sm'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <MapPin className="w-3.5 h-3.5 text-amber-600" />
                      <span>Maharashtra</span>
                      <span aria-hidden="true">·</span>
                      <span className={zone.active ? 'text-emerald-700 font-semibold' : 'text-red-600'}>
                        {zone.active ? 'Operational' : 'Temporarily Paused'}
                      </span>
                    </div>
                    <h2 className="font-display text-xl font-bold text-slate-900 mt-1">
                      {zone.town}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleBookInTown(zone.town);
                    }}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 inline-flex items-center gap-1.5"
                  >
                    <span>Book</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <p className="text-xs text-slate-600 mt-2">
                  Key Hubs: {zone.coverageAreas.join(' · ')}
                </p>

                <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 tabular-nums">
                  <span>{zone.activeDrivers} active partners</span>
                  <span>Bike from ₹{pricingRules[0].baseFare} · Auto from ₹{pricingRules[1].baseFare}</span>
                </div>
              </div>
            );
          })}

          <div className="bg-slate-900 text-slate-100 rounded-2xl p-5 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs">
              <p className="font-semibold text-white">Inter-Town Corridor Trips Supported</p>
              <p className="text-slate-300 mt-1">
                Book seamless point-to-point rides and parcels between Ambernath, Badlapur,
                Ulhasnagar, and Kalyan with live route calculation.
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};
