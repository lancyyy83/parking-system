import * as React from "react";
import { useState, useEffect, useRef, useMemo } from 'react';
import Layout from '../../components/Layout';
import { 
  Car, Motorbike, Truck, Van, Plus, Settings2, Map, Clock, 
  AlertCircle, Calendar as CalendarIcon, Loader2, CheckCircle2, 
  ChevronDown, MapPin, ShieldCheck 
} from 'lucide-react';
import { motion, type Variants, AnimatePresence } from "framer-motion";
import PageWrapper from '../../components/PageWrapper';
import Modal from '../../components/Modal';
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";

// --- Custom UI Components ---
function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea className={cn("flex min-h-[80px] w-full rounded-xl border border-slate-200 bg-transparent px-4 py-3 text-sm shadow-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-blue-500/20 resize-none", className)} {...props} />
  )
}

const containerVariants: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.03 } } };
const slotVariants: Variants = { 
  hidden: { opacity: 0, scale: 0.6, y: 10 }, 
  show: { opacity: 1, scale: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 18 } } 
};

// --- Helpers ---
const normalizeId = (id: string | number | undefined | null) => {
  if (!id) return '';
  return String(id).toLowerCase().replace(/[-_ ]/g, '').replace(/0+(?=\d)/g, ''); 
};

