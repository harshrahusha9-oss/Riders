import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Bike,
  Car,
  UtensilsCrossed,
  ShoppingBag,
  Package,
  MapPin,
  ShieldCheck,
  Star,
  Tag,
  MessageSquareWarning,
  Plus,
  Minus,
  CheckCircle2,
  Clock,
  CreditCard,
  Smartphone,
  Banknote,
  Phone,
  ArrowRight,
  Navigation,
} from 'lucide-react';
import { useRiders } from '../context/RidersContext';
import { ASSET_IMAGES, CATALOG_ITEMS, TOWN_LANDMARKS } from '../data/ridersData';
import {
  LatLngLiteral,
  OrderLineItem,
  ParcelDetails,
  PaymentMethod,
  RidersOrder,
  ServiceType,
  TownName,
} from '../types';
import { PlaceAutocompleteInput } from './maps/PlaceAutocompleteInput';
import { RidersMap } from './maps/RidersMap';

const SERVICE_TABS: {
  id: ServiceType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'bike', label: 'Bike Taxi', icon: Bike },
  { id: 'auto', label: 'Auto Rickshaw', icon: Navigation },
  { id: 'car', label: 'Car / Cab', icon: Car },
  { id: 'food', label: 'Food Delivery', icon: UtensilsCrossed },
  { id: 'grocery', label: 'Grocery', icon: ShoppingBag },
  { id: 'parcel', label: 'Parcel', icon: Package },
];

const TOWNS: TownName[] = ['Ambernath', 'Badlapur', 'Ulhasnagar', 'Kalyan'];

function statusLabel(status: RidersOrder['status']): string {
  switch (status) {
    case 'searching':
      return 'Finding nearest partner';
    case 'assigned':
      return 'Partner on the way to pickup';
    case 'arrived_pickup':
      return 'Partner arrived · Share OTP';
    case 'in_transit':
      return 'OTP verified · On the way';
    case 'completed':
      return 'Trip / Delivery completed';
    case 'cancelled':
      return 'Cancelled';
  }
}

