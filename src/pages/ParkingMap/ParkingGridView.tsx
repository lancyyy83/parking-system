import { useState, useMemo } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Car, Zap, Accessibility, ShieldAlert, Layers, Building } from 'lucide-react';
import { VehicleDetailsModal } from './VehicleDetailsModal';

interface GridProps {
  lot: any; 
  slots: any[];
  handleSlotClick: (slot: any) => void;
  selectedSpaceId?: number | null; 
}

export const ParkingGridView = ({ lot, slots, handleSlotClick, selectedSpaceId }: GridProps) => {
  const [highlightedZone, setHighlightedZone] = useState<string | null>(null);
  const [viewingVehicle, setViewingVehicle] = useState<any | null>(null);

  const uniqueZones = useMemo(() => {
    const zoneMap = new Map<string, string>();
    slots.forEach(s => {
      const zName = s.zone_name || 'General Zone';
      const zColor = s.color_code || '#cbd5e1'; 
      if (!zoneMap.has(zName)) zoneMap.set(zName, zColor);
    });
    return Array.from(zoneMap.entries()).map(([name, color]) => ({ name, color }));
  }, [slots]);

  const groupedSlots = useMemo(() => {
    const groups: Record<string, any[]> = {};
    slots.forEach(s => {
      const zName = s.zone_name || 'General Zone';
      if (!groups[zName]) groups[zName] = [];
      groups[zName].push(s);
    });
    return groups;
  }, [slots]);

  // 👉 UPDATED: Logic to include Yellow for Staff/Tenants
  const getStatusColor = (slot: any) => {
    const status = slot.status?.toLowerCase();
    const isDedicated = !!slot.exclusive_tenant_id; // Check if assigned to Staff/Tenant

    // 1. If someone is parked there, it must stay RED regardless of type
    if (status === 'occupied') return 'bg-rose-500 text-white shadow-rose-100 border-rose-600';
    
    // 2. If it's a Staff/Tenant spot and currently EMPTY, show YELLOW
    if (isDedicated && status === 'available') {
      return 'bg-yellow-400 text-yellow-950 shadow-yellow-100 border-yellow-500';
    }

    // 3. Normal Statuses
    switch(status) {
      case 'reserved': return 'bg-orange-500 text-white shadow-orange-100 border-orange-600';
      case 'maintenance': return 'bg-slate-700 text-white border-slate-800';
      default: return 'bg-slate-50 text-slate-600 border-slate-200 hover:border-emerald-500 hover:bg-emerald-50';
    }
  };

  const getIcon = (slot: any) => {
    // 👉 If it's a Staff/Tenant spot, show a Building icon
    if (slot.exclusive_tenant_id) return <Building size={12} />;

    switch(slot.space_type?.toUpperCase()) {
      case 'EV': return <Zap size={12} />;
      case 'ADA': return <Accessibility size={12} />;
      case 'PHYSICIAN': return <ShieldAlert size={12} />;
      default: return <Car size={12} />;
    }
  };

  return (
    <div className="h-full flex flex-col bg-slate-50 overflow-hidden relative">
      
      {/* HEADER */}
      <div className="p-4 md:p-5 border-b border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between bg-white shadow-sm z-10 gap-3 shrink-0">
        <div>
          <h2 className="text-xl md:text-2xl font-black text-slate-800 flex items-center gap-2">
            <Layers className="text-indigo-600" size={22} />
            {lot?.name || 'Loading Lot...'}
          </h2>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
            Displaying {slots.length} bays across {uniqueZones.length} zones
          </p>
        </div>
        <div className="flex gap-2">
           <div className="px-4 py-2 bg-slate-50 rounded-lg border border-slate-200 text-center flex items-center gap-3">
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">Available</p>
              <p className="text-xl font-black text-emerald-500 leading-none">
                {slots.filter(s => s.status?.toLowerCase() === 'available' && !s.exclusive_tenant_id).length}
              </p>
           </div>

           {/* 👉 NEW: DEDICATED COUNTER */}
           <div className="px-4 py-2 bg-yellow-50 rounded-lg border border-yellow-200 text-center flex items-center gap-3">
              <p className="text-[9px] font-black text-yellow-600 uppercase tracking-tighter">Staff/Tenant</p>
              <p className="text-xl font-black text-yellow-600 leading-none">
                {slots.filter(s => s.exclusive_tenant_id).length}
              </p>
           </div>
           
           <div className="px-4 py-2 bg-orange-50 rounded-lg border border-orange-200 text-center flex items-center gap-3">
              <p className="text-[9px] font-black text-orange-400 uppercase tracking-tighter">Reserved</p>
              <p className="text-xl font-black text-orange-500 leading-none">
                {slots.filter(s => s.status?.toLowerCase() === 'reserved').length}
              </p>
           </div>

           <div className="px-4 py-2 bg-rose-50 rounded-lg border border-rose-200 text-center flex items-center gap-3">
              <p className="text-[9px] font-black text-rose-400 uppercase tracking-tighter">Occupied</p>
              <p className="text-xl font-black text-rose-500 leading-none">
                {slots.filter(s => s.status?.toLowerCase() === 'occupied').length}
              </p>
           </div>
        </div>
      </div>

      {/* HIGHLIGHT LEGEND */}
      {uniqueZones.length > 0 && (
        <div className="bg-white border-b border-slate-200 px-5 py-2.5 flex items-center gap-2 overflow-x-auto custom-scroll shadow-[0_2px_8px_rgba(0,0,0,0.02)] z-0 shrink-0">
          <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mr-1 whitespace-nowrap">
            Highlight Zone:
          </span>
          <button
            onClick={() => setHighlightedZone(null)}
            className={`px-3 py-1.5 rounded-md text-[10px] font-bold transition-all whitespace-nowrap border-2 ${
              highlightedZone === null ? 'bg-slate-800 border-slate-800 text-white shadow-sm' : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'
            }`}
          >
            Show All
          </button>
          {uniqueZones.map((zone) => (
            <button
              key={zone.name}
              onClick={() => setHighlightedZone(zone.name === highlightedZone ? null : zone.name)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[10px] font-bold transition-all whitespace-nowrap border-2 ${
                highlightedZone === zone.name ? 'bg-white shadow-sm scale-105' : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300 hover:bg-slate-50'
              }`}
              style={{ borderColor: highlightedZone === zone.name ? zone.color : undefined, color: highlightedZone === zone.name ? '#0f172a' : undefined }}
            >
              <div className="w-2.5 h-2.5 rounded-full shadow-inner" style={{ backgroundColor: zone.color }} />
              {zone.name}
            </button>
          ))}
        </div>
      )}

      {/* GRID AREA */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 custom-scroll relative">
        {slots.length === 0 ? (
          <div className="py-12 text-center text-slate-400 italic flex flex-col items-center">
            <Layers size={32} className="mb-3 opacity-20" />
            No parking spaces found matching the current filters.
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {Object.entries(groupedSlots).map(([zoneName, zoneSlots]) => {
              const zoneColor = uniqueZones.find(z => z.name === zoneName)?.color || '#94a3b8';
              const isDimmed = highlightedZone !== null && highlightedZone !== zoneName;
              
              return (
                <div 
                  key={zoneName}
                  className={`p-4 rounded-2xl transition-all duration-500 border-2 bg-white ${isDimmed ? 'opacity-40 grayscale scale-[0.99]' : ''}`}
                  style={{ borderColor: zoneColor, boxShadow: isDimmed ? 'none' : `0 8px 24px -8px ${zoneColor}50, inset 0 0 12px -8px ${zoneColor}30` }}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-1.5 h-1.5 rounded-full shadow-sm" style={{ backgroundColor: zoneColor }} />
                    <h3 className="text-xs font-black uppercase tracking-widest" style={{ color: zoneColor }}>{zoneName}</h3>
                    <div className="h-px flex-1 opacity-20" style={{ backgroundColor: zoneColor }} />
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-8 lg:grid-cols-10 xl:grid-cols-12 2xl:grid-cols-14 gap-2">
                    {zoneSlots.map((slot) => {
                      const isSelected = selectedSpaceId === slot.space_id;
                      
                      return (
                        <button
                          key={slot.space_id}
                          onClick={() => {
                            handleSlotClick(slot);
                            const isOccupied = slot.status?.toLowerCase() === 'occupied';
                            const isReservedBySomeoneElse = slot.status?.toLowerCase() === 'reserved' && !isSelected;
                            if (isOccupied || isReservedBySomeoneElse) {
                              setViewingVehicle(slot);
                            }
                          }}
                          className={`aspect-square rounded-lg border flex flex-col items-center justify-center p-1 transition-all duration-200 ${
                            isSelected 
                              ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-500/50 scale-110 z-20 ring-4 ring-indigo-200'
                              : getStatusColor(slot) // Pass full slot to function
                          } ${isDimmed ? 'cursor-default' : 'shadow-sm hover:-translate-y-0.5 hover:scale-105 active:scale-95'}`}
                        >
                          <div className="opacity-40 mb-0.5">{getIcon(slot)}</div>
                          <span className="font-black text-[11px] leading-none tracking-tighter">{slot.space_code}</span>
                          
                          {/* Label for Staff/Tenant name if available */}
                          {slot.exclusive_tenant_id && (
                             <span className="text-[5px] font-black uppercase bg-yellow-600/20 px-1 rounded-sm mt-0.5 truncate w-full text-center">
                               {slot.tenant_name || 'Staff/Tenant'}
                             </span>
                          )}
                          
                          {!slot.exclusive_tenant_id && slot.space_type && slot.space_type !== 'General' && (
                            <span className="text-[6px] font-bold uppercase opacity-60 mt-0.5">{slot.space_type}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <AnimatePresence>
        {viewingVehicle && (
          <VehicleDetailsModal 
            vehicle={viewingVehicle} 
            onClose={() => setViewingVehicle(null)} 
          />
        )}
      </AnimatePresence>

    </div>
  );
};