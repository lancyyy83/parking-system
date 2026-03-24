import * as React from "react";
import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import PageWrapper from '../../components/PageWrapper';
import {
  Calendar as CalendarIcon, Clock, Car, Motorbike, Van, Truck,
  MapPin, User, Hash, ShieldCheck, AlertCircle, Loader2, Edit2, Trash2,
  Search, PlusCircle, ArrowLeft
} from 'lucide-react';
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ParkingGridView } from "../ParkingMap/ParkingGridView";

type VehicleType = 'Motorcycle' | 'Car' | 'Van' | 'Truck';

export default function Booking() {
  // --- UI & NAVIGATION STATE ---
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [isSelectingSlot, setIsSelectingSlot] = useState(false); 
  const [parkingLots, setParkingLots] = useState<any[]>([]);
  const [activeLotTab, setActiveLotTab] = useState<number | null>(null);
  
  // --- DATA STATE ---
  const [reservations, setReservations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'Active' | 'Completed' | 'Cancelled'>('all');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  // --- FORM STATE ---
  const [formData, setFormData] = useState({
    plateNumber: '',
    name: '',
    brand: '',
    model: '',
    color: '',
    vehicleType: 'Car' as VehicleType,
    startDate: format(new Date(), "yyyy-MM-dd"),
    endDate: format(new Date(), "yyyy-MM-dd"),
    startTime: '09:00', 
    endTime: '17:00',
    notes: '',
  });

  const [selectedSlot, setSelectedSlot] = useState({ 
    spaceId: null as number | null, 
    spaceCode: "", 
    lotName: "" 
  });

  // --- API: FETCH RESERVATIONS ---
  const fetchReservations = useCallback(async () => {
    try {
      const token = sessionStorage.getItem('token');
      const res = await fetch('/api/reservations', { 
        headers: { 'Authorization': `Bearer ${token}` } 
      });
      const data = await res.json();
      setReservations(Array.isArray(data) ? data : []);
    } catch (err) { 
      console.error("Fetch Reservations Error:", err); 
      setReservations([]); 
    } finally { 
      setLoading(false); 
    }
  }, []);

  // --- API: FETCH MAP DATA ---
  const fetchMapData = async () => {
    try {
      const token = sessionStorage.getItem('token');
      const lotRes = await fetch('/api/parking-map/parkinglots', { 
        headers: { 'Authorization': `Bearer ${token}` } 
      });
      const lots = await lotRes.json();
      
      const spaceRes = await fetch('/api/parking-map/spaces', { 
        headers: { 'Authorization': `Bearer ${token}` } 
      });
      const allSpaces = await spaceRes.json();

      const combined = lots.map((lot: any) => ({
        ...lot,
        spaces: allSpaces.filter((s: any) => s.lot_id === lot.lot_id)
      }));

      setParkingLots(combined);
      if (combined.length > 0 && !activeLotTab) setActiveLotTab(combined[0].lot_id);
    } catch (err) { 
      console.error("Map Load Error:", err); 
    }
  };

  useEffect(() => { 
    fetchReservations(); 
    fetchMapData(); 
  }, [fetchReservations]);

  // --- HANDLER: SUBMIT BOOKING ---
  const handleSubmit = async () => {
    if (!selectedSlot.spaceId || !formData.plateNumber) {
      setToast({ type: 'error', msg: 'Plate number and Parking Bay are required.' });
      return;
    }

    setIsSubmitting(true);
    try {
      const token = sessionStorage.getItem('token');
      const res = await fetch('/api/reservations/create', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json', 
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({ 
          ...formData, 
          spaceId: selectedSlot.spaceId 
        })
      });

      const result = await res.json();

      if (res.ok) {
        setToast({ type: 'success', msg: '🎉 Booking created successfully!' });
        setShowBookingModal(false);
        setSelectedSlot({ spaceId: null, spaceCode: "", lotName: "" });
        setFormData({ ...formData, plateNumber: '', name: '', brand: '', model: '', color: '' });
        fetchReservations();
        fetchMapData();
      } else { 
        throw new Error(result.error || "Failed to create booking"); 
      }
    } catch (err: any) { 
      setToast({ type: 'error', msg: err.message }); 
    } finally { 
      setIsSubmitting(false); 
      setTimeout(() => setToast(null), 3000); 
    }
  };

  // --- FILTER & SEARCH LOGIC ---
  const filteredReservations = useMemo(() => {
    return reservations.filter(r => {
      const matchesSearch = r.plateNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (r.name && r.name.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesFilter = activeFilter === 'all' || r.status === activeFilter;
      return matchesSearch && matchesFilter;
    });
  }, [reservations, searchTerm, activeFilter]);

  const getStatusBadge = (status: string) => {
    const map: any = {
      'Active': "bg-emerald-100 text-emerald-700 border-emerald-200",
      'Completed': "bg-sky-100 text-sky-700 border-sky-200",
      'Cancelled': "bg-rose-100 text-rose-700 border-rose-200",
    };
    const style = map[status] || "bg-gray-100 text-gray-700 border-gray-200";
    return <span className={`px-3 py-1 text-[10px] font-black rounded-full border uppercase tracking-tighter ${style}`}>{status}</span>;
  };

  return (
    <Layout>
      <PageWrapper>
        {/* --- MAIN DASHBOARD VIEW --- */}
        <div className="flex flex-col gap-6">
          <div className="bg-white rounded-3xl shadow-xl border border-zinc-200 overflow-hidden flex flex-col">
            
            {/* --- UPDATED TOOLBAR SECTION --- */}
            <div className="px-6 py-5 border-b bg-white flex flex-col gap-5">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                
                {/* FILTERS REPLACED HEADER TEXT */}
                <div className="flex bg-zinc-100 rounded-2xl p-1.5 gap-1.5 w-fit shadow-inner">
                  {['all', 'Active', 'Completed', 'Cancelled'].map(f => (
                    <button
                      key={f} 
                      onClick={() => setActiveFilter(f as any)}
                      className={cn(
                        "px-6 py-2 text-xs font-black rounded-xl transition-all uppercase tracking-widest",
                        activeFilter === f 
                          ? "bg-white shadow-md text-indigo-700 ring-1 ring-black/5" 
                          : "text-zinc-400 hover:text-zinc-600 hover:bg-white/50"
                      )}
                    >
                      {f}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-4">
                   <div className="relative w-full lg:w-72">
                    <Search className="absolute left-3.5 top-3 text-zinc-400" size={18} />
                    <input 
                        value={searchTerm} 
                        onChange={e => setSearchTerm(e.target.value)} 
                        className="w-full h-11 pl-11 py-2 border border-zinc-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 transition-all bg-zinc-50/50" 
                        placeholder="Search plate..." 
                    />
                  </div>
                  <Button onClick={() => { setIsSelectingSlot(false); setShowBookingModal(true); }} className="bg-slate-900 hover:bg-black gap-2 font-black uppercase tracking-widest px-8 h-11 rounded-2xl shadow-lg shadow-slate-200 transition-all active:scale-95 text-xs">
                    <PlusCircle size={18} /> New Booking
                  </Button>
                </div>
              </div>
            </div>

            {/* Reservations List */}
            <div className="p-4 bg-zinc-50/50 min-h-[500px]">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-32 gap-3 text-zinc-400 font-medium">
                  <Loader2 className="animate-spin text-indigo-500" size={32} />
                  <p className="animate-pulse">Fetching records...</p>
                </div>
              ) : filteredReservations.length === 0 ? (
                <div className="text-center py-32 text-zinc-400 font-medium italic border-2 border-dashed border-zinc-200 rounded-3xl mx-4">
                    No records found in this category.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredReservations.map(r => (
                    <div key={r.id} className="bg-white p-5 rounded-2xl border border-zinc-200 flex items-center justify-between hover:shadow-md transition-all group">
                      <div className="flex items-center gap-4">
                        <div className="bg-indigo-50 text-indigo-700 font-mono font-black px-4 py-2.5 rounded-xl border border-indigo-100 text-lg tracking-wider">
                            {r.plateNumber}
                        </div>
                        <div>
                          <p className="font-bold text-slate-800">{r.name || "Customer"}</p>
                          <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">{r.brand} {r.model} • {r.vehicleType}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-12">
                        <div className="text-right hidden md:block">
                          <p className="text-sm font-bold text-slate-700">{format(new Date(r.startDate), "MMM dd, yyyy")}</p>
                          <p className="text-[10px] text-slate-400 font-bold uppercase">{format(new Date(r.startDate), "hh:mm a")}</p>
                        </div>
                        <div className="text-right w-24">
                          <p className="text-2xl font-black text-indigo-600 leading-none">{r.spaceCode}</p>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{r.lotName}</p>
                        </div>
                        <div className="w-24 text-center">{getStatusBadge(r.status)}</div>
                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                           <button className="p-2 rounded-lg hover:bg-indigo-50 text-slate-400 hover:text-indigo-600"><Edit2 size={16}/></button>
                           <button className="p-2 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600"><Trash2 size={16}/></button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* --- MODAL: NEW BOOKING FLOW --- */}
        {showBookingModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/60 backdrop-blur-sm p-4">
            <div className={cn(
                "bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden transition-all duration-500 ease-in-out",
                isSelectingSlot ? "w-[95vw] h-[90vh]" : "w-full max-w-2xl max-h-[90vh]"
            )}>
              
              {!isSelectingSlot ? (
                <div className="flex items-center justify-between px-8 py-6 border-b bg-white">
                   <div>
                        <h2 className="text-xl font-black text-slate-800 tracking-tight">New Booking</h2>
                        <p className="text-[10px] text-zinc-400 font-black uppercase tracking-widest">Input vehicle details and pick a slot</p>
                   </div>
                   <button onClick={() => setShowBookingModal(false)} className="hover:bg-zinc-100 p-2 rounded-full transition-colors text-slate-400">✕</button>
                </div>
              ) : (
                <div className="bg-slate-900 text-white p-6 flex items-center justify-between z-20 shrink-0 shadow-md">
                   <div className="flex items-center gap-3">
                     <button onClick={() => setIsSelectingSlot(false)} className="hover:bg-white/10 p-2 rounded-full mr-2 transition-all"><ArrowLeft size={20}/></button>
                     <MapPin className="text-emerald-400" size={24} />
                     <div>
                       <h2 className="font-bold text-lg leading-tight">Assign Parking Bay</h2>
                       <p className="text-slate-400 text-xs font-medium">Select an available spot on the map below.</p>
                     </div>
                   </div>
                   {selectedSlot.spaceCode && (
                     <div className="bg-white/10 px-5 py-2.5 rounded-xl border border-white/20 text-right animate-in fade-in zoom-in duration-300">
                       <p className="text-[10px] uppercase tracking-widest text-slate-300 font-black mb-0.5">Selected</p>
                       <p className="text-2xl font-black text-emerald-400 leading-none tracking-tight">{selectedSlot.spaceCode}</p>
                     </div>
                   )}
                </div>
              )}

              <div className="flex-1 overflow-hidden flex flex-col bg-zinc-50/30">
                {isSelectingSlot ? (
                  <div className="flex-1 flex flex-col min-h-0 bg-slate-50">
                    <div className="flex overflow-x-auto bg-white border-b border-slate-200 shrink-0 custom-scroll z-10">
                      {parkingLots.map(lot => (
                        <button
                          key={lot.lot_id} onClick={() => setActiveLotTab(lot.lot_id)}
                          className={`px-8 py-5 font-black text-xs uppercase tracking-widest transition-all border-b-4 ${
                            activeLotTab === lot.lot_id ? 'border-indigo-600 text-indigo-600 bg-indigo-50/50' : 'border-transparent text-slate-400 hover:text-slate-700'
                          }`}
                        >
                          {lot.name} <span className="ml-2 opacity-40">({lot.spaces?.length || 0})</span>
                        </button>
                      ))}
                    </div>

                    <div className="flex-1 relative overflow-hidden">
                      {parkingLots.find(l => l.lot_id === activeLotTab) && (
                        <ParkingGridView 
                          lot={parkingLots.find(l => l.lot_id === activeLotTab)}
                          slots={parkingLots.find(l => l.lot_id === activeLotTab)?.spaces || []}
                          selectedSpaceId={selectedSlot.spaceId}
                          handleSlotClick={(slot) => {
                             if (slot.status?.toLowerCase() !== 'available') return;
                             setSelectedSlot({
                                spaceId: slot.space_id,
                                spaceCode: slot.space_code,
                                lotName: slot.zone_name
                             });
                             setIsSelectingSlot(false);
                          }}
                        />
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="p-8 space-y-6 overflow-y-auto custom-scroll">
                    <div className="grid grid-cols-2 gap-5">
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Plate Number</label>
                            <div className="relative">
                                <Hash className="absolute left-4 top-3.5 text-zinc-400" size={16}/>
                                <input value={formData.plateNumber} onChange={e => setFormData({...formData, plateNumber: e.target.value.toUpperCase()})} placeholder="ABC 1234" className="w-full h-12 pl-11 pr-4 border border-zinc-200 rounded-2xl font-black text-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white shadow-sm" />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Driver Name</label>
                            <div className="relative">
                                <User className="absolute left-4 top-3.5 text-zinc-400" size={16}/>
                                <input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="Full Name" className="w-full h-12 pl-11 pr-4 border border-zinc-200 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500 outline-none bg-white shadow-sm" />
                            </div>
                        </div>
                    </div>

                    <div className="space-y-3">
                        <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Vehicle Category</label>
                        <div className="grid grid-cols-4 gap-3">
                            {(['Motorcycle', 'Car', 'Van', 'Truck'] as VehicleType[]).map(t => {
                                const Icon = t === 'Motorcycle' ? Motorbike : t === 'Van' ? Van : t === 'Truck' ? Truck : Car;
                                const active = formData.vehicleType === t;
                                return (
                                    <button key={t} type="button" onClick={() => setFormData({ ...formData, vehicleType: t })} className={cn("flex flex-col items-center justify-center h-20 rounded-2xl border-2 transition-all duration-200", active ? "border-indigo-600 bg-indigo-50 text-indigo-700 shadow-md scale-105" : "border-zinc-200 bg-white text-zinc-400")}>
                                        <Icon className="w-6 h-6 mb-1.5" />
                                        <span className="text-[10px] font-black uppercase tracking-tighter">{t}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                        <input value={formData.brand} onChange={e => setFormData({...formData, brand: e.target.value})} placeholder="Brand" className="h-12 px-4 border border-zinc-200 rounded-xl font-medium focus:ring-2 focus:ring-indigo-500 outline-none bg-white text-sm" />
                        <input value={formData.model} onChange={e => setFormData({...formData, model: e.target.value})} placeholder="Model" className="h-12 px-4 border border-zinc-200 rounded-xl font-medium focus:ring-2 focus:ring-indigo-500 outline-none bg-white text-sm" />
                        <input value={formData.color} onChange={e => setFormData({...formData, color: e.target.value})} placeholder="Color" className="h-12 px-4 border border-zinc-200 rounded-xl font-medium focus:ring-2 focus:ring-indigo-500 outline-none bg-white text-sm" />
                    </div>

                    <div className="grid grid-cols-2 gap-5">
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Arrival Date</label>
                            <input type="date" value={formData.startDate} onChange={e => setFormData({...formData, startDate: e.target.value, endDate: e.target.value})} className="w-full h-12 px-4 border border-zinc-200 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500 outline-none bg-white shadow-sm" />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Time Window</label>
                            <div className="flex items-center gap-2">
                                <input type="time" value={formData.startTime} onChange={e => setFormData({...formData, startTime: e.target.value})} className="flex-1 h-12 px-4 border border-zinc-200 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500 outline-none bg-white shadow-sm" />
                                <span className="text-zinc-400 font-bold">—</span>
                                <input type="time" value={formData.endTime} onChange={e => setFormData({...formData, endTime: e.target.value})} className="flex-1 h-12 px-4 border border-zinc-200 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500 outline-none bg-white shadow-sm" />
                            </div>
                        </div>
                    </div>
                    
                    <div className={cn("p-5 rounded-3xl border-2 flex items-center justify-between transition-all duration-300", selectedSlot.spaceId ? 'bg-emerald-50 border-emerald-200 shadow-inner' : 'bg-slate-50 border-dashed border-slate-300')}>
                      <div className="flex items-center gap-4">
                        <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center transition-all shadow-sm", selectedSlot.spaceId ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-400')}>
                          <MapPin size={28}/>
                        </div>
                        <div>
                          <p className={cn("text-[10px] font-black uppercase tracking-widest", selectedSlot.spaceId ? 'text-emerald-600' : 'text-slate-400')}>Bay Assignment</p>
                          <p className={cn("text-2xl font-black leading-tight", selectedSlot.spaceId ? 'text-slate-900' : 'text-slate-300 italic')}>{selectedSlot.spaceCode || "Not Selected"}</p>
                        </div>
                      </div>
                      <Button onClick={() => { fetchMapData(); setIsSelectingSlot(true); }} variant="outline" className={cn("rounded-xl px-6 py-5 font-bold transition-all", selectedSlot.spaceId ? 'bg-white border-emerald-200 text-emerald-600' : 'bg-slate-900 text-white shadow-lg')}>
                        {selectedSlot.spaceId ? 'Change Bay' : 'Select on Map'}
                      </Button>
                    </div>

                    <Button onClick={handleSubmit} disabled={isSubmitting} className="w-full bg-slate-900 hover:bg-black h-16 text-lg font-black rounded-3xl shadow-xl shadow-slate-200 uppercase tracking-widest text-white transition-all transform active:scale-[0.98]">
                      {isSubmitting ? <Loader2 className="animate-spin mr-2" /> : "Confirm Reservation"}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {toast && (
          <div className={`fixed bottom-8 right-8 px-6 py-5 rounded-2xl shadow-2xl flex items-center gap-4 font-black z-[100] animate-in slide-in-from-bottom-5 ${toast.type === 'success' ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'}`}>
            {toast.type === 'success' ? <ShieldCheck size={24}/> : <AlertCircle size={24}/>}
            <span className="tracking-tight">{toast.msg}</span>
          </div>
        )}
      </PageWrapper>
      <style>{`.custom-scroll::-webkit-scrollbar { width: 6px; height: 6px; } .custom-scroll::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 10px; }`}</style>
    </Layout>
  );
}