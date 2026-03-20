import * as React from "react";
import { useState, useEffect, useRef } from 'react';
import Layout from '../../components/Layout';
import { Car, Motorbike, Truck, Van, Plus, Settings2, Map, Clock, AlertCircle, Calendar as CalendarIcon, Loader2, CheckCircle2, ChevronDown } from 'lucide-react';
import { useParking, type VehicleType, type Slot, type Reservation } from '../../context/ParkingContext';
import { motion } from "framer-motion";
import PageWrapper from '../../components/PageWrapper';
import Modal from '../../components/Modal';
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";



function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-16 w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-base transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
        className
      )}
      {...props}
    />
  )
}

const containerVariants = { hidden: {}, show: { transition: { staggerChildren: 0.03 } } };
const slotVariants: Variants = { 
  hidden: { opacity: 0, scale: 0.6, y: 10 }, 
  show: { 
    opacity: 1, 
    scale: 1, 
    y: 0, 
    transition: { type: "spring", stiffness: 300, damping: 18 } 
  } 
};

const normalizeId = (id: string | number | undefined | null) => {
  if (!id) return '';
  return String(id).toLowerCase().replace(/[-_ ]/g, '').replace(/0+(?=\d)/g, ''); 
};

  // HELPER: Get a Timezone-Safe Local Date String (YYYY-MM-DD)
  const getLocalDateString = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

