// src/services/parkingService.ts
// Export the types so they can be imported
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

const API_BASE = '/api/parking';

export const fetchStaffEntitlements = async (token: string): Promise<StaffEntitlement[]> => {
  const response = await fetch(`${API_BASE}/entitlements`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const data = await response.json();
  if (!data.success) throw new Error(data.message);
  return data.data;
};

export const fetchTenantAllocations = async (token: string): Promise<TenantAllocation[]> => {
  const response = await fetch(`${API_BASE}/allocations`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const data = await response.json();
  if (!data.success) throw new Error(data.message);
  return data.data;
};

export const fetchParkingStats = async (token: string): Promise<ParkingStats> => {
  const response = await fetch(`${API_BASE}/dashboard-stats`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const data = await response.json();
  if (!data.success) throw new Error(data.message);
  return data.data;
};

export const createStaffEntitlement = async (token: string, data: any): Promise<any> => {
  const response = await fetch(`${API_BASE}/entitlements`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(data)
  });
  return await response.json();
};

export const updateStaffEntitlement = async (token: string, id: number, data: any): Promise<any> => {
  const response = await fetch(`${API_BASE}/entitlements/${id}`, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(data)
  });
  return await response.json();
};

export const deleteStaffEntitlement = async (token: string, id: number): Promise<any> => {
  const response = await fetch(`${API_BASE}/entitlements/${id}`, {
    method: 'DELETE',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  return await response.json();
};