const getLocalDateString = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// --- Time & Date Pickers ---
const TimePickerStringDropdown = ({ value, onChange }: { value: string, onChange: (v: string) => void }) => {
  const [isOpen, setIsOpen] = useState(false);
  const timeRef = useRef<HTMLDivElement>(null);
  const hours = Array.from({ length: 24 }).map((_, i) => i.toString().padStart(2, '0') + ":00");
  
  const format12H = (t24: string) => {
    if (!t24) return '';
    const [h, m] = t24.split(':');
    const val = parseInt(h, 10);
    const ampm = val >= 12 ? 'PM' : 'AM';
    return `${val % 12 || 12}:${m} ${ampm}`;
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => { if (timeRef.current && !timeRef.current.contains(e.target as Node)) setIsOpen(false); };
    if (isOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  return (
    <div className="relative w-full" ref={timeRef}>
      <button type="button" onClick={() => setIsOpen(!isOpen)} className={`w-full h-12 pl-10 pr-4 bg-white border ${isOpen ? 'border-blue-500 ring-2 ring-blue-500/20' : 'border-slate-200 hover:bg-slate-50'} rounded-xl text-sm flex items-center justify-between transition-all`}>
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><Clock className={`h-4 w-4 ${isOpen ? 'text-blue-500' : 'text-slate-500'}`} /></div>
        <span className="font-medium text-slate-700">{format12H(value)}</span>
        <ChevronDown size={14} className="text-slate-400" />
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="absolute z-50 mt-1 w-full bg-white border border-slate-200 shadow-xl rounded-xl max-h-48 overflow-y-auto py-1">
            {hours.map(time => (
              <button key={time} type="button" onClick={() => { onChange(time); setIsOpen(false); }} className={`w-full text-left px-4 py-2 text-sm hover:bg-slate-50 transition-colors ${time === value ? 'bg-blue-50 text-blue-700 font-bold' : 'text-slate-700'}`}>{format12H(time)}</button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const ShadcnDateOnlyPicker = ({ value, onChange, placeholder }: { value: string, onChange: (v: string) => void, placeholder: string }) => {
  const dateObj = value ? new Date(value + 'T12:00:00') : undefined;
  const handleDateSelect = (newDate: Date | undefined) => {
    if (!newDate || isNaN(newDate.getTime())) return;
    const offset = newDate.getTimezoneOffset() * 60000;
    onChange(new Date(newDate.getTime() - offset).toISOString().split('T')[0]);
  };
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant={"outline"} className={cn("w-full justify-start text-left font-normal bg-white h-12 rounded-xl border-slate-200 hover:bg-slate-50", !dateObj && "text-muted-foreground")}>
          <CalendarIcon className="mr-2 h-4 w-4 text-slate-500 flex-shrink-0" />
          <span className="truncate">{dateObj ? format(dateObj, "PPP") : placeholder}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0 z-[100]" align="start">
        <Calendar mode="single" selected={dateObj} onSelect={handleDateSelect} initialFocus />
      </PopoverContent>
    </Popover>
  );
};

// --- Main Component ---
const ParkingMap = () => {
  const API_BASE = '/api';

  // --- STATE ---
  const [zones, setZones] = useState<any[]>([]);
  const [slots, setSlots] = useState<any[]>([]);
  const [parkedVehicles, setParkedVehicles] = useState<any[]>([]);
  const [reservations, setReservations] = useState<any[]>([]);
  const [currentTime, setCurrentTime] = useState(new Date());

  const [filterVehicle, setFilterVehicle] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");

  // Modals & Forms State
  const defaultReserveForm = {
    name: '', plateNumber: '', vehicleType: 'Car', brand: '', model: '', color: '', schedule: '', 
    bookingType: 'one-time', startDate: getLocalDateString(new Date()), endDate: getLocalDateString(new Date()), startTime: '09:00', endTime: '17:00'
  };

  const [showSlotModal, setShowSlotModal] = useState(false);
  const [selectedSlotInfo, setSelectedSlotInfo] = useState<any | null>(null);

  const [showCreateZoneModal, setShowCreateZoneModal] = useState(false);
  const [editingZone, setEditingZone] = useState<any | null>(null);
  const [newZone, setNewZone] = useState({ name: '', vehicleType: 'Car', rows: 4, cols: 5 });

  const [showReserveModal, setShowReserveModal] = useState(false);
  const [reserveSlot, setReserveSlot] = useState<any | null>(null);
  const [reserveForm, setReserveForm] = useState(defaultReserveForm);
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [isAutofilling, setIsAutofilling] = useState(false);
  const [autofillSuccess, setAutofillSuccess] = useState(false);

  const [showReservationModal, setShowReservationModal] = useState(false);
  const [selectedReservation, setSelectedReservation] = useState<any | null>(null);
  const [showCancelConfirmModal, setShowCancelConfirmModal] = useState(false);

  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const daysOfWeek = [{ id: 1, label: 'Mon' }, { id: 2, label: 'Tue' }, { id: 3, label: 'Wed' }, { id: 4, label: 'Thu' }, { id: 5, label: 'Fri' }, { id: 6, label: 'Sat' }, { id: 0, label: 'Sun' }];

  // --- ACTIONS & DATA FETCHING ---
  const displayError = (msg: string) => { setErrorMessage(msg); setShowErrorModal(true); };
  const resetZoneForm = () => { setEditingZone(null); setNewZone({ name: '', vehicleType: 'Car', rows: 4, cols: 5 }); setShowCreateZoneModal(false); };
  const toggleDay = (dayId: number) => setSelectedDays(prev => prev.includes(dayId) ? prev.filter(d => d !== dayId) : [...prev, dayId]);

  const fetchMapData = async () => {
    try {
      const token = sessionStorage.getItem('token');
      const headers = { 'Authorization': `Bearer ${token}` };

      const [lotsRes, sessionsRes, resRes] = await Promise.all([
        fetch(`${API_BASE}/parkinglots`, { headers }),
        fetch(`${API_BASE}/parking/active-sessions`, { headers }),
        fetch(`${API_BASE}/reservations`, { headers })
      ]);

      if (lotsRes.ok) {
        const lotsData = await lotsRes.json();
        const mappedZones: any[] = [];
        const mappedSlots: any[] = [];

        lotsData.forEach((lot: any) => {
          mappedZones.push({
            id: lot.lot_id.toString(),
            name: lot.name,
            vehicleType: lot.vehicle_type,
            rows: lot.rows || 4,
            cols: lot.cols || 5
          });

          if (lot.spaces) {
            lot.spaces.forEach((space: any) => {
              mappedSlots.push({
                id: space.space_code,
                space_id: space.space_id,
                zoneId: lot.lot_id.toString(),
                status: space.status?.toLowerCase() || 'available',
                spaceType: space.space_type,
                vehicleType: lot.vehicle_type
              });
            });
          }
        });
        setZones(mappedZones);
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
  const getDynamicSlotStatus = (slot: any) => {
    const dbStatus = slot.status?.toLowerCase().trim();
    if (dbStatus === 'occupied') return 'occupied'; 
    if (dbStatus === 'maintenance') return 'maintenance'; 
    if (dbStatus === 'reserved') return 'reserved'; 

    const slotIdStr = normalizeId(slot.id); 
    const isBookedForToday = reservations.some(r => {
      const matchByCode = normalizeId(r.space_code) === slotIdStr || normalizeId(r.slotId) === slotIdStr;
      const matchById = r.space_id && slot.space_id && String(r.space_id) === String(slot.space_id);
      if ((matchByCode || matchById) && (r.status?.toLowerCase().trim() === 'active')) {
        const rStart = new Date(r.start_at || r.start || "");
        return rStart.toDateString() === currentTime.toDateString();
      }
      return false;
    });

    if (isBookedForToday) return 'upcoming'; 
    return 'available';
  };

  const getZoneSlots = (zoneId: string) => {
    return slots.filter((slot) => {
      const zoneMatch = slot.zoneId === zoneId;
      const vehicleMatch = filterVehicle === "All" || slot.vehicleType === filterVehicle;
      const dynamicStatus = getDynamicSlotStatus(slot);
      const statusMatch = filterStatus === "All" || dynamicStatus === filterStatus || (filterStatus === 'reserved' && dynamicStatus === 'upcoming');
      return zoneMatch && vehicleMatch && statusMatch;
    });
  };

  const handleSlotClick = (slot: any) => {
    const dynamicStatus = getDynamicSlotStatus(slot);
    const sId = normalizeId(slot.id);

    if (dynamicStatus === 'occupied') {
      const session = parkedVehicles.find(v => normalizeId(v.slot) === sId);
      setSelectedSlotInfo({
        ...slot,
        vehicle: {
          plateNumber: session?.plateNumber || 'N/A',
          entryTime: session?.entryTime || null,
          brand: session?.brand || 'Unknown',
          model: session?.model || '',
          color: session?.color || 'Unknown',
          name: session?.checked_in_by || 'Walk-in',
        }
      });
      setShowSlotModal(true);
      return;
    }

    if (dynamicStatus === 'reserved' || dynamicStatus === 'upcoming') {
        const todayRes = reservations.find(r => (normalizeId(r.space_code) === sId) && r.status?.toLowerCase() === 'active');
        if (todayRes) {
          setSelectedReservation(todayRes);
          setShowReservationModal(true);
        }
        return;
    }

    if (dynamicStatus === 'available') {
      const todayString = getLocalDateString(new Date()); 
      setReserveSlot(slot);
      setReserveForm({ ...defaultReserveForm, startDate: todayString, endDate: todayString, vehicleType: slot.vehicleType || 'Car' });
      setShowReserveModal(true);
    }
  };

  // Autofill Logic
  useEffect(() => {
    const plate = reserveForm.plateNumber?.trim().toUpperCase() || '';
    if (plate.length < 4 || !showReserveModal) { setAutofillSuccess(false); return; }
    
    const timer = setTimeout(async () => {
      setIsAutofilling(true); setAutofillSuccess(false);
      try {
        const token = sessionStorage.getItem('token');
        const res = await fetch(`/api/vehicles?plate=${plate}`, { headers: { 'Authorization': `Bearer ${token}` } });
        if (res.ok) {
          const rawData = await res.json();
          const data = Array.isArray(rawData) ? rawData[0] : rawData;
          if (data && data.brand) {
            setReserveForm(prev => ({ ...prev, brand: data.brand || prev.brand, model: data.model || prev.model, color: data.color || prev.color, vehicleType: data.vehicle_type || prev.vehicleType }));
            setAutofillSuccess(true); setTimeout(() => setAutofillSuccess(false), 2500);
          }
        }
      } catch (err) {} finally { setIsAutofilling(false); }
    }, 700); 
    return () => clearTimeout(timer);
  }, [reserveForm.plateNumber, showReserveModal]); 

  // Handlers
  const handleSaveZone = async () => {
    try {
      const token = sessionStorage.getItem('token');
      const url = editingZone ? `${API_BASE}/parkinglots/${editingZone.id}` : `${API_BASE}/parkinglots`;
      const method = editingZone ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ name: newZone.name, vehicle_type: newZone.vehicleType, rows: newZone.rows, cols: newZone.cols })
      });

      if (!res.ok) throw new Error("Failed to save zone");
      resetZoneForm(); fetchMapData(); 
    } catch (err: any) { displayError(err.message || "An error occurred while saving the zone."); }
  };

  const handleReserve = async () => {
      if (!reserveSlot) return;
      const plateToSave = reserveForm.plateNumber.trim().toUpperCase();
      if (!plateToSave) return displayError("Plate Number is required.");

      const startD = new Date(reserveForm.startDate + 'T00:00:00');
      const endD = new Date(reserveForm.endDate + 'T00:00:00');
      const [sH, sM] = reserveForm.startTime.split(':').map(Number);
      const [eH, eM] = reserveForm.endTime.split(':').map(Number);

      const series_id = reserveForm.bookingType === 'monthly' ? `SERIES-${Date.now()}`: null;
      const dates = [];
      const current = new Date(startD);

      while (current <= endD) {
        const day = current.getDay();
        if (selectedDays.length === 0 || selectedDays.includes(day)) {
          const s = new Date(current); s.setHours(sH, sM, 0, 0);
          const e = new Date(current); e.setHours(eH, eM, 0, 0);
          if (e <= s) e.setDate(e.getDate() + 1);
          dates.push({ start_at: s.toISOString(), end_at: e.toISOString() });
        }
        current.setDate(current.getDate() + 1);
      }

      if (dates.length === 0) return displayError("No valid days selected.");

      try {
        const token = sessionStorage.getItem('token');
        const res = await fetch(`${API_BASE}/reservations/bulk`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({
            dates, series_id, booking_type: reserveForm.bookingType, space_id: reserveSlot.space_id, 
            plate_number: plateToSave, name: reserveForm.name, vehicle_type: reserveForm.vehicleType,
            brand: reserveForm.brand, model: reserveForm.model, color: reserveForm.color, notes: reserveForm.schedule
          }),
        });

        if (!res.ok) { const err = await res.json(); throw new Error(err.error || 'Failed to save reservations'); }
        fetchMapData(); setShowReserveModal(false); setReserveForm(defaultReserveForm); setSelectedDays([]);
      } catch (err: any) { displayError(err.message); }
  };

  const confirmCancelReservation = async () => {
    if (!selectedReservation) return;
    try {
      const resId = selectedReservation.reservation_id || selectedReservation.id;
      const res = await fetch(`${API_BASE}/reservations/${resId}/cancel`, { method: 'PATCH', headers: { 'Authorization': `Bearer ${sessionStorage.getItem('token')}` }});
      if (!res.ok) throw new Error('Failed to cancel');
      setShowCancelConfirmModal(false); setShowReservationModal(false); fetchMapData(); 
    } catch (err) { displayError('A network error occurred while attempting to cancel.'); }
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

  const getZoneIcon = (vehicleType: string) => {
    switch (vehicleType) {
      case 'Motorcycle': return <Motorbike size={20} />;
      case 'Car':        return <Car size={20} />;
      case 'Van':        return <Van size={20} />;
      case 'Truck':      return <Truck size={20} />;
      default:           return <Car size={20} />;
    }
  };

  const getAutoFillClass = (baseClass: string) => autofillSuccess ? `${baseClass} bg-green-50 border-green-400 ring-2 ring-green-100 text-green-900` : `${baseClass} bg-white border-slate-200 focus:ring-2 focus:ring-blue-500/20 text-slate-900`;

  return (
    <Layout>
      <PageWrapper>
        <div className="w-full  pb-12">
          
          {/* Main Controls Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4 border-b border-slate-200 pb-6">
            <div className="flex items-center gap-4 bg-white rounded-xl shadow-sm p-2 border border-slate-200 w-full md:w-auto">
              <div className="flex items-center justify-between px-4 w-full md:w-auto gap-4">
                <div className="flex items-center gap-2"><div className="w-3 h-3 bg-emerald-500 rounded-full"></div><span className="text-xs text-slate-700 font-bold uppercase tracking-wider">Avail</span></div>
                <div className="flex items-center gap-2"><div className="w-3 h-3 bg-rose-500 rounded-full"></div><span className="text-xs text-slate-700 font-bold uppercase tracking-wider">Occ</span></div>
                <div className="flex items-center gap-2"><div className="w-3 h-3 bg-amber-400 rounded-full"></div><span className="text-xs text-slate-700 font-bold uppercase tracking-wider">Next</span></div>
                <div className="flex items-center gap-2"><div className="w-3 h-3 bg-orange-500 rounded-full"></div><span className="text-xs text-slate-700 font-bold uppercase tracking-wider">Rsvd</span></div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <select value={filterVehicle} onChange={(e) => setFilterVehicle(e.target.value)} className="px-4 py-2 border border-slate-200 rounded-lg bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-primary font-bold text-sm text-slate-700">
                <option value="All">All Types</option><option value="Motorcycle">Motorcycle</option><option value="Car">Car</option><option value="Van">Van</option><option value="Truck">Truck</option>
              </select>
              <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="px-4 py-2 border border-slate-200 rounded-lg bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-primary font-bold text-sm text-slate-700">
                <option value="All">All Statuses</option><option value="available">Available</option><option value="occupied">Occupied</option><option value="reserved">Reserved</option>
              </select>
              <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => { resetZoneForm(); setShowCreateZoneModal(true); }} className="flex items-center gap-2 px-5 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors shadow-sm font-bold text-sm">
                <Plus size={16} /> New Zone
              </motion.button>
            </div>
          </div>

          {/* Zones Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {zones.map((zone) => {
              const zoneSlots = getZoneSlots(zone.id);
              const occupied = zoneSlots.filter((s) => getDynamicSlotStatus(s) === 'occupied').length;
              const total = zoneSlots.length;
              if (total === 0) return null;
              
              return (
                <motion.div key={zone.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-3xl shadow-sm p-8 border border-slate-200 overflow-hidden relative">
                  {/* Decorative Background */}
                  <div className="absolute top-0 right-0 w-32 h-32 bg-slate-50 rounded-bl-full -mr-10 -mt-10 pointer-events-none"></div>

                  <div className="flex items-start justify-between mb-8 relative z-10">
                    <div>
                      <div className="flex items-center gap-3">
                        <h3 className="text-2xl font-black text-slate-900 tracking-tight">{zone.name}</h3>
                        <button onClick={(e) => { e.stopPropagation(); setEditingZone(zone); setNewZone({ name: zone.name || '', vehicleType: zone.vehicleType || 'Car', rows: zone.rows || 4, cols: zone.cols || 5 }); setShowCreateZoneModal(true); }} className="text-slate-400 hover:text-primary transition-colors"><Settings2 size={18}/></button>
                      </div>
                      <p className="text-sm font-bold text-slate-400 uppercase tracking-widest mt-1">{zone.vehicleType} Zone</p>
                    </div>
                    <div className="text-right">
                      <p className="text-3xl font-black text-slate-900 tracking-tighter">{occupied}<span className="text-lg text-slate-400">/{total}</span></p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Slots Used</p>
                    </div>
                  </div>
                  
                  <motion.div 
                    className="grid gap-3" 
                    variants={containerVariants} 
                    initial="hidden" 
                    animate="show" 
                    style={{ gridTemplateColumns: `repeat(${zone.cols || Math.ceil(Math.sqrt(total))}, minmax(0, 1fr))` }}
                  >
                    {zoneSlots.map((slot) => {
                      const dynamicStatus = getDynamicSlotStatus(slot);
                      return (
                        <motion.button 
                          variants={slotVariants} 
                          whileHover={{ scale: dynamicStatus === 'available' ? 1.05 : 1.1, zIndex: 10 }} 
                          whileTap={{ scale: 0.95 }} 
                          key={slot.id} 
                          onClick={() => handleSlotClick(slot)} 
                          className={`aspect-square rounded-xl text-white font-medium text-sm transition-all flex flex-col items-center justify-center shadow-sm border-2 border-transparent hover:shadow-lg ${getSlotStatusColor(dynamicStatus)}`}
                        >
                          <span className="opacity-80 mb-1">{getZoneIcon(zone.vehicleType)}</span>
                          <span className="font-bold text-xs">{slot.id}</span>
                        </motion.button>
                      );
                    })}
                  </motion.div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* --- MODAL: Occupied Slot Info --- */}
        <Modal isOpen={showSlotModal} onClose={() => setShowSlotModal(false)} size="wide">
          <div className="flex flex-col md:flex-row min-h-[450px]">
            <div className="flex-[1.4] p-10 lg:p-12 space-y-8 flex flex-col bg-white">
              <div>
                <h2 className="text-3xl font-black text-slate-900 tracking-tight">Active Session</h2>
                <p className="text-slate-500 text-sm mt-1 font-medium">Current details for this parked vehicle.</p>
              </div>

              <div className="space-y-6 flex-grow">
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 ml-1">Plate Number</label>
                    <div className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-mono font-bold uppercase text-slate-900">
                      {selectedSlotInfo?.vehicle?.plateNumber || 'N/A'}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 ml-1">Driver Name</label>
                    <div className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl font-medium text-slate-900">
                      {selectedSlotInfo?.vehicle?.name || 'N/A'}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Type</label>
                    <div className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm text-slate-700 font-medium">
                      {selectedSlotInfo?.vehicleType || 'N/A'}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Brand & Model</label>
                    <div className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm text-slate-700 font-medium">
                      {selectedSlotInfo?.vehicle?.brand || 'Unknown'} {selectedSlotInfo?.vehicle?.model || ''}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Color</label>
                    <div className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm text-slate-700 font-medium">
                      {selectedSlotInfo?.vehicle?.color || 'Unknown'}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6 items-center bg-slate-50 p-6 rounded-[2rem] border border-slate-100">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Entry Time</label>
                    <div className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl flex flex-col">
                      {selectedSlotInfo?.vehicle?.entryTime ? (
                        <>
                          <span className="text-sm font-bold text-slate-900">
                            {new Date(selectedSlotInfo.vehicle.entryTime).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          </span>
                          <span className="text-xs text-primary font-medium">
                            {new Date(selectedSlotInfo.vehicle.entryTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </>
                      ) : <span className="text-sm text-slate-400 font-bold">N/A</span>}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Duration</label>
                    <div className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold text-primary flex items-center h-full">
                      {(() => {
                        if (!selectedSlotInfo?.vehicle?.entryTime) return 'N/A';
                        const start = new Date(selectedSlotInfo.vehicle.entryTime);
                        const diff = Math.floor((Date.now() - start.getTime()) / 60000);
                        const h = Math.floor(diff / 60); const m = diff % 60;
                        return h > 0 ? `${h}h ${m}m` : m > 0 ? `${m}m` : 'Just now';
                      })()}
                    </div>
                  </div>
                </div>
              </div>
              <div className="pt-4">
                <button onClick={() => setShowSlotModal(false)} className="w-full py-5 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-black text-lg transition-all shadow-xl active:scale-[0.98]">Close Details</button>
              </div>
            </div>

            <div className="flex-1 bg-gradient-to-br from-slate-800 to-slate-900 p-10 text-white flex flex-col relative overflow-hidden">
              <Car size={200} className="absolute -right-12 -bottom-12 opacity-5 pointer-events-none" />
              <div className="mb-auto relative z-10">
                <span className="text-slate-400 text-[10px] font-black uppercase tracking-[0.3em]">Occupied Bay</span>
                <h1 className="text-7xl font-black tracking-tighter mt-2">{selectedSlotInfo?.id || "N/A"}</h1>
              </div>
              <div className="space-y-4 text-sm font-medium mt-auto relative z-10 border-t border-slate-700 pt-6">
                  <div className="flex items-center gap-3 opacity-90"><div className="w-2 h-2 rounded-full bg-rose-500"></div><span>Status: Parked</span></div>
                  <div className="flex items-center gap-3 opacity-90"><div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></div><span>Timer: Running</span></div>
              </div>
            </div>
          </div>
        </Modal>

        {/* --- MODAL: Create / Edit Zone --- */}
        <Modal isOpen={showCreateZoneModal} onClose={resetZoneForm} size="wide">
          <div className="flex flex-col md:flex-row min-h-[500px]">
            <div className="flex-[1.4] p-10 lg:p-12 space-y-8 flex flex-col bg-white">
              <div>
                <h2 className="text-3xl font-black text-slate-900 tracking-tight">{editingZone ? 'Edit Zone' : 'Create Zone'}</h2>
                <p className="text-slate-500 text-sm mt-1 font-medium">Configure layout and vehicle types for this area.</p>
              </div>

              <div className="space-y-6 flex-grow">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 ml-1">Zone Name</label>
                  <input type="text" value={newZone.name} onChange={(e) => setNewZone({ ...newZone, name: e.target.value })} placeholder="e.g. South Wing" className="w-full px-5 py-4 border border-slate-200 rounded-2xl transition-all outline-none focus:ring-2 focus:ring-primary/20 font-bold text-slate-800" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 ml-1">Vehicle Type</label>
                  <select value={newZone.vehicleType} onChange={(e) => setNewZone({ ...newZone, vehicleType: e.target.value })} disabled={!!editingZone} className={`w-full px-5 py-4 border border-slate-200 rounded-2xl transition-all outline-none focus:ring-2 focus:ring-primary/20 font-bold ${editingZone ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-white text-slate-800'}`}>
                    <option value="Motorcycle">Motorcycle</option><option value="Car">Car</option><option value="Van">Van</option><option value="Truck">Truck</option>
                  </select>
                </div>
                <div className="grid grid-cols-3 gap-6 items-center bg-slate-50 p-6 rounded-[2rem] border border-slate-100">
                  {/* ROWS */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Rows</label>
                    <input
                      type="number"
                      min="1"
                      value={newZone.rows}
                      onChange={(e) =>
                        setNewZone({
                          ...newZone,
                          rows: Number(e.target.value),
                        })
                      }
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl font-bold text-slate-800 outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  {/* COLUMNS */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Columns</label>
                    <input
                      type="number"
                      min="1"
                      value={newZone.cols}
                      onChange={(e) =>
                        setNewZone({
                          ...newZone,
                          cols: Number(e.target.value),
                        })
                      }
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl font-bold text-slate-800 outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  {/* TOTAL PARKING SPACES */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">
                      Total Spaces
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={newZone.rows * newZone.cols}
                      onChange={(e) => {
                        // If total slots changed manually, try rebalancing rows proportionally
                        const newTotal = Number(e.target.value);
                        const currentTotal = newZone.rows * newZone.cols;

                        // Adjust columns first (preserve ratio roughly)
                        let ratio = newTotal / currentTotal;
                        const newCols = Math.max(1, Math.round(newZone.cols * Math.sqrt(ratio)));
                        const newRows = Math.max(1, Math.ceil(newTotal / newCols));

                        setNewZone({ ...newZone, rows: newRows, cols: newCols });
                      }}
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                </div>

              </div>

              <div className="pt-4 flex gap-4">
                <button onClick={resetZoneForm} className="flex-1 py-5 bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-2xl font-black text-lg transition-all active:scale-[0.98]">Cancel</button>
                <button onClick={handleSaveZone} disabled={!newZone.name.trim()} className="flex-1 py-5 bg-primary hover:bg-primary/90 text-white rounded-2xl font-black text-lg transition-all shadow-xl shadow-primary/20 active:scale-[0.98] disabled:opacity-50">
                  {editingZone ? 'Update Zone' : 'Create Zone'}
                </button>
              </div>
            </div>

            <div className="flex-1 bg-gradient-to-br from-primary to-cyan-500 p-10 text-white flex flex-col relative overflow-hidden">
              <Map size={200} className="absolute -right-12 -bottom-12 opacity-10 pointer-events-none" />
              <div className="mb-auto relative z-10">
                <span className="text-blue-100 text-[10px] font-black uppercase tracking-[0.3em]">Configuration</span>
                <h1 className="text-5xl font-black tracking-tighter mt-2 leading-tight">{newZone.name || "New Zone"}</h1>
              </div>
              <div className="space-y-4 text-sm font-medium mt-auto relative z-10 border-t border-white/20 pt-6">
                  <div className="flex items-center gap-3 opacity-90"><div className="w-2 h-2 rounded-full bg-white"></div><span>Capacity: {newZone.rows * newZone.cols} slots</span></div>
                  <div className="flex items-center gap-3 opacity-90"><div className="w-2 h-2 rounded-full bg-white"></div><span>Type: {newZone.vehicleType}</span></div>
              </div>
            </div>
          </div>
        </Modal>

        {/* --- MODAL: Reserve Slot --- */}
        <Modal isOpen={showReserveModal} onClose={() => { setShowReserveModal(false); setSelectedDays([]); setReserveForm(defaultReserveForm); setIsAutofilling(false); setAutofillSuccess(false); }} size="wide">
          <div className="flex flex-col md:flex-row min-h-[600px]">
            <div className="flex-[1.4] p-10 lg:p-12 space-y-8 flex flex-col bg-white">
              <div>
                <h2 className="text-3xl font-black text-slate-900 tracking-tight">Booking Form</h2>
                <p className="text-slate-500 text-sm mt-1 font-medium">Assign a driver and schedule to this space.</p>
              </div>

              <div className="space-y-6 flex-grow">
                <div className="grid grid-cols-3 gap-6">
                  <div className="space-y-2 relative">
                    <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary ml-1">Plate Number</label>
                    <div className="relative">
                      <input type="text" placeholder="ADD PLATE" value={reserveForm.plateNumber} onChange={(e) => setReserveForm({ ...reserveForm, plateNumber: e.target.value.toUpperCase().replace(/\s+/g, '') })} className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-primary/20 outline-none transition-all font-mono font-bold uppercase text-slate-900" />
                      <div className="absolute right-4 top-4 transition-opacity duration-300">
                        {isAutofilling && <Loader2 className="w-5 h-5 text-primary animate-spin" />}
                        {autofillSuccess && <CheckCircle2 className="w-5 h-5 text-emerald-500 animate-in zoom-in" />}
                      </div>
                    </div>
                  </div>

                  <div className="col-span-2 space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary ml-1">Driver Name</label>
                    <input type="text" placeholder="Add name" value={reserveForm.name} onChange={(e) => setReserveForm({ ...reserveForm, name: e.target.value })} className={getAutoFillClass("w-full px-5 py-4 border rounded-2xl transition-all duration-500 outline-none font-bold")} />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Brand</label>
                    <input type="text" placeholder="e.g. Toyota" value={reserveForm.brand} onChange={(e) => setReserveForm({...reserveForm, brand: e.target.value})} className={getAutoFillClass("w-full px-4 py-3 border rounded-xl text-sm transition-all duration-500 outline-none font-bold")} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Model</label>
                    <input type="text" placeholder="e.g. Vios" value={reserveForm.model} onChange={(e) => setReserveForm({...reserveForm, model: e.target.value})} className={getAutoFillClass("w-full px-4 py-3 border rounded-xl text-sm transition-all duration-500 outline-none font-bold")} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Color</label>
                    <input type="text" placeholder="e.g. Red" value={reserveForm.color} onChange={(e) => setReserveForm({...reserveForm, color: e.target.value})} className={getAutoFillClass("w-full px-4 py-3 border rounded-xl text-sm transition-all duration-500 outline-none font-bold")} />
                  </div>
                </div>

                {/* Date/Time Pickers */}
                <div className="bg-slate-50 rounded-3xl border border-slate-100 p-2">
                   <div className="flex p-1 bg-slate-200/50 rounded-2xl gap-1 mb-4">
                      <button type="button" onClick={() => setReserveForm({ ...reserveForm, bookingType: 'one-time', endDate: reserveForm.startDate })} className={`flex-1 py-3 text-xs font-bold rounded-xl transition-all ${reserveForm.bookingType === 'one-time' ? 'bg-white text-primary shadow-sm' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200'}`}>
                        One-time Visit
                      </button>
                      <button type="button" onClick={() => { const end = new Date(reserveForm.startDate); end.setMonth(end.getMonth() + 1); setReserveForm({ ...reserveForm, bookingType: 'monthly', endDate: end.toISOString().split('T')[0] }); }} className={`flex-1 py-3 text-xs font-bold rounded-xl transition-all ${reserveForm.bookingType === 'monthly' ? 'bg-white text-primary shadow-sm' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200'}`}>
                        Monthly Series
                      </button>
                    </div>

                  <div className="p-4 space-y-4">
                    <div className="grid grid-cols-11 gap-4 items-center">
                      <div className={reserveForm.bookingType === 'monthly' ? "col-span-5 space-y-2" : "col-span-11 space-y-2"}>
                        <label className="text-[10px] font-bold uppercase tracking-widest text-primary ml-1">{reserveForm.bookingType === 'monthly' ? 'Start Date' : 'Reservation Date'}</label>
                        <ShadcnDateOnlyPicker value={reserveForm.startDate} onChange={(val) => setReserveForm({ ...reserveForm, startDate: val, endDate: reserveForm.bookingType === 'one-time' ? val : reserveForm.endDate })} placeholder="Select Date" />
                      </div>
                      {reserveForm.bookingType === 'monthly' && (
                        <>
                          <div className="col-span-1 text-center pt-5 text-slate-300 font-bold text-xs uppercase">To</div>
                          <div className="col-span-5 space-y-2">
                            <label className="text-[10px] font-bold uppercase tracking-widest text-primary ml-1">End Date</label>
                            <ShadcnDateOnlyPicker value={reserveForm.endDate} onChange={(val: string) => setReserveForm({ ...reserveForm, endDate: val })} placeholder="Select End Date" />
                          </div>
                        </>
                      )}
                    </div>
                    <div className="grid grid-cols-11 gap-4 items-center">
                      <div className="col-span-5 space-y-2">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500 ml-1">Daily Entry</label>
                        <TimePickerStringDropdown value={reserveForm.startTime} onChange={(val: string) => setReserveForm({ ...reserveForm, startTime: val })} />
                      </div>
                      <div className="col-span-1 text-center pt-5 text-slate-300 font-bold text-xs uppercase">To</div>
                      <div className="col-span-5 space-y-2">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500 ml-1">Daily Departure</label>
                        <TimePickerStringDropdown value={reserveForm.endTime} onChange={(val: string) => setReserveForm({ ...reserveForm, endTime: val })} />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Additional Notes</label>
                  <Textarea placeholder="Add guest names, VIP status, or specific instructions..." value={reserveForm.schedule} onChange={(e) => setReserveForm({ ...reserveForm, schedule: e.target.value })} className="font-medium" />
                </div>
              </div>

              <div className="pt-4">
                <button onClick={handleReserve} className="w-full py-5 bg-primary hover:bg-primary/90 text-white rounded-2xl font-black text-lg transition-all shadow-xl shadow-primary/20 active:scale-[0.98] flex items-center justify-center gap-2">
                  <ShieldCheck size={20}/> Confirm Booking
                </button>
              </div>
            </div>

            <div className="flex-1 bg-gradient-to-br from-primary via-blue-500 to-cyan-500 p-10 text-white flex flex-col relative overflow-hidden">
              <CalendarIcon size={200} className="absolute -right-12 -bottom-12 opacity-10 rotate-12 pointer-events-none" />
              <div className="mb-auto relative z-10">
                <span className="text-blue-100 text-[10px] font-black uppercase tracking-[0.3em]">Reserving Bay</span>
                <h1 className="text-7xl font-black tracking-tighter mt-2">{reserveSlot?.id || "N/A"}</h1>
              </div>

              <div className="space-y-6 pt-8 border-t border-white/10 relative z-10">
                {reserveForm.bookingType === 'monthly' && (
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-blue-100 mb-4">Repeat Weekly On</p>
                    <div className="flex flex-wrap gap-2">
                      {daysOfWeek.map((day) => (
                        <button key={day.id} type="button" onClick={() => toggleDay(day.id)} className={`w-10 h-10 rounded-xl border-2 flex items-center justify-center text-[11px] font-black transition-all ${selectedDays.includes(day.id) ? 'bg-white text-primary border-white shadow-lg scale-110' : 'border-white/20 text-white hover:border-white/50'}`}>
                          {day.label.charAt(0)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div className="space-y-4 text-sm font-medium">
                  <div className="flex items-center gap-3 opacity-90"><div className="w-2 h-2 rounded-full bg-cyan-300"></div><span>Bay Blocked During Times</span></div>
                  <div className="flex items-center gap-3 opacity-90"><div className="w-2 h-2 rounded-full bg-cyan-300"></div><span>LPR Pre-authorized</span></div>
                </div>
              </div>

              <button onClick={() => { setShowReserveModal(false); setSelectedDays([]); setReserveForm(defaultReserveForm); setIsAutofilling(false); setAutofillSuccess(false); }} className="mt-12 text-blue-100/50 hover:text-white font-bold text-xs transition-colors relative z-10 text-left">
                Discard Form and Close
              </button>
            </div>
          </div>
        </Modal>

        {/* --- MODAL: Reservation Details --- */}
        <Modal isOpen={showReservationModal} onClose={() => setShowReservationModal(false)} size="wide">
          {selectedReservation && (
            <div className="flex flex-col md:flex-row min-h-[500px]">
              <div className="flex-[1.4] p-10 lg:p-12 space-y-8 flex flex-col bg-white">
                <div>
                  <h2 className="text-3xl font-black text-orange-600 tracking-tight">Reservation Intel</h2>
                  <p className="text-slate-500 text-sm mt-1 font-medium">Information for this booked space.</p>
                </div>

                <div className="space-y-6 flex-grow">
                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 ml-1">Plate Number</label>
                      <div className="w-full px-5 py-4 bg-orange-50 border border-orange-100 rounded-2xl font-mono font-bold uppercase text-slate-900">
                        {selectedReservation.plateNumber || selectedReservation.plate_number || 'N/A'}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 ml-1">Driver Name</label>
                      <div className="w-full px-5 py-4 bg-orange-50 border border-orange-100 rounded-2xl font-medium text-slate-900 font-bold">
                        {selectedReservation.name || selectedReservation.driver_name || 'N/A'}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Type</label>
                      <div className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm text-slate-700 font-bold">
                        {selectedReservation.vehicleType || selectedReservation.vehicle_type || 'N/A'}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Brand & Model</label>
                      <div className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm text-slate-700 font-bold">
                        {selectedReservation.brand || 'Unknown'} {selectedReservation.model}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Color</label>
                      <div className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm text-slate-700 font-bold">
                        {selectedReservation.color || 'Unknown'}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-6 items-center bg-slate-50 p-6 rounded-[2rem] border border-slate-100">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Arrival Time</label>
                      <div className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl flex flex-col">
                        {selectedReservation.start_at || selectedReservation.start ? (
                          <>
                            <span className="text-sm font-bold text-slate-900">
                              {new Date(selectedReservation.start_at || selectedReservation.start).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                            </span>
                            <span className="text-xs text-orange-600 font-bold">
                              {new Date(selectedReservation.start_at || selectedReservation.start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </>
                        ) : <span className="text-sm text-slate-400">N/A</span>}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Departure Time</label>
                      <div className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl flex flex-col">
                        {selectedReservation.end_at || selectedReservation.end ? (
                          <>
                            <span className="text-sm font-bold text-slate-900">
                              {new Date(selectedReservation.end_at || selectedReservation.end).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                            </span>
                            <span className="text-xs text-orange-600 font-bold">
                              {new Date(selectedReservation.end_at || selectedReservation.end).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </>
                        ) : <span className="text-sm text-slate-400">N/A</span>}
                      </div>
                    </div>
                  </div>
                  
                  {selectedReservation.schedule && selectedReservation.schedule.trim() !== '' && (
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Notes</label>
                      <div className="w-full px-5 py-4 border border-slate-200 rounded-2xl text-sm text-slate-700 font-medium">
                        {selectedReservation.schedule}
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-4 flex gap-4">
                  <button onClick={() => setShowCancelConfirmModal(true)} className="flex-1 py-5 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-2xl font-black text-lg transition-all shadow-sm active:scale-[0.98]">Cancel Booking</button>
                  <button onClick={() => setShowReservationModal(false)} className="flex-1 py-5 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-black text-lg transition-all shadow-xl active:scale-[0.98]">Close Window</button>
                </div>
              </div>

              <div className="flex-1 bg-gradient-to-br from-orange-400 to-orange-600 p-10 text-white flex flex-col relative overflow-hidden">
                <CalendarIcon size={200} className="absolute -right-12 -bottom-12 opacity-10 rotate-12 pointer-events-none" />
                <div className="mb-auto relative z-10">
                  <span className="text-orange-100 text-[10px] font-black uppercase tracking-[0.3em]">Reserved Bay</span>
                  <h1 className="text-7xl font-black tracking-tighter mt-2">{selectedReservation.slotId || selectedReservation.space_code || "N/A"}</h1>
                </div>
                
                <div className="space-y-4 text-sm font-medium mt-auto relative z-10 border-t border-white/20 pt-6">
                  <div className="flex items-center gap-3 opacity-90"><div className="w-2 h-2 rounded-full bg-white"></div><span>Status: Booked</span></div>
                  <div className="flex items-center gap-3 opacity-90"><div className="w-2 h-2 rounded-full bg-white"></div><span>LPR Pre-authorized</span></div>
                </div>
              </div>
            </div>
          )}
        </Modal>

        {/* --- MODAL: Confirm Cancel --- */}
        <Modal isOpen={showCancelConfirmModal} onClose={() => setShowCancelConfirmModal(false)}>
          <div className="text-center p-8 bg-white rounded-3xl max-w-sm mx-auto">
            <div className="flex items-center justify-center w-20 h-20 mx-auto mb-6 bg-rose-50 rounded-full border border-rose-100"><AlertCircle className="text-rose-500" size={40} /></div>
            <h2 className="text-2xl font-black text-slate-900 mb-3 tracking-tight">Cancel Reservation?</h2>
            <p className="text-slate-500 text-sm mb-8 font-medium">Are you sure you want to cancel this booking? The slot will become available immediately.</p>
            <div className="flex gap-4">
              <button onClick={() => setShowCancelConfirmModal(false)} className="flex-1 px-4 py-4 bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-xl transition-all font-bold">Nevermind</button>
              <button onClick={confirmCancelReservation} className="flex-1 px-4 py-4 bg-rose-600 hover:bg-rose-700 text-white rounded-xl transition-all shadow-md shadow-rose-200 font-bold">Yes, Cancel</button>
            </div>
          </div>
        </Modal>

        {/* --- MODAL: Error --- */}
        <Modal isOpen={showErrorModal} onClose={() => setShowErrorModal(false)}>
          <div className="text-center p-8 bg-white rounded-3xl max-w-sm mx-auto">
            <div className="flex items-center justify-center w-20 h-20 mx-auto mb-6 bg-red-50 rounded-full border border-red-100">
              <AlertCircle className="text-red-500" size={40} />
            </div>
            <h2 className="text-2xl font-black text-slate-900 mb-3 tracking-tight">Action Failed</h2>
            <div className="bg-red-50 p-4 rounded-xl border border-red-100 mb-8 text-left">
              <p className="text-red-600 text-sm font-bold">{errorMessage}</p>
            </div>
            <button onClick={() => setShowErrorModal(false)} className="w-full bg-slate-900 hover:bg-slate-800 text-white font-black h-14 rounded-xl text-lg transition-all active:scale-[0.98]">
              Acknowledge
            </button>
          </div>
        </Modal>

      </PageWrapper>
    </Layout>
  );
};

export default ParkingMap;