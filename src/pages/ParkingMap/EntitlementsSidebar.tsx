// src/pages/ParkingMap/EntitlementsSidebar.tsx
import React, { useState, useEffect } from 'react';
import { Car, Star, Shield, Clock, ChevronRight, Search, Building2 } from 'lucide-react';
// Import both functions and types from the service
import { 
  fetchStaffEntitlements, 
  fetchTenantAllocations, 
  fetchParkingStats,
} from '../../services/parkingService';

import type { StaffEntitlement, TenantAllocation } from '../../services/parkingService';

interface EntitlementsSidebarProps {
  selectedEntitlementId?: number | null;
  onSelectEntitlement?: (entitlement: StaffEntitlement) => void;
  selectedAllocationId?: number | null;
  onSelectAllocation?: (allocation: TenantAllocation) => void;
}

export const EntitlementsSidebar: React.FC<EntitlementsSidebarProps> = ({
  selectedEntitlementId,
  onSelectEntitlement,
  selectedAllocationId,
  onSelectAllocation
}) => {
  const [entitlements, setEntitlements] = useState<StaffEntitlement[]>([]);
  const [allocations, setAllocations] = useState<TenantAllocation[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'entitlements' | 'allocations'>('entitlements');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        console.error('No token found');
        setLoading(false);
        return;
      }
      
      const [ents, allocs, statsData] = await Promise.all([
        fetchStaffEntitlements(token),
        fetchTenantAllocations(token),
        fetchParkingStats(token)
      ]);
      setEntitlements(ents);
      setAllocations(allocs);
      setStats(statsData);
    } catch (error) {
      console.error('Error fetching entitlement data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getPriorityColor = (level: number) => {
    if (level === 1) return 'bg-red-100 text-red-800 border-red-300';
    if (level === 2) return 'bg-orange-100 text-orange-800 border-orange-300';
    if (level === 3) return 'bg-yellow-100 text-yellow-800 border-yellow-300';
    if (level === 4) return 'bg-green-100 text-green-800 border-green-300';
    return 'bg-blue-100 text-blue-800 border-blue-300';
  };

  const getPriorityIcon = (level: number) => {
    if (level === 1) return <Star className="w-4 h-4 text-red-500 fill-red-500" />;
    if (level === 2) return <Star className="w-4 h-4 text-orange-500" />;
    if (level === 3) return <Star className="w-4 h-4 text-yellow-500" />;
    return <Shield className="w-4 h-4 text-green-500" />;
  };

  const formatShiftRules = (rules: any) => {
    if (!rules) return '24/7';
    const days = rules.days === 'all' ? 'All days' : 
                 Array.isArray(rules.days) ? rules.days.join(', ') : 'All days';
    return `${days} • ${rules.hours || '24/7'}`;
  };

  const filteredEntitlements = entitlements.filter(e => 
    e.tenant_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    e.plate_number?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredAllocations = allocations.filter(a => 
    a.tenant_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    a.zone_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="w-80 bg-white rounded-2xl border border-slate-200 p-6">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-80 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col overflow-hidden shrink-0">
      {/* Stats Header */}
      <div className="p-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white">
        <h3 className="flex items-center gap-2 text-xs font-black uppercase text-slate-400 tracking-widest mb-3">
          <Car size={14} /> Parking Intelligence
        </h3>
        <div className="grid grid-cols-2 gap-2">
          <div className="bg-blue-50 rounded-xl p-2 text-center">
            <p className="text-[9px] font-bold text-blue-600">Entitlements</p>
            <p className="text-xl font-black text-blue-700">{stats?.total_entitlements || 0}</p>
          </div>
          <div className="bg-purple-50 rounded-xl p-2 text-center">
            <p className="text-[9px] font-bold text-purple-600">Allocated Spaces</p>
            <p className="text-xl font-black text-purple-700">{stats?.total_allocated_spaces || 0}</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200">
        <button
          onClick={() => setActiveTab('entitlements')}
          className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider transition-all ${
            activeTab === 'entitlements'
              ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/30'
              : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <div className="flex items-center justify-center gap-2">
            <Car size={14} /> Staff Entitlements
          </div>
        </button>
        <button
          onClick={() => setActiveTab('allocations')}
          className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider transition-all ${
            activeTab === 'allocations'
              ? 'text-purple-600 border-b-2 border-purple-600 bg-purple-50/30'
              : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <div className="flex items-center justify-center gap-2">
            <Building2 size={14} /> Tenant Allocations
          </div>
        </button>
      </div>

      {/* Search */}
      <div className="p-4 border-b border-slate-100">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
          <input
            type="text"
            placeholder={`Search ${activeTab === 'entitlements' ? 'staff or plate...' : 'tenant...'}`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
          />
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scroll">
        {activeTab === 'entitlements' ? (
          filteredEntitlements.length > 0 ? (
            filteredEntitlements.map(ent => (
              <button
                key={ent.entitlement_id}
                onClick={() => onSelectEntitlement?.(ent)}
                className={`w-full text-left p-3 rounded-xl transition-all border ${
                  selectedEntitlementId === ent.entitlement_id
                    ? 'bg-blue-50 border-blue-200 shadow-sm'
                    : 'bg-white border-transparent hover:border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    {getPriorityIcon(ent.priority_level)}
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${getPriorityColor(ent.priority_level)}`}>
                      Level {ent.priority_level}
                    </span>
                  </div>
                  <ChevronRight size={14} className="text-slate-400" />
                </div>
                <p className="font-bold text-slate-800 text-sm">{ent.plate_number}</p>
                <p className="text-xs text-slate-500 mt-0.5">{ent.tenant_name}</p>
                <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                  <Clock size={10} /> {formatShiftRules(ent.shift_rules)}
                </p>
                {ent.payroll_deduction && (
                  <span className="inline-block mt-2 text-[8px] font-bold bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-full">
                    Payroll Deduction
                  </span>
                )}
              </button>
            ))
          ) : (
            <div className="text-center py-8 text-slate-400 text-sm">
              <Car className="w-8 h-8 mx-auto mb-2 opacity-30" />
              No entitlements found
            </div>
          )
        ) : (
          filteredAllocations.length > 0 ? (
            filteredAllocations.map(alloc => (
              <button
                key={alloc.allocation_id}
                onClick={() => onSelectAllocation?.(alloc)}
                className={`w-full text-left p-3 rounded-xl transition-all border ${
                  selectedAllocationId === alloc.allocation_id
                    ? 'bg-purple-50 border-purple-200 shadow-sm'
                    : 'bg-white border-transparent hover:border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-purple-600">{alloc.zone_name}</span>
                  <ChevronRight size={14} className="text-slate-400" />
                </div>
                <p className="font-bold text-slate-800 text-sm">{alloc.tenant_name}</p>
                <div className="flex justify-between mt-2">
                  <span className="text-xs text-slate-500">Allocated:</span>
                  <span className="text-sm font-bold text-purple-600">{alloc.allocated_spaces} spaces</span>
                </div>
                {alloc.active_entitlements !== undefined && (
                  <div className="flex justify-between mt-1">
                    <span className="text-xs text-slate-500">Active:</span>
                    <span className="text-xs font-medium text-green-600">{alloc.active_entitlements}</span>
                  </div>
                )}
              </button>
            ))
          ) : (
            <div className="text-center py-8 text-slate-400 text-sm">
              <Building2 className="w-8 h-8 mx-auto mb-2 opacity-30" />
              No allocations found
            </div>
          )
        )}
      </div>
    </div>
  );
};