import React, { useEffect, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { RidersProvider, useRiders } from './context/RidersContext';
import { Header } from './components/Header';
import { CustomerView } from './components/CustomerView';
import { PartnerView } from './components/PartnerView';
import { AdminView } from './components/AdminView';
import { ServiceZonesView } from './components/ServiceZonesView';

const GOOGLE_MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string) || '';

const AppShell: React.FC<{ quotaExceeded: boolean }> = ({ quotaExceeded }) => {
  const { workspace, setWorkspace } = useRiders();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <Header />

      <div className="flex-1">
        {workspace === 'customer' && <CustomerView />}
        {workspace === 'partner' && <PartnerView />}
        {workspace === 'admin' && <AdminView />}
        {workspace === 'zones' && <ServiceZonesView />}
      </div>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display font-bold text-slate-900">RIDERS</span>
            <span aria-hidden="true">·</span>
            <span>Ambernath, Badlapur, Ulhasnagar &amp; Kalyan, Maharashtra</span>
            <span aria-hidden="true">·</span>
            <span>Android &amp; iOS Local Super App</span>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setWorkspace('customer')}
              className="hover:text-slate-900 transition-colors"
            >
              Customer App
            </button>
            <button
              type="button"
              onClick={() => setWorkspace('partner')}
              className="hover:text-slate-900 transition-colors"
            >
              Partner Console
            </button>
            <button
              type="button"
              onClick={() => setWorkspace('admin')}
              className="hover:text-slate-900 transition-colors"
            >
              Admin Panel
            </button>
            <button
              type="button"
              onClick={() => setWorkspace('zones')}
              className="hover:text-slate-900 transition-colors"
            >
              Service Zones
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default function App() {
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  useEffect(() => {
    const handler = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handler);
    return () => window.removeEventListener('gmp-quota-exceeded', handler);
  }, []);

  return (
    <APIProvider
      apiKey={GOOGLE_MAPS_API_KEY}
      language="en"
      region="IN"
      libraries={['marker', 'routes', 'places']}
    >
      <RidersProvider>
        <AppShell quotaExceeded={quotaExceeded} />
      </RidersProvider>
    </APIProvider>
  );
}
