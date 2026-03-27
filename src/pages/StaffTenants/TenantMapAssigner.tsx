<<<<<<< HEAD
import { useState, useEffect } from 'react';
import { X, MapPin, Loader2, CheckCircle, ShieldAlert, AlertTriangle } from 'lucide-react';

=======
import React, { useState, useEffect } from 'react';
import { X, MapPin, Loader2, CheckCircle, ShieldAlert, AlertTriangle } from 'lucide-react';


>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
interface Tenant {
  tenant_id: number;
  name: string;
  tenant_type: string;
}

<<<<<<< HEAD
=======

>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
interface TenantMapAssignerProps {
  isOpen: boolean;
  onClose: () => void;
  tenant: Tenant | null;
}

<<<<<<< HEAD
=======

>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
export default function TenantMapAssigner({ isOpen, onClose, tenant }: TenantMapAssignerProps) {
  const [lots, setLots] = useState<any[]>([]);
  const [zones, setZones] = useState<any[]>([]);
  const [spaces, setSpaces] = useState<any[]>([]);
  const [activeLotTab, setActiveLotTab] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [maxSlots, setMaxSlots] = useState<number | null>(null); // 👉 NEW: Holds the limit

<<<<<<< HEAD
=======

>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
  useEffect(() => {
    if (isOpen && tenant) {
      loadMapData();
      if (tenant.tenant_type === 'External_Clinic') {
        loadContractLimit();
      } else {
        setMaxSlots(null); // Staff have unlimited for now
      }
    }
  }, [isOpen, tenant]);


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
  const loadContractLimit = async () => {
    const token = sessionStorage.getItem('token');
    const res = await fetch(`/api/staff-tenants/${tenant?.tenant_id}/contract-limit`, {
        headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await res.json();
    if (data.success) setMaxSlots(data.max_slots);
  };


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
  const loadMapData = async () => {
    setIsLoading(true);
    try {
      const token = sessionStorage.getItem('token');
      const res = await fetch('/api/staff-tenants/map-data', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setLots(data.lots);
        setZones(data.zones);
        setSpaces(data.spaces);
        if (data.lots.length > 0) setActiveLotTab(data.lots[0].lot_id);
      }
    } catch (err) {
      console.error("Failed to load map data", err);
    } finally {
      setIsLoading(false);
    }
  };
<<<<<<< HEAD
  const assignedCount = spaces.filter(s => s.exclusive_tenant_id === tenant?.tenant_id).length;
  const toggleSpace = async (space: any) => {
    if (!tenant) return;

    const isCurrentlyAssignedToMe = space.exclusive_tenant_id === tenant.tenant_id;
=======


  const assignedCount = spaces.filter(s => s.exclusive_tenant_id === tenant?.tenant_id).length;


  const toggleSpace = async (space: any) => {
    if (!tenant) return;


    const isCurrentlyAssignedToMe = space.exclusive_tenant_id === tenant.tenant_id;


>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
    // 1. Prevent stealing
    if (space.exclusive_tenant_id && !isCurrentlyAssignedToMe) {
      alert(`This bay is already assigned to ${space.tenant_name}.`);
      return;
    }

<<<<<<< HEAD
=======

>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
    // 👉 THE UI GUARD: Enforce limit before sending to API
    if (!isCurrentlyAssignedToMe && maxSlots !== null && assignedCount >= maxSlots) {
        alert(`Limit Reached! ${tenant.name} is only allowed ${maxSlots} bays according to their active contract.`);
        return;
    }

<<<<<<< HEAD
    const newTenantId = isCurrentlyAssignedToMe ? null : tenant.tenant_id;

=======

    const newTenantId = isCurrentlyAssignedToMe ? null : tenant.tenant_id;


>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
    // Optimistic UI Update
    setSpaces(spaces.map(s =>
      s.space_id === space.space_id
        ? { ...s, exclusive_tenant_id: newTenantId, tenant_name: isCurrentlyAssignedToMe ? null : tenant.name }
        : s
    ));


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
    // API Call
    try {
      const token = sessionStorage.getItem('token');
      const response = await fetch(`/api/staff-tenants/assign-space/${space.space_id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ tenant_id: newTenantId })
      });
      const data = await response.json();
      if (!data.success) {
          alert(data.message); // Show backend error if UI was bypassed
          loadMapData(); // Revert
      }
    } catch (err) {
      console.error("Failed to update space", err);
      loadMapData(); // Revert on failure
    }
  };
<<<<<<< HEAD
  if (!isOpen || !tenant) return null;
  const currentLotZones = zones.filter(z => z.lot_id === activeLotTab);
  const isAtLimit = maxSlots !== null && assignedCount >= maxSlots;
  
=======


  if (!isOpen || !tenant) return null;


  const currentLotZones = zones.filter(z => z.lot_id === activeLotTab);
  const isAtLimit = maxSlots !== null && assignedCount >= maxSlots;


>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-50 rounded-3xl shadow-2xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden border border-slate-200">
       
        {/* HEADER */}
        <div className="bg-white p-6 border-b border-slate-200 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-amber-100 text-amber-600 rounded-xl">
              <MapPin size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-black text-slate-800">{tenant.name}</h2>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-sm font-medium text-slate-500">
                  {tenant.tenant_type === 'Internal_Department' ? 'Staff/Department' : 'External Clinic'}
                </span>
                <span className="text-slate-300">•</span>
               
                {/* 👉 DYNAMIC LIMIT DISPLAY */}
                {maxSlots === null && tenant.tenant_type === 'External_Clinic' ? (
                  <span className="text-sm font-bold text-red-500 flex items-center gap-1"><AlertTriangle size={14}/> No Active Contract</span>
                ) : (
                  <span className={`text-sm font-bold flex items-center gap-1 px-2 py-0.5 rounded ${isAtLimit ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'}`}>
                    Assigned: {assignedCount} {maxSlots !== null ? `/ ${maxSlots}` : '(No Limit)'}
                  </span>
                )}
              </div>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400 hover:text-slate-600">
            <X size={24} />
          </button>
        </div>


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
        {/* LOT TABS */}
        <div className="bg-white border-b border-slate-200 px-6 py-2 flex gap-2 overflow-x-auto no-scrollbar shrink-0">
          {lots.map(lot => (
            <button key={lot.lot_id} onClick={() => setActiveLotTab(lot.lot_id)} className={`px-5 py-2.5 rounded-lg font-bold text-sm transition-colors whitespace-nowrap ${activeLotTab === lot.lot_id ? 'bg-slate-800 text-white shadow-md' : 'text-slate-500 hover:bg-slate-100'}`}>
              {lot.name}
            </button>
          ))}
        </div>


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
        {/* MAP AREA */}
        <div className="flex-1 overflow-y-auto p-6">
          {isLoading ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400">
              <Loader2 className="w-10 h-10 animate-spin mb-4 text-blue-500" />
              <p className="font-bold tracking-widest uppercase text-sm">Loading Visual Map...</p>
            </div>
          ) : (
            <div className="max-w-4xl mx-auto space-y-6">
              {currentLotZones.map(zone => {
                const zoneSpaces = spaces.filter(s => s.zone_id === zone.zone_id);
                if (zoneSpaces.length === 0) return null;


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
                return (
                  <div key={zone.zone_id} className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: zone.color_code || '#cbd5e1' }} />
                      <h3 className="font-black text-slate-700 tracking-wider uppercase text-sm">{zone.name}</h3>
                    </div>
                   
                    <div className="flex flex-wrap gap-2">
                      {zoneSpaces.map(space => {
                        const isMine = space.exclusive_tenant_id === tenant.tenant_id;
                        const isTaken = space.exclusive_tenant_id && !isMine;


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
                        return (
                          <div key={space.space_id} onClick={() => toggleSpace(space)} className={`w-16 h-16 rounded-lg border-2 flex flex-col items-center justify-center cursor-pointer transition-all relative overflow-hidden ${
                              isMine ? 'bg-amber-100 border-amber-400 shadow-inner scale-105 z-10' :
                              isTaken ? 'bg-slate-100 border-slate-200 opacity-60 cursor-not-allowed' :
                              'bg-white border-slate-200 hover:border-amber-300 hover:bg-amber-50'
                            }`}>
                            <span className={`text-xs font-black ${isMine ? 'text-amber-800' : 'text-slate-600'}`}>{space.space_code}</span>
                            {isMine && <CheckCircle className="absolute top-1 right-1 w-3 h-3 text-amber-600" />}
                            {isTaken && <ShieldAlert className="absolute top-1 right-1 w-3 h-3 text-slate-400" />}
                           
                            {space.tenant_name && (
                              <div className={`absolute bottom-0 w-full py-0.5 ${isMine ? 'bg-amber-300' : 'bg-slate-200'}`}>
                                <p className={`text-[6px] font-black text-center truncate px-0.5 uppercase tracking-widest ${isMine ? 'text-amber-900' : 'text-slate-500'}`}>
                                  {space.tenant_name}
                                </p>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>


<<<<<<< HEAD


=======
>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
      </div>
    </div>
  );
}
<<<<<<< HEAD
=======

>>>>>>> c054a0000586b42e27d352e60491f1388db2c191
