import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  AppWorkspace,
  CustomerAccount,
  CustomerComplaint,
  DriverPartner,
  PromoCoupon,
  RidersOrder,
  ServicePricingRule,
  ServiceType,
  ServiceZone,
  TownName,
} from '../types';
import {
  ASSET_IMAGES,
  INITIAL_COMPLAINTS,
  INITIAL_COUPONS,
  INITIAL_CUSTOMERS,
  INITIAL_DRIVERS,
  INITIAL_ORDERS,
  INITIAL_PRICING_RULES,
  INITIAL_ZONES,
} from '../data/ridersData';

interface RidersState {
  orders: RidersOrder[];
  drivers: DriverPartner[];
  customers: CustomerAccount[];
  pricingRules: ServicePricingRule[];
  zones: ServiceZone[];
  coupons: PromoCoupon[];
  complaints: CustomerComplaint[];
  activePartnerId: string;
}

interface CreateOrderInput extends Omit<RidersOrder, 'id' | 'otp' | 'otpVerified' | 'status' | 'createdAt'> {}

interface RegisterDriverInput {
  name: string;
  phone: string;
  town: TownName;
  vehicleType: 'Bike' | 'Auto' | 'Cab' | 'Delivery';
  vehicleNumber: string;
  licenseNumber: string;
  aadhaarLast4: string;
}

interface RidersContextValue extends RidersState {
  workspace: AppWorkspace;
  setWorkspace: (w: AppWorkspace) => void;
  selectedService: ServiceType;
  setSelectedService: (s: ServiceType) => void;
  selectedTown: TownName;
  setSelectedTown: (t: TownName) => void;
  setActivePartnerId: (id: string) => void;
  createOrder: (input: CreateOrderInput) => RidersOrder;
  acceptOrder: (orderId: string, driverId: string) => void;
  rejectOrder: (orderId: string) => void;
  markArrivedPickup: (orderId: string) => void;
  verifyOrderOtp: (orderId: string, enteredOtp: string) => boolean;
  completeOrder: (orderId: string) => void;
  cancelOrder: (orderId: string) => void;
  submitOrderReview: (orderId: string, rating: number, review: string) => void;
  togglePartnerOnline: (driverId: string) => void;
  registerPartner: (input: RegisterDriverInput) => DriverPartner;
  updateDriverVerification: (driverId: string, status: 'verified' | 'pending' | 'suspended') => void;
  updatePricingRule: (serviceType: ServiceType, patch: Partial<ServicePricingRule>) => void;
  updateZone: (town: TownName, patch: Partial<ServiceZone>) => void;
  addCoupon: (coupon: PromoCoupon) => void;
  toggleCoupon: (code: string) => void;
  createComplaint: (input: Omit<CustomerComplaint, 'id' | 'status' | 'createdAt'>) => void;
  resolveComplaint: (id: string, status: 'in_review' | 'resolved', adminNote?: string) => void;
  toggleCustomerStatus: (customerId: string) => void;
  resetDemoState: () => void;
}

const STORAGE_KEY = 'riders_superapp_state_v1';

const DEFAULT_STATE: RidersState = {
  orders: INITIAL_ORDERS,
  drivers: INITIAL_DRIVERS,
  customers: INITIAL_CUSTOMERS,
  pricingRules: INITIAL_PRICING_RULES,
  zones: INITIAL_ZONES,
  coupons: INITIAL_COUPONS,
  complaints: INITIAL_COMPLAINTS,
  activePartnerId: INITIAL_DRIVERS[0].id,
};

