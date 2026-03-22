import React, { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

// A tiny helper just for this file to normalize IDs for matching
const normalizeId = (id: string | number | undefined | null) => String(id || '').toLowerCase().replace(/[-_ ]/g, '').replace(/0+(?=\d)/g, '');

interface TableProps {
  filteredSlots: any[];
  zones: any[];
  lots: any[];
  parkedVehicles: any[];
  getDynamicSlotStatus: (slot: any) => string;
  getStatusBadge: (status: string) => React.ReactNode;
  getSpaceTypeIcon: (type: string) => React.ReactNode;
  handleSlotClick: (slot: any) => void;
}

export const ParkingTableView = ({ 
  filteredSlots, zones, lots, parkedVehicles, 
  getDynamicSlotStatus, getStatusBadge, getSpaceTypeIcon, handleSlotClick 
}: TableProps) => {
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});

  const toggleGroup = (zoneId: string) => {
    setExpandedGroups(prev => ({ ...prev, [zoneId]: !prev[zoneId] }));
  };

  if (filteredSlots.length === 0) {
    return (
      <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-12 text-center text-slate-400 font-medium">
        No parking bays match your current filters.
      </div>
    );
  }

  // Group slots by zone_id
  const groupedSlots = filteredSlots.reduce((acc: any, slot: any) => {
    const zId = slot.zone_id || 'unassigned';
    if (!acc[zId]) acc[zId] = [];
    acc[zId].push(slot);
    return acc;
  }, {});

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="px-6 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Bay Code</th>
              <th className="px-6 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Space Type</th>
              <th className="px-6 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Current Status</th>
              <th className="px-6 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Occupant Plate</th>
              <th className="px-6 py-5 text-right text-[10px] font-black uppercase tracking-widest text-slate-400">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {Object.entries(groupedSlots).map(([zoneId, zoneSlots]: [string, any]) => {
              const parentZone = zones.find(z => String(z.zone_id) === zoneId);
              const parentLot = lots.find(l => String(l.lot_id) === String(parentZone?.lot_id || zoneSlots[0]?.lot_id));
              const groupName = parentZone ? `${parentLot?.name || 'Unknown Lot'} — ${parentZone.name}` : 'Unassigned / Independent Bays';
              const isExpanded = expandedGroups[zoneId];

              return (
                <React.Fragment key={`group-${zoneId}`}>
                  <tr 
                    className="bg-slate-100/80 border-y border-slate-200 cursor-pointer hover:bg-slate-200/60 transition-colors"
                    onClick={() => toggleGroup(zoneId)}
                  >
                    <td colSpan={5} className="px-6 py-3">
                      <div className="flex items-center gap-3">
                        <div className="text-slate-400 bg-white rounded shadow-sm p-0.5">
                          {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        </div>
                        <span className="font-black text-slate-800 uppercase tracking-wide text-xs select-none">{groupName}</span>
                        <span className="px-2 py-0.5 rounded-full bg-slate-200 text-[10px] font-bold text-slate-500 select-none">
                          {zoneSlots.length} {zoneSlots.length === 1 ? 'Bay' : 'Bays'}
                        </span>
                      </div>
                    </td>
                  </tr>
                  
                  {isExpanded && zoneSlots.map((slot: any) => {
                    const dynamicStatus = getDynamicSlotStatus(slot);
                    const isOccupied = dynamicStatus === 'occupied';
                    const session = isOccupied ? parkedVehicles.find(v => normalizeId(v.slot) === normalizeId(slot.id)) : null;

                    return (
                      <tr key={slot.space_id} className="hover:bg-slate-50/50 transition-colors group">
                        <td className="px-6 py-4 font-black text-slate-900 pl-12">{slot.id}</td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2 text-slate-500 font-medium">
                            {getSpaceTypeIcon(slot.space_type)} <span className="text-sm">{slot.space_type}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">{getStatusBadge(dynamicStatus)}</td>
                        <td className="px-6 py-4 font-mono font-bold text-slate-500 uppercase">
                          {isOccupied ? session?.plateNumber || 'UNKNOWN' : '-'}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <button 
                            onClick={() => handleSlotClick(slot)}
                            className="px-4 py-2 bg-slate-100 text-slate-600 rounded-lg font-bold text-xs hover:bg-slate-900 hover:text-white transition-all opacity-0 group-hover:opacity-100"
                          >
                            Manage
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};