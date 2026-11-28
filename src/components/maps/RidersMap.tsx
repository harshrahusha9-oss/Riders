import React, { useEffect, useRef, useState } from 'react';
import {
  Map as GoogleMap,
  AdvancedMarker,
  InfoWindow,
  Pin,
  useMap,
  useMapsLibrary,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  APILoadingStatus,
} from '@vis.gl/react-google-maps';
import { Navigation, Clock, Route as RouteIcon, ShieldCheck } from 'lucide-react';
import { DriverPartner, LatLngLiteral, ServiceType, ServiceZone, TownName } from '../../types';

interface RouteOverlayProps {
  origin: LatLngLiteral;
  destination: LatLngLiteral;
  serviceType: ServiceType;
  onRouteCalculated?: (distanceKm: number, durationMins: number) => void;
}

function haversineKm(a: LatLngLiteral, b: LatLngLiteral): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * sinLng * sinLng;
  return Math.max(1.2, +(2 * R * Math.asin(Math.sqrt(h)) * 1.28).toFixed(1));
}

const RoutePolylineLayer: React.FC<RouteOverlayProps> = ({
  origin,
  destination,
  serviceType,
  onRouteCalculated,
}) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);

  useEffect(() => {
    if (!map || !origin || !destination) return;

    const fallbackKm = haversineKm(origin, destination);
    const speedKmh = serviceType === 'bike' || serviceType === 'parcel' ? 26 : 22;
    const fallbackMins = Math.max(5, Math.round((fallbackKm / speedKmh) * 60));

    if (!routesLib) {
      onRouteCalculated?.(fallbackKm, fallbackMins);
      return;
    }

    let cancelled = false;
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];

    const travelMode =
      serviceType === 'bike' || serviceType === 'parcel' ? 'TWO_WHEELER' : 'DRIVING';

    const request = {
      origin,
      destination,
      travelMode,
      fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
    };

    const RouteCls = (routesLib as unknown as { Route: { computeRoutes: (req: unknown) => Promise<{ routes: any[] }> } }).Route;

    if (!RouteCls || typeof RouteCls.computeRoutes !== 'function') {
      onRouteCalculated?.(fallbackKm, fallbackMins);
      return;
    }

    RouteCls.computeRoutes(request)
      .then(({ routes }) => {
        if (cancelled) return;
        if (!routes || routes.length === 0) {
          onRouteCalculated?.(fallbackKm, fallbackMins);
          return;
        }
        const primaryRoute = routes[0];
        if (typeof primaryRoute.createPolylines === 'function') {
          const newPolylines: google.maps.Polyline[] = primaryRoute.createPolylines();
          newPolylines.forEach((poly) => {
            poly.setOptions({
              strokeColor: '#0F172A',
              strokeOpacity: 0.9,
              strokeWeight: 5,
            });
            poly.setMap(map);
          });
          polylinesRef.current = newPolylines;
        }
        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, 48);
        }
        const distKm = primaryRoute.distanceMeters
          ? +(primaryRoute.distanceMeters / 1000).toFixed(1)
          : fallbackKm;
        const mins = primaryRoute.durationMillis
          ? Math.max(4, Math.round(primaryRoute.durationMillis / 60000))
          : fallbackMins;
        onRouteCalculated?.(distKm, mins);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : String(err);
        if (
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('OVER_QUERY_LIMIT') ||
          msg.includes('429')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onRouteCalculated?.(fallbackKm, fallbackMins);
      });

    return () => {
      cancelled = true;
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, [map, routesLib, origin.lat, origin.lng, destination.lat, destination.lng, serviceType, onRouteCalculated]);

  return null;
};

interface InteractiveMarkerProps {
  position: LatLngLiteral;
  title: string;
  background: string;
  borderColor: string;
  glyphColor: string;
  glyphText: string;
  infoContent: string;
}

const InteractiveMarker: React.FC<InteractiveMarkerProps> = ({
  position,
  title,
  background,
  borderColor,
  glyphColor,
  glyphText,
  infoContent,
}) => {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [open, setOpen] = useState(false);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={position}
        title={title}
        onClick={() => setOpen(true)}
      >
        <Pin
          background={background}
          borderColor={borderColor}
          glyphColor={glyphColor}
          glyphText={glyphText}
        />
      </AdvancedMarker>
      {open && marker && (
        <InfoWindow anchor={marker} onCloseClick={() => setOpen(false)}>
          <div className="text-xs font-medium text-slate-900 px-1 py-0.5">{infoContent}</div>
        </InfoWindow>
      )}
    </>
  );
};

interface RidersMapProps {
  mode?: 'route' | 'zones';
  pickup?: LatLngLiteral;
  pickupLabel?: string;
  dropoff?: LatLngLiteral;
  dropoffLabel?: string;
  serviceType?: ServiceType;
  activeDriver?: DriverPartner | null;
  liveProgress?: number;
  distanceKm?: number;
  durationMins?: number;
  zones?: ServiceZone[];
  selectedTown?: TownName;
  onSelectTown?: (town: TownName) => void;
  onRouteCalculated?: (distanceKm: number, durationMins: number) => void;
  heightClass?: string;
}

