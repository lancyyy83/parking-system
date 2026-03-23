import React from 'react';
import { motion } from 'framer-motion';
import { Car, X, Info, Hash, Tag, Clock, CalendarClock } from 'lucide-react';

interface VehicleDetailsModalProps {
  vehicle: any;
  onClose: () => void;
}

export const VehicleDetailsModal = ({ vehicle, onClose }: VehicleDetailsModalProps) => {
  // Check if this is a reservation vs an occupied slot
  const isReserved = vehicle.status?.toLowerCase() === 'reserved';

  const formatTime = (timeStr?: string) => {
    if (!timeStr) return 'Unknown';
    return new Date(timeStr).toLocaleString('en-US', {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  };

  if (!vehicle) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <motion.div 
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
      />
      
      {/* Modal Card */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden"
      >
        {/* Dynamic Header (Orange for Reserved, Rose for Occupied) */}
        <div className={`text-white p-5 flex items-start justify-between transition-colors ${isReserved ? 'bg-orange-500' : 'bg-rose-500'}`}>
           <div className="flex items-center gap-3">
              <div className="p-2.5 bg-white/20 rounded-xl">
                 {isReserved ? <CalendarClock size={24} className="text-white" /> : <Car size={24} className="text-white" />}
              </div>
              <div>
                 <p className="text-[10px] font-bold text-white/70 uppercase tracking-widest mb-0.5">
                   {isReserved ? 'Reserved Bay' : 'Occupied Bay'}
                 </p>
                 <h3 className="text-xl font-black leading-none">{vehicle.space_code}</h3>
              </div>
           </div>
           <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-lg transition-colors text-white/70 hover:text-white">
              <X size={20} />
           </button>
        </div>

        {/* Vehicle Info */}
        <div className="p-6">
           {!vehicle.plate_number ? (
              <div className="text-center py-6 text-slate-500 flex flex-col items-center">
                 <Info size={32} className="mb-3 text-slate-300" />
                 <p className="font-bold text-slate-700">Vehicle Data Unavailable</p>
                 <p className="text-xs mt-1">This slot is marked as {vehicle.status}, but no active plate number is linked in the database view.</p>
              </div>
           ) : (
              <div className="space-y-4">
                 <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center gap-4">
                    <Hash className="text-slate-400" size={20} />
                    <div>
                       <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Plate Number</p>
                       <p className="text-lg font-black text-slate-800">{vehicle.plate_number}</p>
                    </div>
                 </div>
                 
                 <div className="grid grid-cols-2 gap-4">
                   <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <Tag className="text-slate-400 mb-2" size={16} />
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Make / Model</p>
                      <p className="text-sm font-bold text-slate-800 truncate">{vehicle.brand || 'Unknown'} {vehicle.model}</p>
                   </div>
                   <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <Clock className={isReserved ? "text-orange-400 mb-2" : "text-rose-400 mb-2"} size={16} />
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                        {isReserved ? 'Scheduled For' : 'Time Parked'}
                      </p>
                      {/* 🔥 Notice we changed entry_time to time_log here! */}
                      <p className="text-sm font-bold text-slate-800">{formatTime(vehicle.time_log)}</p>
                   </div>
                 </div>
              </div>
           )}

           <button 
             onClick={onClose}
             className="w-full mt-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors text-sm"
           >
             Close Details
           </button>
        </div>
      </motion.div>
    </div>
  );
};