// src/types/parking.ts
export interface StaffEntitlement {
  entitlement_id: number;
  tenant_id: number;
  vehicle_id: number;
  priority_level: number;
  shift_rules: {
    days: string | string[];
    hours: string;
  };
  payroll_deduction: boolean;
  status: string;
  tenant_name: string;
  plate_number: string;
  vehicle_type: string;
  model?: string;
  color?: string;
}

export interface TenantAllocation {
  allocation_id: number;
  tenant_id: number;
  zone_name: string;
  allocated_spaces: number;
  tenant_name: string;
  active_entitlements?: number;
}

export interface ParkingStats {
  total_entitlements: number;
  priority_1_count: number;
  priority_2_count: number;
  priority_3_count: number;
  priority_4_plus_count: number;
  total_allocations: number;
  total_allocated_spaces: number;
}

export interface ParkingSlot {
  space_id: number;
  space_code: string;
  space_type: string;
  status: string;
  lot_id: number;
  zone_id?: number;
  zone_name?: string;
  plate_number?: string;
  time_log?: string;
  brand?: string;
  model?: string;
  color?: string;
}

export interface ParkingLot {
  lot_id: number;
  name: string;
  description?: string;
  total_spaces: number;
}

export interface ParkingZone {
  zone_id: number;
  lot_id: number;
  name: string;
  color_code?: string;
}