export const RidersMap: React.FC<RidersMapProps> = ({
  mode = 'route',
  pickup = { lat: 19.2089, lng: 73.1843 },
  pickupLabel = 'Pickup Point',
  dropoff = { lat: 19.1947, lng: 73.1977 },
  dropoffLabel = 'Drop-off Point',
  serviceType = 'bike',
  activeDriver = null,
  liveProgress = 0,
  distanceKm = 3.8,
  durationMins = 14,
  zones = [],
  selectedTown = 'Ambernath',
  onSelectTown,
  onRouteCalculated,
  heightClass = 'h-[360px] lg:h-[440px]',
}) => {
  const apiStatus = useApiLoadingStatus();
  const hasApiKey = Boolean(import.meta.env.VITE_GOOGLE_MAPS_API_KEY);
  const mapAuthFailed =
    !hasApiKey ||
    apiStatus === APILoadingStatus.FAILED ||
    apiStatus === APILoadingStatus.AUTH_FAILURE;

  // Interpolate live driver marker smoothly between pickup and dropoff when trip is active
  const driverPos: LatLngLiteral | null = activeDriver
    ? {
        lat: pickup.lat + (dropoff.lat - pickup.lat) * liveProgress,
        lng: pickup.lng + (dropoff.lng - pickup.lng) * liveProgress,
      }
    : null;

  const center =
    mode === 'zones'
      ? { lat: 19.205, lng: 73.178 }
      : {
          lat: (pickup.lat + dropoff.lat) / 2,
          lng: (pickup.lng + dropoff.lng) / 2,
        };

  return (
    <div className="relative w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
      <div className={`w-full ${heightClass}`}>
        {!mapAuthFailed ? (
          <GoogleMap
            defaultCenter={center}
            defaultZoom={mode === 'zones' ? 12 : 13}
            mapId="DEMO_MAP_ID"
            gestureHandling="greedy"
            disableDefaultUI={false}
            streetViewControl={false}
            mapTypeControl={false}
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            style={{ width: '100%', height: '100%' }}
          >
            {mode === 'route' && (
              <>
                <RoutePolylineLayer
                  origin={pickup}
                  destination={dropoff}
                  serviceType={serviceType}
                  onRouteCalculated={onRouteCalculated}
                />
                <InteractiveMarker
                  position={pickup}
                  title={pickupLabel}
                  background="#059669"
                  borderColor="#065F46"
                  glyphColor="#FFFFFF"
                  glyphText="P"
                  infoContent={`Pickup: ${pickupLabel}`}
                />
                <InteractiveMarker
                  position={dropoff}
                  title={dropoffLabel}
                  background="#D97706"
                  borderColor="#92400E"
                  glyphColor="#FFFFFF"
                  glyphText="D"
                  infoContent={`Drop-off: ${dropoffLabel}`}
                />
                {driverPos && activeDriver && (
                  <InteractiveMarker
                    position={driverPos}
                    title={activeDriver.name}
                    background="#0F172A"
                    borderColor="#F59E0B"
                    glyphColor="#F59E0B"
                    glyphText="R"
                    infoContent={`${activeDriver.name} · ${activeDriver.vehicleNumber}`}
                  />
                )}
              </>
            )}

            {mode === 'zones' &&
              zones.map((z) => (
                <AdvancedMarker
                  key={z.town}
                  position={z.center}
                  title={`${z.town} Zone`}
                  onClick={() => onSelectTown?.(z.town)}
                >
                  <Pin
                    background={z.town === selectedTown ? '#F59E0B' : '#0F172A'}
                    borderColor={z.town === selectedTown ? '#92400E' : '#334155'}
                    glyphColor={z.town === selectedTown ? '#0F172A' : '#FFFFFF'}
                    glyphText={z.town.slice(0, 1)}
                  />
                </AdvancedMarker>
              ))}
          </GoogleMap>
        ) : (
          <div className="w-full h-full flex flex-col justify-between p-6 bg-slate-900 text-slate-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-amber-400 font-medium">Corridor GPS Corridor View</p>
                <h4 className="text-lg font-display font-semibold mt-0.5">
                  {mode === 'zones'
                    ? 'Ambernath · Badlapur · Ulhasnagar · Kalyan'
                    : `${pickupLabel} → ${dropoffLabel}`}
                </h4>
              </div>
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
            </div>

            <div className="my-auto py-6">
              <div className="relative h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-400 transition-all duration-300"
                  style={{ width: `${Math.max(12, Math.round(liveProgress * 100))}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-slate-400 mt-3 tabular-nums">
                <span>Origin: {pickup.lat.toFixed(4)}, {pickup.lng.toFixed(4)}</span>
                <span>Destination: {dropoff.lat.toFixed(4)}, {dropoff.lng.toFixed(4)}</span>
              </div>
            </div>

            <p className="text-xs text-slate-400">
              Live Google Maps viewport activates automatically when Maps API quota is available.
            </p>
          </div>
        )}
      </div>

      {mode === 'route' && (
        <div className="bg-white/95 backdrop-blur-sm border-t border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 text-xs sm:text-sm text-slate-700 tabular-nums">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-900">
              <RouteIcon className="w-4 h-4 text-amber-600" />
              {distanceKm} km
            </span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-900">
              <Clock className="w-4 h-4 text-emerald-600" />
              {durationMins} min ETA
            </span>
          </div>
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <Navigation className="w-3.5 h-3.5 text-slate-400" />
            <span>
              {activeDriver
                ? `Tracking ${activeDriver.name} (${activeDriver.vehicleNumber})`
                : 'Route preview via Google Maps'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
