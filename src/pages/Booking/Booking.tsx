import * as React from "react";
import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import PageWrapper from '../../components/PageWrapper';
import {
  Calendar as CalendarIcon, Clock, Car, Motorbike, Van, Truck,
  MapPin, User, Hash, ShieldCheck, AlertCircle, Loader2, Edit2, Trash2,
  Search, PlusCircle, ArrowLeft, Filter, XCircle
} from 'lucide-react';
import { format, subDays, subMonths, subYears, isWithinInterval, parseISO, startOfDay, endOfDay } from "date-fns";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ParkingGridView } from "../ParkingMap/ParkingGridView";
import { v4 as uuidv4 } from 'uuid';
import { DayPicker } from "react-day-picker";
import "react-day-picker/dist/style.css";
import Swal from "sweetalert2";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

type DateFilterType = 'all' | 'last7days' | 'thisMonth' | 'lastMonth' | 'thisYear' | 'lastYear' | 'custom';

export default function Booking() {

  // --- REFERENCE DATA ---
  const [vehicleTypes, setVehicleTypes] = useState<any[]>([]);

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
  
  // --- DATE FILTER STATE ---
  const [dateFilterType, setDateFilterType] = useState<DateFilterType>('all');
  const [customStartDate, setCustomStartDate] = useState<string>('');
  const [customEndDate, setCustomEndDate] = useState<string>('');
  
  // --- PAGINATION STATE ---
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // === MULTI-BOOKING STATES ===
  const [bookings, setBookings] = useState<any[]>([]);

  const [selectedSlot, setSelectedSlot] = useState({
    spaceId: null as number | null,
    spaceCode: "",
    lotName: ""
  });

  // Shared vehicle information
  const [vehicleInfo, setVehicleInfo] = useState({
    plateNumber: '',
    name: '',
    brand: '',
    model: '',
    color: '',
    vehicleType: '',
  });

  /// --- FETCH VEHICLE TYPES ---
  const fetchVehicleTypes = async () => {
    try {
      const token = sessionStorage.getItem('token');
      const res = await fetch('/api/vehicle-types', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setVehicleTypes(data);
    } catch (err) {
      console.error("Vehicle types fetch error:", err);
    }
  };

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
      if (combined.length > 0 && !activeLotTab) {
        setActiveLotTab(combined[0].lot_id);
      }
    } catch (err) {
      console.error("Map Load Error:", err);
    }
  };

  // --- RESET FILTERS FUNCTION ---
  const resetFilters = () => {
    setSearchTerm('');
    setActiveFilter('all');
    setDateFilterType('all');
    setCustomStartDate('');
    setCustomEndDate('');
    setCurrentPage(1);
  };

  // --- DATE FILTER HELPER FUNCTIONS ---
  const getDateRange = (type: DateFilterType): { start: Date | null; end: Date | null } => {
    const now = new Date();
    const today = startOfDay(now);
    
    switch (type) {
      case 'last7days':
        return { start: subDays(now, 7), end: now };
      case 'thisMonth':
        return { 
          start: startOfDay(new Date(now.getFullYear(), now.getMonth(), 1)), 
          end: now 
        };
      case 'lastMonth': {
        const lastMonth = subMonths(now, 1);
        return { 
          start: startOfDay(new Date(lastMonth.getFullYear(), lastMonth.getMonth(), 1)),
          end: endOfDay(new Date(lastMonth.getFullYear(), lastMonth.getMonth() + 1, 0))
        };
      }
      case 'thisYear':
        return { 
          start: startOfDay(new Date(now.getFullYear(), 0, 1)), 
          end: now 
        };
      case 'lastYear': {
        const lastYear = subYears(now, 1);
        return { 
          start: startOfDay(new Date(lastYear.getFullYear(), 0, 1)),
          end: endOfDay(new Date(lastYear.getFullYear(), 11, 31))
        };
      }
      case 'custom':
        if (customStartDate && customEndDate) {
          return { 
            start: startOfDay(parseISO(customStartDate)), 
            end: endOfDay(parseISO(customEndDate))
          };
        }
        return { start: null, end: null };
      default:
        return { start: null, end: null };
    }
  };

  // ==================== EDIT DATA ====================
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingReservationId, setEditingReservationId] = useState<number | null>(null);

  const [editForm, setEditForm] = useState({
    plateNumber: '',
    name: '',
    brand: '',
    model: '',
    color: '',
    vehicleType: '',
    startDate: '',
    startTime: '',
    endDate: '',
    endTime: '',
    spaceId: null as number | null,
    spaceCode: '',
  });

  const openEditModal = (r: any) => {
    setEditingReservationId(r.id);

    setEditForm({
      plateNumber: r.plateNumber || '',
      name: r.name || '',
      brand: r.brand || '',
      model: r.model || '',
      color: r.color || '',
      vehicleType: r.vehicleType || '',
      startDate: r.startDate ? r.startDate.split("T")[0] : '',
      startTime: r.startDate ? format(new Date(r.startDate), "HH:mm") : '',
      endDate: r.endDate ? r.endDate.split("T")[0] : '',
      endTime: r.endDate ? format(new Date(r.endDate), "HH:mm") : '',
      spaceId: r.space_id || null,
      spaceCode: r.spaceCode || '',
    });

    setIsEditModalOpen(true);
  };

  // ==================== CANCEL RESERVATION ====================
  const handleCancelReservation = async (id: number) => {
    const result = await Swal.fire({
      title: "Cancel reservation?",
      text: "This will mark the reservation as cancelled.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Yes, cancel it"
    });

    if (!result.isConfirmed) return;

    try {
      const token = sessionStorage.getItem("token");

      const res = await fetch(`/api/reservations/cancel/${id}`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setToast({
        type: "success",
        msg: "Reservation cancelled"
      });

      fetchReservations();
      fetchMapData();

      // 🔥 UNDO SNACKBAR
      showUndoToast(id);

    } catch (err: any) {
      setToast({ type: "error", msg: err.message });
    }

    setTimeout(() => setToast(null), 4000);
  };
  
  const showUndoToast = (id: number) => {
    let undoTimeout = setTimeout(() => {
      // final commit after 10 sec
    }, 10000);

    Swal.fire({
      toast: true,
      position: "bottom-end",
      icon: "info",
      title: "Reservation cancelled",
      showConfirmButton: true,
      confirmButtonText: "Undo",
      timer: 10000,
      timerProgressBar: true,
    }).then(async (result) => {
      if (result.isConfirmed) {
        clearTimeout(undoTimeout);

        try {
          const token = sessionStorage.getItem("token");

          await fetch(`/api/reservations/restore/${id}`, {
            method: "PATCH",
            headers: {
              Authorization: `Bearer ${token}`
            }
          });

          setToast({
            type: "success",
            msg: "Reservation restored"
          });

          fetchReservations();
          fetchMapData();

        } catch (err) {
          setToast({
            type: "error",
            msg: "Failed to restore"
          });
        }
      }
    });
  };
  
  useEffect(() => {
    fetchReservations();
    fetchMapData();
    fetchVehicleTypes();
  }, [fetchReservations]);

  // === HELPER FUNCTIONS ===
  const addBookingRow = () => {
    const today = format(new Date(), "yyyy-MM-dd");
    setBookings(prev => [...prev, {
      id: Date.now(),
      startDate: today,
      endDate: today,
      startTime: '09:00',
      endTime: '17:00',
    }]);
  };

  const removeBookingRow = (id: number) => {
    if (bookings.length === 1) return;
    setBookings(prev => prev.filter(b => b.id !== id));
  };

  const updateBooking = (id: number, field: string, value: string) => {
    setBookings(prev =>
      prev.map(b => b.id === id ? { ...b, [field]: value } : b)
    );
  };

  const resetModal = () => {
    setShowBookingModal(false);
    setIsSelectingSlot(false);
    setSelectedSlot({ spaceId: null, spaceCode: "", lotName: "" });
    setVehicleInfo({ plateNumber: '', name: '', brand: '', model: '', color: '', vehicleType: '' });
    setBookings([]);
  };

  // --- SUBMIT HANDLER ---
  const handleSubmit = async () => {
    if (!selectedSlot.spaceId) {
      setToast({ type: 'error', msg: 'Please select a parking bay.' });
      return;
    }
    if (!vehicleInfo.plateNumber?.trim()) {
      setToast({ type: 'error', msg: 'Plate number is required.' });
      return;
    }
    if (bookings.length === 0) {
      setToast({ type: 'error', msg: 'Please add at least one booking period.' });
      return;
    }

    // Validation
    for (let i = 0; i < bookings.length; i++) {
      const b = bookings[i];
      const startStr = `${b.startDate}T${b.startTime}:00`;
      const endStr = `${b.endDate}T${b.endTime}:00`;

      const startTime = new Date(startStr).getTime();
      const endTime = new Date(endStr).getTime();

      if (isNaN(startTime) || isNaN(endTime)) {
        setToast({ type: 'error', msg: `Period ${i + 1}: Invalid date or time.` });
        return;
      }
      if (endTime <= startTime) {
        setToast({
          type: 'error',
          msg: `Period ${i + 1}: End time must be AFTER start time`
        });
        return;
      }
    }

    setIsSubmitting(true);
    const groupId = uuidv4();

    try {
      const token = sessionStorage.getItem('token');

      const periods = bookings.map(b => ({
        startAt: `${b.startDate}T${b.startTime}:00`,
        endAt: `${b.endDate}T${b.endTime}:00`
      }));

      const res = await fetch('/api/reservations/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          spaceId: selectedSlot.spaceId,
          plateNumber: vehicleInfo.plateNumber.trim().toUpperCase(),
          name: vehicleInfo.name || null,
          brand: vehicleInfo.brand || null,
          model: vehicleInfo.model || null,
          color: vehicleInfo.color || null,
          vehicleType: vehicleInfo.vehicleType || null,
          periods,
          groupId
        })
      });

      const result = await res.json();

      if (res.ok) {
        setToast({ type: 'success', msg: result.message || `🎉 ${bookings.length} reservation(s) created successfully!` });
        resetModal();
        fetchReservations();
        fetchMapData();
      } else {
        throw new Error(result.error || "Failed to create reservations");
      }
    } catch (err: any) {
      console.error("Submit Error:", err);
      setToast({ type: 'error', msg: err.message || "Failed to create reservation." });
    } finally {
      setIsSubmitting(false);
      setTimeout(() => setToast(null), 5000);
    }
  };

  // --- FILTERED RESERVATIONS WITH DATE FILTER ---
  const filteredReservations = useMemo(() => {
    let filtered = [...reservations];
    
    // Apply status filter
    if (activeFilter !== 'all') {
      filtered = filtered.filter(r => r.status === activeFilter);
    }
    
    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(r => {
        const plate = r.plateNumber?.toLowerCase() || "";
        const name = r.name?.toLowerCase() || "";
        return plate.includes(searchTerm.toLowerCase()) || name.includes(searchTerm.toLowerCase());
      });
    }
    
    // Apply date filter
    const dateRange = getDateRange(dateFilterType);
    if (dateRange.start && dateRange.end) {
      filtered = filtered.filter(r => {
        const bookingDate = parseISO(r.startDate || r.start_at);
        return isWithinInterval(bookingDate, { start: dateRange.start!, end: dateRange.end! });
      });
    }
    
    return filtered;
  }, [reservations, searchTerm, activeFilter, dateFilterType, customStartDate, customEndDate]);

  // --- PAGINATION CALCULATIONS ---
  const totalPages = Math.ceil(filteredReservations.length / itemsPerPage);
  const paginatedReservations = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredReservations.slice(startIndex, endIndex);
  }, [filteredReservations, currentPage]);

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, activeFilter, dateFilterType, customStartDate, customEndDate]);

  const getStatusBadge = (status: string) => {
    const map: any = {
      'Active': "bg-emerald-100 text-emerald-700 border-emerald-200",
      'Completed': "bg-sky-100 text-sky-700 border-sky-200",
      'Cancelled': "bg-rose-100 text-rose-700 border-rose-200",
    };
    const style = map[status] || "bg-gray-100 text-gray-700 border-gray-200";
    return <span className={`px-3 py-1 text-[10px] font-black rounded-full border uppercase tracking-tighter ${style}`}>{status}</span>;
  };

  const handleUpdateReservation = async () => {
    try {
      const token = sessionStorage.getItem('token');

      const res = await fetch(`/api/reservations/${editingReservationId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          plateNumber: editForm.plateNumber,
          name: editForm.name,
          brand: editForm.brand,
          model: editForm.model,
          color: editForm.color,
          vehicleType: editForm.vehicleType,
          startAt: `${editForm.startDate}T${editForm.startTime}:00`,
          endAt: `${editForm.endDate}T${editForm.endTime}:00`,
          spaceId: editForm.spaceId
        })
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Update failed");

      setToast({ type: "success", msg: "Reservation updated successfully!" });

      setIsEditModalOpen(false);
      fetchReservations();
    } catch (err: any) {
      setToast({ type: "error", msg: err.message });
    }
  };

  // ==================== JSX ====================
  return (
    <Layout>
      <PageWrapper>
        {/* Toolbar + Reservation List */}
        <div className="flex flex-col gap-6">
          <div className="bg-white rounded-3xl shadow-xl border border-zinc-200 overflow-hidden flex flex-col">
            <div className="px-6 py-5 border-b bg-white flex flex-col gap-5">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                {/* Status Filters */}
                <div className="flex bg-zinc-100 rounded-2xl p-1.5 gap-1.5 w-fit shadow-inner">
                  {['all', 'Active', 'Completed', 'Cancelled'].map(f => (
                    <button key={f} onClick={() => setActiveFilter(f as any)}
                      className={cn("px-6 py-2 text-xs font-black rounded-xl transition-all uppercase tracking-widest",
                        activeFilter === f ? "bg-white shadow-md text-indigo-700 ring-1 ring-black/5" : "text-zinc-400 hover:text-zinc-600 hover:bg-white/50"
                      )}>
                      {f}
                    </button>
                  ))}
                </div>

                {/* Search and New Booking Button */}
                <div className="flex items-center gap-4">
                  <div className="relative w-full lg:w-72">
                    <Search className="absolute left-3.5 top-3 text-zinc-400" size={18} />
                    <input value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                      className="w-full h-11 pl-11 py-2 border border-zinc-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 transition-all bg-zinc-50/50"
                      placeholder="Search plate or name..." />
                  </div>
                  <Button onClick={() => {
                    setIsSelectingSlot(false);
                    setShowBookingModal(true);
                    setBookings([{
                      id: Date.now(),
                      startDate: format(new Date(), "yyyy-MM-dd"),
                      endDate: format(new Date(), "yyyy-MM-dd"),
                      startTime: '07:00',
                      endTime: '16:00',
                    }]);
                  }}
                    className="bg-slate-900 hover:bg-black gap-2 font-black uppercase tracking-widest px-8 h-11 rounded-2xl shadow-lg shadow-slate-200 transition-all active:scale-95 text-xs">
                    <PlusCircle size={18} /> New Booking
                  </Button>
                </div>
              </div>

              {/* DATE FILTER SECTION */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-2 border-t border-zinc-100">
                <div className="flex flex-wrap items-center gap-2">
                  <Filter size={16} className="text-zinc-400" />
                  <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Date:</span>
                  
                  {(['all', 'last7days', 'thisMonth', 'lastMonth', 'thisYear', 'lastYear'] as DateFilterType[]).map((filter) => (
                    <button
                      key={filter}
                      onClick={() => setDateFilterType(filter)}
                      className={cn(
                        "px-3 py-1.5 text-xs font-bold rounded-xl transition-all uppercase tracking-wider",
                        dateFilterType === filter
                          ? "bg-indigo-100 text-indigo-700 shadow-sm"
                          : "text-zinc-500 hover:bg-zinc-100"
                      )}
                    >
                      {filter === 'all' ? 'All Time' : 
                       filter === 'last7days' ? 'Last 7 Days' :
                       filter === 'thisMonth' ? 'This Month' :
                       filter === 'lastMonth' ? 'Last Month' :
                       filter === 'thisYear' ? 'This Year' : 'Last Year'}
                    </button>
                  ))}
                </div>

                {/* CUSTOM DATE RANGE */}
                {dateFilterType === 'custom' && (
                  <div className="flex items-center gap-3 animate-in slide-in-from-left-2">
                    <input
                      type="date"
                      value={customStartDate}
                      onChange={(e) => setCustomStartDate(e.target.value)}
                      className="px-3 py-1.5 text-sm border border-zinc-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                      placeholder="Start Date"
                    />
                    <span className="text-zinc-400 text-sm">—</span>
                    <input
                      type="date"
                      value={customEndDate}
                      onChange={(e) => setCustomEndDate(e.target.value)}
                      className="px-3 py-1.5 text-sm border border-zinc-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
                      placeholder="End Date"
                    />
                    <button
                      onClick={() => {
                        if (customStartDate && customEndDate) {
                          setDateFilterType('custom');
                        }
                      }}
                      className="px-3 py-1.5 bg-indigo-600 text-white text-xs font-bold rounded-xl hover:bg-indigo-700 transition-colors"
                    >
                      Apply
                    </button>
                  </div>
                )}

                {/* RESET BUTTON */}
                <button
                  onClick={resetFilters}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-zinc-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"
                >
                  <XCircle size={14} />
                  Reset All
                </button>
              </div>

              {/* ACTIVE FILTERS DISPLAY */}
              {(activeFilter !== 'all' || searchTerm || dateFilterType !== 'all') && (
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-zinc-100">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Active filters:</span>
                  {activeFilter !== 'all' && (
                    <span className="px-2 py-1 bg-indigo-50 text-indigo-600 text-[10px] font-bold rounded-full">
                      Status: {activeFilter}
                    </span>
                  )}
                  {searchTerm && (
                    <span className="px-2 py-1 bg-indigo-50 text-indigo-600 text-[10px] font-bold rounded-full">
                      Search: {searchTerm}
                    </span>
                  )}
                  {dateFilterType !== 'all' && dateFilterType !== 'custom' && (
                    <span className="px-2 py-1 bg-indigo-50 text-indigo-600 text-[10px] font-bold rounded-full">
                      Date: {dateFilterType === 'last7days' ? 'Last 7 Days' :
                              dateFilterType === 'thisMonth' ? 'This Month' :
                              dateFilterType === 'lastMonth' ? 'Last Month' :
                              dateFilterType === 'thisYear' ? 'This Year' : 'Last Year'}
                    </span>
                  )}
                  {dateFilterType === 'custom' && customStartDate && customEndDate && (
                    <span className="px-2 py-1 bg-indigo-50 text-indigo-600 text-[10px] font-bold rounded-full">
                      Date: {format(parseISO(customStartDate), 'MMM dd')} - {format(parseISO(customEndDate), 'MMM dd, yyyy')}
                    </span>
                  )}
                  <button onClick={resetFilters} className="text-[10px] text-red-500 hover:text-red-700 font-bold">
                    Clear all
                  </button>
                </div>
              )}
            </div>

            {/* Reservations List with Fixed Height Container */}
            <div className="bg-zinc-50/50">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-32 gap-3 text-zinc-400 font-medium min-h-[500px]">
                  <Loader2 className="animate-spin text-indigo-500" size={32} />
                  <p className="animate-pulse">Fetching records...</p>
                </div>
              ) : (
                <>
                  {/* Fixed Height Scrollable Container */}
                  <div className="min-h-[500px] max-h-[600px] overflow-y-auto">
                    {paginatedReservations.length === 0 ? (
                      <div className="flex items-center justify-center min-h-[500px]">
                        <div className="text-center py-32 text-zinc-400 font-medium italic border-2 border-dashed border-zinc-200 rounded-3xl mx-4 w-full">
                          No records found for the selected filters.
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3 p-4">
                        {paginatedReservations.map(r => (
                          <div key={r.id} className="bg-white p-5 rounded-2xl border border-zinc-200 flex items-center justify-between hover:shadow-md transition-all group">
                            <div className="flex items-center gap-4">
                              <div className="bg-indigo-50 text-indigo-700 font-mono font-black px-4 py-2.5 rounded-xl border border-indigo-100 text-lg tracking-wider">
                                {r.plateNumber}
                              </div>
                              <div>
                                <p className="font-bold text-slate-800">{r.name || "Customer"}</p>
                                <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">{r.brand} {r.model} • {r.vehicleType}</p>
                                <p className="text-[10px] text-slate-400 mt-0.5">
                                  {format(parseISO(r.startDate || r.start_at), "MMM dd, yyyy • hh:mm a")}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-12">
                              <div className="text-right hidden md:block">
                                <p className="text-sm font-bold text-slate-700">{format(new Date(r.startDate || r.start_at), "MMM dd, yyyy")}</p>
                                <p className="text-[10px] text-slate-400 font-bold uppercase">{format(new Date(r.startDate || r.start_at), "hh:mm a")} ● {format(new Date(r.endDate || r.end_at), "hh:mm a")}</p>
                              </div>
                              <div className="text-right min-w-[140px]">
                                <div className="px-3 py-2 rounded-xl w-[150px] flex flex-col justify-center items-end">
                                  <p className="text-xl font-black text-indigo-700 leading-none">
                                    {r.spaceCode}
                                  </p>
                                  <p className="text-[11px] font-bold text-indigo-500 uppercase tracking-wide truncate w-full text-right">
                                    {r.lotName}
                                  </p>
                                </div>
                              </div>
                              <div className="w-24 text-center">{getStatusBadge(r.status)}</div>
                              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                  onClick={() => openEditModal(r)}
                                  className="p-2 rounded-lg hover:bg-indigo-50 text-slate-400 hover:text-indigo-600"
                                >
                                  <Edit2 size={16} />
                                </button>
                                <button
                                  onClick={() => handleCancelReservation(r.id)}
                                  className="p-2 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* STATIONARY PAGINATION - Always visible */}
                  <div className="p-6 border-t border-slate-100 bg-slate-50/30">
                    {totalPages > 1 ? (
                      <Pagination>
                        <PaginationContent>
                          <PaginationItem>
                            <PaginationPrevious
                              href="#"
                              onClick={(e) => {
                                e.preventDefault();
                                if (currentPage > 1) setCurrentPage((p) => p - 1);
                              }}
                              className={
                                currentPage === 1
                                  ? "pointer-events-none opacity-50"
                                  : "cursor-pointer"
                              }
                            />
                          </PaginationItem>

                          {[...Array(Math.min(totalPages, 7))].map((_, i) => {
                            let pageNum;
                            if (totalPages <= 7) {
                              pageNum = i + 1;
                            } else if (currentPage <= 4) {
                              pageNum = i + 1;
                              if (i === 6) pageNum = totalPages;
                            } else if (currentPage >= totalPages - 3) {
                              pageNum = totalPages - 6 + i;
                            } else {
                              pageNum = currentPage - 3 + i;
                            }
                            
                            // Show ellipsis for large page numbers
                            if (i === 5 && totalPages > 7 && currentPage <= 4) {
                              return (
                                <PaginationItem key="ellipsis1">
                                  <span className="px-3 py-2">...</span>
                                </PaginationItem>
                              );
                            }
                            if (i === 1 && totalPages > 7 && currentPage >= totalPages - 3) {
                              return (
                                <PaginationItem key="ellipsis2">
                                  <span className="px-3 py-2">...</span>
                                </PaginationItem>
                              );
                            }
                            
                            return (
                              <PaginationItem key={i}>
                                <PaginationLink
                                  href="#"
                                  isActive={currentPage === pageNum}
                                  onClick={(e) => {
                                    e.preventDefault();
                                    setCurrentPage(pageNum);
                                  }}
                                  className="cursor-pointer"
                                >
                                  {pageNum}
                                </PaginationLink>
                              </PaginationItem>
                            );
                          })}

                          <PaginationItem>
                            <PaginationNext
                              href="#"
                              onClick={(e) => {
                                e.preventDefault();
                                if (currentPage < totalPages) setCurrentPage((p) => p + 1);
                              }}
                              className={
                                currentPage === totalPages
                                  ? "pointer-events-none opacity-50"
                                  : "cursor-pointer"
                              }
                            />
                          </PaginationItem>
                        </PaginationContent>
                      </Pagination>
                    ) : (
                      // Show empty div to maintain height when only one page
                      <div className="h-10" />
                    )}
                    
                    {/* Results count indicator */}
                    <div className="text-center text-xs text-zinc-400 mt-3">
                      Showing {paginatedReservations.length} of {filteredReservations.length} results
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* ====================== MODAL (New Booking) ====================== */}
        {showBookingModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/70 backdrop-blur-sm p-4">
            <div className={cn(
              "bg-white rounded-3xl shadow-2xl flex flex-col w-full max-w-5xl max-h-[94vh] overflow-hidden",
              isSelectingSlot && "max-w-6xl h-[94vh]"
            )}>

              {/* HEADER */}
              {!isSelectingSlot ? (
                <div className="px-8 py-6 border-b flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-black">Create Multi-Period Booking</h2>
                    <p className="text-zinc-500 text-sm">Multi-date • Per-date time</p>
                  </div>
                  <button onClick={resetModal} className="text-3xl text-zinc-400 hover:text-zinc-600">✕</button>
                </div>
              ) : (
                <div className="bg-slate-900 text-white p-6 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <button onClick={() => setIsSelectingSlot(false)} className="hover:bg-white/10 p-2 rounded-full">
                      <ArrowLeft size={20} />
                    </button>
                    <MapPin className="text-emerald-400" size={24} />
                    <div>
                      <h3 className="font-bold text-lg">Assign Parking Bay</h3>
                      <p className="text-slate-400 text-sm">This bay applies to all periods</p>
                    </div>
                  </div>
                  {selectedSlot.spaceCode && (
                    <div className="bg-white/10 px-5 py-2.5 rounded-xl border border-white/20 text-right">
                      <p className="text-[10px] uppercase tracking-widest text-slate-300 font-black mb-0.5">Selected</p>
                      <p className="text-2xl font-black text-emerald-400 leading-none tracking-tight">{selectedSlot.spaceCode}</p>
                    </div>
                  )}
                </div>
              )}

              {/* MAP VIEW */}
              {isSelectingSlot ? (
                <div className="flex-1 flex flex-col min-h-0 bg-slate-50">
                  <div className="flex overflow-x-auto bg-white border-b border-slate-200 shrink-0 custom-scroll z-10">
                    {parkingLots.map(lot => (
                      <button
                        key={lot.lot_id}
                        onClick={() => setActiveLotTab(lot.lot_id)}
                        className={`px-8 py-5 font-black text-xs uppercase tracking-widest transition-all border-b-4 flex-shrink-0
                          ${activeLotTab === lot.lot_id 
                            ? 'border-indigo-600 text-indigo-600 bg-indigo-50/50' 
                            : 'border-transparent text-slate-400 hover:text-slate-700'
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
                        handleSlotClick={(slot: any) => {
                          if (slot.status?.toLowerCase() !== 'available') return;
                          setSelectedSlot({
                            spaceId: slot.space_id,
                            spaceCode: slot.space_code,
                            lotName: slot.zone_name || lot.name
                          });
                          setIsSelectingSlot(false);
                        }}
                      />
                    )}
                  </div>
                </div>
              ) : (
                /* MAIN FORM */
                <div className="flex-1 overflow-y-auto px-8 py-6 space-y-8">
                  {/* Vehicle Info Section */}
                  <div>
                    <h3 className="font-bold mb-4">Vehicle Information</h3>
                    <div className="grid grid-cols-2 gap-4 mb-6">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Plate Number</label>
                        <div className="relative">
                          <Hash className="absolute left-4 top-3.5 text-zinc-400" size={16} />
                          <input
                            value={vehicleInfo.plateNumber}
                            onChange={e => setVehicleInfo({ ...vehicleInfo, plateNumber: e.target.value.toUpperCase() })}
                            placeholder="ABC 1234"
                            className="w-full h-12 pl-11 pr-4 border border-zinc-200 rounded-2xl font-black text-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white shadow-sm"
                          />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Driver Name</label>
                        <div className="relative">
                          <User className="absolute left-4 top-3.5 text-zinc-400" size={16} />
                          <input
                            value={vehicleInfo.name}
                            onChange={e => setVehicleInfo({ ...vehicleInfo, name: e.target.value })}
                            placeholder="Full Name"
                            className="w-full h-12 pl-11 pr-4 border border-zinc-200 rounded-2xl font-bold focus:ring-2 focus:ring-indigo-500 outline-none bg-white shadow-sm"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Vehicle Category */}
                    <div className="space-y-3 mb-6">
                      <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest ml-1">Vehicle Category</label>
                      <div className="grid grid-cols-4 gap-3">
                        {vehicleTypes.map((t) => {
                          const rawName = t.type_name || t.name || t.NAME || "Unknown";
                          const typeName = rawName.trim();
                          const displayName = typeName.charAt(0).toUpperCase() + typeName.slice(1).toLowerCase();
                          let Icon = Car;
                          const lower = typeName.toLowerCase();
                          if (lower.includes("motor") || lower.includes("bike") || lower.includes("scooter")) Icon = Motorbike;
                          else if (lower.includes("van")) Icon = Van;
                          else if (lower.includes("truck") || lower.includes("lorry")) Icon = Truck;

                          const isActive = vehicleInfo.vehicleType === lower;

                          return (
                            <button
                              key={t.type_id}
                              type="button"
                              onClick={() => setVehicleInfo({ ...vehicleInfo, vehicleType: lower })}
                              className={cn("flex flex-col items-center justify-center h-20 rounded-2xl border-2 transition-all duration-200 active:scale-95",
                                isActive ? "border-indigo-600 bg-indigo-50 text-indigo-700 shadow-md scale-[1.04]" : "border-zinc-200 bg-white hover:border-zinc-300 hover:text-zinc-700"
                              )}
                            >
                              <Icon className="w-7 h-7 mb-2" />
                              <span className="text-[10px] font-black uppercase tracking-tighter text-center leading-tight">{displayName}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Brand, Model, Color */}
                    <div className="grid grid-cols-3 gap-3">
                      <input
                        value={vehicleInfo.brand}
                        onChange={e => setVehicleInfo({ ...vehicleInfo, brand: e.target.value })}
                        placeholder="Brand"
                        className="h-12 px-4 border border-zinc-200 rounded-xl font-medium focus:ring-2 focus:ring-indigo-500 outline-none bg-white text-sm"
                      />
                      <input
                        value={vehicleInfo.model}
                        onChange={e => setVehicleInfo({ ...vehicleInfo, model: e.target.value })}
                        placeholder="Model"
                        className="h-12 px-4 border border-zinc-200 rounded-xl font-medium focus:ring-2 focus:ring-indigo-500 outline-none bg-white text-sm"
                      />
                      <input
                        value={vehicleInfo.color}
                        onChange={e => setVehicleInfo({ ...vehicleInfo, color: e.target.value })}
                        placeholder="Color"
                        className="h-12 px-4 border border-zinc-200 rounded-xl font-medium focus:ring-2 focus:ring-indigo-500 outline-none bg-white text-sm"
                      />
                    </div>
                  </div>

                  {/* Parking Bay Selection */}
                  <div>
                    <h3 className="font-bold mb-4">Parking Bay</h3>
                    <div className={cn("p-5 rounded-3xl border-2 flex items-center justify-between transition-all duration-300",
                      selectedSlot.spaceId ? 'bg-emerald-50 border-emerald-200 shadow-inner' : 'bg-slate-50 border-dashed border-slate-300')}>
                      <div className="flex items-center gap-4">
                        <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center transition-all shadow-sm",
                          selectedSlot.spaceId ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-400')}>
                          <MapPin size={28} />
                        </div>
                        <div>
                          <p className={cn("text-[10px] font-black uppercase tracking-widest", selectedSlot.spaceId ? 'text-emerald-600' : 'text-slate-400')}>Bay Assignment</p>
                          <p className={cn("text-2xl font-black leading-tight", selectedSlot.spaceId ? 'text-slate-900' : 'text-slate-300 italic')}>
                            {selectedSlot.spaceCode || "Not Selected"}
                          </p>
                        </div>
                      </div>
                      <Button
                        onClick={async () => {
                          await fetchMapData();
                          setIsSelectingSlot(true);
                        }}
                        variant="outline"
                        className={cn("rounded-xl px-6 py-5 font-bold transition-all",
                          selectedSlot.spaceId ? 'bg-white border-emerald-200 text-emerald-600' : 'bg-slate-900 text-white shadow-lg')}
                      >
                        {selectedSlot.spaceId ? 'Change Bay' : 'Select on Map'}
                      </Button>
                    </div>
                  </div>

                  {/* Calendar + Time Editors */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div className="bg-white border rounded-2xl p-4 w-fit">
                      <DayPicker
                        mode="multiple"
                        selected={bookings.map(b => new Date(b.startDate))}
                        onSelect={(dates) => {
                          if (!dates) return;

                          const formatDate = (d: Date) =>
                            `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

                          const updated = dates.map(d => {
                            const f = formatDate(d);
                            const existing = bookings.find(b => b.startDate === f);
                            return existing || {
                              id: Date.now() + Math.random(),
                              startDate: f,
                              endDate: f,
                              startTime: "09:00",
                              endTime: "17:00"
                            };
                          });

                          updated.sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
                          setBookings(updated);
                        }}
                      />
                    </div>

                    <div className="space-y-3 max-h-[320px] overflow-y-auto pr-2">
                      {bookings.map((b) => (
                        <div key={b.id} className="bg-white border rounded-xl p-4 flex items-center gap-4">
                          <span className="w-28 font-medium text-indigo-600">{b.startDate}</span>
                          <input
                            type="time"
                            value={b.startTime}
                            onChange={e => updateBooking(b.id, "startTime", e.target.value)}
                            className="h-10 border rounded-lg px-3"
                          />
                          <input
                            type="time"
                            value={b.endTime}
                            onChange={e => updateBooking(b.id, "endTime", e.target.value)}
                            className="h-10 border rounded-lg px-3"
                          />
                          <button onClick={() => removeBookingRow(b.id)} className="text-rose-500 hover:text-rose-700 ml-auto">
                            <Trash2 size={18} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Summary */}
                  {bookings.length > 0 && (
                    <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-4 flex justify-between text-sm">
                      <div>
                        <span className="font-bold text-indigo-700">{bookings.length}</span> dates selected
                      </div>
                      <div>
                        {bookings[0].startDate} → {bookings[bookings.length - 1].startDate}
                      </div>
                    </div>
                  )}

                  {/* Submit Button */}
                  <Button
                    onClick={handleSubmit}
                    disabled={isSubmitting || bookings.length === 0}
                    className="w-full h-14 rounded-2xl bg-slate-900 hover:bg-black text-white font-bold text-lg transition-all"
                  >
                    {isSubmitting ? <Loader2 className="animate-spin mr-2" /> : null}
                    Confirm {bookings.length} Reservation{bookings.length > 1 && "s"}
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Edit Modal */}
        {isEditModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="bg-white w-full max-w-2xl rounded-3xl p-6 space-y-4">
              <h2 className="text-xl font-black">Edit Reservation</h2>
              <div className="grid grid-cols-2 gap-3">
                <input
                  value={editForm.plateNumber}
                  onChange={e => setEditForm({ ...editForm, plateNumber: e.target.value })}
                  className="border p-2 rounded-xl"
                  placeholder="Plate Number"
                />
                <input
                  value={editForm.name}
                  onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                  className="border p-2 rounded-xl"
                  placeholder="Name"
                />
                <input
                  value={editForm.brand}
                  onChange={e => setEditForm({ ...editForm, brand: e.target.value })}
                  className="border p-2 rounded-xl"
                  placeholder="Brand"
                />
                <input
                  value={editForm.model}
                  onChange={e => setEditForm({ ...editForm, model: e.target.value })}
                  className="border p-2 rounded-xl"
                  placeholder="Model"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input type="date"
                  value={editForm.startDate}
                  onChange={e => setEditForm({ ...editForm, startDate: e.target.value })}
                  className="border p-2 rounded-xl"
                />
                <input type="time"
                  value={editForm.startTime}
                  onChange={e => setEditForm({ ...editForm, startTime: e.target.value })}
                  className="border p-2 rounded-xl"
                />
                <input type="date"
                  value={editForm.endDate}
                  onChange={e => setEditForm({ ...editForm, endDate: e.target.value })}
                  className="border p-2 rounded-xl"
                />
                <input type="time"
                  value={editForm.endTime}
                  onChange={e => setEditForm({ ...editForm, endTime: e.target.value })}
                  className="border p-2 rounded-xl"
                />
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <button
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 rounded-xl border"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdateReservation}
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Toast */}
        {toast && (
          <div className={`fixed bottom-8 right-8 px-6 py-5 rounded-2xl shadow-2xl flex items-center gap-4 font-black z-[100] ${toast.type === 'success' ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'}`}>
            {toast.type === 'success' ? <ShieldCheck size={24} /> : <AlertCircle size={24} />}
            <span className="tracking-tight">{toast.msg}</span>
          </div>
        )}
      </PageWrapper>

      <style>{`.custom-scroll::-webkit-scrollbar { width: 6px; height: 6px; } .custom-scroll::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 10px; }`}</style>
    </Layout>
  );
}