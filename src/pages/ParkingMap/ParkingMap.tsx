import * as React from "react";
import { useState, useEffect, useMemo } from 'react';
import Layout from '../../components/Layout';
import PageWrapper from '../../components/PageWrapper';
import { Layers, ChevronRight, Loader2, Search, Map as MapIcon, Building2 } from 'lucide-react';

// Sub-components
import { MapFilters } from './mapFilters';
import { ParkingGridView } from './ParkingGridView';

const ParkingMap = () => {
  const API_BASE = '/api/parking-map';

  // --- STATE ---
  const [zones, setZones] = useState<any[]>([]);
  const [lots, setLots] = useState<any[]>([]);
  const [slots, setSlots] = useState<any[]>([]);
  
  // CHANGED: Tracking the selected Lot instead of Zone
  const [selectedLotId, setSelectedLotId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  // Split search queries so the sidebar and the top bar don't conflict
  const [lotSearchQuery, setLotSearchQuery] = useState('');
  const [slotSearchQuery, setSlotSearchQuery] = useState('');

  // Filters
  const [filterSpaceType, setFilterSpaceType] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterLot, setFilterLot] = useState("All"); // Kept for MapFilters compatibility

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
        // AUTO-SELECT the first Lot on load
        if (lData.length > 0 && !selectedLotId) setSelectedLotId(lData[0].lot_id);
      }
    } catch (err) {
      console.error("Error loading map data:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // --- LOGIC ---

  // 1. Sidebar Lots Filtering (Search bar on the left)
  const filteredSidebarLots = useMemo(() => {
    if (!lotSearchQuery) return lots;
    return lots.filter(l => l.name.toLowerCase().includes(lotSearchQuery.toLowerCase()));
  }, [lots, lotSearchQuery]);

  // 2. Currently Selected Lot
  const activeLot = useMemo(() => 
    lots.find(l => l.lot_id === selectedLotId), [lots, selectedLotId]
  );

  // 3. Main Grid Slots Filtering
  const activeSlots = useMemo(() => {
    return slots.filter(s => {
      // CHANGED: Filter by lot_id instead of zone_id
      const lotMatch = s.lot_id === selectedLotId;
      const typeMatch = filterSpaceType === "All" || s.space_type === filterSpaceType;
      const statusMatch = filterStatus === "All" || s.status?.toLowerCase() === filterStatus.toLowerCase();
      
      // Allow searching by space code OR zone name in the top bar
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
          
          {/* LEFT SIDEBAR: LOT Selector */}
          <div className="w-80 bg-white rounded-[2.5rem] border border-slate-200 shadow-sm flex flex-col overflow-hidden shrink-0">
            <div className="p-6 border-b border-slate-100 bg-slate-50/50">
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

            <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scroll">
              {filteredSidebarLots.map(lot => {
                // Count how many spaces belong to this lot
                const lotSpaceCount = slots.filter(s => s.lot_id === lot.lot_id).length;
                const isSelected = selectedLotId === lot.lot_id;

                return (
                  <button
                    key={lot.lot_id}
                    onClick={() => setSelectedLotId(lot.lot_id)}
                    className={`w-full flex items-center justify-between p-4 rounded-2xl transition-all ${
                      isSelected 
                      ? 'bg-primary text-white shadow-lg shadow-primary/20 scale-[1.02]' 
                      : 'bg-white hover:bg-slate-50 text-slate-600 border border-transparent hover:border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-3 text-left">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isSelected ? 'bg-white/20' : 'bg-slate-100'}`}>
                        <Building2 size={18} className={isSelected ? 'text-white' : 'text-slate-400'} />
                      </div>
                      <div>
                        <p className="font-bold text-sm leading-none">{lot.name}</p>
                        <p className={`text-[10px] mt-1.5 font-bold tracking-widest uppercase ${isSelected ? 'text-blue-200' : 'text-slate-400'}`}>
                          {lotSpaceCount} Total Bays
                        </p>
                      </div>
                    </div>
                    <ChevronRight size={16} className={isSelected ? 'opacity-100' : 'opacity-20'} />
                  </button>
                );
              })}
              {filteredSidebarLots.length === 0 && (
                <div className="text-center py-10 text-slate-400 text-sm font-medium">No lots found.</div>
              )}
            </div>
          </div>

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