function loadInitialState(): RidersState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<RidersState>;
    return {
      orders: parsed.orders ?? INITIAL_ORDERS,
      drivers: parsed.drivers ?? INITIAL_DRIVERS,
      customers: parsed.customers ?? INITIAL_CUSTOMERS,
      pricingRules: parsed.pricingRules ?? INITIAL_PRICING_RULES,
      zones: parsed.zones ?? INITIAL_ZONES,
      coupons: parsed.coupons ?? INITIAL_COUPONS,
      complaints: parsed.complaints ?? INITIAL_COMPLAINTS,
      activePartnerId: parsed.activePartnerId ?? INITIAL_DRIVERS[0].id,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

const RidersContext = createContext<RidersContextValue | null>(null);

export const RidersProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<RidersState>(loadInitialState);
  const [workspace, setWorkspace] = useState<AppWorkspace>('customer');
  const [selectedService, setSelectedService] = useState<ServiceType>('bike');
  const [selectedTown, setSelectedTown] = useState<TownName>('Ambernath');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const createOrder = useCallback((input: CreateOrderInput): RidersOrder => {
    const otp = String(Math.floor(1000 + Math.random() * 9000));
    const orderNum = 8422 + Math.floor(Math.random() * 900);
    const newOrder: RidersOrder = {
      ...input,
      id: `ORD-${orderNum}`,
      otp,
      otpVerified: false,
      status: 'searching',
      createdAt: new Date().toISOString(),
    };

    setState(prev => ({
      ...prev,
      orders: [newOrder, ...prev.orders],
    }));

    return newOrder;
  }, []);

  const acceptOrder = useCallback((orderId: string, driverId: string) => {
    setState(prev => ({
      ...prev,
      orders: prev.orders.map(o =>
        o.id === orderId ? { ...o, driverId, status: 'assigned' } : o
      ),
    }));
  }, []);

  const rejectOrder = useCallback((orderId: string) => {
    setState(prev => ({
      ...prev,
      orders: prev.orders.map(o =>
        o.id === orderId ? { ...o, status: 'searching', driverId: undefined } : o
      ),
    }));
  }, []);

  const markArrivedPickup = useCallback((orderId: string) => {
    setState(prev => ({
      ...prev,
      orders: prev.orders.map(o =>
        o.id === orderId ? { ...o, status: 'arrived_pickup' } : o
      ),
    }));
  }, []);

  const verifyOrderOtp = useCallback((orderId: string, enteredOtp: string): boolean => {
    let matched = false;
    setState(prev => {
      const target = prev.orders.find(o => o.id === orderId);
      if (!target || target.otp !== enteredOtp.trim()) {
        return prev;
      }
      matched = true;
      return {
        ...prev,
        orders: prev.orders.map(o =>
          o.id === orderId ? { ...o, otpVerified: true, status: 'in_transit' } : o
        ),
      };
    });
    return matched;
  }, []);

  const completeOrder = useCallback((orderId: string) => {
    setState(prev => {
      const target = prev.orders.find(o => o.id === orderId);
      if (!target || target.status === 'completed') return prev;
      return {
        ...prev,
        orders: prev.orders.map(o =>
          o.id === orderId ? { ...o, status: 'completed', otpVerified: true } : o
        ),
        drivers: prev.drivers.map(d =>
          d.id === target.driverId
            ? {
                ...d,
                completedTrips: d.completedTrips + 1,
                todayEarnings: d.todayEarnings + target.driverPayout,
                weeklyEarnings: d.weeklyEarnings + target.driverPayout,
              }
            : d
        ),
      };
    });
  }, []);

  const cancelOrder = useCallback((orderId: string) => {
    setState(prev => ({
      ...prev,
      orders: prev.orders.map(o =>
        o.id === orderId ? { ...o, status: 'cancelled' } : o
      ),
    }));
  }, []);

  const submitOrderReview = useCallback((orderId: string, rating: number, review: string) => {
    setState(prev => ({
      ...prev,
      orders: prev.orders.map(o =>
        o.id === orderId ? { ...o, rating, review } : o
      ),
    }));
  }, []);

  const togglePartnerOnline = useCallback((driverId: string) => {
    setState(prev => ({
      ...prev,
      drivers: prev.drivers.map(d =>
        d.id === driverId ? { ...d, isOnline: !d.isOnline } : d
      ),
    }));
  }, []);

  const registerPartner = useCallback((input: RegisterDriverInput): DriverPartner => {
    const newDriver: DriverPartner = {
      id: `DRV-${Math.floor(110 + Math.random() * 800)}`,
      name: input.name,
      phone: input.phone,
      town: input.town,
      vehicleType: input.vehicleType,
      vehicleNumber: input.vehicleNumber.toUpperCase(),
      licenseNumber: input.licenseNumber.toUpperCase(),
      aadhaarLast4: input.aadhaarLast4,
      rcVerified: true,
      verificationStatus: 'pending',
      isOnline: false,
      rating: 5.0,
      completedTrips: 0,
      todayEarnings: 0,
      weeklyEarnings: 0,
      avatarUrl: ASSET_IMAGES.driverPortrait,
      coords:
        input.town === 'Ambernath'
          ? { lat: 19.198, lng: 73.189 }
          : input.town === 'Badlapur'
          ? { lat: 19.167, lng: 73.235 }
          : input.town === 'Ulhasnagar'
          ? { lat: 19.221, lng: 73.164 }
          : { lat: 19.24, lng: 73.131 },
    };

    setState(prev => ({
      ...prev,
      drivers: [newDriver, ...prev.drivers],
      activePartnerId: newDriver.id,
    }));

    return newDriver;
  }, []);

  const updateDriverVerification = useCallback(
    (driverId: string, status: 'verified' | 'pending' | 'suspended') => {
      setState(prev => ({
        ...prev,
        drivers: prev.drivers.map(d =>
          d.id === driverId
            ? {
                ...d,
                verificationStatus: status,
                rcVerified: status === 'verified',
                isOnline: status === 'verified' ? d.isOnline : false,
              }
            : d
        ),
      }));
    },
    []
  );

  const updatePricingRule = useCallback(
    (serviceType: ServiceType, patch: Partial<ServicePricingRule>) => {
      setState(prev => ({
        ...prev,
        pricingRules: prev.pricingRules.map(rule =>
          rule.serviceType === serviceType ? { ...rule, ...patch } : rule
        ),
      }));
    },
    []
  );

  const updateZone = useCallback((town: TownName, patch: Partial<ServiceZone>) => {
    setState(prev => ({
      ...prev,
      zones: prev.zones.map(z => (z.town === town ? { ...z, ...patch } : z)),
    }));
  }, []);

  const addCoupon = useCallback((coupon: PromoCoupon) => {
    setState(prev => ({
      ...prev,
      coupons: [coupon, ...prev.coupons],
    }));
  }, []);

  const toggleCoupon = useCallback((code: string) => {
    setState(prev => ({
      ...prev,
      coupons: prev.coupons.map(c =>
        c.code === code ? { ...c, active: !c.active } : c
      ),
    }));
  }, []);

  const createComplaint = useCallback(
    (input: Omit<CustomerComplaint, 'id' | 'status' | 'createdAt'>) => {
      const ticket: CustomerComplaint = {
        ...input,
        id: `TKT-${Math.floor(210 + Math.random() * 700)}`,
        status: 'open',
        createdAt: new Date().toISOString(),
      };
      setState(prev => ({
        ...prev,
        complaints: [ticket, ...prev.complaints],
      }));
    },
    []
  );

  const resolveComplaint = useCallback(
    (id: string, status: 'in_review' | 'resolved', adminNote?: string) => {
      setState(prev => ({
        ...prev,
        complaints: prev.complaints.map(c =>
          c.id === id ? { ...c, status, adminNote: adminNote ?? c.adminNote } : c
        ),
      }));
    },
    []
  );

  const toggleCustomerStatus = useCallback((customerId: string) => {
    setState(prev => ({
      ...prev,
      customers: prev.customers.map(c =>
        c.id === customerId
          ? { ...c, status: c.status === 'active' ? 'flagged' : 'active' }
          : c
      ),
    }));
  }, []);

  const setActivePartnerId = useCallback((id: string) => {
    setState(prev => ({ ...prev, activePartnerId: id }));
  }, []);

  const resetDemoState = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setState(DEFAULT_STATE);
  }, []);

  return (
    <RidersContext.Provider
      value={{
        ...state,
        workspace,
        setWorkspace,
        selectedService,
        setSelectedService,
        selectedTown,
        setSelectedTown,
        setActivePartnerId,
        createOrder,
        acceptOrder,
        rejectOrder,
        markArrivedPickup,
        verifyOrderOtp,
        completeOrder,
        cancelOrder,
        submitOrderReview,
        togglePartnerOnline,
        registerPartner,
        updateDriverVerification,
        updatePricingRule,
        updateZone,
        addCoupon,
        toggleCoupon,
        createComplaint,
        resolveComplaint,
        toggleCustomerStatus,
        resetDemoState,
      }}
    >
      {children}
    </RidersContext.Provider>
  );
};

export function useRiders() {
  const ctx = useContext(RidersContext);
  if (!ctx) throw new Error('useRiders must be used inside RidersProvider');
  return ctx;
}
