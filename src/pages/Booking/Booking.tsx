import * as React from "react";
import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import PageWrapper from '../../components/PageWrapper';
import { 
  Calendar as CalendarIcon, Clock, Car, Motorbike, Van, Truck, 
  ArrowRight, ArrowLeft, CheckCircle2, Loader2, MapPin, 
  ShieldCheck, AlertCircle, ChevronDown, CalendarPlus
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Modal from '../../components/Modal';
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

type VehicleType = 'Motorcycle' | 'Car' | 'Van' | 'Truck';
type Step = 1 | 2 | 3;

// --- Helper Components ---
const getLocalDateString = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const TimePickerDropdown = ({ value, onChange }: { value: string, onChange: (v: string) => void }) => {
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
      <button type="button" onClick={() => setIsOpen(!isOpen)} className={`w-full h-14 pl-12 pr-4 bg-white border-2 ${isOpen ? 'border-blue-600 ring-4 ring-blue-600/10' : 'border-slate-200 hover:border-slate-300'} rounded-xl text-base font-bold flex items-center justify-between transition-all`}>
        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none"><Clock className={`h-5 w-5 ${isOpen ? 'text-blue-600' : 'text-slate-400'}`} /></div>
        <span className="text-slate-800">{format12H(value)}</span>
        <ChevronDown size={16} className="text-slate-400" />
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="absolute z-50 mt-2 w-full bg-white border border-slate-200 shadow-2xl rounded-xl max-h-60 overflow-y-auto py-2">
            {hours.map(time => (
              <button key={time} type="button" onClick={() => { onChange(time); setIsOpen(false); }} className={`w-full text-left px-5 py-3 text-sm transition-colors ${time === value ? 'bg-blue-50 text-blue-700 font-bold' : 'text-slate-700 hover:bg-slate-50'}`}>{format12H(time)}</button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const DatePicker = ({ value, onChange, placeholder }: { value: string, onChange: (v: string) => void, placeholder: string }) => {
  const dateObj = value ? new Date(value + 'T12:00:00') : undefined;
  const handleDateSelect = (newDate: Date | undefined) => {
    if (!newDate || isNaN(newDate.getTime())) return;
    const offset = newDate.getTimezoneOffset() * 60000;
    onChange(new Date(newDate.getTime() - offset).toISOString().split('T')[0]);
  };
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant={"outline"} className={cn("w-full justify-start text-left font-bold bg-white h-14 rounded-xl border-2 border-slate-200 hover:bg-slate-50 hover:border-slate-300 text-base transition-all", !dateObj && "text-slate-400")}>
          <CalendarIcon className="mr-3 h-5 w-5 text-slate-400 flex-shrink-0" />
          <span className="truncate text-slate-800">{dateObj ? format(dateObj, "PPP") : placeholder}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0 z-[100]" align="start">
        <Calendar mode="single" selected={dateObj} onSelect={handleDateSelect} initialFocus />
      </PopoverContent>
    </Popover>
  );
};

const Booking = () => {
  const API_BASE = '/api';
  const navigate = useNavigate();

  // --- State ---
  const [currentStep, setCurrentStep] = useState<Step>(1);
  const [lots, setLots] = useState<any[]>([]);
  
  const [formData, setFormData] = useState({
    plateNumber: '', name: '', brand: '', model: '', color: '', vehicleType: 'Car' as VehicleType,
    bookingType: 'one-time', startDate: getLocalDateString(new Date()), endDate: getLocalDateString(new Date()),
    startTime: '09:00', endTime: '17:00', notes: ''
  });

  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<{ id: string, space_id: number, lot_id: number } | null>(null);

  const [isAutofilling, setIsAutofilling] = useState(false);
  const [autofillSuccess, setAutofillSuccess] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const daysOfWeek = [{ id: 1, label: 'Mon' }, { id: 2, label: 'Tue' }, { id: 3, label: 'Wed' }, { id: 4, label: 'Thu' }, { id: 5, label: 'Fri' }, { id: 6, label: 'Sat' }, { id: 0, label: 'Sun' }];

  // --- Fetch Lots for Step 2 ---
  useEffect(() => {
    const fetchLots = async () => {
      try {
        const token = sessionStorage.getItem('token');
        const res = await fetch(`${API_BASE}/parkinglots`, { headers: { 'Authorization': `Bearer ${token}` } });
        if (res.ok) setLots(await res.json());
      } catch (err) { console.error("Failed to load lots", err); }
    };
    fetchLots();
  }, []);

  // --- Auto-fill logic ---
  useEffect(() => {
    const plate = formData.plateNumber.trim();
    if (plate.length < 4) { setAutofillSuccess(false); return; }
    
    const timer = setTimeout(async () => {
      setIsAutofilling(true); setAutofillSuccess(false);
      try {
        const token = sessionStorage.getItem('token');
        const res = await fetch(`${API_BASE}/vehicles?plate=${plate}`, { headers: { 'Authorization': `Bearer ${token}` } });
        if (res.ok) {
          const data = await res.json();
          const v = Array.isArray(data) ? data[0] : data;
          if (v && v.brand) {
            setFormData(prev => ({ ...prev, brand: v.brand || prev.brand, model: v.model || prev.model, color: v.color || prev.color, vehicleType: v.vehicle_type || prev.vehicleType }));
            setAutofillSuccess(true); setTimeout(() => setAutofillSuccess(false), 2500);
          }
        }
      } catch (err) {} finally { setIsAutofilling(false); }
    }, 800); 
    return () => clearTimeout(timer);
  }, [formData.plateNumber]);

  // --- Navigation ---
  const handleNext = () => {
    if (currentStep === 1) {
      if (!formData.plateNumber) { setErrorMessage("Plate number is required."); setShowErrorModal(true); return; }
      if (formData.bookingType === 'monthly' && selectedDays.length === 0) { setErrorMessage("Please select at least one day of the week for recurring bookings."); setShowErrorModal(true); return; }
      setCurrentStep(2);
    } else if (currentStep === 2) {
      if (!selectedSlot) { setErrorMessage("Please select a parking bay."); setShowErrorModal(true); return; }
      setCurrentStep(3);
    }
  };

  const handleBack = () => { if (currentStep > 1) setCurrentStep((prev) => (prev - 1) as Step); };

  // --- Submission ---
  const submitBooking = async () => {
    const startD = new Date(formData.startDate + 'T00:00:00');
    const endD = new Date(formData.endDate + 'T00:00:00');
    const [sH, sM] = formData.startTime.split(':').map(Number);
    const [eH, eM] = formData.endTime.split(':').map(Number);

    const series_id = formData.bookingType === 'monthly' ? `SERIES-${Date.now()}`: null;
    const dates = [];
    const current = new Date(startD);

    while (current <= endD) {
      const day = current.getDay();
      if (formData.bookingType === 'one-time' || selectedDays.includes(day)) {
        const s = new Date(current); s.setHours(sH, sM, 0, 0);
        const e = new Date(current); e.setHours(eH, eM, 0, 0);
        if (e <= s) e.setDate(e.getDate() + 1); // Crosses midnight
        dates.push({ start_at: s.toISOString(), end_at: e.toISOString() });
      }
      current.setDate(current.getDate() + 1);
    }

    try {
      const token = sessionStorage.getItem('token');
      const res = await fetch(`${API_BASE}/reservations/bulk`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          dates, series_id, booking_type: formData.bookingType, 
          space_id: selectedSlot?.space_id, lot_id: selectedSlot?.lot_id,
          plate_number: formData.plateNumber.toUpperCase(), name: formData.name, 
          vehicle_type: formData.vehicleType, brand: formData.brand, 
          model: formData.model, color: formData.color, notes: formData.notes
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save reservation');

      setShowSuccessModal(true);
    } catch (err: any) {
      setErrorMessage(err.message);
      setShowErrorModal(true);
    }
  };

  // --- Filter Lots for Step 2 ---
  const allowedLots = useMemo(() => {
    return lots.map(lot => ({
      ...lot,
      spaces: (lot.spaces || []).filter((s: any) => {
        // Basic filter: Just show spaces that match the required vehicle type or are general.
        // The backend will enforce the actual time overlap constraint when submitted.
        return s.status?.toLowerCase() !== 'maintenance' && 
               (lot.vehicle_type === formData.vehicleType || s.space_type === 'General');
      })
    })).filter(lot => lot.spaces.length > 0);
  }, [lots, formData.vehicleType]);

  return (
    <Layout>
      <PageWrapper>
        <div className="w-full pb-12">
          
          {/* Header */}
          <div className="flex items-center gap-4 mb-10">
            <div className="p-4 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-2xl shadow-lg">
              <CalendarPlus className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-black text-slate-900 tracking-tight">Advance Booking</h1>
              <p className="text-slate-500 font-medium">Schedule and reserve parking spaces ahead of time.</p>
            </div>
          </div>

          {/* Stepper */}
          <div className="flex items-center justify-between bg-white p-4 rounded-2xl shadow-sm border border-slate-200 mb-8">
            {[1, 2, 3].map((step, idx) => (
              <div key={step} className="flex items-center flex-1">
                <div className={`flex items-center gap-3 ${step === currentStep ? 'opacity-100' : 'opacity-50'}`}>
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-colors ${
                    step < currentStep ? 'bg-emerald-500 text-white' : step === currentStep ? 'bg-blue-600 text-white ring-4 ring-blue-600/20' : 'bg-slate-100 text-slate-500'
                  }`}>
                    {step < currentStep ? <CheckCircle2 size={20} strokeWidth={3} /> : step}
                  </div>
                  <span className={`font-bold hidden sm:block ${step === currentStep ? 'text-blue-600' : 'text-slate-600'}`}>
                    {step === 1 ? 'Details & Time' : step === 2 ? 'Select Bay' : 'Confirm'}
                  </span>
                </div>
                {idx < 2 && <div className={`h-[3px] flex-1 mx-4 rounded-full ${step < currentStep ? 'bg-emerald-500' : 'bg-slate-100'}`} />}
              </div>
            ))}
          </div>

          {/* Main Card */}
          <div className="bg-white rounded-[2rem] shadow-xl shadow-slate-200/50 border border-slate-200 overflow-hidden relative min-h-[500px]">
            <div className="h-2 w-full bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500" />
            <div className="p-8 sm:p-12">

              {/* STEP 1: DETAILS */}
              <AnimatePresence mode="wait">
              {currentStep === 1 && (
                <motion.div key="step1" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-10">
                  
                  {/* Plate & Name */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-3 relative">
                      <label className="text-xs font-black uppercase tracking-[0.2em] text-blue-600 ml-1">Plate Number *</label>
                      <div className="relative">
                        <input autoFocus type="text" placeholder="ABC 1234" value={formData.plateNumber} onChange={(e) => setFormData({ ...formData, plateNumber: e.target.value.toUpperCase().replace(/[^A-Z0-9 ]/g, '') })} className="w-full px-6 py-4 bg-slate-50 border-2 border-slate-200 rounded-2xl focus:bg-white focus:border-blue-600 outline-none transition-all font-mono font-black uppercase text-2xl text-slate-900 placeholder:text-slate-300" />
                        <div className="absolute right-5 top-1/2 -translate-y-1/2 transition-opacity duration-300">
                          {isAutofilling && <Loader2 className="w-6 h-6 text-blue-500 animate-spin" />}
                          {autofillSuccess && <CheckCircle2 className="w-6 h-6 text-emerald-500 animate-in zoom-in" />}
                        </div>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <label className="text-xs font-black uppercase tracking-[0.2em] text-slate-400 ml-1">Driver Name (Optional)</label>
                      <input type="text" placeholder="John Doe" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="w-full px-6 py-4 bg-white border-2 border-slate-200 rounded-2xl focus:border-blue-600 outline-none transition-all font-bold text-xl text-slate-900 placeholder:text-slate-300" />
                    </div>
                  </div>

                  {/* Vehicle Type & Details */}
                  <div className="p-8 bg-slate-50 rounded-3xl border border-slate-100 space-y-8">
                    <div className="grid grid-cols-4 gap-4">
                      {(['Motorcycle', 'Car', 'Van', 'Truck'] as VehicleType[]).map((type) => {
                        const Icon = type === 'Motorcycle' ? Motorbike : type === 'Van' ? Van : type === 'Truck' ? Truck : Car;
                        return (
                          <button key={type} onClick={() => setFormData({ ...formData, vehicleType: type })} className={`flex flex-col items-center justify-center p-4 rounded-2xl border-2 transition-all font-bold ${formData.vehicleType === type ? 'bg-white border-blue-600 text-blue-600 shadow-md ring-4 ring-blue-600/10 scale-105' : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'}`}>
                            <Icon size={28} className="mb-2" /> <span className="text-sm">{type}</span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="grid grid-cols-3 gap-6">
                      <div className="space-y-2"><label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Brand</label><input type="text" value={formData.brand} onChange={e => setFormData({...formData, brand: e.target.value})} className="w-full px-4 py-3 border border-slate-200 rounded-xl font-bold" /></div>
                      <div className="space-y-2"><label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Model</label><input type="text" value={formData.model} onChange={e => setFormData({...formData, model: e.target.value})} className="w-full px-4 py-3 border border-slate-200 rounded-xl font-bold" /></div>
                      <div className="space-y-2"><label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Color</label><input type="text" value={formData.color} onChange={e => setFormData({...formData, color: e.target.value})} className="w-full px-4 py-3 border border-slate-200 rounded-xl font-bold" /></div>
                    </div>
                  </div>

                  {/* Scheduling */}
                  <div className="space-y-6">
                    <div className="flex p-1 bg-slate-100 rounded-2xl gap-1 w-full max-w-sm">
                      <button onClick={() => setFormData({ ...formData, bookingType: 'one-time', endDate: formData.startDate })} className={`flex-1 py-3 text-sm font-bold rounded-xl transition-all ${formData.bookingType === 'one-time' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>One-Time</button>
                      <button onClick={() => { const end = new Date(formData.startDate); end.setMonth(end.getMonth() + 1); setFormData({ ...formData, bookingType: 'monthly', endDate: end.toISOString().split('T')[0] }); }} className={`flex-1 py-3 text-sm font-bold rounded-xl transition-all ${formData.bookingType === 'monthly' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>Recurring Series</button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 bg-blue-50 p-8 rounded-3xl border border-blue-100">
                      <div className="space-y-6">
                        <div className="space-y-2">
                          <label className="text-xs font-black uppercase tracking-widest text-blue-600 ml-1">{formData.bookingType === 'monthly' ? 'Start Date' : 'Reservation Date'}</label>
                          <DatePicker value={formData.startDate} onChange={(v) => setFormData({ ...formData, startDate: v, endDate: formData.bookingType === 'one-time' ? v : formData.endDate })} placeholder="Select Date" />
                        </div>
                        {formData.bookingType === 'monthly' && (
                          <div className="space-y-2">
                            <label className="text-xs font-black uppercase tracking-widest text-blue-600 ml-1">End Date</label>
                            <DatePicker value={formData.endDate} onChange={(v) => setFormData({ ...formData, endDate: v })} placeholder="Select End Date" />
                          </div>
                        )}
                      </div>
                      
                      <div className="space-y-6">
                        <div className="space-y-2">
                          <label className="text-xs font-black uppercase tracking-widest text-slate-500 ml-1">Arrival Time</label>
                          <TimePickerDropdown value={formData.startTime} onChange={(v) => setFormData({ ...formData, startTime: v })} />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-black uppercase tracking-widest text-slate-500 ml-1">Departure Time</label>
                          <TimePickerDropdown value={formData.endTime} onChange={(v) => setFormData({ ...formData, endTime: v })} />
                        </div>
                      </div>
                    </div>

                    {formData.bookingType === 'monthly' && (
                      <div className="p-6 bg-white border-2 border-slate-200 rounded-3xl">
                        <p className="text-xs font-black uppercase tracking-widest text-slate-400 mb-4 ml-1">Repeat on these days:</p>
                        <div className="flex flex-wrap gap-3">
                          {daysOfWeek.map((day) => (
                            <button key={day.id} onClick={() => { setSelectedDays(prev => prev.includes(day.id) ? prev.filter(d => d !== day.id) : [...prev, day.id]); }} className={`w-14 h-14 rounded-2xl border-2 flex items-center justify-center font-black transition-all ${selectedDays.includes(day.id) ? 'bg-blue-600 text-white border-blue-600 shadow-md scale-105' : 'border-slate-200 text-slate-500 hover:border-slate-300'}`}>
                              {day.label.slice(0, 3)}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {/* STEP 2: SELECT BAY */}
              {currentStep === 2 && (
                <motion.div key="step2" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-8">
                  <div className="bg-blue-50 border border-blue-100 rounded-2xl p-6 flex items-center justify-between mb-8">
                    <div>
                      <h3 className="text-xl font-black text-blue-900">Select a Space</h3>
                      <p className="text-blue-700 font-medium mt-1">Choose an allowed {formData.vehicleType} bay.</p>
                    </div>
                    <div className="p-3 bg-blue-200/50 rounded-xl text-blue-700"><MapPin size={28}/></div>
                  </div>

                  {allowedLots.length === 0 ? (
                    <div className="py-12 text-center border-2 border-dashed border-slate-200 rounded-3xl">
                      <ShieldCheck size={48} className="mx-auto text-slate-300 mb-4" />
                      <h3 className="text-xl font-bold text-slate-800">No matching bays</h3>
                      <p className="text-slate-500 mt-1">Check your vehicle type configuration.</p>
                    </div>
                  ) : (
                    <div className="space-y-10 max-h-[500px] overflow-y-auto pr-2 custom-scroll">
                      {allowedLots.map((lot) => (
                        <div key={lot.lot_id} className="bg-white border-2 border-slate-100 rounded-3xl p-6">
                          <h4 className="text-lg font-black text-slate-800 mb-6 flex items-center gap-2">{lot.name} <span className="text-[10px] bg-slate-100 px-2 py-1 rounded-md text-slate-500 uppercase tracking-widest">{lot.vehicle_type} ZONE</span></h4>
                          <div className="grid gap-3 grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8">
                            {lot.spaces.map((slot: any) => {
                              const isSelected = selectedSlot?.id === slot.space_code;
                              return (
                                <button
                                  key={slot.space_id}
                                  onClick={() => setSelectedSlot({ id: slot.space_code, space_id: slot.space_id, lot_id: lot.lot_id })}
                                  className={`aspect-square flex flex-col items-center justify-center rounded-xl border-2 transition-all ${
                                    isSelected 
                                      ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-600/30 scale-110 z-10' 
                                      : 'bg-white border-slate-200 text-slate-600 hover:border-blue-300 hover:text-blue-600'
                                  }`}
                                >
                                  <span className={`text-[9px] font-black uppercase tracking-wider mb-1 ${isSelected ? 'text-blue-200' : 'text-slate-400'}`}>{slot.space_type}</span>
                                  <span className="text-lg font-black">{slot.space_code}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}

              {/* STEP 3: CONFIRM */}
              {currentStep === 3 && (
                <motion.div key="step3" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex justify-center">
                  <div className="w-full max-w-xl bg-white border-2 border-slate-200 rounded-[2rem] overflow-hidden shadow-2xl">
                    <div className="bg-slate-900 p-8 text-center relative overflow-hidden">
                       <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-2xl -mr-10 -mt-10"></div>
                       <ShieldCheck className="mx-auto text-emerald-400 mb-3" size={40} />
                       <h2 className="text-2xl font-black text-white uppercase tracking-widest">Verify Booking</h2>
                    </div>

                    <div className="p-8 space-y-6">
                      <div className="text-center mb-8 border-b border-slate-100 pb-8">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-2">Plate Number</p>
                        <p className="text-5xl font-black font-mono text-slate-900">{formData.plateNumber}</p>
                      </div>

                      <div className="grid grid-cols-2 gap-6">
                        <div><p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Assigned Bay</p><p className="text-2xl font-black text-blue-600">{selectedSlot?.id}</p></div>
                        <div><p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Driver</p><p className="text-xl font-bold text-slate-800">{formData.name || 'N/A'}</p></div>
                        <div><p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Date</p><p className="text-sm font-bold text-slate-800">{formData.bookingType === 'one-time' ? formData.startDate : `${formData.startDate} to ${formData.endDate}`}</p></div>
                        <div><p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Time</p><p className="text-sm font-bold text-slate-800">{formData.startTime} - {formData.endTime}</p></div>
                      </div>

                      <div className="pt-6 border-t border-slate-100">
                        <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Internal Notes</label>
                        <textarea placeholder="Add specific instructions here..." value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium resize-none outline-none focus:border-blue-500 min-h-[80px]" />
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
              </AnimatePresence>
            </div>

            {/* Footer Navigation */}
            <div className="bg-slate-50 p-6 sm:px-12 border-t border-slate-200 flex justify-between items-center">
              {currentStep > 1 ? (
                <button onClick={handleBack} className="px-6 py-3 rounded-xl font-bold text-slate-500 hover:bg-slate-200 transition-colors flex items-center gap-2">
                  <ArrowLeft size={18} /> Back
                </button>
              ) : <div />}

              {currentStep < 3 ? (
                <button onClick={handleNext} className="px-8 py-4 rounded-xl font-black text-white bg-blue-600 hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/20 flex items-center gap-2">
                  Continue <ArrowRight size={18} />
                </button>
              ) : (
                <button onClick={submitBooking} className="px-10 py-4 rounded-xl font-black text-white bg-emerald-500 hover:bg-emerald-600 transition-all shadow-xl shadow-emerald-500/30 flex items-center gap-2 active:scale-95">
                  Confirm & Save Booking
                </button>
              )}
            </div>
          </div>

        </div>

        {/* Modals */}
        <Modal isOpen={showErrorModal} onClose={() => setShowErrorModal(false)} size="sm">
          <div className="text-center p-8 bg-white rounded-3xl max-w-sm mx-auto">
            <div className="flex items-center justify-center w-20 h-20 mx-auto mb-6 bg-red-50 rounded-full"><AlertCircle className="text-red-500" size={40} /></div>
            <h2 className="text-2xl font-black text-slate-900 mb-3">Booking Error</h2>
            <div className="bg-red-50 p-4 rounded-xl border border-red-100 mb-8"><p className="text-red-600 text-sm font-bold">{errorMessage}</p></div>
            <button onClick={() => setShowErrorModal(false)} className="w-full bg-slate-900 text-white font-black h-14 rounded-xl text-lg">Acknowledge</button>
          </div>
        </Modal>

        <Modal isOpen={showSuccessModal} onClose={() => { setShowSuccessModal(false); navigate('/dashboard'); }} size="sm">
          <div className="text-center p-8 bg-white rounded-3xl max-w-sm mx-auto">
            <div className="flex items-center justify-center w-20 h-20 mx-auto mb-6 bg-emerald-50 rounded-full"><CheckCircle2 className="text-emerald-500" size={40} /></div>
            <h2 className="text-2xl font-black text-slate-900 mb-3">Booking Secured</h2>
            <p className="text-slate-500 font-medium mb-8">The reservation has been saved to the database. The map will highlight this slot in yellow when active.</p>
            <div className="space-y-3">
              <button onClick={() => { setShowSuccessModal(false); window.location.reload(); }} className="w-full bg-blue-600 text-white font-black h-14 rounded-xl text-lg hover:bg-blue-700">Make Another</button>
              <button onClick={() => { setShowSuccessModal(false); navigate('/parking-map'); }} className="w-full bg-slate-100 text-slate-600 font-bold h-14 rounded-xl hover:bg-slate-200">View Map</button>
            </div>
          </div>
        </Modal>

      </PageWrapper>
      <style>{`.custom-scroll::-webkit-scrollbar { width: 6px; } .custom-scroll::-webkit-scrollbar-thumb { background-color: #cbd5e1; border-radius: 20px; }`}</style>
    </Layout>
  );
};

export default Booking;