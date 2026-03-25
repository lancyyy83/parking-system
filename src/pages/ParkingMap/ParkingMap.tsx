import * as React from "react";
import { useState, useEffect, useMemo } from 'react';
import Layout from '../../components/Layout';
import PageWrapper from '../../components/PageWrapper';
import { Layers, ChevronRight, Loader2, Search, Map as MapIcon, Building2 } from 'lucide-react';
import { EntitlementsSidebar } from './EntitlementsSidebar';
import type { StaffEntitlement, TenantAllocation } from '../../services/parkingService';

// Sub-components
import { MapFilters } from './mapFilters';
import { ParkingGridView } from './ParkingGridView';

const ParkingMap = () => {
  const API_BASE = '/api/parking-map';

  // --- STATE ---
  const [zones, setZones] = useState<any[]>([]);
  const [lots, setLots] = useState<any[]>([]);
  const [slots, setSlots] = useState<any[]>([]);
  
  const [selectedLotId, setSelectedLotId] = useState<number | null>(null);
  const [selectedEntitlementId, setSelectedEntitlementId] = useState<number | null>(null);
  const [selectedAllocationId, setSelectedAllocationId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  const [lotSearchQuery, setLotSearchQuery] = useState('');
  const [slotSearchQuery, setSlotSearchQuery] = useState('');

  // Filters
  const [filterSpaceType, setFilterSpaceType] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterLot, setFilterLot] = useState("All");

  const fetchData = async () => {
    try {
      const token = sessionStorage.getItem('token');
      const headers = { 'Authorization': `Bearer ${token}` };

      const [lotsRes, zonesRes, spacesRes] = await Promise.all([
        fetch(`${API_BASE}/parkinglots`, { headers }),
        fetch(`${API_BASE}/zones`, { headers }),
        fetch(`${API_BASE}/spaces`, { headers })
      ]);

      if (zonesRes.ok) setZones(await zonesRes.json());
      if (spacesRes.ok) setSlots(await spacesRes.json());
      
      if (lotsRes.ok) {
        const lData = await lotsRes.json();
        setLots(lData);
        if (lData.length > 0 && !selectedLotId) setSelectedLotId(lData[0].lot_id);
      }
    } catch (err) {
      console.error("Error loading map data:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // Handle selection from entitlements sidebar
  const handleSelectEntitlement = (entitlement: StaffEntitlement) => {
    setSelectedEntitlementId(entitlement.entitlement_id);
    // Find and highlight the slot matching this vehicle's plate number
    const matchingSlot = slots.find(slot => slot.plate_number === entitlement.plate_number);
    if (matchingSlot && matchingSlot.lot_id) {
      setSelectedLotId(matchingSlot.lot_id);
    }
  };

  const handleSelectAllocation = (allocation: TenantAllocation) => {
    setSelectedAllocationId(allocation.allocation_id);
    // Highlight the zone for this allocation
    // This could trigger a highlight effect in the grid
  };

  // Sidebar Lots Filtering
  const filteredSidebarLots = useMemo(() => {
    if (!lotSearchQuery) return lots;
    return lots.filter(l => l.name.toLowerCase().includes(lotSearchQuery.toLowerCase()));
  }, [lots, lotSearchQuery]);

  const activeLot = useMemo(() => 
    lots.find(l => l.lot_id === selectedLotId), [lots, selectedLotId]
  );

  const activeSlots = useMemo(() => {
    return slots.filter(s => {
      const lotMatch = s.lot_id === selectedLotId;
      const typeMatch = filterSpaceType === "All" || s.space_type === filterSpaceType;
      const statusMatch = filterStatus === "All" || s.status?.toLowerCase() === filterStatus.toLowerCase();
      const searchMatch = 
        s.space_code.toLowerCase().includes(slotSearchQuery.toLowerCase()) || 
        (s.zone_name && s.zone_name.toLowerCase().includes(slotSearchQuery.toLowerCase()));

      return lotMatch && typeMatch && statusMatch && searchMatch;
    });
  }, [slots, selectedLotId, filterSpaceType, filterStatus, slotSearchQuery]);

  return (
    <Layout>
      <PageWrapper>
        <div className="flex gap-6 h-[calc(100vh-160px)]">
          
          {/* LEFT SIDEBAR: Lots */}
          <div className="w-72 bg-white rounded-[2rem] border border-slate-200 shadow-sm flex flex-col overflow-hidden shrink-0">
            <div className="p-5 border-b border-slate-100 bg-slate-50/50">
              <h3 className="flex items-center gap-2 text-xs font-black uppercase text-slate-400 tracking-widest mb-4">
                <Building2 size={16}/> Parking Lots
              </h3>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input 
                  type="text" 
                  placeholder="Find facility..." 
                  value={lotSearchQuery}
                  className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                  onChange={(e) => setLotSearchQuery(e.target.value)}
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scroll">
              {filteredSidebarLots.map(lot => {
                const lotSpaceCount = slots.filter(s => s.lot_id === lot.lot_id).length;
                const isSelected = selectedLotId === lot.lot_id;

                return (
                  <button
                    key={lot.lot_id}
                    onClick={() => setSelectedLotId(lot.lot_id)}
                    className={`w-full flex items-center justify-between p-3 rounded-xl transition-all ${
                      isSelected 
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' 
                      : 'bg-white hover:bg-slate-50 text-slate-600 border border-transparent hover:border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-3 text-left">
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${isSelected ? 'bg-white/20' : 'bg-slate-100'}`}>
                        <Building2 size={16} className={isSelected ? 'text-white' : 'text-slate-400'} />
                      </div>
                      <div>
                        <p className="font-bold text-sm leading-none">{lot.name}</p>
                        <p className={`text-[9px] mt-1 font-bold tracking-widest uppercase ${isSelected ? 'text-blue-200' : 'text-slate-400'}`}>
                          {lotSpaceCount} Bays
                        </p>
                      </div>
                    </div>
                    <ChevronRight size={14} className={isSelected ? 'opacity-100' : 'opacity-20'} />
                  </button>
                );
              })}
              {filteredSidebarLots.length === 0 && (
                <div className="text-center py-10 text-slate-400 text-sm font-medium">No lots found.</div>
              )}
            </div>
          </div>

          {/* MIDDLE: Entitlements Sidebar */}
          <EntitlementsSidebar
            selectedEntitlementId={selectedEntitlementId}
            onSelectEntitlement={handleSelectEntitlement}
            selectedAllocationId={selectedAllocationId}
            onSelectAllocation={handleSelectAllocation}
          />

          {/* RIGHT CONTENT: The Grid View */}
          <div className="flex-1 flex flex-col gap-4 overflow-hidden">
            
            {/* Top Filters */}
            <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-sm shrink-0">
               <MapFilters 
                 viewMode="map" setViewMode={() => {}}
                 searchQuery={slotSearchQuery} setSearchQuery={setSlotSearchQuery}
                 filterLot={filterLot} setFilterLot={setFilterLot}
                 filterSpaceType={filterSpaceType} setFilterSpaceType={setFilterSpaceType}
                 filterStatus={filterStatus} setFilterStatus={setFilterStatus}
                 lots={lots}
                 onNewZoneClick={() => {}}
               />
            </div>

            {/* Main Grid Card */}
            <div className="flex-1 bg-white rounded-[3rem] border border-slate-200 shadow-sm overflow-hidden flex flex-col">
              {isLoading ? (
                <div className="flex-1 flex flex-col items-center justify-center">
                  <Loader2 className="animate-spin text-primary mb-4" size={40} />
                  <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">Loading Map Data...</p>
                </div>
              ) : activeLot ? (
                <ParkingGridView 
                  lot={activeLot} 
                  slots={activeSlots}
                  handleSlotClick={(slot) => console.log("Clicked:", slot)}
                  selectedSpaceId={null}
                />
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-slate-300">
                  <MapIcon size={64} className="mb-4 opacity-20" />
                  <p className="font-black uppercase tracking-widest text-sm text-slate-400">Select a facility to view map</p>
                </div>
              )}
            </div>
          </div>

        </div>
      </PageWrapper>
    </Layout>
  );
};

export default ParkingMap;