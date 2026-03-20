import * as React from "react";
import { useState, useEffect, useMemo } from 'react';
import Layout from '../../components/Layout';
import PageWrapper from '../../components/PageWrapper';
import Modal from '../../components/Modal'; // Assuming this is your global Modal component
import { Car, Accessibility, Zap, Stethoscope, ShieldCheck, Settings2, Map } from 'lucide-react';


// Import our new sub-components
import { MapFilters } from './mapFilters';
import { ParkingGridView } from './ParkingGridView';
import { ParkingTableView } from './ParkingTableView';

// --- Helpers ---
const normalizeId = (id: string | number | undefined | null) => String(id || '').toLowerCase().replace(/[-_ ]/g, '').replace(/0+(?=\d)/g, '');

const ParkingMap = () => {
  const API_BASE = '/api/parking-map';

  // --- STATE ---
  const [viewMode, setViewMode] = useState<'map' | 'table'>('map'); 
  const [searchQuery, setSearchQuery] = useState('');

  const [lots, setLots] = useState<any[]>([]);
  const [zones, setZones] = useState<any[]>([]);
  const [slots, setSlots] = useState<any[]>([]);
  
  const [parkedVehicles, setParkedVehicles] = useState<any[]>([]);
  const [reservations, setReservations] = useState<any[]>([]);
  const [currentTime, setCurrentTime] = useState(new Date());

  const [filterSpaceType, setFilterSpaceType] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterLot, setFilterLot] = useState("All");

  // Modal States
  const [showCreateZoneModal, setShowCreateZoneModal] = useState(false);
  const [editingZone, setEditingZone] = useState<any | null>(null);
  const [newZone, setNewZone] = useState({ name: '', lot_id: '', color_code: '#3b82f6' });

  // --- ACTIONS & DATA FETCHING ---
  const fetchMapData = async () => {
    try {
      const token = sessionStorage.getItem('token');
      const headers = { 'Authorization': `Bearer ${token}` };

      const [lotsRes, zonesRes, spacesRes, sessionsRes, resRes] = await Promise.all([
        fetch(`${API_BASE}/parkinglots`, { headers }),
        fetch(`${API_BASE}/zones`, { headers }),
        fetch(`${API_BASE}/spaces`, { headers }),
        fetch(`${API_BASE}/parking/active-sessions`, { headers }),
        fetch(`${API_BASE}/reservations`, { headers })
      ]);

      if (lotsRes.ok) setLots(await lotsRes.json());
      if (zonesRes.ok) setZones(await zonesRes.json());
      
      if (spacesRes.ok) {
        const rawSpaces = await spacesRes.json();
        const mappedSlots = rawSpaces.map((space: any) => ({
          id: space.space_code,
          space_id: space.space_id,
          zone_id: space.zone_id,
          lot_id: space.lot_id,
          status: space.status?.toLowerCase() || 'available',
          space_type: space.space_type,
        }));
        setSlots(mappedSlots);
      }

      if (sessionsRes.ok) setParkedVehicles(await sessionsRes.json());
      if (resRes.ok) {
        const rData = await resRes.json();
        setReservations(Array.isArray(rData) ? rData : rData.reservations || []);
      }
    } catch (err) { console.error("Error loading map data:", err); }
  };

  
  useEffect(() => {
    fetchMapData();
    const interval = setInterval(() => {
      setCurrentTime(new Date());
      fetchMapData();
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  // --- Slot Logic ---
  const reservedSpaceIds = useMemo(() => {
    const reserved = new Set();
    const todayStr = currentTime.toDateString();
    
    reservations.forEach(r => {
      if (r.status?.toLowerCase().trim() === 'active') {
        const rStart = new Date(r.start_at || r.start || "");
        if (rStart.toDateString() === todayStr) {
          reserved.add(normalizeId(r.space_code));
          reserved.add(normalizeId(r.slotId));
          if (r.space_id) reserved.add(String(r.space_id));
        }
      }
    });
    return reserved;
  }, [reservations, currentTime])

    const getDynamicSlotStatus = (slot: any) => {
        const dbStatus = slot.status?.toLowerCase().trim();
        if (dbStatus === 'occupied') return 'occupied'; 
        if (dbStatus === 'maintenance') return 'maintenance'; 
        if (dbStatus === 'reserved') return 'reserved'; 

        // Instant O(1) lookup instead of the laggy array scan!
        if (reservedSpaceIds.has(normalizeId(slot.id)) || reservedSpaceIds.has(String(slot.space_id))) {
          return 'upcoming';
        }
        
        return 'available';
      };

  const getFilteredSlots = () => {
    return slots.filter((slot) => {
      const lotMatch = filterLot === "All" || String(slot.lot_id) === filterLot;
      const typeMatch = filterSpaceType === "All" || slot.space_type === filterSpaceType;
      const dynamicStatus = getDynamicSlotStatus(slot);
      const statusMatch = filterStatus === "All" || dynamicStatus === filterStatus || (filterStatus === 'reserved' && dynamicStatus === 'upcoming');
      const searchMatch = slot.id.toLowerCase().includes(searchQuery.toLowerCase());
      
      return lotMatch && typeMatch && statusMatch && searchMatch;
    });
  };

  const getZoneSlots = (zoneId: number) => {
    return getFilteredSlots().filter(slot => slot.zone_id === zoneId);
  };

  const handleSlotClick = (slot: any) => {
    // Implement your open modal logic here based on status (Occupied, Available, etc.)
    console.log("Slot clicked:", slot);
  };

  // --- Styling Helpers ---
  const getSlotStatusColor = (status: string) => {
    switch (status) {
      case 'available':   return 'bg-emerald-500 hover:bg-emerald-600';
      case 'occupied':    return 'bg-rose-500 hover:bg-rose-600';
      case 'reserved':    return 'bg-orange-500 hover:bg-orange-600';
      case 'upcoming':    return 'bg-amber-400 hover:bg-amber-500 text-slate-900'; 
      case 'maintenance': return 'bg-slate-700 hover:bg-slate-800';
      default:            return 'bg-slate-300';
    }
  };

  const getStatusBadge = (status: string) => {
    const config = {
      'available': { bg: 'bg-emerald-50', text: 'text-emerald-600', label: 'Available' },
      'occupied': { bg: 'bg-rose-50', text: 'text-rose-600', label: 'Occupied' },
      'reserved': { bg: 'bg-orange-50', text: 'text-orange-600', label: 'Reserved' },
      'upcoming': { bg: 'bg-amber-50', text: 'text-amber-600', label: 'Booked' },
      'maintenance': { bg: 'bg-slate-100', text: 'text-slate-600', label: 'Maintenance' },
    }[status] || { bg: 'bg-slate-100', text: 'text-slate-600', label: 'Unknown' };

    return (
      <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${config.bg} ${config.text}`}>
        {config.label}
      </span>
    );
  };

  const getSpaceTypeIcon = (spaceType: string) => {
    switch (spaceType) {
      case 'ADA':        return <Accessibility size={18} />;
      case 'EV':         return <Zap size={18} />;
      case 'Physician':  return <Stethoscope size={18} />;
      case 'Reserved':   return <ShieldCheck size={18} />;
      default:           return <Car size={18} />;
    }
  };

  const resetZoneForm = () => { setEditingZone(null); setNewZone({ name: '', lot_id: lots[0]?.lot_id || '', color_code: '#3b82f6' }); setShowCreateZoneModal(false); };

  return (
    <Layout>
      <PageWrapper>
        <div className="w-full pb-12">
          
          <MapFilters 
            viewMode={viewMode} setViewMode={setViewMode}
            searchQuery={searchQuery} setSearchQuery={setSearchQuery}
            filterLot={filterLot} setFilterLot={setFilterLot}
            filterSpaceType={filterSpaceType} setFilterSpaceType={setFilterSpaceType}
            filterStatus={filterStatus} setFilterStatus={setFilterStatus}
            lots={lots}
            onNewZoneClick={() => { resetZoneForm(); setShowCreateZoneModal(true); }}
          />

          {viewMode === 'map' && (
            <ParkingGridView 
              zones={zones} lots={lots}
              filterSpaceType={filterSpaceType} filterStatus={filterStatus} filterLot={filterLot}
              getZoneSlots={getZoneSlots}
              getDynamicSlotStatus={getDynamicSlotStatus}
              getSlotStatusColor={getSlotStatusColor}
              getSpaceTypeIcon={getSpaceTypeIcon}
              handleSlotClick={handleSlotClick}
              onEditZone={(zone) => { setEditingZone(zone); setNewZone({ name: zone.name, lot_id: zone.lot_id, color_code: zone.color_code }); setShowCreateZoneModal(true); }}
            />
          )}

          {viewMode === 'table' && (
            <ParkingTableView 
              filteredSlots={getFilteredSlots()}
              zones={zones} lots={lots} parkedVehicles={parkedVehicles}
              getDynamicSlotStatus={getDynamicSlotStatus}
              getStatusBadge={getStatusBadge}
              getSpaceTypeIcon={getSpaceTypeIcon}
              handleSlotClick={handleSlotClick}
            />
          )}

        </div>

        {/* --- ADD YOUR MODALS (Create Zone, Reserve, Info) HERE --- */}

      </PageWrapper>
    </Layout>
  );
};

export default ParkingMap;