export const CustomerView: React.FC = () => {
  const {
    selectedService,
    setSelectedService,
    selectedTown,
    setSelectedTown,
    pricingRules,
    zones,
    coupons,
    orders,
    drivers,
    createOrder,
    cancelOrder,
    submitOrderReview,
    createComplaint,
  } = useRiders();

  const landmarks = TOWN_LANDMARKS[selectedTown];

  const [customerName, setCustomerName] = useState('Sneha Kulkarni');
  const [customerPhone, setCustomerPhone] = useState('+91 98211 44091');
  const [pickupLabel, setPickupLabel] = useState(landmarks[0].label);
  const [pickupCoords, setPickupCoords] = useState<LatLngLiteral>(landmarks[0].coords);
  const [dropLabel, setDropLabel] = useState(landmarks[2].label);
  const [dropCoords, setDropCoords] = useState<LatLngLiteral>(landmarks[2].coords);

  const [distanceKm, setDistanceKm] = useState(3.6);
  const [durationMins, setDurationMins] = useState(12);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);

  // Parcel fields
  const [parcelWeight, setParcelWeight] = useState<ParcelDetails['weightTier']>('Up to 2 kg');
  const [parcelCategory, setParcelCategory] = useState<ParcelDetails['category']>('Documents');
  const [recipientName, setRecipientName] = useState('Vikram Pawar');
  const [recipientPhone, setRecipientPhone] = useState('+91 98207 19283');

  // Food / Grocery cart
  const [cart, setCart] = useState<Record<string, number>>({ 'fd-1': 1 });
  const [catalogCategory, setCatalogCategory] = useState<string>('All');

  // Active order tracking + simulation progress
  const [activeOrderId, setActiveOrderId] = useState<string | null>(() => {
    const active = orders.find((o) => o.status !== 'completed' && o.status !== 'cancelled');
    return active?.id ?? null;
  });
  const [liveProgress, setLiveProgress] = useState(0.25);

  // Review & Support drawers/modals
  const [reviewOrderId, setReviewOrderId] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');

  const [supportOpen, setSupportOpen] = useState(false);
  const [supportOrderId, setSupportOrderId] = useState(orders[0]?.id || 'ORD-8419');
  const [supportCategory, setSupportCategory] = useState<
    'Fare Dispute' | 'Driver Conduct' | 'Late Delivery' | 'Missing Item' | 'App Issue'
  >('Late Delivery');
  const [supportMessage, setSupportMessage] = useState('');
  const [supportSubmitted, setSupportSubmitted] = useState(false);

  const [heroImgOk, setHeroImgOk] = useState(true);
  const [driverImgOk, setDriverImgOk] = useState(true);

  const handleTownChange = (town: TownName) => {
    setSelectedTown(town);
    const hubs = TOWN_LANDMARKS[town];
    setPickupLabel(hubs[0].label);
    setPickupCoords(hubs[0].coords);
    setDropLabel(hubs[2].label);
    setDropCoords(hubs[2].coords);
  };

  const handleRouteCalculated = useCallback((dist: number, mins: number) => {
    setDistanceKm(dist);
    setDurationMins(mins);
  }, []);

  const currentRule = useMemo(
    () => pricingRules.find((r) => r.serviceType === selectedService) || pricingRules[0],
    [pricingRules, selectedService]
  );

  const currentZone = useMemo(
    () => zones.find((z) => z.town === selectedTown) || zones[0],
    [zones, selectedTown]
  );

  const isCommerceService = selectedService === 'food' || selectedService === 'grocery';

  const filteredCatalog = useMemo(() => {
    if (!isCommerceService) return [];
    const items = CATALOG_ITEMS.filter((item) => item.service === selectedService);
    if (catalogCategory === 'All') return items;
    return items.filter((item) => item.category === catalogCategory);
  }, [isCommerceService, selectedService, catalogCategory]);

  const catalogCategories = useMemo(() => {
    if (!isCommerceService) return ['All'];
    const cats = new Set(
      CATALOG_ITEMS.filter((i) => i.service === selectedService).map((i) => i.category)
    );
    return ['All', ...Array.from(cats)];
  }, [isCommerceService, selectedService]);

  const cartItems: OrderLineItem[] = useMemo(() => {
    return Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => {
        const item = CATALOG_ITEMS.find((c) => c.id === id);
        if (!item) return null;
        if (item.service !== selectedService) return null;
        return { id: item.id, name: item.name, qty, price: item.price };
      })
      .filter((x): x is OrderLineItem => Boolean(x));
  }, [cart, selectedService]);

  const cartSubtotal = useMemo(
    () => cartItems.reduce((sum, i) => sum + i.price * i.qty, 0),
    [cartItems]
  );

  const parcelSurcharge =
    selectedService === 'parcel'
      ? parcelWeight === '2–5 kg'
        ? 25
        : parcelWeight === '5–15 kg'
        ? 55
        : 0
      : 0;

  const deliveryOrRideFee = Math.round(
    (currentRule.baseFare + distanceKm * currentRule.perKmRate) * currentZone.surgeMultiplier +
      parcelSurcharge
  );

  const grossFare = isCommerceService ? cartSubtotal + deliveryOrRideFee : deliveryOrRideFee;

  const appliedCoupon = useMemo(
    () => coupons.find((c) => c.code === appliedCouponCode && c.active) || null,
    [coupons, appliedCouponCode]
  );

  const discountAmount = useMemo(() => {
    if (!appliedCoupon) return 0;
    if (grossFare < appliedCoupon.minOrder) return 0;
    if (
      appliedCoupon.applicableServices !== 'all' &&
      !appliedCoupon.applicableServices.includes(selectedService)
    ) {
      return 0;
    }
    return Math.min(
      appliedCoupon.maxDiscount,
      Math.round((grossFare * appliedCoupon.discountPercent) / 100)
    );
  }, [appliedCoupon, grossFare, selectedService]);

  const finalFare = Math.max(0, grossFare - discountAmount);

  const activeOrder = useMemo(
    () => orders.find((o) => o.id === activeOrderId) || null,
    [orders, activeOrderId]
  );

  const activeDriver = useMemo(() => {
    if (!activeOrder?.driverId) return null;
    return drivers.find((d) => d.id === activeOrder.driverId) || null;
  }, [activeOrder, drivers]);

  useEffect(() => {
    if (!activeOrder) return;
    if (activeOrder.status === 'assigned') setLiveProgress(0.32);
    else if (activeOrder.status === 'arrived_pickup') setLiveProgress(0.45);
    else if (activeOrder.status === 'in_transit') {
      const id = setInterval(() => {
        setLiveProgress((prev) => (prev >= 0.94 ? 0.55 : +(prev + 0.06).toFixed(2)));
      }, 1500);
      return () => clearInterval(id);
    } else if (activeOrder.status === 'completed') {
      setLiveProgress(1);
    }
  }, [activeOrder?.id, activeOrder?.status]);

  const handleApplyCoupon = (codeOverride?: string) => {
    const code = (codeOverride ?? couponInput).trim().toUpperCase();
    setCouponError(null);
    const match = coupons.find((c) => c.code === code && c.active);
    if (!match) {
      setCouponError('Coupon code is invalid or inactive.');
      return;
    }
    if (
      match.applicableServices !== 'all' &&
      !match.applicableServices.includes(selectedService)
    ) {
      setCouponError(`Coupon ${code} applies to ${match.applicableServices.join(', ')} only.`);
      return;
    }
    if (grossFare < match.minOrder) {
      setCouponError(`Minimum order of ₹${match.minOrder} required for ${code}.`);
      return;
    }
    setAppliedCouponCode(code);
    setCouponInput(code);
  };

  const handleConfirmBooking = () => {
    if (!currentZone.active) return;
    if (isCommerceService && cartItems.length === 0) return;

    const commissionAmount = Math.round((finalFare * currentRule.commissionPercent) / 100);
    const driverPayout = Math.max(20, finalFare - commissionAmount);

    const created = createOrder({
      serviceType: selectedService,
      town: selectedTown,
      customerName: customerName.trim() || 'RIDERS Customer',
      customerPhone: customerPhone.trim() || '+91 98200 00000',
      pickupLabel: isCommerceService
        ? `${selectedTown} Partner Kitchen / Store`
        : pickupLabel,
      pickupCoords,
      dropLabel,
      dropCoords,
      distanceKm,
      durationMins: isCommerceService ? durationMins + 12 : durationMins,
      baseFare: grossFare,
      discountAmount,
      totalFare: finalFare,
      commissionAmount,
      driverPayout,
      couponCode: discountAmount > 0 ? appliedCouponCode ?? undefined : undefined,
      paymentMethod,
      items: isCommerceService ? cartItems : undefined,
      parcelDetails:
        selectedService === 'parcel'
          ? {
              weightTier: parcelWeight,
              category: parcelCategory,
              recipientName,
              recipientPhone,
            }
          : undefined,
    });

    setActiveOrderId(created.id);
    setLiveProgress(0.15);
  };

  const updateCartQty = (id: string, delta: number) => {
    setCart((prev) => {
      const next = Math.max(0, (prev[id] || 0) + delta);
      return { ...prev, [id]: next };
    });
  };

  const handleSupportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportMessage.trim()) return;
    createComplaint({
      orderId: supportOrderId,
      customerName,
      town: selectedTown,
      category: supportCategory,
      message: supportMessage.trim(),
    });
    setSupportMessage('');
    setSupportSubmitted(true);
    setTimeout(() => setSupportSubmitted(false), 3500);
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
      {/* Hero Section: 2-Column Balanced Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 lg:p-10">
          <div>
            <p className="text-xs font-medium text-amber-700 mb-3">
              Ambernath · Badlapur · Ulhasnagar · Kalyan
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12] [text-wrap:balance] max-w-2xl">
              Rides, local meals, groceries, and parcels in one super app
            </h1>
            <p className="mt-4 text-base text-slate-600 leading-relaxed max-w-xl">
              Book verified Bike Taxis, Auto Rickshaws, and Cabs, order from neighborhood kitchens
              and fresh marts, or dispatch hyperlocal parcels with live GPS tracking and OTP-secured handoffs.
            </p>
          </div>

          <div className="mt-8">
            <p className="text-xs font-medium text-slate-500 mb-3">Select a service to start</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {SERVICE_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = selectedService === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setSelectedService(tab.id);
                      setCatalogCategory('All');
                      document
                        .getElementById('booking-workspace')
                        ?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className={`min-h-[48px] px-3.5 py-2.5 rounded-xl border text-left flex items-center gap-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-amber-400' : 'text-slate-600'
                      }`}
                    />
                    <span className="text-sm font-medium whitespace-nowrap truncate">
                      {tab.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 relative rounded-3xl overflow-hidden border border-slate-200 min-h-[280px] bg-slate-900">
          {heroImgOk ? (
            <img
              src={ASSET_IMAGES.heroCorridor}
              alt="Auto-rickshaw, bike taxi, and cab along tree-lined suburban road in Maharashtra"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgOk(false)}
              className="w-full h-full object-cover lg:h-full"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-slate-800 to-slate-950 flex items-center justify-center p-8 text-center">
              <p className="text-slate-200 font-display text-xl font-semibold">
                RIDERS Local Mobility Network
              </p>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent flex flex-col justify-end p-6 sm:p-8 text-white">
            <p className="text-xs text-amber-300 font-medium">Serving Central Suburbs</p>
            <p className="font-display text-xl font-semibold mt-1">
              308+ active partners on corridor routes
            </p>
            <p className="text-sm text-slate-200 mt-1">
              Upfront fare estimation · Cash, UPI & Card · Instant 4-digit OTP safety
            </p>
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column Value Strip below Hero */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { title: 'Upfront Fare Estimate', detail: 'Exact breakdown before confirming' },
          { title: '4-Digit OTP Verification', detail: 'Every ride and parcel secured' },
          { title: 'Online & Cash Payments', detail: 'UPI, Cards, or Cash on arrival' },
          { title: 'Live Corridor GPS', detail: 'Real-time route & partner tracking' },
        ].map((item) => (
          <div
            key={item.title}
            className="bg-white border border-slate-200 rounded-2xl px-5 py-4 flex items-start justify-between gap-3"
          >
            <div>
              <h2 className="text-sm font-semibold text-slate-900">{item.title}</h2>
              <p className="text-xs text-slate-500 mt-1">{item.detail}</p>
            </div>
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          </div>
        ))}
      </section>

      {/* Booking & Ordering Workspace */}
      <section id="booking-workspace" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <p className="text-xs font-medium text-slate-500">Live Booking & Dispatch</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5">
              {currentRule.label} in {selectedTown}
            </h2>
          </div>

          {/* Town Selector */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
            {TOWNS.map((town) => {
              const active = selectedTown === town;
              return (
                <button
                  key={town}
                  type="button"
                  onClick={() => handleTownChange(town)}
                  className={`min-h-[40px] px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {town}
                </button>
              );
            })}
          </div>
        </div>

        {/* If Food or Grocery: Catalog + Bag Split; If Ride/Parcel: Route Estimator + Live Map Split */}
        {isCommerceService ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Catalog Grid (7 cols) */}
            <div className="lg:col-span-7 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {catalogCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCatalogCategory(cat)}
                      className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        catalogCategory === cat
                          ? 'bg-slate-900 text-white'
                          : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <span className="text-xs text-slate-500 tabular-nums">
                  {filteredCatalog.length} items available in {selectedTown}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredCatalog.map((item) => {
                  const qty = cart[item.id] || 0;
                  const fallbackImg =
                    item.service === 'food'
                      ? ASSET_IMAGES.foodThali
                      : ASSET_IMAGES.groceryBasket;
                  return (
                    <div
                      key={item.id}
                      className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between"
                    >
                      <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                        <img
                          src={item.imageUrl || fallbackImg}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                        <div>
                          <p className="text-xs text-slate-500">
                            {item.vendorName} · {item.prepMins} min
                          </p>
                          <h3 className="text-base font-semibold text-slate-900 mt-1">
                            {item.name}
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5">{item.unit}</p>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                          <span className="text-base font-semibold text-slate-900 tabular-nums">
                            ₹{item.price}
                          </span>

                          {qty === 0 ? (
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.id, 1)}
                              className="min-h-[40px] px-4 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
                            >
                              Add to Bag
                            </button>
                          ) : (
                            <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 rounded-lg p-1">
                              <button
                                type="button"
                                aria-label={`Decrease ${item.name}`}
                                onClick={() => updateCartQty(item.id, -1)}
                                className="w-8 h-8 flex items-center justify-center rounded-md bg-white text-slate-800 hover:bg-slate-100"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-6 text-center text-xs font-semibold tabular-nums">
                                {qty}
                              </span>
                              <button
                                type="button"
                                aria-label={`Increase ${item.name}`}
                                onClick={() => updateCartQty(item.id, 1)}
                                className="w-8 h-8 flex items-center justify-center rounded-md bg-white text-slate-800 hover:bg-slate-100"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Order Bag & Delivery Checkout (5 cols) */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Your {selectedService === 'food' ? 'Food' : 'Grocery'} Bag
                </h3>
                <span className="text-xs font-medium text-slate-500 tabular-nums">
                  {cartItems.reduce((s, i) => s + i.qty, 0)} items
                </span>
              </div>

              <PlaceAutocompleteInput
                label="Delivery Address"
                placeholder={`Enter delivery address in ${selectedTown}`}
                value={dropLabel}
                town={selectedTown}
                iconType="drop"
                onSelectPlace={(lbl, coords) => {
                  setDropLabel(lbl);
                  setDropCoords(coords);
                }}
              />

              {cartItems.length === 0 ? (
                <div className="py-8 text-center border border-dashed border-slate-200 rounded-xl">
                  <p className="text-sm font-medium text-slate-700">Your bag is empty</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Add items from the catalog to estimate delivery and place an order.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {cartItems.map((item) => (
                    <div
                      key={item.id}
                      className="py-2.5 flex items-center justify-between gap-3 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900 truncate">{item.name}</p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {item.qty} × ₹{item.price}
                        </p>
                      </div>
                      <span className="font-semibold text-slate-900 tabular-nums shrink-0">
                        ₹{item.qty * item.price}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Coupon & Fare Summary */}
              <div className="pt-3 border-t border-slate-100 space-y-3">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Promo code (e.g. CORRIDOR50)"
                    className="flex-1 min-h-[42px] px-3 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => handleApplyCoupon()}
                    className="min-h-[42px] px-4 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-900 rounded-xl transition-colors"
                  >
                    Apply
                  </button>
                </div>
                {couponError && <p className="text-xs text-red-600">{couponError}</p>}

                <div className="space-y-1.5 text-sm tabular-nums pt-1">
                  <div className="flex justify-between text-slate-600">
                    <span>Items Subtotal</span>
                    <span>₹{cartSubtotal}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Delivery & Packing ({distanceKm} km)</span>
                    <span>₹{deliveryOrRideFee}</span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-700 font-medium">
                      <span>Coupon ({appliedCouponCode})</span>
                      <span>-₹{discountAmount}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-100">
                    <span>Total Payable</span>
                    <span>₹{finalFare}</span>
                  </div>
                </div>
              </div>

              {/* Payment Method */}
              <div>
                <p className="text-xs font-medium text-slate-600 mb-2">Payment Method</p>
                <div className="grid grid-cols-3 gap-2">
                  {(['UPI', 'Card', 'Cash'] as PaymentMethod[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPaymentMethod(m)}
                      className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
                        paymentMethod === m
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {m === 'UPI' && <Smartphone className="w-3.5 h-3.5" />}
                      {m === 'Card' && <CreditCard className="w-3.5 h-3.5" />}
                      {m === 'Cash' && <Banknote className="w-3.5 h-3.5" />}
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={cartItems.length === 0 || !currentZone.active}
                onClick={handleConfirmBooking}
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-500 disabled:bg-slate-200 disabled:text-slate-400 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <span>Place Order · ₹{finalFare}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          /* Ride & Parcel Booking Split */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Booking & Fare Estimator Form (5 cols) */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    {selectedService === 'parcel'
                      ? 'Send Local Parcel'
                      : `Book ${currentRule.label}`}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">{currentRule.shortDesc}</p>
                </div>
                {!currentZone.active && (
                  <span className="text-xs font-semibold text-red-700">Zone Paused</span>
                )}
              </div>

              <div className="space-y-3.5">
                <PlaceAutocompleteInput
                  label="Pickup Location"
                  placeholder={`Search pickup in ${selectedTown}`}
                  value={pickupLabel}
                  town={selectedTown}
                  iconType="pickup"
                  onSelectPlace={(lbl, coords) => {
                    setPickupLabel(lbl);
                    setPickupCoords(coords);
                  }}
                />
                <PlaceAutocompleteInput
                  label="Drop-off Location"
                  placeholder={`Search destination in ${selectedTown}`}
                  value={dropLabel}
                  town={selectedTown}
                  iconType="drop"
                  onSelectPlace={(lbl, coords) => {
                    setDropLabel(lbl);
                    setDropCoords(coords);
                  }}
                />
              </div>

              {selectedService === 'parcel' && (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={ASSET_IMAGES.parcelCourier}
                      alt="Parcel courier package"
                      referrerPolicy="no-referrer"
                      className="w-16 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900">
                        Hyperlocal Parcel Spec
                      </p>
                      <p className="text-xs text-slate-500">
                        OTP verified handoff at recipient door
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Weight Tier
                      </label>
                      <select
                        value={parcelWeight}
                        onChange={(e) =>
                          setParcelWeight(e.target.value as ParcelDetails['weightTier'])
                        }
                        className="w-full min-h-[40px] px-2.5 text-xs bg-white border border-slate-200 rounded-lg"
                      >
                        <option value="Up to 2 kg">Up to 2 kg</option>
                        <option value="2–5 kg">2–5 kg (+₹25)</option>
                        <option value="5–15 kg">5–15 kg (+₹55)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Contents
                      </label>
                      <select
                        value={parcelCategory}
                        onChange={(e) =>
                          setParcelCategory(e.target.value as ParcelDetails['category'])
                        }
                        className="w-full min-h-[40px] px-2.5 text-xs bg-white border border-slate-200 rounded-lg"
                      >
                        <option value="Documents">Documents</option>
                        <option value="Tiffin / Food">Tiffin / Food</option>
                        <option value="Electronics">Electronics</option>
                        <option value="Box Package">Box Package</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                      placeholder="Recipient name"
                      className="min-h-[40px] px-2.5 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                    <input
                      type="text"
                      value={recipientPhone}
                      onChange={(e) => setRecipientPhone(e.target.value)}
                      placeholder="Recipient phone"
                      className="min-h-[40px] px-2.5 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>
              )}

              {/* Customer Contact */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Your Name
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full min-h-[42px] px-3 text-sm bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Mobile Number
                  </label>
                  <input
                    type="text"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full min-h-[42px] px-3 text-sm bg-slate-50 border border-slate-200 rounded-xl tabular-nums"
                  />
                </div>
              </div>

              {/* Coupon Input */}
              <div className="space-y-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Coupon code (try RIDERS25)"
                    className="flex-1 min-h-[42px] px-3 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => handleApplyCoupon()}
                    className="min-h-[42px] px-4 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-900 rounded-xl transition-colors"
                  >
                    Apply
                  </button>
                </div>
                {couponError && <p className="text-xs text-red-600">{couponError}</p>}
              </div>

              {/* Fare Estimation Summary */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-sm tabular-nums">
                <div className="flex justify-between text-slate-600">
                  <span>
                    Base Fare + {distanceKm} km (₹{currentRule.perKmRate}/km)
                  </span>
                  <span>₹{grossFare}</span>
                </div>
                {currentZone.surgeMultiplier > 1 && (
                  <div className="flex justify-between text-amber-700 text-xs">
                    <span>Peak Hour Multiplier ({selectedTown})</span>
                    <span>{currentZone.surgeMultiplier}×</span>
                  </div>
                )}
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-medium">
                    <span>Promo Applied ({appliedCouponCode})</span>
                    <span>-₹{discountAmount}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-slate-900 text-base pt-2 border-t border-slate-200">
                  <span>Estimated Fare</span>
                  <span>₹{finalFare}</span>
                </div>
              </div>

              {/* Payment Method */}
              <div className="grid grid-cols-3 gap-2">
                {(['UPI', 'Card', 'Cash'] as PaymentMethod[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPaymentMethod(m)}
                    className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
                      paymentMethod === m
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {m === 'UPI' && <Smartphone className="w-3.5 h-3.5" />}
                    {m === 'Card' && <CreditCard className="w-3.5 h-3.5" />}
                    {m === 'Cash' && <Banknote className="w-3.5 h-3.5" />}
                    {m}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={!currentZone.active}
                onClick={handleConfirmBooking}
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-500 disabled:bg-slate-200 disabled:text-slate-400 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <span>
                  Confirm {currentRule.label} · ₹{finalFare}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Right Column: Live Google Map + Active Trip Tracker (7 cols) */}
            <div className="lg:col-span-7 space-y-5">
              <RidersMap
                mode="route"
                pickup={activeOrder ? activeOrder.pickupCoords : pickupCoords}
                pickupLabel={activeOrder ? activeOrder.pickupLabel : pickupLabel}
                dropoff={activeOrder ? activeOrder.dropCoords : dropCoords}
                dropoffLabel={activeOrder ? activeOrder.dropLabel : dropLabel}
                serviceType={activeOrder ? activeOrder.serviceType : selectedService}
                activeDriver={activeDriver}
                liveProgress={liveProgress}
                distanceKm={activeOrder ? activeOrder.distanceKm : distanceKm}
                durationMins={activeOrder ? activeOrder.durationMins : durationMins}
                onRouteCalculated={handleRouteCalculated}
              />

              {/* Active Booking / OTP Verification Card */}
              {activeOrder && activeOrder.status !== 'cancelled' && (
                <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-medium text-slate-500 tabular-nums">
                        Order {activeOrder.id} · {activeOrder.town} · {activeOrder.paymentMethod}
                      </p>
                      <h4 className="font-display text-lg font-bold text-slate-900 mt-0.5">
                        {statusLabel(activeOrder.status)}
                      </h4>
                    </div>

                    <div className="bg-slate-900 text-white rounded-xl px-4 py-2 text-right">
                      <span className="block text-[11px] text-slate-300">Trip Start OTP</span>
                      <span className="font-mono text-lg font-bold tracking-widest text-amber-400 tabular-nums">
                        {activeOrder.otp}
                      </span>
                    </div>
                  </div>

                  {activeDriver ? (
                    <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100">
                      <div className="flex items-center gap-3">
                        {driverImgOk ? (
                          <img
                            src={activeDriver.avatarUrl}
                            alt={activeDriver.name}
                            referrerPolicy="no-referrer"
                            onError={() => setDriverImgOk(false)}
                            className="w-12 h-12 rounded-xl object-cover border border-slate-200"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-slate-900 text-white flex items-center justify-center font-semibold">
                            {activeDriver.name.slice(0, 1)}
                          </div>
                        )}
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {activeDriver.name}
                          </p>
                          <p className="text-xs text-slate-500 tabular-nums">
                            {activeDriver.vehicleType} · {activeDriver.vehicleNumber} ·{' '}
                            {activeDriver.rating} ★
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <a
                          href={`tel:${activeDriver.phone}`}
                          className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          Call Partner
                        </a>
                        {activeOrder.status === 'completed' && !activeOrder.rating && (
                          <button
                            type="button"
                            onClick={() => setReviewOrderId(activeOrder.id)}
                            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                          >
                            Rate Trip
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs text-slate-600">
                      <span>
                        Broadcasted to verified {activeOrder.town} partners. Switch to{' '}
                        <strong className="text-slate-900">Partner Console</strong> to accept and
                        verify OTP <span className="font-mono font-semibold">{activeOrder.otp}</span>.
                      </span>
                      <button
                        type="button"
                        onClick={() => cancelOrder(activeOrder.id)}
                        className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 text-red-600 font-medium hover:bg-red-50"
                      >
                        Cancel Request
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Offers & Coupons + Customer Support Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Offers & Coupons (5 cols) */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">Offers & Coupons</h3>
              <p className="text-xs text-slate-500">Tap any active offer to apply at checkout</p>
            </div>
            <Tag className="w-4 h-4 text-amber-600" />
          </div>

          <div className="divide-y divide-slate-100">
            {coupons
              .filter((c) => c.active)
              .map((coupon) => (
                <div
                  key={coupon.code}
                  className="py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-sm font-bold text-slate-900">{coupon.code}</p>
                    <p className="text-xs text-slate-600 mt-0.5">{coupon.description}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                      Min order ₹{coupon.minOrder} · Max discount ₹{coupon.maxDiscount}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleApplyCoupon(coupon.code)}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-900 hover:bg-amber-50 hover:border-amber-300 shrink-0 transition-colors"
                  >
                    Apply
                  </button>
                </div>
              ))}
          </div>
        </div>

        {/* Ride & Delivery History + Support Trigger (7 cols) */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                Recent Rides & Deliveries
              </h3>
              <p className="text-xs text-slate-500">
                Track OTPs, review completed trips, or raise a support ticket
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSupportOpen((v) => !v)}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-50 inline-flex items-center gap-1.5"
            >
              <MessageSquareWarning className="w-4 h-4 text-amber-600" />
              Customer Support
            </button>
          </div>

          {supportOpen && (
            <form
              onSubmit={handleSupportSubmit}
              className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-900">Report an Issue or Complaint</p>
                {supportSubmitted && (
                  <span className="text-xs font-medium text-emerald-700 inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Ticket sent to Admin
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <select
                  value={supportOrderId}
                  onChange={(e) => setSupportOrderId(e.target.value)}
                  className="min-h-[40px] px-3 text-xs bg-white border border-slate-200 rounded-lg"
                >
                  {orders.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.id} — {o.serviceType.toUpperCase()} ({o.town})
                    </option>
                  ))}
                </select>
                <select
                  value={supportCategory}
                  onChange={(e) =>
                    setSupportCategory(e.target.value as typeof supportCategory)
                  }
                  className="min-h-[40px] px-3 text-xs bg-white border border-slate-200 rounded-lg"
                >
                  <option value="Late Delivery">Late Delivery</option>
                  <option value="Fare Dispute">Fare Dispute</option>
                  <option value="Driver Conduct">Driver Conduct</option>
                  <option value="Missing Item">Missing Item</option>
                  <option value="App Issue">App Issue</option>
                </select>
              </div>
              <textarea
                rows={2}
                value={supportMessage}
                onChange={(e) => setSupportMessage(e.target.value)}
                placeholder="Describe what happened so our local support team can resolve it..."
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                >
                  Submit Ticket
                </button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-medium text-slate-500">
                  <th className="py-2.5 pr-3">Order</th>
                  <th className="py-2.5 px-3">Route</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Fare</th>
                  <th className="py-2.5 pl-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {orders.slice(0, 6).map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-3 whitespace-nowrap">
                      <span className="font-mono font-semibold text-slate-900">{order.id}</span>
                      <span className="block text-[11px] text-slate-500 capitalize">
                        {order.serviceType} · {order.paymentMethod}
                      </span>
                    </td>
                    <td className="py-3 px-3 max-w-[220px]">
                      <p className="text-slate-900 font-medium truncate">{order.pickupLabel}</p>
                      <p className="text-slate-500 truncate">→ {order.dropLabel}</p>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`font-medium ${
                          order.status === 'completed'
                            ? 'text-emerald-700'
                            : order.status === 'cancelled'
                            ? 'text-red-600'
                            : 'text-amber-700'
                        }`}
                      >
                        {order.status === 'completed'
                          ? 'Completed'
                          : order.status === 'cancelled'
                          ? 'Cancelled'
                          : `Active · OTP ${order.otp}`}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      ₹{order.totalFare}
                    </td>
                    <td className="py-3 pl-3 text-right whitespace-nowrap">
                      {order.status === 'completed' ? (
                        order.rating ? (
                          <span className="inline-flex items-center gap-1 text-slate-700 tabular-nums">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            {order.rating}/5
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setReviewOrderId(order.id)}
                            className="text-xs font-semibold text-slate-900 underline hover:text-amber-700"
                          >
                            Rate
                          </button>
                        )
                      ) : (
                        <button
                          type="button"
                          onClick={() => setActiveOrderId(order.id)}
                          className="text-xs font-semibold text-slate-900 underline hover:text-amber-700"
                        >
                          Track
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Rating & Review Modal */}
      {reviewOrderId && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="font-display text-lg font-bold text-slate-900">
              Rate Order {reviewOrderId}
            </h3>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setReviewRating(star)}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border border-slate-200 hover:bg-amber-50"
                >
                  <Star
                    className={`w-5 h-5 ${
                      star <= reviewRating
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
            </div>
            <textarea
              rows={3}
              value={reviewText}
              onChange={(e) => setReviewText(e.target.value)}
              placeholder="Share feedback on punctuality, safety, or delivery..."
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewOrderId(null)}
                className="min-h-[40px] px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  submitOrderReview(
                    reviewOrderId,
                    reviewRating,
                    reviewText || 'Smooth local experience.'
                  );
                  setReviewOrderId(null);
                  setReviewText('');
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
              >
                Submit Review
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
