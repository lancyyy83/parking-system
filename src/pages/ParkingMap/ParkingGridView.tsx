import React from 'react';
import { motion, type Variants } from 'framer-motion';
import { Settings2 } from 'lucide-react';

const containerVariants: Variants = { 
  hidden: { opacity: 0 }, 
  show: { opacity: 1, transition: { duration: 0.3 } } 
};
const slotVariants: Variants = { 
  hidden: { opacity: 0, scale: 0.8, y: 10 }, 
  show: { opacity: 1, scale: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 20 } } 
};

interface GridProps {
  zones: any[];
  lots: any[];
  filterSpaceType: string;
  filterStatus: string;
  filterLot: string;
  getZoneSlots: (zoneId: number) => any[];
  getDynamicSlotStatus: (slot: any) => string;
  getSlotStatusColor: (status: string) => string;
  getSpaceTypeIcon: (type: string) => React.ReactNode;
  handleSlotClick: (slot: any) => void;
  onEditZone: (zone: any) => void;
}

export const ParkingGridView = ({ 
  zones, lots, filterSpaceType, filterStatus, filterLot,
  getZoneSlots, getDynamicSlotStatus, getSlotStatusColor, getSpaceTypeIcon, handleSlotClick, onEditZone 
}: GridProps) => {
  return (
    <div className="space-y-8">
      {/* Legend */}
      <div className="flex items-center gap-6 bg-white rounded-xl shadow-sm p-3 border border-slate-200 w-fit overflow-x-auto">
        <div className="flex items-center gap-2"><div className="w-3 h-3 bg-emerald-500 rounded-full"></div><span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Available</span></div>
        <div className="flex items-center gap-2"><div className="w-3 h-3 bg-rose-500 rounded-full"></div><span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Occupied</span></div>
        <div className="flex items-center gap-2"><div className="w-3 h-3 bg-amber-400 rounded-full"></div><span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Booked Today</span></div>
        <div className="flex items-center gap-2"><div className="w-3 h-3 bg-orange-500 rounded-full"></div><span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Reserved/Tenant</span></div>
      </div>

      {zones.length === 0 && <p className="text-slate-400 font-medium text-center py-12">No zones found.</p>}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        {zones.map((zone) => {
          const zoneSlots = getZoneSlots(zone.zone_id);
          const occupied = zoneSlots.filter((s) => getDynamicSlotStatus(s) === 'occupied').length;
          const total = zoneSlots.length;
          
          if (total === 0 && (filterSpaceType !== "All" || filterStatus !== "All" || filterLot !== "All")) return null;
          
          const parentLot = lots.find(l => l.lot_id === zone.lot_id);

          return (
            <motion.div key={zone.zone_id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden relative" style={{ borderTopWidth: '6px', borderTopColor: zone.color_code || '#3b82f6' }}>
              <div className="absolute top-0 right-0 w-32 h-32 bg-slate-50 rounded-bl-full -mr-10 -mt-10 pointer-events-none"></div>

              <div className="p-8 pb-6">
                <div className="flex items-start justify-between mb-8 relative z-10">
                  <div>
                    <div className="flex items-center gap-3">
                      <h3 className="text-2xl font-black text-slate-900 tracking-tight">{zone.name}</h3>
                      <button onClick={(e) => { e.stopPropagation(); onEditZone(zone); }} className="text-slate-400 hover:text-primary transition-colors"><Settings2 size={18}/></button>
                    </div>
                    <p className="text-sm font-bold text-slate-400 uppercase tracking-widest mt-1 flex items-center gap-2">
                      {parentLot?.name || 'Unknown Lot'}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-3xl font-black text-slate-900 tracking-tighter">{occupied}<span className="text-lg text-slate-400">/{total}</span></p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Slots Used</p>
                  </div>
                </div>
                
                <motion.div className="flex flex-wrap gap-3" variants={containerVariants} initial="hidden" animate="show">
                  {zoneSlots.map((slot) => {
                    const dynamicStatus = getDynamicSlotStatus(slot);
                    return (
                      <motion.button 
                        variants={slotVariants} 
                        whileHover={{ scale: dynamicStatus === 'available' ? 1.05 : 1.1, zIndex: 10 }} 
                        whileTap={{ scale: 0.95 }} 
                        key={slot.space_id} 
                        onClick={() => handleSlotClick(slot)} 
                        className={`w-16 h-16 sm:w-20 sm:h-20 rounded-xl text-white font-medium text-sm transition-all flex flex-col items-center justify-center shadow-sm border-2 border-transparent hover:shadow-lg ${getSlotStatusColor(dynamicStatus)}`}
                        title={`Space Type: ${slot.space_type}`}
                      >
                        <span className="opacity-80 mb-1">{getSpaceTypeIcon(slot.space_type)}</span>
                        <span className="font-bold text-[10px] sm:text-xs">{slot.id}</span>
                      </motion.button>
                    );
                  })}
                  {total === 0 && <p className="text-slate-400 text-sm italic w-full">No bays configured for this zone.</p>}
                </motion.div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};