import type { VehicleType } from '@/modules/orders/type';

export interface UnassignedOrder {
  id: string;
  status: 'SEARCHING_FOR_DRIVER' | 'NO_DRIVER_FOUND';
  vehicleType: VehicleType;
  pickupLocation: string;
  dropoffLocation: string;
  pickupLat: number;
  pickupLng: number;
  fare: number;
  currency: string;
  paymentMethod: string;
  createdAt: string;
  customer: { id: string; name: string | null; phone: string | null } | null;
  /** Since the current search began. */
  waitingSeconds: number;
  searchEndsAt: string | null;
  closedAt: string | null;
  /** For a closed order, the last moment it can still be revived. */
  reviveUntil: string | null;
  declinedBy: { driverId: string; name: string | null; at: string | null } | null;
}

export interface AssignableRider {
  driverId: string;
  userId: string;
  name: string | null;
  phone: string | null;
  photoUrl: string | null;
  vehicleType: VehicleType;
  vehicle: string;
  vehiclePlate: string | null;
  rating: number;
  online: boolean;
  onShift: boolean;
  distanceKm: number | null;
  locationAt: string | null;
  held: number;
  capacity: number;
  warnings: string[];
  blockedReason: string | null;
}

export interface AssignableRiders {
  order: {
    id: string;
    status: string;
    vehicleType: VehicleType;
    pickupLocation: string;
    dropoffLocation: string;
  };
  riders: AssignableRider[];
}

export interface AssignOrderVariables {
  orderId: string;
  driverId: string;
  confirmWarnings?: boolean;
}

export interface ReassignOrderVariables extends AssignOrderVariables {
  reason?: string;
}
