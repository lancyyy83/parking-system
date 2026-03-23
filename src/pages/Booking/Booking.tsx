import * as React from "react";
import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import PageWrapper from '../../components/PageWrapper';
import {
  Calendar as CalendarIcon, Clock, Car, Motorbike, Van, Truck,
  MapPin, User, Hash, ShieldCheck, AlertCircle, Loader2, Edit2, Trash2,
  Search, CalendarPlus, PlusCircle
} from 'lucide-react';
import { format } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

type VehicleType = 'Motorcycle' | 'Car' | 'Van' | 'Truck';

interface Reservation {
  id: string;
  plateNumber: string;
  name: string;
  vehicleType: VehicleType;
  brand: string;
  model: string;
  color: string;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  spaceCode: string;
  lotName: string;
  status: "pending" | "confirmed" | "completed" | "cancelled";
  notes?: string;
}

const mockReservations: Reservation[] = [
  { id: "RES-001", plateNumber: "ABC1234", name: "John Doe", vehicleType: "Car", brand: "Toyota", model: "Camry", color: "Silver", startDate: "2026-03-22", endDate: "2026-03-22", startTime: "09:00", endTime: "17:00", spaceCode: "B-12", lotName: "Main Lot", status: "confirmed", notes: "" },
  { id: "RES-002", plateNumber: "XYZ7890", name: "Maria Tan", vehicleType: "Motorcycle", brand: "Honda", model: "Click", color: "Red", startDate: "2026-03-21", endDate: "2026-03-21", startTime: "08:30", endTime: "16:00", spaceCode: "M-05", lotName: "VIP Lot", status: "pending", notes: "Near entrance" },
  { id: "RES-003", plateNumber: "DEF5678", name: "Alex Rivera", vehicleType: "Van", brand: "Ford", model: "Transit", color: "White", startDate: "2026-03-23", endDate: "2026-03-23", startTime: "14:00", endTime: "18:00", spaceCode: "V-09", lotName: "Staff Lot", status: "completed", notes: "" },
];

