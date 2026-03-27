import { Search, } from 'lucide-react';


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
  viewMode, searchQuery, setSearchQuery,
  filterSpaceType, setFilterSpaceType,
  filterStatus, setFilterStatus, 
}: MapFiltersProps) => {
  return (
    // REMOVED: mb-8, border-b, border-slate-200, pb-6
    <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
    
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
      
      </div>
    </div>
  );
};