// --- Custom AM/PM Dropdown Time Picker ---
const TimePickerStringDropdown = ({ value, onChange }: { value: string, onChange: (v: string) => void }) => {
  const [isOpen, setIsOpen] = useState(false);
  const timeRef = useRef<HTMLDivElement>(null);
  const hours = Array.from({ length: 24 }).map((_, i) => i.toString().padStart(2, '0') + ":00");

  const format12H = (t24: string) => {
    if (!t24) return '';
    const [h, m] = t24.split(':');
    const val = parseInt(h, 10);
    const ampm = val >= 12 ? 'PM' : 'AM';
    const displayH = val % 12 || 12;
    return `${displayH}:${m} ${ampm}`;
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
      {isOpen && (
        <div className="absolute z-50 mt-1 w-full bg-white border border-slate-200 shadow-lg rounded-xl max-h-48 overflow-y-auto py-1 animate-in fade-in">
          {hours.map(time => (
            <button key={time} type="button" onClick={() => { onChange(time); setIsOpen(false); }} className={`w-full text-left px-4 py-2 text-sm hover:bg-slate-50 transition-colors ${time === value ? 'bg-blue-50 text-blue-700 font-bold' : 'text-slate-700'}`}>
              {format12H(time)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const ShadcnDateOnlyPicker = ({ value, onChange, placeholder }: { value: string, onChange: (v: string) => void, placeholder: string }) => {
  const dateObj = value ? new Date(value + 'T12:00:00') : undefined;

  const handleDateSelect = (newDate: Date | undefined) => {
    if (!newDate || isNaN(newDate.getTime())) return;
    const offset = newDate.getTimezoneOffset() * 60000;
    const localDateStr = new Date(newDate.getTime() - offset).toISOString().split('T')[0];
    onChange(localDateStr);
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

const ParkingMap = () => {
  const defaultReserveForm = {
    name: '', plateNumber: '', vehicleType: 'Car', brand: '', model: '', color: '', schedule: '', 
    bookingType: 'one-time',
    startDate: new Date().toISOString().split('T')[0], 
    endDate: new Date().toISOString().split('T')[0],
    startTime: '09:00',
    endTime: '17:00'
  };

  const [showReservationModal, setShowReservationModal] = useState(false);
  const [selectedReservation, setSelectedReservation] = useState<any | null>(null);
  const [showReserveModal, setShowReserveModal] = useState(false);
  const [reserveSlot, setReserveSlot] = useState<any | null>(null);
  const [reserveForm, setReserveForm] = useState(defaultReserveForm);
  const [currentTime, setCurrentTime] = useState(new Date());
  
  const [isAutofilling, setIsAutofilling] = useState(false);
  const [autofillSuccess, setAutofillSuccess] = useState(false);
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showCancelConfirmModal, setShowCancelConfirmModal] = useState(false);

  const daysOfWeek = [{ id: 1, label: 'Mon' }, { id: 2, label: 'Tue' }, { id: 3, label: 'Wed' }, { id: 4, label: 'Thu' }, { id: 5, label: 'Fri' }, { id: 6, label: 'Sat' }, { id: 0, label: 'Sun' }];

  const toggleDay = (dayId: number) => setSelectedDays(prev => prev.includes(dayId) ? prev.filter(d => d !== dayId) : [...prev, dayId]);
  const displayError = (msg: string) => { setErrorMessage(msg); setShowErrorModal(true); };

  const resetZoneForm = () => {
    setEditingZone(null);
    setNewZone({ name: '', vehicleType: 'Car', rows: 4, cols: 5 });
    setShowCreateZoneModal(false);
  };

  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 15000);
    return () => clearInterval(interval);
  }, []);

  const { slots, zones, parkedVehicles, createZone, updateZone, updateSlotStatus, reservations, refreshParkingData } = useParking();

  // --- Dynamic Map Status Evaluator (Simplified DB-Driven Logic) ---
  const getDynamicSlotStatus = (slot: Slot) => {
    // 1. PHYSICAL DB STATUS (Priority #1)
    const dbStatus = slot.status?.toLowerCase().trim();
    
    if (dbStatus === 'occupied') return 'occupied'; 
    if (dbStatus === 'maintenance') return 'maintenance'; 
    if (dbStatus === 'reserved') return 'reserved'; 

    // 2. YELLOW LOGIC (Priority #2)
    // We need to match the Slot to the Reservation using ANY available ID
    const slotIdStr = normalizeId(slot.id); // e.g., "c101"
    
    if (Array.isArray(reservations)) {
      const isBookedForToday = (reservations as Reservation[]).some(r => {

        
        // Robust matching checklist:
        const matchByCode = normalizeId(r.space_code) === slotIdStr || normalizeId(r.slotId) === slotIdStr;
        const matchById = r.space_id && slot.id && String(r.space_id) === String(slot.id);

        const rStatus = r.status?.toLowerCase().trim();

        if ((matchByCode || matchById) && rStatus === 'active') {
          const rStart = new Date((r.start_at || r.start || "") as string);
          
          // Use the manual date part comparison for Philippines Timezone safety
          const isToday = rStart.getFullYear() === currentTime.getFullYear() &&
                          rStart.getMonth() === currentTime.getMonth() &&
                          rStart.getDate() === currentTime.getDate();
          
          return isToday;
        }
        return false;
      });

      if (isBookedForToday) {
        return 'upcoming'; // Turns Yellow
      }
    }

    return 'available';
  };

  useEffect(() => {
    if (showReservationModal && selectedReservation) {
      const currentId = selectedReservation.reservation_id || selectedReservation.id;
      const stillActive = reservations.some(r => 
        (r.reservation_id || r.id) === currentId && r.status?.toLowerCase() === 'active'
      );
      if (!stillActive) {
        setShowReservationModal(false);
        setSelectedReservation(null);
      }
    }
  }, [reservations, showReservationModal, selectedReservation]);

  // --- Live Auto-Fill (Debounced) ---
  useEffect(() => {
    const plate = reserveForm.plateNumber?.trim().toUpperCase() || '';
    if (plate.length < 4 || !showReserveModal) { setAutofillSuccess(false); return; }
    
    const timer = setTimeout(async () => {
      setIsAutofilling(true); setAutofillSuccess(false);

      const localMatch = parkedVehicles?.find(v => normalizeId(v.plateNumber) === normalizeId(plate)) || 
                         reservations?.find(r => normalizeId(r.plateNumber || r.plate_number) === normalizeId(plate));
      
      if (localMatch && (localMatch.brand || localMatch.model)) {
        setReserveForm(prev => ({ ...prev, brand: localMatch.brand || prev.brand, model: localMatch.model || prev.model, color: localMatch.color || prev.color, name: localMatch.name || localMatch.driver_name || prev.name, vehicleType: localMatch.vehicleType || localMatch.vehicle_type || prev.vehicleType }));
        setIsAutofilling(false); setAutofillSuccess(true); setTimeout(() => setAutofillSuccess(false), 2500); 
        return;
      }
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


  const handleReserve = async () => {
      if (!reserveSlot) return;
      const plateToSave = reserveForm.plateNumber.trim().toUpperCase();
      if (!plateToSave) return displayError("Plate Number is required.");

      const startD = new Date(reserveForm.startDate + 'T00:00:00');
      const endD = new Date(reserveForm.endDate + 'T00:00:00');
      const [sH, sM] = reserveForm.startTime.split(':').map(Number);
      const [eH, eM] = reserveForm.endTime.split(':').map(Number);

      // Generate a unique Series ID for this batch
      const series_id = reserveForm.bookingType === 'monthly' ? `SERIES-${Date.now()}-${Math.floor(Math.random() * 1000)}`: null;

      const dates = [];
      const current = new Date(startD);

      while (current <= endD) {
        const day = current.getDay();
        if (selectedDays.length === 0 || selectedDays.includes(day)) {
          const s = new Date(current);
          s.setHours(sH, sM, 0, 0);
          const e = new Date(current);
          e.setHours(eH, eM, 0, 0);
          if (e <= s) e.setDate(e.getDate() + 1);

          dates.push({ start_at: s.toISOString(), end_at: e.toISOString() });
        }
        current.setDate(current.getDate() + 1);
      }

      if (dates.length === 0) return displayError("No valid days selected.");

      try {
        const token = sessionStorage.getItem('token');
        // CHANGE: Send to /api/reservations/bulk
        const res = await fetch('/api/reservations/bulk', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({
            dates,
            series_id,
            booking_type: reserveForm.bookingType,
            lot_id: reserveSlot.lot_id,
            space_code: reserveSlot.id,
            plate_number: plateToSave,
            name: reserveForm.name,
            vehicle_type: reserveForm.vehicleType,
            brand: reserveForm.brand,
            model: reserveForm.model,
            color: reserveForm.color,
            notes: reserveForm.schedule
          }),
        });

        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || 'Failed to save reservations');
        }

        refreshParkingData();
        setShowReserveModal(false);
        setReserveForm(defaultReserveForm);
        setSelectedDays([]);
      } catch (err: any) {
        displayError(err.message);
      }
  };

  const handleCancelClick = () => setShowCancelConfirmModal(true);
  const confirmCancelReservation = async () => {
    if (!selectedReservation || (!selectedReservation.reservation_id && !selectedReservation.id)) return;
    try {
      const resId = selectedReservation.reservation_id || selectedReservation.id;
      const res = await fetch(`/api/reservations/${resId}/cancel`, { method: 'PATCH', headers: { 'Authorization': `Bearer ${sessionStorage.getItem('token')}` }});
      if (!res.ok) { const err = await res.json().catch(() => ({ error: 'Server error' })); return displayError(`Failed to cancel: ${err.error}`); }
      
      setShowCancelConfirmModal(false); setShowReservationModal(false); setSelectedReservation(null); setReserveForm(defaultReserveForm); 
      updateSlotStatus(selectedReservation.slotId || selectedReservation.space_code, 'available'); 
      refreshParkingData(); 
    } catch (err) { displayError('A network error occurred while attempting to cancel.'); setShowCancelConfirmModal(false); }
  };

  const [editingZone, setEditingZone] = useState<any | null>(null);
  const [filterVehicle, setFilterVehicle] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const [currentLevel, setCurrentLevel] = useState(1);
  const [selectedSlotInfo, setSelectedSlotInfo] = useState<any | null>(null);
  const [showSlotModal, setShowSlotModal] = useState(false);

  useEffect(() => {
    try { refreshParkingData(); } catch {}
    const id = setInterval(() => { try { refreshParkingData(); } catch {} }, 5000);
    return () => clearInterval(id);
  }, [refreshParkingData]);

  const [showCreateZoneModal, setShowCreateZoneModal] = useState(false);
  const [newZone, setNewZone] = useState({ name: '', vehicleType: 'Car', rows: 4, cols: 5 });

  const getVehicleBySlot = (slotId: string) => parkedVehicles.find((v) => normalizeId(v.slot) === normalizeId(slotId));


  const handleSlotClick = (slot: Slot) => {
    const dynamicStatus = getDynamicSlotStatus(slot);
    const sId = normalizeId(slot.id);
    const now = new Date();

        // ========================
        // 1. OCCUPIED SLOT HANDLER 
        // ========================
        if (dynamicStatus === 'occupied') {
          const sId = normalizeId(slot.id);
          const now = new Date();

          // A. Find the specific session that is CURRENTLY checked in today
          const activeSession = (reservations as any[])?.find(r => {
            if (!r) return false;
            const m = normalizeId(r.space_id) === sId || normalizeId(r.space_code) === sId || normalizeId(r.slotId) === sId;
            const status = (r.status || '').toLowerCase().trim();
            
            // Safety check for date: 
            const rStartStr = r.start_at || r.start;
            if (!rStartStr) return false;

            const rStart = new Date(rStartStr);
            const isToday = !isNaN(rStart.getTime()) && rStart.toDateString() === now.toDateString();

            return m && status === 'checkedin' && isToday;
          });

          // B. Fallback to manual walk-in data
          const localWalkIn = (parkedVehicles as any[])?.find(v => 
            v && (normalizeId(v.slot) === sId || normalizeId(v.space_code) === sId || normalizeId(v.space_id) === sId)
          );

          // determine display details safely
          const plate = activeSession?.plate_number || activeSession?.plateNumber || localWalkIn?.plateNumber || localWalkIn?.plate_number || 'N/A';
          const driverName = activeSession?.name || activeSession?.driver_name || localWalkIn?.name || localWalkIn?.driver_name || 'Unknown Guest';

          setSelectedSlotInfo({
            ...slot,
            vehicleType: activeSession?.vehicle_type || activeSession?.vehicleType || localWalkIn?.vehicleType || slot.vehicleType || 'Car',
            vehicle: {
              plateNumber: plate,
              entryTime: localWalkIn?.entry_time || localWalkIn?.entryTime || activeSession?.start_at || activeSession?.start || null,
              brand: activeSession?.brand || localWalkIn?.brand || 'Unknown',
              model: activeSession?.model || localWalkIn?.model || 'Unknown',
              color: activeSession?.color || localWalkIn?.color || 'Unknown',
              name: driverName,
            }
          });

          setShowSlotModal(true);

          // Fetch background details only if plate is valid
          if (plate && plate !== 'N/A') {
            const token = sessionStorage.getItem('token');
            fetch(`/api/vehicles?plate=${encodeURIComponent(plate)}`, { headers: { 'Authorization': `Bearer ${token}` } })
              .then(r => r.ok ? r.json() : null)
              .then(data => {
                if (!data) return;
                const vData = Array.isArray(data) ? data[0] : data;
                if (vData) {
                  setSelectedSlotInfo((prev: any) => prev ? ({
                    ...prev,
                    vehicle: { 
                      ...prev.vehicle, 
                      brand: vData.brand || prev.vehicle.brand, 
                      model: vData.model || prev.vehicle.model, 
                      color: vData.color || prev.vehicle.color, 
                      name: vData.name || vData.driver_name || prev.vehicle.name 
                    }
                  }) : null);
                }
              }).catch(() => {});
          }
          return;
        }

        // ==========================================
        // 2. RESERVED & UPCOMING SLOT HANDLER
        // ==========================================
        if (dynamicStatus === 'reserved' || dynamicStatus === 'upcoming') {
            const todayRes = (reservations as any[])?.find(r => {
              const matchId = normalizeId(r.space_id) === sId || normalizeId(r.space_code) === sId;
              const rStart = new Date((r.start_at || r.start) as string);
              
              return matchId && 
                    r.status?.toLowerCase() === 'active' &&
                    !isNaN(rStart.getTime()) && // Ensure date is valid
                    rStart.toDateString() === now.toDateString();
            });

            if (todayRes) {
              setSelectedReservation(todayRes);
              setShowReservationModal(true);
            } else {
              const upcoming = (reservations as any[])
                ?.filter(r => {
                  const matchId = normalizeId(r.space_id) === sId || normalizeId(r.space_code) === sId;
                  const rStart = new Date((r.start_at || r.start) as string);
                  return matchId && r.status?.toLowerCase() === 'active' && rStart >= now;
                })
                .sort((a, b) => new Date(a.start_at || a.start).getTime() - new Date(b.start_at || b.start).getTime())[0];

              if (upcoming) {
                setSelectedReservation(upcoming);
                setShowReservationModal(true);
              } else {
                displayError("No active reservation found for this slot.");
              }
            }
          }


        // ==========================================
        // 3. AVAILABLE SLOT HANDLER
        // ==========================================
        if (dynamicStatus === 'available') {
          const todayString = getLocalDateString(new Date()); 
          setReserveSlot(slot);
          setReserveForm({ 
            ...defaultReserveForm, 
            startDate: todayString,
            endDate: todayString,
            vehicleType: slot.vehicleType || defaultReserveForm.vehicleType 
          });
          setShowReserveModal(true);
        }
    };

  const getZoneSlots = (zone: string) => {
    return slots.filter((slot) => {
      const zoneMatch = slot.zone === zone;
      const vehicleMatch = filterVehicle === "All" || slot.vehicleType === filterVehicle;
      const dynamicStatus = getDynamicSlotStatus(slot);
      const statusMatch = filterStatus === "All" || dynamicStatus === filterStatus || (filterStatus === 'reserved' && dynamicStatus === 'upcoming');
      return zoneMatch && vehicleMatch && statusMatch;
    });
  };

  const getSlotStatusColor = (status: string) => {
    switch (status) {
      case 'available':   return 'bg-green-500 hover:bg-green-600';
      case 'occupied':    return 'bg-red-500 hover:bg-red-600';
      case 'reserved':    return 'bg-orange-500 hover:bg-orange-600';
      case 'upcoming':    return 'bg-yellow-400 hover:bg-yellow-500 text-slate-800'; 
      case 'maintenance': return 'bg-gray-700 hover:bg-gray-800';
      default:            return 'bg-gray-300';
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

  const handleSaveZone = async () => {
    try {
      const zoneName = newZone.name.trim();
      if (!zoneName) return displayError("Please provide a name for the zone.");

      if (editingZone) {
        await updateZone(editingZone.id, newZone.vehicleType as VehicleType, newZone.rows, newZone.cols, zoneName);
      } else {
        const typeLetterMap: Record<string, string> = { Motorcycle: 'M', Car: 'C', Van: 'V', Truck: 'T' };
        const typeLetter = typeLetterMap[newZone.vehicleType] || 'Z';
        
        const existingNums = zones
          .filter(z => String(z.id).toUpperCase().startsWith(typeLetter))
          .map(z => {
             const match = String(z.id).match(/\d+/);
             return match ? Number(match[0]) : 0;
          });
          
        const nextNum = (existingNums.length ? Math.max(...existingNums) : 0) + 1;
        const safeZoneId = `${typeLetter}${nextNum}`.toUpperCase();

        await createZone(safeZoneId, newZone.vehicleType as VehicleType, newZone.rows, newZone.cols, zoneName);
      }

      resetZoneForm();
      refreshParkingData(); 
    } catch (err: any) {
      displayError(err.message || "An error occurred while saving the zone.");
    }
  };

  const getAutoFillClass = (baseClass: string) => autofillSuccess ? `${baseClass} bg-green-50 border-green-400 ring-2 ring-green-100 text-green-900` : `${baseClass} bg-white border-slate-200 focus:ring-2 focus:ring-blue-500/20 text-slate-900`;

  return (
    <Layout>
      <Breadcrumb className="mb-4">
          <BreadcrumbList className="text-sm">
            <BreadcrumbItem><BreadcrumbLink href="/dashboard" className="text-blue-500/80 hover:text-blue-600 transition-colors">Dashboard</BreadcrumbLink></BreadcrumbItem>
            <BreadcrumbSeparator className="text-blue-600" />
            <BreadcrumbItem><BreadcrumbPage className="font-medium text-blue-600">Parking Map</BreadcrumbPage></BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      <PageWrapper>
        <div className="w-full-7xl mx-auto">
          
          {/* Header */}
          <div className="mb-8 flex items-center gap-4">
            <div className="p-3 bg-gradient-to-br from-teal-500 to-cyan-600 rounded-xl shadow-md">
              <Map className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-1">Parking Map</h1>
              <p className="text-gray-600">Visual layout of all parking spaces</p>
            </div>
            
            <div className="ml-auto flex items-center gap-3">
              <div className="flex items-center gap-3 bg-gradient-to-br from-blue-50 to-white px-4 h-11 rounded-lg border border-blue-200 shadow-md">
                <Clock className="text-blue-600" size={18} />
                <span className="font-mono font-bold bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">
                  {currentTime.toLocaleTimeString()}
                </span>
              </div>
            </div>
          </div>

          {/* Legend + Create Zone */}
          <div className="flex items-center justify-between mb-6">
            <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-200 flex-grow">
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2"><div className="w-4 h-4 bg-green-500 rounded"></div><span className="text-sm text-gray-700">Available</span></div>
                <div className="flex items-center gap-2"><div className="w-4 h-4 bg-red-500 rounded"></div><span className="text-sm text-gray-700">Occupied</span></div>
                <div className="flex items-center gap-2"><div className="w-4 h-4 bg-yellow-400 rounded"></div><span className="text-sm text-gray-700">Upcoming</span></div>
                <div className="flex items-center gap-2"><div className="w-4 h-4 bg-orange-500 rounded"></div><span className="text-sm text-gray-700">Reserved</span></div>
                <div className="flex items-center gap-2"><div className="w-4 h-4 bg-gray-700 rounded"></div><span className="text-sm text-gray-700">Maintenance</span></div>
              </div>
            </div>
            <motion.button 
               whileHover={{ scale: 1.05 }} 
               whileTap={{ scale: 0.95 }} 
               onClick={() => {
                  setEditingZone(null);
                  setNewZone({ name: '', vehicleType: 'Car', rows: 4, cols: 5 });
                  setShowCreateZoneModal(true);
                }} 
               className="ml-6 flex items-center gap-2 px-5 py-3 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors shadow-sm font-medium"
            >
              <Plus size={18} /> Create Zone
            </motion.button>
          </div>

          {/* Level Selector */}
          <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-200 mb-6">
            <div className="flex items-center gap-4">
              {[1].map((level) => (
                <motion.button variants={slotVariants} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} key={level} onClick={() => setCurrentLevel(level)} className={`px-6 py-2 rounded-lg font-medium transition-colors ${currentLevel === level ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
                  Level {level}
                </motion.button>
              ))}
            </div>
          </div>

          {/* Filter Bar */}
          <div className="mb-6 flex gap-4">
            <select value={filterVehicle} onChange={(e) => setFilterVehicle(e.target.value)} className="px-4 py-2 border border-gray-300 rounded-lg bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-gray-900">
              <option value="All">All Vehicles</option><option value="Motorcycle">Motorcycle</option><option value="Car">Car</option><option value="Van">Van</option><option value="Truck">Truck</option>
            </select>
            <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="px-4 py-2 border border-gray-300 rounded-lg bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-gray-900">
              <option value="All">All Status</option><option value="available">Available</option><option value="occupied">Occupied</option><option value="reserved">Reserved</option><option value="maintenance">Maintenance</option>
            </select>
          </div>

          {/* Zones Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {zones.map((zone) => {
              const zoneSlots = getZoneSlots(zone.id);
              const occupied = zoneSlots.filter((s) => getDynamicSlotStatus(s) === 'occupied').length;
              const total = zoneSlots.length;
              if (zoneSlots.length === 0) return null;
              
              return (
                <motion.div key={zone.id} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                  <div className="flex items-center justify-between mb-4">
                    <motion.button whileHover={{ scale: 1.15 }} whileTap={{ scale: 0.95 }} onClick={(e) => { e.stopPropagation(); setEditingZone(zone); setNewZone({ name: zone.name || '', vehicleType: zone.vehicleType || 'Car', rows: zone.rows || 4, cols: zone.cols || 5 }); setShowCreateZoneModal(true); }} className="text-sm px-3 py-1 cursor-pointer text-gray-500 hover:text-gray-900 transition-colors">
                      <Settings2 size={18} />
                    </motion.button>
                    <div className="text-center">
                      <h3 className="text-xl font-bold text-gray-900">{zone.name}</h3>
                      <p className="text-sm text-gray-600">{zone.vehicleType}s</p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-gray-900">{occupied}/{total}</p>
                    </div>
                  </div>
                  <motion.div className="grid gap-2" variants={containerVariants} initial="hidden" animate="show" style={{ gridTemplateColumns: `repeat(${zone.cols}, minmax(0, 1fr))` }}>
                    {zoneSlots.map((slot) => {
                      const dynamicStatus = getDynamicSlotStatus(slot);
                      return (
                        <motion.button variants={slotVariants} whileHover={{ scale: dynamicStatus === 'occupied' || dynamicStatus === 'reserved' || dynamicStatus === 'upcoming' ? 1.1 : 1.05 }} whileTap={{ scale: dynamicStatus === 'occupied' || dynamicStatus === 'reserved' || dynamicStatus === 'upcoming' ? 0.95 : 0.95 }} key={slot.id} onClick={() => handleSlotClick(slot)} className={`aspect-square rounded-lg text-white font-medium text-sm transition-colors flex items-center justify-center shadow-sm ${getSlotStatusColor(dynamicStatus)}`} title={`${slot.id} - ${dynamicStatus}`}>
                          {getZoneIcon(zone.vehicleType)}
                        </motion.button>
                      );
                    })}
                  </motion.div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* --- WIDE DESIGN: Occupied Slot Info Modal --- */}
        <Modal 
          isOpen={showSlotModal} 
          onClose={() => setShowSlotModal(false)}
          size="wide"
        >
          <div className="flex flex-col md:flex-row min-h-[400px]">
            {/* LEFT SIDE: MAIN INFO AREA */}
            <div className="flex-[1.4] p-10 lg:p-12 space-y-8 flex flex-col bg-white">
              <div>
                <h2 className="text-3xl font-black text-slate-800 tracking-tight">Active Session</h2>
                <p className="text-slate-400 text-sm mt-1 font-medium">Current details for this parked vehicle.</p>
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
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Vehicle Type</label>
                    <div className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm text-slate-700">
                      {selectedSlotInfo?.vehicleType || 'N/A'}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Brand & Model</label>
                    <div className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm text-slate-700">
                      {selectedSlotInfo?.vehicle?.brand || 'Unknown'} {selectedSlotInfo?.vehicle?.model || ''}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Color</label>
                    <div className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm text-slate-700">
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
                        <span className="text-xs text-blue-600 font-medium">
                          {new Date(selectedSlotInfo.vehicle.entryTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </>
                    ) : (
                      <span className="text-sm text-slate-400 font-bold">N/A</span>
                    )}
                  </div>
                </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Duration</label>
                    <div className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-medium text-blue-600">
                      {(() => {
                        if (!selectedSlotInfo?.vehicle?.entryTime) return 'N/A';
                        const start = new Date(selectedSlotInfo.vehicle.entryTime);
                        const diff = Math.floor((Date.now() - start.getTime()) / 60000);
                        const h = Math.floor(diff / 60);
                        const m = diff % 60;
                        return h > 0 ? `${h}h ${m}m` : m > 0 ? `${m}m` : 'Just now';
                      })()}
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4">
                <button onClick={() => setShowSlotModal(false)} className="w-full py-5 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-black text-lg transition-all shadow-xl active:scale-[0.98]">
                  Close
                </button>
              </div>
            </div>

            {/* RIGHT SIDE: INFO PANEL */}
            <div className="flex-1 bg-gradient-to-br from-slate-800 to-slate-900 p-10 text-white flex flex-col relative overflow-hidden">
              <Car size={200} className="absolute -right-12 -bottom-12 opacity-10 rotate-12 pointer-events-none" />
              <div className="mb-auto relative z-10">
                <span className="text-slate-400 text-[10px] font-black uppercase tracking-[0.3em]">Occupied Slot</span>
                <h1 className="text-7xl font-black tracking-tighter mt-2">{selectedSlotInfo?.id || "N/A"}</h1>
              </div>
              
              <div className="space-y-4 text-sm font-medium mt-auto relative z-10 border-t border-slate-700 pt-6">
                  <div className="flex items-center gap-3 opacity-90"><div className="w-2 h-2 rounded-full bg-red-500"></div><span>Status: Parked</span></div>
                  <div className="flex items-center gap-3 opacity-90"><div className="w-2 h-2 rounded-full bg-slate-500"></div><span>Timer: Running</span></div>
              </div>
            </div>
          </div>
        </Modal>

        {/* --- WIDE DESIGN: Create / Edit Zone Modal --- */}
        <Modal 
          isOpen={showCreateZoneModal} 
          onClose={resetZoneForm}
          size="wide"
        >
          <div className="flex flex-col md:flex-row min-h-[500px]">
            {/* LEFT SIDE: MAIN FORM AREA */}
            <div className="flex-[1.4] p-10 lg:p-12 space-y-8 flex flex-col bg-white">
              <div>
                <h2 className="text-3xl font-black text-slate-800 tracking-tight">{editingZone ? 'Edit Zone' : 'Create New Zone'}</h2>
                <p className="text-slate-400 text-sm mt-1 font-medium">Configure layout and vehicle types for this area.</p>
              </div>

              <div className="space-y-6 flex-grow">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 ml-1">Zone Name</label>
                  <input type="text" value={newZone.name} onChange={(e) => setNewZone({ ...newZone, name: e.target.value })} placeholder="e.g. South Wing" className="w-full px-5 py-4 border border-slate-200 rounded-2xl transition-all outline-none focus:ring-2 focus:ring-blue-500/20" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400 ml-1">Vehicle Type</label>
                  <select value={newZone.vehicleType} onChange={(e) => setNewZone({ ...newZone, vehicleType: e.target.value })} disabled={!!editingZone} className={`w-full px-5 py-4 border border-slate-200 rounded-2xl transition-all outline-none focus:ring-2 focus:ring-blue-500/20 ${editingZone ? 'bg-gray-100 text-gray-600 cursor-not-allowed' : 'bg-white'}`}>
                    <option value="Motorcycle">Motorcycle</option>
                    <option value="Car">Car</option>
                    <option value="Van">Van</option>
                    <option value="Truck">Truck</option>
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
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500/20"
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
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500/20"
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
                <button onClick={resetZoneForm} className="flex-1 py-5 bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-2xl font-black text-lg transition-all active:scale-[0.98]">
                  Cancel
                </button>
                <button onClick={handleSaveZone} disabled={!newZone.name.trim()} className="flex-1 py-5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-lg transition-all shadow-xl shadow-blue-100 active:scale-[0.98] disabled:opacity-50">
                  {editingZone ? 'Update Zone' : 'Create Zone'}
                </button>
              </div>
            </div>

            {/* RIGHT SIDE: INFO PANEL */}
            <div className="flex-1 bg-gradient-to-br from-blue-500 to-cyan-500 p-10 text-white flex flex-col relative overflow-hidden">
              <Map size={200} className="absolute -right-12 -bottom-12 opacity-10 rotate-12 pointer-events-none" />
              <div className="mb-auto relative z-10">
                <span className="text-blue-100 text-[10px] font-black uppercase tracking-[0.3em]">Zone Config</span>
                <h1 className="text-5xl font-black tracking-tighter mt-2 leading-tight">{newZone.name || "New Zone"}</h1>
              </div>
              
              <div className="space-y-4 text-sm font-medium mt-auto relative z-10 border-t border-white/20 pt-6">
                  <div className="flex items-center gap-3 opacity-90"><div className="w-2 h-2 rounded-full bg-white"></div><span>Total Capacity: {newZone.rows * newZone.cols} slots</span></div>
                  <div className="flex items-center gap-3 opacity-90"><div className="w-2 h-2 rounded-full bg-white"></div><span>Type Restriction: {newZone.vehicleType}</span></div>
              </div>
            </div>
          </div>
        </Modal>

        {/* --- WIDE DESIGN: Reserve Slot Modal --- */}
        <Modal 
          isOpen={showReserveModal} 
          onClose={() => { setShowReserveModal(false); setSelectedDays([]); setReserveForm(defaultReserveForm); setIsAutofilling(false); setAutofillSuccess(false); }}
          size="wide"
        >
          <div className="flex flex-col md:flex-row min-h-[600px]">
            {/* LEFT SIDE: MAIN FORM AREA */}
            <div className="flex-[1.4] p-10 lg:p-12 space-y-8 flex flex-col bg-white">
              <div>
                <h2 className="text-3xl font-black text-slate-800 tracking-tight">Booking</h2>
                <p className="text-slate-400 text-sm mt-1 font-medium">Assign a driver and schedule to this space.</p>
              </div>

              <div className="space-y-6 flex-grow">
                <div className="grid grid-cols-3 gap-6">

                  <div className="space-y-2 relative">
                    <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-600 ml-1">Plate Number</label>
                    <div className="relative">
                      <input type="text" placeholder="ADD PLATE" value={reserveForm.plateNumber} onChange={(e) => setReserveForm({ ...reserveForm, plateNumber: e.target.value.toUpperCase().replace(/\s+/g, '') })} className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500/20 outline-none transition-all font-mono font-bold uppercase text-slate-900" />
                      <div className="absolute right-4 top-4 transition-opacity duration-300">
                        {isAutofilling && <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />}
                        {autofillSuccess && <CheckCircle2 className="w-5 h-5 text-green-500 animate-in zoom-in" />}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-600 ml-1">Driver Name</label>
                    <input type="text" placeholder="Add name" value={reserveForm.name} onChange={(e) => setReserveForm({ ...reserveForm, name: e.target.value })} className={getAutoFillClass("w-full px-5 py-4 border rounded-2xl transition-all duration-500 outline-none")} />
                  </div>

                  <div className="space-y-2 mb-6">
                    <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-600 ml-1">
                      Booking Plan
                    </label>
                    <div className="flex p-1 bg-slate-100 rounded-xl gap-1">
                      <button
                        type="button"
                        onClick={() => setReserveForm({ ...reserveForm, bookingType: 'one-time', endDate: reserveForm.startDate })}
                        className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                          reserveForm.bookingType === 'one-time' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                        }`}
                      >
                        One-time Visit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const end = new Date(reserveForm.startDate);
                          end.setMonth(end.getMonth() + 1); 
                          setReserveForm({ 
                            ...reserveForm, 
                            bookingType: 'monthly',
                            endDate: end.toISOString().split('T')[0] 
                          });
                        }}
                        className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all ${
                          reserveForm.bookingType === 'monthly' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                        }`}
                      >
                        Monthly Reservation
                      </button>
                    </div>
                  </div>


                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Brand</label>
                    <input type="text" placeholder="e.g. Toyota" value={reserveForm.brand} onChange={(e) => setReserveForm({...reserveForm, brand: e.target.value})} className={getAutoFillClass("w-full px-4 py-3 border rounded-xl text-sm transition-all duration-500 outline-none")} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Model</label>
                    <input type="text" placeholder="e.g. Vios" value={reserveForm.model} onChange={(e) => setReserveForm({...reserveForm, model: e.target.value})} className={getAutoFillClass("w-full px-4 py-3 border rounded-xl text-sm transition-all duration-500 outline-none")} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Color</label>
                    <input type="text" placeholder="e.g. Red" value={reserveForm.color} onChange={(e) => setReserveForm({...reserveForm, color: e.target.value})} className={getAutoFillClass("w-full px-4 py-3 border rounded-xl text-sm transition-all duration-500 outline-none")} />
                  </div>
                </div>

                <div className="grid grid-cols-11 gap-4 items-center bg-blue-50 p-6 rounded-t-[2rem] border border-blue-100 border-b-0 pb-4">
                  <div className={reserveForm.bookingType === 'monthly' ? "col-span-5 space-y-2" : "col-span-11 space-y-2"}>
                    <label className="text-[10px] font-bold uppercase tracking-widest text-blue-400 ml-1">
                      {reserveForm.bookingType === 'monthly' ? 'Start Date' : 'Reservation Date'}
                    </label>
                    <ShadcnDateOnlyPicker 
                      value={reserveForm.startDate} 
                      onChange={(val) => setReserveForm({ ...reserveForm, startDate: val, endDate: reserveForm.bookingType === 'one-time' ? val : reserveForm.endDate })} 
                      placeholder="Select Date" 
                    />
                  </div>

                  {/* ONLY SHOW "TO" and "END DATE" IF MONTHLY */}
                  {reserveForm.bookingType === 'monthly' && (
                    <>
                      <div className="col-span-1 text-center pt-5 text-blue-300 font-bold text-xs uppercase">To</div>
                      <div className="col-span-5 space-y-2 relative">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-blue-400 ml-1">End Date</label>
                        <ShadcnDateOnlyPicker 
                          value={reserveForm.endDate} 
                          onChange={(val: string) => setReserveForm({ ...reserveForm, endDate: val })} 
                          placeholder="Select End Date" 
                        />
                      </div>
                    </>
                  )}
                </div>

                <div className="grid grid-cols-11 gap-4 items-center bg-slate-50 p-6 rounded-b-[2rem] border border-slate-100 pt-4">
                  <div className="col-span-5 space-y-2 relative">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Daily Entry</label>
                    <TimePickerStringDropdown value={reserveForm.startTime} onChange={(val: string) => setReserveForm({ ...reserveForm, startTime: val })} />
                  </div>
                  <div className="col-span-1 text-center pt-5 text-slate-300 font-bold text-xs uppercase">To</div>
                  <div className="col-span-5 space-y-2 relative">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Daily Departure</label>
                    <TimePickerStringDropdown value={reserveForm.endTime} onChange={(val: string) => setReserveForm({ ...reserveForm, endTime: val })} />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Additional Notes</label>
                  <Textarea placeholder="Add guest names or specific instructions..." value={reserveForm.schedule} onChange={(e) => setReserveForm({ ...reserveForm, schedule: e.target.value })} className="w-full bg-white border-slate-200 rounded-2xl text-sm min-h-[80px] resize-none focus-visible:ring-blue-500/20" />
                </div>
              </div>

              <div className="pt-4">
                <button onClick={handleReserve} className="w-full py-5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-lg transition-all shadow-xl shadow-blue-100 active:scale-[0.98]">
                  Book parking slot
                </button>
              </div>
            </div>

            {/* RIGHT SIDE: INFO PANEL & WEEKLY BUTTONS */}
            <div className="flex-1 bg-gradient-to-br from-blue-600 via-blue-500 to-cyan-500 p-10 text-white flex flex-col relative overflow-hidden">
              <Car size={200} className="absolute -right-12 -bottom-12 opacity-10 rotate-12 pointer-events-none" />
              <div className="mb-auto relative z-10">
                <span className="text-blue-100 text-[10px] font-black uppercase tracking-[0.3em opacity-80">Selected Slot</span>
                <h1 className="text-7xl font-black tracking-tighter mt-2">{reserveSlot?.id || "N/A"}</h1>
              </div>

              <div className="space-y-6 pt-8 border-t border-white/10 relative z-10">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-blue-100 mb-4">Repeat Weekly On</p>
                  <div className="flex flex-wrap gap-2">
                    {daysOfWeek.map((day) => (
                      <button key={day.id} type="button" onClick={() => toggleDay(day.id)} className={`w-10 h-10 rounded-xl border-2 flex items-center justify-center text-[11px] font-black transition-all ${selectedDays.includes(day.id) ? 'bg-white text-blue-600 border-white shadow-lg scale-110' : 'border-white/20 text-white hover:border-white/50'}`}>
                        {day.label.charAt(0)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-4 text-sm font-medium">
                  <div className="flex items-center gap-3 opacity-80"><div className="w-2 h-2 rounded-full bg-cyan-300"></div><span>Zone Assigned • Setup</span></div>
                  <div className="flex items-center gap-3 opacity-80"><div className="w-2 h-2 rounded-full bg-cyan-300"></div><span>Auto-Save Protection</span></div>
                </div>
              </div>

              <button onClick={() => { setShowReserveModal(false); setSelectedDays([]); setReserveForm(defaultReserveForm); setIsAutofilling(false); setAutofillSuccess(false); }} className="mt-12 text-blue-100/50 hover:text-white font-bold text-xs transition-colors relative z-10">
                Discard and Close
              </button>
            </div>
          </div>
        </Modal>

        {/* --- WIDE DESIGN: Reservation Info Modal --- */}
        <Modal 
          isOpen={showReservationModal} 
          onClose={() => setShowReservationModal(false)}
          size="wide"
        >
          {selectedReservation && (
            <div className="flex flex-col md:flex-row min-h-[500px]">
              {/* LEFT SIDE: MAIN INFO AREA */}
              <div className="flex-[1.4] p-10 lg:p-12 space-y-8 flex flex-col bg-white">
                <div>
                  <h2 className="text-3xl font-black text-orange-600 tracking-tight">Reservation Details</h2>
                  <p className="text-slate-400 text-sm mt-1 font-medium">Information for this booked space.</p>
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
                      <div className="w-full px-5 py-4 bg-orange-50 border border-orange-100 rounded-2xl font-medium text-slate-900">
                        {selectedReservation.name || selectedReservation.driver_name || 'N/A'}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Vehicle Type</label>
                      <div className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm text-slate-700">
                        {selectedReservation.vehicleType || selectedReservation.vehicle_type || 'N/A'}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Brand & Model</label>
                      <div className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm text-slate-700">
                        {selectedReservation.brand || 'Unknown'} {selectedReservation.model}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Color</label>
                      <div className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm text-slate-700">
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
                            <span className="text-xs text-blue-600 font-medium">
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
                            <span className="text-xs text-blue-600 font-medium">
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
                      <div className="w-full px-5 py-4 border border-slate-200 rounded-2xl text-sm text-slate-700">
                        {selectedReservation.schedule}
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-4 flex gap-4">
                  <button onClick={handleCancelClick} className="flex-1 py-5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-2xl font-black text-lg transition-all shadow-sm active:scale-[0.98]">
                    Cancel Reservation
                  </button>
                  <button onClick={() => setShowReservationModal(false)} className="flex-1 py-5 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-black text-lg transition-all shadow-xl active:scale-[0.98]">
                    Close Window
                  </button>
                </div>
              </div>

              {/* RIGHT SIDE: INFO PANEL */}
              <div className="flex-1 bg-gradient-to-br from-orange-500 to-orange-600 p-10 text-white flex flex-col relative overflow-hidden">
                <CalendarIcon size={200} className="absolute -right-12 -bottom-12 opacity-10 rotate-12 pointer-events-none" />
                <div className="mb-auto relative z-10">
                  <span className="text-orange-100 text-[10px] font-black uppercase tracking-[0.3em]">Reserved Slot</span>
                  <h1 className="text-7xl font-black tracking-tighter mt-2">{selectedReservation.slotId || selectedReservation.space_code || "N/A"}</h1>
                </div>
                
                <div className="space-y-4 text-sm font-medium mt-auto relative z-10 border-t border-white/20 pt-6">
                  <div className="flex items-center gap-3 opacity-90"><div className="w-2 h-2 rounded-full bg-white"></div><span>Status: Reserved</span></div>
                  <div className="flex items-center gap-3 opacity-90"><div className="w-2 h-2 rounded-full bg-white"></div><span>Payment: Pending</span></div>
                </div>
              </div>
            </div>
          )}
        </Modal>

        {/* Cancel Confirmation Modal */}
        <Modal isOpen={showCancelConfirmModal} onClose={() => setShowCancelConfirmModal(false)}>
          <div className="text-center p-6 bg-white rounded-2xl max-w-sm mx-auto shadow-2xl">
            <div className="flex items-center justify-center w-20 h-20 mx-auto mb-6 bg-orange-50 rounded-full border border-orange-100"><AlertCircle className="text-orange-500" size={40} /></div>
            <h2 className="text-2xl font-black text-slate-800 mb-3">Cancel Reservation?</h2>
            <p className="text-slate-500 text-sm mb-8 font-medium">Are you sure you want to cancel this reservation? The slot will become available immediately.</p>
            <div className="flex gap-4">
              <button onClick={() => setShowCancelConfirmModal(false)} className="flex-1 px-4 py-4 bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-xl transition-all font-bold">Nevermind</button>
              <button onClick={confirmCancelReservation} className="flex-1 px-4 py-4 bg-red-600 hover:bg-red-700 text-white rounded-xl transition-all shadow-md shadow-red-200 font-bold">Yes, Cancel</button>
            </div>
          </div>
        </Modal>

        {/* Global Error Modal */}
        <Modal isOpen={showErrorModal} onClose={() => setShowErrorModal(false)}>
          <div className="text-center p-6 bg-white rounded-2xl max-w-sm mx-auto shadow-2xl">
            <div className="flex items-center justify-center w-20 h-20 mx-auto mb-6 bg-red-50 rounded-full border border-red-100">
              <AlertCircle className="text-red-500" size={40} />
            </div>
            <h2 className="text-2xl font-black text-slate-800 mb-3">Action Failed</h2>
            <div className="bg-red-50 p-4 rounded-xl border border-red-100 mb-8 text-left">
              <p className="text-red-600 text-sm font-semibold">{errorMessage}</p>
            </div>
            <button onClick={() => setShowErrorModal(false)} className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold h-14 rounded-xl text-lg transition-all active:scale-[0.98]">
              Acknowledge
            </button>
          </div>
        </Modal>

      </PageWrapper>
    </Layout>
  );
};

export default ParkingMap;