export default function Booking() {
  const [showBookingModal, setShowBookingModal] = useState(false);
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    plateNumber: '',
    name: '',
    brand: 'Toyota',
    model: 'Camry',
    color: 'Silver',
    vehicleType: 'Car' as VehicleType,
    bookingType: 'one-time' as 'one-time' | 'monthly',
    startDate: format(new Date(), "yyyy-MM-dd"),
    endDate: format(new Date(), "yyyy-MM-dd"),
    startTime: '09:00',
    endTime: '17:00',
    notes: 'VIP access requested',
  });

  const [selectedSlot, setSelectedSlot] = useState({ spaceCode: "B-12", lotName: "Main Lot" });
  const [reservations, setReservations] = useState<Reservation[]>(mockReservations);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'pending' | 'confirmed' | 'completed'>('all');
  const [isAutofilling, setIsAutofilling] = useState(false);
  const [autofillSuccess, setAutofillSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const filteredReservations = useMemo(() => {
    return reservations.filter(r => {
      const matchesSearch = r.plateNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (r.name && r.name.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesFilter = activeFilter === 'all' || r.status === activeFilter;
      return matchesSearch && matchesFilter;
    });
  }, [reservations, searchTerm, activeFilter]);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setTimeout(() => {
      const newRes: Reservation = {
        id: `RES-${String(1000 + reservations.length)}`,
        ...formData,
        spaceCode: selectedSlot.spaceCode,
        lotName: selectedSlot.lotName,
        status: 'pending',
      };
      setReservations(prev => [newRes, ...prev]);
      setToast({ type: 'success', msg: '🎉 Booking created! Added to live list.' });
      setIsSubmitting(false);
      setTimeout(() => setToast(null), 4000);
      // Optional: reset form
    }, 800);
  };

  const getStatusBadge = (status: string) => {
    const map: any = {
      confirmed: "bg-emerald-100 text-emerald-700 border border-emerald-200",
      pending: "bg-amber-100 text-amber-700 border border-amber-200",
      completed: "bg-sky-100 text-sky-700 border border-sky-200",
      cancelled: "bg-rose-100 text-rose-700 border border-rose-200",
    };
    return <span className={`px-3.5 py-1 text-xs font-semibold rounded-full ${map[status]}`}>{status.toUpperCase()}</span>;
  };

  return (
    <Layout>
      <PageWrapper>
        <div className="flex flex-col xl:flex-row gap-6">
          {/* RIGHT — TABLE (Ultra Clean & Aesthetic) */}
          <div className="flex-1 bg-white rounded-3xl shadow-xl border border-zinc-200 flex flex-col overflow-hidden">
            <div className="px-6 py-5 border-b bg-white flex flex-col gap-4">

              {/* TOP ROW: TITLE + FILTERS */}
              <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">

                {/* Title */}
                

                {/* Filters */}
                <div className="flex flex-wrap bg-zinc-100 rounded-xl p-1 gap-1 w-fit">
                  {['all', 'pending', 'confirmed', 'completed'].map(f => (
                    <button
                      key={f}
                      onClick={() => setActiveFilter(f as any)}
                      className={cn(
                        "px-5 py-1.5 text-sm font-medium rounded-lg transition-all",
                        activeFilter === f
                          ? "bg-white shadow text-indigo-700"
                          : "text-zinc-500 hover:bg-white"
                      )}
                    >
                      {f === 'all' ? 'All' : f}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2 lg:justify-end">

                  <Button variant="outline" className="gap-2">
                    📥 Export CSV
                  </Button>

                  <Button
                    onClick={() => setShowBookingModal(true)}
                    className="bg-indigo-600 hover:bg-indigo-700 flex items-center gap-2"
                  >
                    <PlusCircle className="w-4 h-4" />
                    New Booking
                  </Button>

                </div>

              </div>

              {/* BOTTOM ROW: SEARCH + ACTIONS */}
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">

                {/* Search */}
                <div className="relative w-full lg:w-80">
                  <Search className="absolute left-3 top-3 text-zinc-400" />
                  <input
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    className="w-full pl-10 py-2.5 border border-zinc-200 rounded-2xl focus:border-indigo-400"
                    placeholder="Search plate or name..."
                  />
                </div>

                <div className="flex items-center gap-3">
                  <h2 className="font-semibold text-xl">
                    Reservations
                    <span className="ml-2 text-zinc-400 text-sm">
                      ({reservations.length})
                    </span>
                  </h2>
                </div>

                {/* Actions */}
                
              </div>

            </div>

            <div className="flex-1 overflow-auto">
              <div className="h-auto overflow-y-auto">
                <div className="space-y-3 p-4">
                
                  <div className="space-y-3">
                    {filteredReservations.map(r => (
                      <div
                        key={r.id}
                        className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 p-4 rounded-2xl border border-zinc-200 bg-white hover:shadow-md transition-all"
                      >

                        {/* LEFT SECTION */}
                        <div className="flex items-center gap-4 flex-1">

                          {/* Plate */}
                          <div className="bg-indigo-50 text-indigo-700 font-mono font-bold px-4 py-2 rounded-xl text-lg">
                            {r.plateNumber}
                          </div>

                          {/* Info */}
                          <div className="flex flex-col">
                            <span className="font-semibold text-zinc-800">{r.name || "No Name"}</span>
                            <span className="text-xs text-zinc-500">
                              {r.brand} {r.model} • {r.color} • {r.vehicleType}
                            </span>
                          </div>
                        </div>

                        {/* DATE */}
                        <div className="text-sm text-zinc-600">
                          <div className="font-medium">{r.startDate}</div>
                          <div className="text-xs text-zinc-400">{r.startTime} – {r.endTime}</div>
                        </div>

                        {/* LOCATION */}
                        <div className="text-sm">
                          <div className="font-semibold">{r.spaceCode}</div>
                          <div className="text-xs text-zinc-400">{r.lotName}</div>
                        </div>

                        {/* STATUS */}
                        <div>
                          {getStatusBadge(r.status)}
                        </div>

                        {/* ACTIONS */}
                        <div className="flex items-center gap-2">
                          <button className="p-2 rounded-lg hover:bg-indigo-50 text-indigo-600 transition">
                            <Edit2 size={16} />
                          </button>
                          <button className="p-2 rounded-lg hover:bg-rose-50 text-rose-500 transition">
                            <Trash2 size={16} />
                          </button>
                        </div>

                      </div>
                    ))}

                    {filteredReservations.length === 0 && (
                      <div className="text-center py-16 text-zinc-400">
                        No results • Try different filter
                      </div>
                    )}
                  </div>
              </div>
            </div>

            <div className="px-6 py-3 border-t text-xs text-zinc-400 flex justify-between items-center">
              Showing all • Updated just now • <button className="text-indigo-600 font-medium">View full history →</button>
            </div>
          </div>
          </div>
          </div>
          
        {showBookingModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">

            {/* Modal Container */}
            <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-zinc-200 flex flex-col max-h-[90vh]">

              {/* Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                    <PlusCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold">New Booking</h2>
                    <p className="text-xs text-zinc-500">Create a reservation</p>
                  </div>
                </div>

                <button
                  onClick={() => setShowBookingModal(false)}
                  className="text-zinc-400 hover:text-zinc-600"
                >
                  ✕
                </button>
              </div>

              {/* Body */}
              <div className="p-6 overflow-y-auto space-y-6">

                {/* Plate + Name */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                  <div>
                    <label className="text-xs text-zinc-500 font-medium">Plate Number</label>
                    <div className="relative mt-1">
                      <Hash className="absolute left-3 top-3.5 w-4 h-4 text-zinc-400" />
                      <input
                        value={formData.plateNumber}
                        onChange={e =>
                          setFormData({
                            ...formData,
                            plateNumber: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''),
                          })
                        }
                        className="w-full h-11 pl-10 pr-3 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                        placeholder="ABC1234"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs text-zinc-500 font-medium">Driver Name</label>
                    <div className="relative mt-1">
                      <User className="absolute left-3 top-3.5 w-4 h-4 text-zinc-400" />
                      <input
                        value={formData.name}
                        onChange={e => setFormData({ ...formData, name: e.target.value })}
                        className="w-full h-11 pl-10 pr-3 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                        placeholder="Juan Dela Cruz"
                      />
                    </div>
                  </div>

                </div>

                {/* Vehicle Type */}
                <div>
                  <label className="text-xs text-zinc-500 font-medium mb-2 block">Vehicle Type</label>
                  <div className="grid grid-cols-4 gap-3">
                    {(['Motorcycle', 'Car', 'Van', 'Truck'] as VehicleType[]).map(t => {
                      const Icon =
                        t === 'Motorcycle'
                          ? Motorbike
                          : t === 'Van'
                            ? Van
                            : t === 'Truck'
                              ? Truck
                              : Car;

                      const active = formData.vehicleType === t;

                      return (
                        <button
                          key={t}
                          onClick={() => setFormData({ ...formData, vehicleType: t })}
                          className={`flex flex-col items-center justify-center h-20 rounded-xl border transition
                  ${active
                              ? "border-indigo-500 bg-indigo-50 text-indigo-600"
                              : "border-zinc-200 hover:bg-zinc-50 text-zinc-500"
                            }`}
                        >
                          <Icon className="w-5 h-5 mb-1" />
                          <span className="text-xs">{t}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Vehicle Details */}
                <div className="grid grid-cols-3 gap-3">
                  <input
                    value={formData.brand}
                    onChange={e => setFormData({ ...formData, brand: e.target.value })}
                    className="h-10 px-3 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    placeholder="Brand"
                  />
                  <input
                    value={formData.model}
                    onChange={e => setFormData({ ...formData, model: e.target.value })}
                    className="h-10 px-3 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    placeholder="Model"
                  />
                  <input
                    value={formData.color}
                    onChange={e => setFormData({ ...formData, color: e.target.value })}
                    className="h-10 px-3 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    placeholder="Color"
                  />
                </div>

                {/* Date + Time */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                  <div>
                    <label className="text-xs text-zinc-500 font-medium">Date</label>
                    <div className="relative mt-1">
                      <CalendarIcon className="absolute left-3 top-3.5 w-4 h-4 text-zinc-400" />
                      <input
                        type="date"
                        value={formData.startDate}
                        onChange={e => setFormData({ ...formData, startDate: e.target.value })}
                        className="w-full h-11 pl-10 pr-3 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="time"
                      value={formData.startTime}
                      onChange={e => setFormData({ ...formData, startTime: e.target.value })}
                      className="flex-1 h-11 px-3 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    />
                    <input
                      type="time"
                      value={formData.endTime}
                      onChange={e => setFormData({ ...formData, endTime: e.target.value })}
                      className="flex-1 h-11 px-3 border border-zinc-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                </div>

                {/* Parking Slot */}
                <div className="flex items-center justify-between bg-zinc-50 border rounded-xl px-4 py-3">
                  <div className="flex items-center gap-3">
                    <MapPin className="w-4 h-4 text-indigo-500" />
                    <div>
                      <p className="font-semibold">{selectedSlot.spaceCode}</p>
                      <p className="text-xs text-zinc-500">{selectedSlot.lotName}</p>
                    </div>
                  </div>

                  <Button size="sm" variant="outline">
                    Change
                  </Button>
                </div>

                {/* Notes */}
                <textarea
                  value={formData.notes}
                  onChange={e => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full h-20 border border-zinc-300 rounded-lg p-3 focus:ring-2 focus:ring-indigo-500"
                  placeholder="Notes..."
                />

              </div>

              {/* Footer */}
              <div className="border-t px-6 py-4 flex justify-end gap-3 bg-zinc-50">
                <Button variant="ghost" onClick={() => setShowBookingModal(false)}>
                  Cancel
                </Button>

                <Button
                  onClick={handleSubmit}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                  {isSubmitting && <Loader2 className="animate-spin mr-2" />}
                  Save Booking
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Floating Toast */}
        {toast && (
          <div className={`fixed bottom-8 right-8 px-6 py-3.5 rounded-2xl shadow-2xl flex items-center gap-3 ${toast.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'}`}>
            {toast.type === 'success' ? <ShieldCheck /> : <AlertCircle />}
            <span>{toast.msg}</span>
          </div>
        )}
      </PageWrapper>
    </Layout>
  );
}