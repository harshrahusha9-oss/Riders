import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { MapPin, Navigation, X } from 'lucide-react';
import { LatLngLiteral, TownName } from '../../types';
import { TOWN_LANDMARKS } from '../../data/ridersData';

interface PlaceAutocompleteInputProps {
  label: string;
  placeholder: string;
  value: string;
  town: TownName;
  iconType?: 'pickup' | 'drop';
  onSelectPlace: (label: string, coords: LatLngLiteral) => void;
}

function checkQuotaError(err: unknown) {
  const msg = err instanceof Error ? err.message : String(err);
  if (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('QuotaExceeded') ||
    msg.includes('429')
  ) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
}

export const PlaceAutocompleteInput: React.FC<PlaceAutocompleteInputProps> = ({
  label,
  placeholder,
  value,
  town,
  iconType = 'pickup',
  onSelectPlace,
}) => {
  const placesLib = useMapsLibrary('places');
  const [inputValue, setInputValue] = useState(value);
  const [isOpen, setIsOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setInputValue(value);
  }, [value]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    if (!isOpen || !placesLib) return;
    const trimmed = inputValue.trim();
    if (trimmed.length < 3) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
        if (!sessionTokenRef.current) {
          sessionTokenRef.current = new AutocompleteSessionToken();
        }
        setIsLoading(true);
        const res = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input: trimmed,
          sessionToken: sessionTokenRef.current,
          includedRegionCodes: ['in'],
          locationBias: {
            center: { lat: 19.205, lng: 73.175 },
            radius: 25000,
          },
        });
        setSuggestions(res.suggestions || []);
      } catch (err) {
        checkQuotaError(err);
        setSuggestions([]);
      } finally {
        setIsLoading(false);
      }
    }, 260);

    return () => clearTimeout(timer);
  }, [inputValue, isOpen, placesLib]);

  const handleSelectSuggestion = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      if (!suggestion.placePrediction) return;
      try {
        const place = suggestion.placePrediction.toPlace();
        await place.fetchFields({
          fields: ['displayName', 'formattedAddress', 'location'],
        });
        const loc = place.location;
        if (loc) {
          const coords: LatLngLiteral = {
            lat: typeof loc.lat === 'function' ? loc.lat() : (loc as unknown as LatLngLiteral).lat,
            lng: typeof loc.lng === 'function' ? loc.lng() : (loc as unknown as LatLngLiteral).lng,
          };
          const selectedLabel =
            place.displayName || suggestion.placePrediction.text.text || inputValue;
          setInputValue(selectedLabel);
          onSelectPlace(selectedLabel, coords);
        }
      } catch (err) {
        checkQuotaError(err);
      } finally {
        sessionTokenRef.current = null;
        setSuggestions([]);
        setIsOpen(false);
      }
    },
    [inputValue, onSelectPlace]
  );

  const localHubs = TOWN_LANDMARKS[town] || [];

  return (
    <div ref={containerRef} className="relative">
      <label className="block text-xs font-medium text-slate-600 mb-1.5">{label}</label>
      <div className="relative flex items-center">
        <span className="absolute left-3 text-slate-500 pointer-events-none">
          {iconType === 'pickup' ? (
            <Navigation className="w-4 h-4 text-emerald-600" />
          ) : (
            <MapPin className="w-4 h-4 text-amber-600" />
          )}
        </span>
        <input
          type="text"
          value={inputValue}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setInputValue(e.target.value);
            setIsOpen(true);
          }}
          placeholder={placeholder}
          className="w-full min-h-[44px] pl-9 pr-9 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 transition-colors"
        />
        {inputValue && (
          <button
            type="button"
            aria-label={`Clear ${label}`}
            onClick={() => {
              setInputValue('');
              setSuggestions([]);
              setIsOpen(true);
            }}
            className="absolute right-2 min-w-[32px] min-h-[32px] flex items-center justify-center text-slate-400 hover:text-slate-700 rounded-lg"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {isOpen && (
        <div className="absolute z-30 left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-lg max-h-64 overflow-y-auto">
          {isLoading && (
            <div className="px-3.5 py-2.5 text-xs text-slate-500">Searching places...</div>
          )}

          {suggestions.length > 0 && (
            <div className="py-1 border-b border-slate-100">
              <div className="px-3.5 py-1 text-[11px] font-medium text-slate-400">
                Suggested Places
              </div>
              {suggestions.map((s, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectSuggestion(s)}
                  className="w-full text-left px-3.5 py-2.5 text-sm text-slate-800 hover:bg-slate-50 flex items-start gap-2.5 min-h-[44px] transition-colors"
                >
                  <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  <span className="truncate">{s.placePrediction?.text.text}</span>
                </button>
              ))}
            </div>
          )}

          <div className="py-1">
            <div className="px-3.5 py-1 text-[11px] font-medium text-slate-400">
              {town} Local Hubs
            </div>
            {localHubs.map((hub) => (
              <button
                key={hub.label}
                type="button"
                onClick={() => {
                  setInputValue(hub.label);
                  onSelectPlace(hub.label, hub.coords);
                  setIsOpen(false);
                }}
                className="w-full text-left px-3.5 py-2.5 text-sm text-slate-700 hover:bg-amber-50/60 flex items-center gap-2.5 min-h-[44px] transition-colors"
              >
                <Navigation className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span className="truncate">{hub.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
