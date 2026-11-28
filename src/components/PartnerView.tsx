import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  Clock,
  FileCheck2,
  IndianRupee,
  Navigation,
  Power,
  ShieldAlert,
  UserPlus,
  XCircle,
  KeyRound,
  Wallet,
} from 'lucide-react';
import { useRiders } from '../context/RidersContext';
import { RidersMap } from './maps/RidersMap';
import { TownName } from '../types';

const WEEKLY_PAYOUT_BARS = [
  { day: 'Mon', amount: 820 },
  { day: 'Tue', amount: 960 },
  { day: 'Wed', amount: 1120 },
  { day: 'Thu', amount: 890 },
  { day: 'Fri', amount: 1240 },
  { day: 'Sat', amount: 1380 },
  { day: 'Sun', amount: 940 },
];

export const PartnerView: React.FC = () => {
  const {
    drivers,
    orders,
    activePartnerId,
    setActivePartnerId,
    togglePartnerOnline,
    acceptOrder,
    rejectOrder,
    markArrivedPickup,
    verifyOrderOtp,
    completeOrder,
    registerPartner,
  } = useRiders();

  const [showRegister, setShowRegister] = useState(false);
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('+91 98200 ');
  const [regTown, setRegTown] = useState<TownName>('Ambernath');
  const [regVehicleType, setRegVehicleType] = useState<'Bike' | 'Auto' | 'Cab' | 'Delivery'>('Bike');
  const [regVehicleNumber, setRegVehicleNumber] = useState('MH 05 ');
  const [regLicense, setRegLicense] = useState('MH05-202400');
  const [regAadhaar, setRegAadhaar] = useState('');

  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState<string | null>(null);
  const [payoutClaimed, setPayoutClaimed] = useState(false);

  const partner = useMemo(
    () => drivers.find((d) => d.id === activePartnerId) || drivers[0],
    [drivers, activePartnerId]
  );

  const activeJob = useMemo(
    () =>
      orders.find(
        (o) =>
          o.driverId === partner.id &&
          o.status !== 'completed' &&
          o.status !== 'cancelled'
      ) || null,
    [orders, partner.id]
  );

  const incomingRequests = useMemo(
    () => orders.filter((o) => o.status === 'searching'),
    [orders]
  );

  const completedByPartner = useMemo(
    () => orders.filter((o) => o.driverId === partner.id && o.status === 'completed'),
    [orders, partner.id]
  );

  const maxBar = Math.max(...WEEKLY_PAYOUT_BARS.map((b) => b.amount));

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName.trim() || !regVehicleNumber.trim() || !regLicense.trim()) return;
    registerPartner({
      name: regName.trim(),
      phone: regPhone.trim(),
      town: regTown,
      vehicleType: regVehicleType,
      vehicleNumber: regVehicleNumber.trim(),
      licenseNumber: regLicense.trim(),
      aadhaarLast4: regAadhaar.trim().slice(-4) || '1234',
    });
    setShowRegister(false);
    setRegName('');
    setRegAadhaar('');
  };

  const handleVerifyOtp = (orderId: string) => {
    setOtpError(null);
    const ok = verifyOrderOtp(orderId, otpInput);
    if (!ok) {
      setOtpError('OTP does not match the customer booking code. Check Customer App and retry.');
    } else {
      setOtpInput('');
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Partner Control Strip */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <img
            src={partner.avatarUrl}
            alt={partner.name}
            referrerPolicy="no-referrer"
            className="w-14 h-14 rounded-2xl object-cover border border-slate-200 shrink-0"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>{partner.town} Hub</span>
              <span aria-hidden="true">·</span>
              <span>
                {partner.vehicleType} ({partner.vehicleNumber})
              </span>
              <span aria-hidden="true">·</span>
              <span
                className={`font-semibold ${
                  partner.verificationStatus === 'verified'
                    ? 'text-emerald-700'
                    : partner.verificationStatus === 'pending'
                    ? 'text-amber-700'
                    : 'text-red-600'
                }`}
              >
                {partner.verificationStatus === 'verified'
                  ? 'Documents Verified'
                  : partner.verificationStatus === 'pending'
                  ? 'Verification Pending Admin Review'
                  : 'Account Suspended'}
              </span>
            </div>
            <h1 className="font-display text-2xl font-bold text-slate-900 mt-0.5">
              {partner.name}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Switch active partner profile"
            value={partner.id}
            onChange={(e) => setActivePartnerId(e.target.value)}
            className="min-h-[42px] px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl text-slate-800"
          >
            {drivers.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} — {d.vehicleType} ({d.town})
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={partner.verificationStatus !== 'verified'}
            onClick={() => togglePartnerOnline(partner.id)}
            className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors disabled:opacity-50 ${
              partner.isOnline
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-slate-200 text-slate-800 hover:bg-slate-300'
            }`}
          >
            <Power className="w-4 h-4" />
            <span>{partner.isOnline ? 'Online · Receiving Requests' : 'Offline · Go Online'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowRegister((v) => !v)}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-50 inline-flex items-center gap-1.5"
          >
            <UserPlus className="w-4 h-4" />
            <span>Register Partner</span>
          </button>
        </div>
      </section>

      {/* Partner Registration & Document Verification Form */}
      {showRegister && (
        <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Driver & Delivery Partner Onboarding
              </h2>
              <p className="text-xs text-slate-500">
                Submit KYC & vehicle details. Admin Panel verifies documents before going online.
              </p>
            </div>
            <FileCheck2 className="w-5 h-5 text-amber-600" />
          </div>

          <form onSubmit={handleRegisterSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                placeholder="e.g. Swapnil Kamble"
                className="w-full min-h-[42px] px-3 text-sm bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Mobile Phone</label>
              <input
                type="text"
                required
                value={regPhone}
                onChange={(e) => setRegPhone(e.target.value)}
                className="w-full min-h-[42px] px-3 text-sm bg-slate-50 border border-slate-200 rounded-xl tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Base Town</label>
              <select
                value={regTown}
                onChange={(e) => setRegTown(e.target.value as TownName)}
                className="w-full min-h-[42px] px-3 text-sm bg-slate-50 border border-slate-200 rounded-xl"
              >
                <option value="Ambernath">Ambernath</option>
                <option value="Badlapur">Badlapur</option>
                <option value="Ulhasnagar">Ulhasnagar</option>
                <option value="Kalyan">Kalyan</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Vehicle Category</label>
              <select
                value={regVehicleType}
                onChange={(e) =>
                  setRegVehicleType(e.target.value as 'Bike' | 'Auto' | 'Cab' | 'Delivery')
                }
                className="w-full min-h-[42px] px-3 text-sm bg-slate-50 border border-slate-200 rounded-xl"
              >
                <option value="Bike">Bike Taxi</option>
                <option value="Auto">Auto Rickshaw</option>
                <option value="Cab">Car / Cab</option>
                <option value="Delivery">Food / Grocery / Parcel</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Vehicle Registration No.
              </label>
              <input
                type="text"
                required
                value={regVehicleNumber}
                onChange={(e) => setRegVehicleNumber(e.target.value)}
                placeholder="MH 05 XY 1029"
                className="w-full min-h-[42px] px-3 text-sm bg-slate-50 border border-slate-200 rounded-xl font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Driving License No. & Aadhaar Last 4
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={regLicense}
                  onChange={(e) => setRegLicense(e.target.value)}
                  className="flex-1 min-h-[42px] px-3 text-xs bg-slate-50 border border-slate-200 rounded-xl font-mono"
                />
                <input
                  type="text"
                  maxLength={4}
                  required
                  value={regAadhaar}
                  onChange={(e) => setRegAadhaar(e.target.value)}
                  placeholder="4-digit"
                  className="w-20 min-h-[42px] px-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-mono tabular-nums"
                />
              </div>
            </div>
            <div className="sm:col-span-3 flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowRegister(false)}
                className="min-h-[40px] px-4 py-2 text-xs font-medium text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[42px] px-5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
              >
                Submit Documents for Verification
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Earnings 4-Card Summary */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Today&apos;s Earnings</p>
          <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            ₹{partner.todayEarnings}
          </p>
          <p className="text-xs text-emerald-700 mt-1">Available for instant payout</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Weekly Earnings</p>
          <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            ₹{partner.weeklyEarnings}
          </p>
          <p className="text-xs text-slate-500 mt-1">Monday settlement cycle</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <p className="text-xs text-slate-500">Completed Trips</p>
          <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {partner.completedTrips}
          </p>
          <p className="text-xs text-slate-500 mt-1">Rating {partner.rating} ★</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <p className="text-xs text-slate-500">Document KYC Status</p>
            <p className="text-sm font-semibold text-slate-900 mt-1 font-mono">
              {partner.licenseNumber}
            </p>
          </div>
          <p className="text-xs text-slate-500 mt-2">
            Aadhaar •••• {partner.aadhaarLast4} · RC {partner.rcVerified ? 'Verified' : 'Pending'}
          </p>
        </div>
      </section>

      {/* Main Partner Dispatch + GPS Navigation Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Active Job HUD or Incoming Requests Queue (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          {partner.verificationStatus !== 'verified' && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-semibold text-amber-950">
                  Verification Required Before Accepting Trips
                </h3>
                <p className="text-xs text-amber-800 mt-1">
                  Open the <strong>Admin Panel → Drivers &amp; Verification</strong> tab to approve{' '}
                  {partner.name}&apos;s license and RC documents.
                </p>
              </div>
            </div>
          )}

          {activeJob ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <p className="text-xs font-medium text-emerald-700">
                    Active Assignment · {activeJob.id}
                  </p>
                  <h2 className="font-display text-xl font-bold text-slate-900 mt-0.5 capitalize">
                    {activeJob.serviceType} · {activeJob.town}
                  </h2>
                </div>
                <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
                  +₹{activeJob.driverPayout}
                </span>
              </div>

              <div className="space-y-2 text-sm">
                <div>
                  <span className="text-xs text-slate-500 block">Pickup</span>
                  <span className="font-medium text-slate-900">{activeJob.pickupLabel}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">Drop-off</span>
                  <span className="font-medium text-slate-900">{activeJob.dropLabel}</span>
                </div>
                <div className="text-xs text-slate-500 pt-1 tabular-nums">
                  Customer: {activeJob.customerName} ({activeJob.customerPhone}) ·{' '}
                  {activeJob.distanceKm} km · {activeJob.paymentMethod}
                </div>
              </div>

              {/* Step-by-step Partner Execution */}
              <div className="pt-3 border-t border-slate-100 space-y-3">
                {activeJob.status === 'assigned' && (
                  <button
                    type="button"
                    onClick={() => markArrivedPickup(activeJob.id)}
                    className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
                  >
                    Mark Arrived at Pickup
                  </button>
                )}

                {(activeJob.status === 'assigned' || activeJob.status === 'arrived_pickup') &&
                  !activeJob.otpVerified && (
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                      <label className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                        <KeyRound className="w-4 h-4 text-amber-600" />
                        Enter 4-Digit Customer OTP to Start Trip
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          maxLength={4}
                          value={otpInput}
                          onChange={(e) => setOtpInput(e.target.value)}
                          placeholder="4-digit OTP"
                          className="flex-1 min-h-[44px] px-3 font-mono text-base tracking-widest bg-white border border-slate-200 rounded-xl tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={() => handleVerifyOtp(activeJob.id)}
                          className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 text-xs font-semibold"
                        >
                          Verify OTP
                        </button>
                      </div>
                      {otpError && <p className="text-xs text-red-600">{otpError}</p>}
                    </div>
                  )}

                {activeJob.status === 'in_transit' && (
                  <button
                    type="button"
                    onClick={() => completeOrder(activeJob.id)}
                    className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Complete Trip &amp; Collect ₹{activeJob.driverPayout}</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Incoming Ride &amp; Delivery Requests
                  </h2>
                  <p className="text-xs text-slate-500">
                    {partner.isOnline
                      ? `${incomingRequests.length} open request(s) across corridor`
                      : 'Go Online above to accept requests'}
                  </p>
                </div>
                <Navigation className="w-4 h-4 text-amber-600" />
              </div>

              {incomingRequests.length === 0 ? (
                <div className="py-10 text-center border border-dashed border-slate-200 rounded-xl">
                  <p className="text-sm font-medium text-slate-700">No pending requests</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Book a ride or delivery in Customer App to dispatch a live request here.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {incomingRequests.map((req) => (
                    <div
                      key={req.id}
                      className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-medium text-slate-500 capitalize tabular-nums">
                            {req.serviceType} · {req.town} · {req.distanceKm} km
                          </p>
                          <p className="text-sm font-semibold text-slate-900 mt-0.5">
                            {req.pickupLabel}
                          </p>
                          <p className="text-xs text-slate-600">→ {req.dropLabel}</p>
                        </div>
                        <span className="font-mono text-base font-bold text-emerald-700 tabular-nums shrink-0">
                          ₹{req.driverPayout}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          disabled={!partner.isOnline || partner.verificationStatus !== 'verified'}
                          onClick={() => acceptOrder(req.id, partner.id)}
                          className="flex-1 min-h-[42px] px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold transition-colors"
                        >
                          Accept Booking
                        </button>
                        <button
                          type="button"
                          onClick={() => rejectOrder(req.id)}
                          className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 text-xs font-medium inline-flex items-center gap-1"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Pass
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: GPS Navigation Viewport (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <RidersMap
            mode="route"
            pickup={activeJob ? activeJob.pickupCoords : incomingRequests[0]?.pickupCoords || partner.coords}
            pickupLabel={
              activeJob
                ? activeJob.pickupLabel
                : incomingRequests[0]?.pickupLabel || `${partner.town} Stand`
            }
            dropoff={
              activeJob
                ? activeJob.dropCoords
                : incomingRequests[0]?.dropCoords || {
                    lat: partner.coords.lat + 0.012,
                    lng: partner.coords.lng + 0.011,
                  }
            }
            dropoffLabel={
              activeJob
                ? activeJob.dropLabel
                : incomingRequests[0]?.dropLabel || `${partner.town} Drop Zone`
            }
            serviceType={activeJob ? activeJob.serviceType : 'bike'}
            activeDriver={partner}
            liveProgress={activeJob?.status === 'in_transit' ? 0.65 : 0.2}
            distanceKm={activeJob?.distanceKm ?? incomingRequests[0]?.distanceKm ?? 3.4}
            durationMins={activeJob?.durationMins ?? incomingRequests[0]?.durationMins ?? 11}
          />
        </div>
      </section>

      {/* Weekly Earnings & Payout History */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                Daily &amp; Weekly Earnings Breakdown
              </h3>
              <p className="text-xs text-slate-500">Net partner payout after platform commission</p>
            </div>
            <button
              type="button"
              onClick={() => setPayoutClaimed(true)}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Wallet className="w-4 h-4" />
              <span>{payoutClaimed ? 'Payout Initiated (UPI)' : 'Withdraw Today’s Payout'}</span>
            </button>
          </div>

          <div className="grid grid-cols-7 gap-3 items-end h-44 pt-4">
            {WEEKLY_PAYOUT_BARS.map((bar) => {
              const pct = Math.round((bar.amount / maxBar) * 100);
              return (
                <div key={bar.day} className="flex flex-col items-center justify-end h-full gap-2">
                  <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                    ₹{bar.amount}
                  </span>
                  <div className="w-full max-w-[36px] bg-slate-100 rounded-t-lg flex items-end h-28 overflow-hidden">
                    <div
                      className="w-full bg-slate-900 rounded-t-lg transition-all"
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium text-slate-700">{bar.day}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-slate-900">Recent Completed Payouts</h3>
            <IndianRupee className="w-4 h-4 text-slate-500" />
          </div>

          {completedByPartner.length === 0 ? (
            <p className="text-xs text-slate-500 py-6">
              Complete an active ride or delivery to see itemized net earnings here.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {completedByPartner.slice(0, 5).map((item) => (
                <div key={item.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">
                      {item.id} · {item.pickupLabel}
                    </p>
                    <p className="text-slate-500 flex items-center gap-1.5 mt-0.5">
                      <Clock className="w-3 h-3" />
                      <span className="capitalize">{item.serviceType}</span>
                      <span>·</span>
                      <span>Gross ₹{item.totalFare}</span>
                    </p>
                  </div>
                  <span className="font-mono font-bold text-emerald-700 tabular-nums shrink-0">
                    +₹{item.driverPayout}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
};
