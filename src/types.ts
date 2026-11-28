export type ServiceType = 'bike' | 'auto' | 'car' | 'food' | 'grocery' | 'parcel';

export type TownName = 'Ambernath' | 'Badlapur' | 'Ulhasnagar' | 'Kalyan';

export type OrderStatus =
  | 'searching'
  | 'assigned'
  | 'arrived_pickup'
  | 'in_transit'
  | 'completed'
  | 'cancelled';

export type PaymentMethod = 'UPI' | 'Card' | 'Cash';

export type AppWorkspace = 'customer' | 'partner' | 'admin' | 'zones';

export interface LatLngLiteral {
  lat: number;
  lng: number;
}

export interface OrderLineItem {
  id: string;
  name: string;
  qty: number;
  price: number;
}

export interface ParcelDetails {
  weightTier: 'Up to 2 kg' | '2–5 kg' | '5–15 kg';
  category: 'Documents' | 'Tiffin / Food' | 'Electronics' | 'Box Package';
  recipientName: string;
  recipientPhone: string;
}

export interface RidersOrder {
  id: string;
  serviceType: ServiceType;
  town: TownName;
  customerName: string;
  customerPhone: string;
  pickupLabel: string;
  pickupCoords: LatLngLiteral;
  dropLabel: string;
  dropCoords: LatLngLiteral;
  distanceKm: number;
  durationMins: number;
  baseFare: number;
  discountAmount: number;
  totalFare: number;
  commissionAmount: number;
  driverPayout: number;
  couponCode?: string;
  paymentMethod: PaymentMethod;
  otp: string;
  otpVerified: boolean;
  status: OrderStatus;
  driverId?: string;
  items?: OrderLineItem[];
  parcelDetails?: ParcelDetails;
  rating?: number;
  review?: string;
  createdAt: string;
}

export interface DriverPartner {
  id: string;
  name: string;
  phone: string;
  town: TownName;
  vehicleType: 'Bike' | 'Auto' | 'Cab' | 'Delivery';
  vehicleNumber: string;
  licenseNumber: string;
  aadhaarLast4: string;
  rcVerified: boolean;
  verificationStatus: 'verified' | 'pending' | 'suspended';
  isOnline: boolean;
  rating: number;
  completedTrips: number;
  todayEarnings: number;
  weeklyEarnings: number;
  avatarUrl: string;
  coords: LatLngLiteral;
}

export interface CustomerAccount {
  id: string;
  name: string;
  phone: string;
  town: TownName;
  totalOrders: number;
  totalSpent: number;
  status: 'active' | 'flagged';
  joinedAt: string;
}

export interface ServicePricingRule {
  serviceType: ServiceType;
  label: string;
  shortDesc: string;
  baseFare: number;
  perKmRate: number;
  commissionPercent: number;
  etaBaseMins: number;
}

export interface ServiceZone {
  town: TownName;
  active: boolean;
  surgeMultiplier: number;
  activeDrivers: number;
  center: LatLngLiteral;
  coverageAreas: string[];
}

export interface PromoCoupon {
  code: string;
  description: string;
  discountPercent: number;
  maxDiscount: number;
  minOrder: number;
  active: boolean;
  applicableServices: ServiceType[] | 'all';
}

export interface CustomerComplaint {
  id: string;
  orderId: string;
  customerName: string;
  town: TownName;
  category: 'Fare Dispute' | 'Driver Conduct' | 'Late Delivery' | 'Missing Item' | 'App Issue';
  message: string;
  status: 'open' | 'in_review' | 'resolved';
  adminNote?: string;
  createdAt: string;
}

export interface CatalogItem {
  id: string;
  service: 'food' | 'grocery';
  category: string;
  vendorName: string;
  name: string;
  unit: string;
  price: number;
  prepMins: number;
  imageUrl?: string;
}
