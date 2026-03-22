import React from 'react';
import { LayoutGrid, List, Search, Plus } from 'lucide-react';
import { motion } from 'framer-motion';

interface MapFiltersProps {
  viewMode: 'map' | 'table';
  setViewMode: (mode: 'map' | 'table') => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  filterLot: string;
  setFilterLot: (l: string) => void;
  filterSpaceType: string;
  setFilterSpaceType: (t: string) => void;
  filterStatus: string;
  setFilterStatus: (s: string) => void;
  lots: any[];
  onNewZoneClick: () => void;
}

export const MapFilters = ({
  viewMode, setViewMode, searchQuery, setSearchQuery,
  filterLot, setFilterLot, filterSpaceType, setFilterSpaceType,
  filterStatus, setFilterStatus, lots, onNewZoneClick
}: MapFiltersProps) => {
  return (
    // REMOVED: mb-8, border-b, border-slate-200, pb-6
    <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
      
      {/* View Toggle */}
      <div className="flex bg-slate-100 p-1.5 rounded-xl w-fit border border-slate-200">
        <button 
          onClick={() => setViewMode('map')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-bold text-sm transition-all ${viewMode === 'map' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
        >
          <LayoutGrid size={18} /> Map View
        </button>
        <button 
          onClick={() => setViewMode('table')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-bold text-sm transition-all ${viewMode === 'table' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
        >
          <List size={18} /> List View
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        {viewMode === 'table' && (
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text" 
              placeholder="Search Bay Code..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-4 py-2 border border-slate-200 rounded-lg bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-primary text-sm font-medium w-48"
            />
          </div>
        )}
        
        <select value={filterLot} onChange={(e) => setFilterLot(e.target.value)} className="px-4 py-2 border border-slate-200 rounded-lg bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-primary font-bold text-sm text-slate-700 max-w-[150px] truncate">
          <option value="All">All Lots</option>
          {lots.map((lot) => (
            <option key={lot.lot_id} value={String(lot.lot_id)}>{lot.name}</option>
          ))}
        </select>

        <select value={filterSpaceType} onChange={(e) => setFilterSpaceType(e.target.value)} className="px-4 py-2 border border-slate-200 rounded-lg bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-primary font-bold text-sm text-slate-700">
          <option value="All">All Space Types</option>
          <option value="General">General</option>
          <option value="Reserved">Reserved</option>
          <option value="ADA">ADA / Disabled</option>
          <option value="EV">EV Charging</option>
          <option value="Physician">Physician</option>
        </select>
        
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="px-4 py-2 border border-slate-200 rounded-lg bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-primary font-bold text-sm text-slate-700">
          <option value="All">All Statuses</option>
          <option value="available">Available</option>
          <option value="occupied">Occupied</option>
          <option value="reserved">Reserved / Booked</option>
        </select>
        
        <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={onNewZoneClick} className="flex items-center gap-2 px-5 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors shadow-sm font-bold text-sm">
          <Plus size={16} /> New Zone
        </motion.button>
      </div>
    </div>
  );
};