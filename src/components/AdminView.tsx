import React, { useState, useMemo } from 'react';
import {
  BarChart3,
  Bike,
  CheckCircle2,
  MapPinned,
  MessageSquareWarning,
  RotateCcw,
  Search,
  Settings2,
  ShieldCheck,
  Tag,
  Users,
} from 'lucide-react';
import { useRiders } from '../context/RidersContext';
import { OrderStatus, ServiceType, TownName } from '../types';

type AdminTab = 'overview' | 'orders' | 'drivers' | 'customers' | 'pricing' | 'promos';

export const AdminView: React.FC = () => {
  const {
    orders,
    drivers,
    customers,
    pricingRules,
    zones,
    coupons,
    complaints,
    cancelOrder,
    updateDriverVerification,
    toggleCustomerStatus,
    updatePricingRule,
    updateZone,
    addCoupon,
    toggleCoupon,
    resolveComplaint,
    resetDemoState,
  } = useRiders();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [orderFilter, setOrderFilter] = useState<'all' | 'active' | 'completed' | 'cancelled'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // New coupon form
  const [newCode, setNewCode] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newDiscountPct, setNewDiscountPct] = useState(20);
  const [newMaxDiscount, setNewMaxDiscount] = useState(40);
  const [newMinOrder, setNewMinOrder] = useState(99);

  // Complaint note state
  const [adminNotes, setAdminNotes] = useState<Record<string, string>>({});

  const metrics = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'cancelled');
    const gmv = validOrders.reduce((s, o) => s + o.totalFare, 0);
    const commission = validOrders.reduce((s, o) => s + o.commissionAmount, 0);
    const activeOrders = orders.filter(
      (o) => o.status !== 'completed' && o.status !== 'cancelled'
    ).length;
    const verifiedDrivers = drivers.filter((d) => d.verificationStatus === 'verified').length;
    const pendingDrivers = drivers.filter((d) => d.verificationStatus === 'pending').length;
    const openComplaints = complaints.filter((c) => c.status !== 'resolved').length;
    return { gmv, commission, activeOrders, verifiedDrivers, pendingDrivers, openComplaints };
  }, [orders, drivers, complaints]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (orderFilter === 'active' && (o.status === 'completed' || o.status === 'cancelled')) {
        return false;
      }
      if (orderFilter === 'completed' && o.status !== 'completed') return false;
      if (orderFilter === 'cancelled' && o.status !== 'cancelled') return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        o.id.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.town.toLowerCase().includes(q) ||
        o.serviceType.toLowerCase().includes(q)
      );
    });
  }, [orders, orderFilter, searchQuery]);

  const townBreakdown = useMemo(() => {
    const towns: TownName[] = ['Ambernath', 'Badlapur', 'Ulhasnagar', 'Kalyan'];
    return towns.map((town) => {
      const townOrders = orders.filter((o) => o.town === town && o.status !== 'cancelled');
      const revenue = townOrders.reduce((s, o) => s + o.totalFare, 0);
      return { town, count: townOrders.length, revenue };
    });
  }, [orders]);

  const handleAddCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode.trim() || !newDesc.trim()) return;
    addCoupon({
      code: newCode.trim().toUpperCase(),
      description: newDesc.trim(),
      discountPercent: newDiscountPct,
      maxDiscount: newMaxDiscount,
      minOrder: newMinOrder,
      active: true,
      applicableServices: 'all',
    });
    setNewCode('');
    setNewDesc('');
  };

  const navItems: {
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'overview', label: 'Analytics & Reports', icon: BarChart3 },
    { id: 'orders', label: 'Rides & Deliveries', icon: Bike },
    { id: 'drivers', label: 'Drivers & KYC', icon: ShieldCheck },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'pricing', label: 'Pricing & Areas', icon: MapPinned },
    { id: 'promos', label: 'Promos & Support', icon: Tag },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* Sidebar Navigation (240px on desktop) */}
        <aside className="w-full lg:w-60 shrink-0 bg-white border border-slate-200 rounded-2xl p-3 space-y-1">
          <div className="px-3 py-2 border-b border-slate-100 mb-2">
            <p className="text-xs font-medium text-slate-500">Operations Console</p>
            <h1 className="font-display text-base font-bold text-slate-900">RIDERS Admin</h1>
          </div>

          <div className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`min-h-[42px] px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-2.5 whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-slate-900 text-white font-semibold'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-amber-400' : 'text-slate-500'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="pt-3 mt-3 border-t border-slate-100 hidden lg:block">
            <button
              type="button"
              onClick={resetDemoState}
              className="w-full min-h-[38px] px-3 py-1.5 rounded-lg text-xs text-slate-500 hover:text-slate-900 hover:bg-slate-100 flex items-center gap-2 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Sample Data</span>
            </button>
          </div>
        </aside>

        {/* Main Admin Content Viewport */}
        <main className="flex-1 min-w-0 w-full space-y-6">
          {tab === 'overview' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <p className="text-xs text-slate-500">Gross Booking Value</p>
                  <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                    ₹{metrics.gmv}
                  </p>
                  <p className="text-xs text-slate-500 mt-1 tabular-nums">
                    {orders.length} total orders recorded
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <p className="text-xs text-slate-500">Platform Commission</p>
                  <p className="font-display text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
                    ₹{metrics.commission}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">Net fee across 6 verticals</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <p className="text-xs text-slate-500">Verified Partners</p>
                  <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                    {metrics.verifiedDrivers}
                  </p>
                  <p className="text-xs text-amber-700 mt-1 tabular-nums">
                    {metrics.pendingDrivers} awaiting KYC review
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <p className="text-xs text-slate-500">Live Orders / Tickets</p>
                  <p className="font-display text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                    {metrics.activeOrders} / {metrics.openComplaints}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">Active trips · Open complaints</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Corridor Revenue by Town
                  </h2>
                  <div className="space-y-3">
                    {townBreakdown.map((row) => (
                      <div
                        key={row.town}
                        className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0 text-sm"
                      >
                        <div>
                          <p className="font-semibold text-slate-900">{row.town}</p>
                          <p className="text-xs text-slate-500 tabular-nums">
                            {row.count} orders
                          </p>
                        </div>
                        <span className="font-mono font-bold text-slate-900 tabular-nums">
                          ₹{row.revenue}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Commission &amp; Rate Snapshot
                  </h2>
                  <div className="space-y-2.5 text-xs">
                    {pricingRules.map((r) => (
                      <div
                        key={r.serviceType}
                        className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0 tabular-nums"
                      >
                        <span className="font-medium text-slate-900">{r.label}</span>
                        <span className="text-slate-600">
                          Base ₹{r.baseFare} · ₹{r.perKmRate}/km ·{' '}
                          <strong className="text-slate-900">{r.commissionPercent}% fee</strong>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === 'orders' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Manage Rides &amp; Deliveries
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search ID, town, customer"
                      className="min-h-[38px] pl-8 pr-3 text-xs bg-slate-50 border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                    {(['all', 'active', 'completed', 'cancelled'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setOrderFilter(f)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md capitalize ${
                          orderFilter === f ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2.5 pr-3">Order ID</th>
                      <th className="py-2.5 px-3">Service &amp; Town</th>
                      <th className="py-2.5 px-3">Customer</th>
                      <th className="py-2.5 px-3 text-right">Fare</th>
                      <th className="py-2.5 px-3 text-right">Commission</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 pl-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-slate-50">
                        <td className="py-3 pr-3 font-mono font-semibold text-slate-900">
                          {order.id}
                        </td>
                        <td className="py-3 px-3 capitalize">
                          {order.serviceType} · {order.town}
                        </td>
                        <td className="py-3 px-3">{order.customerName}</td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums">
                          ₹{order.totalFare}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-emerald-700">
                          ₹{order.commissionAmount}
                        </td>
                        <td className="py-3 px-3 capitalize font-medium">
                          {order.status.replace('_', ' ')}
                        </td>
                        <td className="py-3 pl-3 text-right">
                          {order.status !== 'completed' && order.status !== 'cancelled' ? (
                            <button
                              type="button"
                              onClick={() => cancelOrder(order.id)}
                              className="text-red-600 font-semibold hover:underline"
                            >
                              Cancel
                            </button>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'drivers' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Driver &amp; Delivery Partner Verification
                </h2>
                <p className="text-xs text-slate-500">
                  Approve pending license/RC submissions or manage active fleet status
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2.5 pr-3">Partner</th>
                      <th className="py-2.5 px-3">Town &amp; Vehicle</th>
                      <th className="py-2.5 px-3">License &amp; KYC</th>
                      <th className="py-2.5 px-3 text-right">Weekly Earnings</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 pl-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {drivers.map((drv) => (
                      <tr key={drv.id} className="hover:bg-slate-50">
                        <td className="py-3 pr-3">
                          <p className="font-semibold text-slate-900">{drv.name}</p>
                          <p className="text-slate-500 tabular-nums">{drv.phone}</p>
                        </td>
                        <td className="py-3 px-3">
                          <p className="text-slate-900">{drv.town}</p>
                          <p className="font-mono text-[11px] text-slate-500">
                            {drv.vehicleType} · {drv.vehicleNumber}
                          </p>
                        </td>
                        <td className="py-3 px-3 font-mono text-[11px]">
                          <p>{drv.licenseNumber}</p>
                          <p className="text-slate-500">Aadhaar •••• {drv.aadhaarLast4}</p>
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums">
                          ₹{drv.weeklyEarnings}
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`font-semibold capitalize ${
                              drv.verificationStatus === 'verified'
                                ? 'text-emerald-700'
                                : drv.verificationStatus === 'pending'
                                ? 'text-amber-700'
                                : 'text-red-600'
                            }`}
                          >
                            {drv.verificationStatus}
                          </span>
                        </td>
                        <td className="py-3 pl-3 text-right space-x-2 whitespace-nowrap">
                          {drv.verificationStatus !== 'verified' && (
                            <button
                              type="button"
                              onClick={() => updateDriverVerification(drv.id, 'verified')}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700"
                            >
                              Approve
                            </button>
                          )}
                          {drv.verificationStatus !== 'suspended' && (
                            <button
                              type="button"
                              onClick={() => updateDriverVerification(drv.id, 'suspended')}
                              className="px-2.5 py-1 rounded-lg border border-slate-200 text-red-600 font-semibold hover:bg-red-50"
                            >
                              Suspend
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'customers' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              <h2 className="font-display text-lg font-bold text-slate-900">Customer Directory</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2.5 pr-3">Customer</th>
                      <th className="py-2.5 px-3">Town</th>
                      <th className="py-2.5 px-3 text-right">Orders</th>
                      <th className="py-2.5 px-3 text-right">Total Spent</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 pl-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {customers.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50">
                        <td className="py-3 pr-3">
                          <p className="font-semibold text-slate-900">{c.name}</p>
                          <p className="text-slate-500 tabular-nums">{c.phone}</p>
                        </td>
                        <td className="py-3 px-3">{c.town}</td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums">
                          {c.totalOrders}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums">
                          ₹{c.totalSpent}
                        </td>
                        <td className="py-3 px-3 capitalize">
                          <span
                            className={
                              c.status === 'active'
                                ? 'text-emerald-700 font-semibold'
                                : 'text-red-600 font-semibold'
                            }
                          >
                            {c.status}
                          </span>
                        </td>
                        <td className="py-3 pl-3 text-right">
                          <button
                            type="button"
                            onClick={() => toggleCustomerStatus(c.id)}
                            className="text-slate-700 font-semibold underline hover:text-slate-950"
                          >
                            {c.status === 'active' ? 'Flag Account' : 'Restore'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'pricing' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      Commission &amp; Fare Pricing Rules
                    </h2>
                    <p className="text-xs text-slate-500">
                      Changes immediately update live Customer Fare Estimators and Partner Payouts
                    </p>
                  </div>
                  <Settings2 className="w-4 h-4 text-slate-500" />
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2.5 pr-3">Service Vertical</th>
                        <th className="py-2.5 px-3">Base Fare (₹)</th>
                        <th className="py-2.5 px-3">Per-Km Rate (₹)</th>
                        <th className="py-2.5 pl-3">Platform Commission (%)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {pricingRules.map((rule) => (
                        <tr key={rule.serviceType}>
                          <td className="py-3 pr-3 font-semibold text-slate-900">{rule.label}</td>
                          <td className="py-3 px-3">
                            <input
                              type="number"
                              min={5}
                              value={rule.baseFare}
                              onChange={(e) =>
                                updatePricingRule(rule.serviceType, {
                                  baseFare: Math.max(0, Number(e.target.value)),
                                })
                              }
                              className="w-24 min-h-[36px] px-2.5 bg-slate-50 border border-slate-200 rounded-lg font-mono tabular-nums"
                            />
                          </td>
                          <td className="py-3 px-3">
                            <input
                              type="number"
                              min={1}
                              value={rule.perKmRate}
                              onChange={(e) =>
                                updatePricingRule(rule.serviceType, {
                                  perKmRate: Math.max(1, Number(e.target.value)),
                                })
                              }
                              className="w-24 min-h-[36px] px-2.5 bg-slate-50 border border-slate-200 rounded-lg font-mono tabular-nums"
                            />
                          </td>
                          <td className="py-3 pl-3">
                            <input
                              type="number"
                              min={1}
                              max={40}
                              value={rule.commissionPercent}
                              onChange={(e) =>
                                updatePricingRule(rule.serviceType, {
                                  commissionPercent: Math.min(40, Math.max(1, Number(e.target.value))),
                                })
                              }
                              className="w-24 min-h-[36px] px-2.5 bg-slate-50 border border-slate-200 rounded-lg font-mono tabular-nums"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Launch Service Areas (Maharashtra)
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {zones.map((z) => (
                    <div
                      key={z.town}
                      className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-4"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">{z.town}</p>
                        <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                          {z.activeDrivers} partners · Surge {z.surgeMultiplier}×
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <select
                          aria-label={`${z.town} surge multiplier`}
                          value={z.surgeMultiplier}
                          onChange={(e) =>
                            updateZone(z.town, { surgeMultiplier: Number(e.target.value) })
                          }
                          className="min-h-[36px] px-2 text-xs bg-white border border-slate-200 rounded-lg tabular-nums"
                        >
                          <option value={1.0}>1.0×</option>
                          <option value={1.1}>1.1×</option>
                          <option value={1.15}>1.15×</option>
                          <option value={1.25}>1.25×</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => updateZone(z.town, { active: !z.active })}
                          className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold ${
                            z.active
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {z.active ? 'Active' : 'Paused'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'promos' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Promotions &amp; Coupons
                </h2>

                <form
                  onSubmit={handleAddCoupon}
                  className="grid grid-cols-1 sm:grid-cols-5 gap-3 p-4 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <input
                    type="text"
                    required
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    placeholder="Code (e.g. KALYAN30)"
                    className="min-h-[40px] px-3 text-xs bg-white border border-slate-200 rounded-lg font-mono uppercase"
                  />
                  <input
                    type="text"
                    required
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="Offer description"
                    className="sm:col-span-2 min-h-[40px] px-3 text-xs bg-white border border-slate-200 rounded-lg"
                  />
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={5}
                      max={80}
                      value={newDiscountPct}
                      onChange={(e) => setNewDiscountPct(Number(e.target.value))}
                      aria-label="Discount percent"
                      className="w-1/2 min-h-[40px] px-2 text-xs bg-white border border-slate-200 rounded-lg font-mono"
                    />
                    <input
                      type="number"
                      min={10}
                      value={newMaxDiscount}
                      onChange={(e) => setNewMaxDiscount(Number(e.target.value))}
                      aria-label="Max discount rupees"
                      className="w-1/2 min-h-[40px] px-2 text-xs bg-white border border-slate-200 rounded-lg font-mono"
                    />
                  </div>
                  <button
                    type="submit"
                    className="min-h-[40px] px-4 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                  >
                    Create Coupon
                  </button>
                </form>

                <div className="divide-y divide-slate-100">
                  {coupons.map((c) => (
                    <div key={c.code} className="py-3 flex items-center justify-between gap-4 text-xs">
                      <div>
                        <span className="font-mono font-bold text-slate-900">{c.code}</span>
                        <span className="text-slate-600 ml-2">{c.description}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleCoupon(c.code)}
                        className={`min-h-[34px] px-3 rounded-lg font-semibold ${
                          c.active
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {c.active ? 'Active' : 'Paused'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Customer Complaints &amp; Support Tickets
                  </h2>
                  <MessageSquareWarning className="w-4 h-4 text-amber-600" />
                </div>

                <div className="space-y-3">
                  {complaints.map((tkt) => (
                    <div
                      key={tkt.id}
                      className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-semibold text-slate-900">
                          {tkt.id} · {tkt.category} · {tkt.customerName} ({tkt.town})
                        </div>
                        <span
                          className={`font-semibold capitalize ${
                            tkt.status === 'resolved'
                              ? 'text-emerald-700'
                              : tkt.status === 'in_review'
                              ? 'text-amber-700'
                              : 'text-red-600'
                          }`}
                        >
                          {tkt.status.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="text-slate-700">{tkt.message}</p>
                      {tkt.adminNote && (
                        <p className="text-emerald-800 font-medium">
                          Resolution: {tkt.adminNote}
                        </p>
                      )}
                      {tkt.status !== 'resolved' && (
                        <div className="flex gap-2 pt-1">
                          <input
                            type="text"
                            value={adminNotes[tkt.id] || ''}
                            onChange={(e) =>
                              setAdminNotes((prev) => ({ ...prev, [tkt.id]: e.target.value }))
                            }
                            placeholder="Resolution note for customer..."
                            className="flex-1 min-h-[38px] px-3 bg-white border border-slate-200 rounded-lg"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              resolveComplaint(
                                tkt.id,
                                'resolved',
                                adminNotes[tkt.id] || 'Resolved by RIDERS local support.'
                              )
                            }
                            className="min-h-[38px] px-4 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 inline-flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Resolve
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
