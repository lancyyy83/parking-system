import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import { Car, Motorbike, Truck, Van, Plus, Settings2, Map, Clock, AlertCircle } from 'lucide-react';
import { useParking, type VehicleType } from '../../context/ParkingContext';
import { motion } from "framer-motion";
import PageWrapper from '../../components/PageWrapper';
import Modal from '../../components/Modal';
import { Button } from "@/components/ui/button";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"

const containerVariants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.03 }
  }
};

const slotVariants = {
  hidden: { opacity: 0, scale: 0.6, y: 10 },
  show: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { type: "spring", stiffness: 300, damping: 18 }
  }
};

const ParkingMap = () => {
  const defaultReserveForm = {
    name: '',
    plateNumber: '',
    vehicleType: 'Car',
    brand: '',
    model: '',
    color: '',
    schedule: '', 
    start: '',      
    end: '',
  };

  const [showReservationModal, setShowReservationModal] = useState(false);
  const [selectedReservation, setSelectedReservation] = useState<any | null>(null);
  const [showReserveModal, setShowReserveModal] = useState(false);
  const [reserveSlot, setReserveSlot] = useState<any | null>(null);
  const [reserveForm, setReserveForm] = useState(defaultReserveForm);
  const [currentTime, setCurrentTime] = useState(new Date());

  // --- NEW: Recurring Days State ---
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  
  const daysOfWeek = [
    { id: 1, label: 'Mon' },
    { id: 2, label: 'Tue' },
    { id: 3, label: 'Wed' },
    { id: 4, label: 'Thu' },
    { id: 5, label: 'Fri' },
    { id: 6, label: 'Sat' },
    { id: 0, label: 'Sun' }
  ];

  const toggleDay = (dayId: number) => {
    setSelectedDays(prev => 
      prev.includes(dayId) ? prev.filter(d => d !== dayId) : [...prev, dayId]
    );
  };
  // ---------------------------------

  // Error Modal State
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Cancel Confirmation Modal State
  const [showCancelConfirmModal, setShowCancelConfirmModal] = useState(false);

  const displayError = (msg: string) => {
    setErrorMessage(msg);
    setShowErrorModal(true);
  };

  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const {
    slots,
    zones,
    parkedVehicles,
    createZone,
    updateZone,
    updateSlotStatus,
    reservations,
    refreshParkingData
  } = useParking();

  // --- UPDATED: handleReserve with Multi-Day Logic ---
  const handleReserve = async () => {
    if (!reserveSlot) return;

    if (!reserveForm.plateNumber.trim()) {
      displayError("Plate Number is required to make a reservation.");
      return;
    }

    try {
      const startValue = reserveForm.start ? new Date(reserveForm.start) : null;
      const endValue = reserveForm.end ? new Date(reserveForm.end) : null;
      
      if (!startValue || !endValue || isNaN(startValue.getTime()) || isNaN(endValue.getTime())) {
        displayError('Please provide a valid start and end datetime.');
        return;
      }

      let userId = sessionStorage.getItem('userId');
      if (!userId) {
        const token = sessionStorage.getItem('token');
        if (token) {
          try {
            const payload64 = token.split('.')[1];
            if (payload64) {
              const decoded = JSON.parse(atob(payload64));
              if (decoded?.id != null) userId = String(decoded.id);
            }
          } catch { /* ignore */ }
        }
      }

      // Base Payload Template
      const basePayload: Record<string, unknown> = {
        space_code: reserveSlot.id,
        status: 'Active',
        name: reserveForm.name || null,
        plate_number: reserveForm.plateNumber,
        vehicle_type: reserveForm.vehicleType || 'Car',
        brand: reserveForm.brand || null,
        model: reserveForm.model || null,
        color: reserveForm.color || null,
        notes: reserveForm.schedule || null,
      };
      if (userId != null && userId !== '') basePayload.user_id = Number(userId);

      const payloads = [];

      // Logic Branch: Single vs Multiple Days
      if (selectedDays.length === 0) {
        // NORMAL: Single Continuous Block
        payloads.push({
          ...basePayload,
          start_at: startValue.toISOString(),
          end_at: endValue.toISOString()
        });
      } else {
        // MULTI-DAY: Create separate daily reservations
        const startHours = startValue.getHours();
        const startMins = startValue.getMinutes();
        const endHours = endValue.getHours();
        const endMins = endValue.getMinutes();

        let current = new Date(startValue);
        current.setHours(0, 0, 0, 0); // Start at midnight for accurate looping
        
        let endLimit = new Date(endValue);
        endLimit.setHours(23, 59, 59, 999);

        while (current <= endLimit) {
          if (selectedDays.includes(current.getDay())) {
            const specificStart = new Date(current);
            specificStart.setHours(startHours, startMins, 0, 0);

            const specificEnd = new Date(current);
            specificEnd.setHours(endHours, endMins, 0, 0);

            payloads.push({
              ...basePayload,
              start_at: specificStart.toISOString(),
              end_at: specificEnd.toISOString()
            });
          }
          current.setDate(current.getDate() + 1); // Move to next day
        }
      }

      if (payloads.length === 0) {
        displayError("No valid days found in your selected date range.");
        return;
      }

      // Optimistic UI update
      updateSlotStatus(reserveSlot.id, 'reserved');

      // Send all reservations to the backend concurrently
      const token = sessionStorage.getItem('token');
      const requests = payloads.map(payload => 
        fetch('/api/reservations', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(payload),
        }).then(async res => {
          if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            throw new Error(err.error || 'Failed to save a reservation');
          }
          return res;
        })
      );

      await Promise.all(requests);
      refreshParkingData();

    } catch (err: any) {
      console.error('Failed to save reservation:', err);
      displayError(`Error saving reservation: ${err.message || 'Network issue'}.`);
      updateSlotStatus(reserveSlot.id, 'available'); // Revert optimistic update
      return;
    }

    // Cleanup and close
    setShowReserveModal(false);
    setReserveSlot(null);
    setReserveForm(defaultReserveForm);
    setSelectedDays([]); // Reset days

  };

  const handleCancelClick = () => {
    setShowCancelConfirmModal(true);
  };

  const confirmCancelReservation = async () => {
    if (!selectedReservation || !selectedReservation.id) return;

    try {
      const token = sessionStorage.getItem('token');
      const res = await fetch(`/api/reservations/${selectedReservation.id}/cancel`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Server error' }));
        displayError(`Failed to cancel: ${err.error}`);
        setShowCancelConfirmModal(false);
        return;
      }

      setShowCancelConfirmModal(false);
      setShowReservationModal(false);
      setSelectedReservation(null);
      refreshParkingData(); 
      
    } catch (err) {
      console.error('Failed to cancel reservation', err);
      displayError('A network error occurred while trying to cancel.');
      setShowCancelConfirmModal(false);
    }
  };

  const [editingZone, setEditingZone] = useState<any | null>(null);
  const [filterVehicle, setFilterVehicle] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const [currentLevel, setCurrentLevel] = useState(1);
  const [selectedSlotInfo, setSelectedSlotInfo] = useState<any | null>(null);
  const [showSlotModal, setShowSlotModal] = useState(false);

  useEffect(() => {
    try { refreshParkingData(); } catch { /* ignore */ }

    const id = setInterval(() => {
      try {
        refreshParkingData();
      } catch (e) {
        // swallow errors
      }
    }, 5000);

    return () => clearInterval(id);
  }, [refreshParkingData]);

  const [showCreateZoneModal, setShowCreateZoneModal] = useState(false);
  const [newZone, setNewZone] = useState({
    name: '',
    vehicleType: 'Car',
    rows: 4,
    cols: 5
  });

  const getVehicleBySlot = (slotId: string) => {
    return parkedVehicles.find((v) => v.slot === slotId);
  };

  useEffect(() => {
    if (reserveForm.start) {
      const startDt = new Date(reserveForm.start);
      const minEnd = new Date(startDt.getTime() + 60 * 60 * 1000);
      const curEnd = reserveForm.end ? new Date(reserveForm.end) : null;
      if (!curEnd || curEnd.getTime() < minEnd.getTime()) {
        setReserveForm((prev) => ({
          ...prev,
          end: minEnd.toISOString().slice(0, 16),
        }));
      }
    }
  }, [reserveForm.start]);

  const handleSlotClick = (slot: any) => {
    if (slot.status === 'occupied') {
      const vehicle = getVehicleBySlot(slot.id);

      const setInfo = (v: any) => {
        setSelectedSlotInfo({
          ...slot,
          vehicle: v || { plateNumber: 'N/A', entryTime: null },
        });
        setShowSlotModal(true);
      };

      if (vehicle) {
        setInfo(vehicle);
        return;
      }

      fetch('/api/checkout/parked-vehicles', {
        headers: { 'Authorization': `Bearer ${sessionStorage.getItem('token')}` }
      })
        .then((r) => (r.ok ? r.json() : []))
        .then((list: any[]) => {
          const v = list.find((x: any) => x.slot === slot.id);
          setInfo(v ? { plateNumber: v.plateNumber, entryTime: v.entryTime, brand: v.brand, model: v.model, color: v.color } : null);
        })
        .catch(() => setInfo(null));
      return;
    }

    if (slot.status === 'reserved') {
      const show = (r: any | null) => {
        setSelectedReservation(r || null);
        setShowReservationModal(true);
      };

      fetch(`/api/reservations/active?space_code=${encodeURIComponent(slot.id)}`, {
        headers: { 'Authorization': `Bearer ${sessionStorage.getItem('token')}` }
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          const rr = data?.reservation;
          if (rr) {
            const notesText = rr.notes || '';
            return show({
              id: String(rr.reservation_id),
              name: rr.name || '',
              plateNumber: rr.plate_number || '',
              vehicleType: rr.vehicle_type || 'Car',
              brand: rr.brand || '',
              model: rr.model || '',
              color: rr.color || '',
              schedule: notesText,
              start: rr.start_at,
              end: rr.end_at,
              slotId: rr.space_code || slot.id,
            });
          }

          return fetch(`/api/reservations?space_code=${encodeURIComponent(slot.id)}`, {
            headers: { 'Authorization': `Bearer ${sessionStorage.getItem('token')}` }
          })
            .then((r2) => (r2.ok ? r2.json() : []))
            .then((list: any[]) => {
              const r2 = list && list.length ? list[0] : null;
              if (r2) {
                const notesText = r2.notes || '';
                show({
                  id: String(r2.reservation_id),
                  name: r2.name || '',
                  plateNumber: r2.plate_number || '',
                  vehicleType: r2.vehicle_type || 'Car',
                  brand: r2.brand || '',
                  model: r2.model || '',
                  color: r2.color || '',
                  schedule: notesText,
                  start: r2.start_at,
                  end: r2.end_at,
                  slotId: r2.space_code || slot.id,
                });
              } else {
                const local = reservations.find(r => r.slotId === slot.id);
                show(local || null);
              }
            })
            .catch(() => {
              const local = reservations.find(r => r.slotId === slot.id);
              show(local || null);
            });
        })
        .catch(() => {
          const local = reservations.find(r => r.slotId === slot.id);
          show(local || null);
        });
      return;
    }

    if (slot.status === 'available') {
      setReserveSlot(slot);
      const now = new Date();
      const start = now.toISOString().slice(0,16); 
      const end = new Date(now.getTime() + 60 * 60 * 1000).toISOString().slice(0,16);
      
      setReserveForm({
        ...defaultReserveForm,
        vehicleType: slot.vehicleType || defaultReserveForm.vehicleType,
        start,
        end,
      });
      setShowReserveModal(true);
    }
  };

  const getZoneSlots = (zone: string) => {
    return slots.filter((slot) => {
      const zoneMatch = slot.zone === zone;
      const vehicleMatch = filterVehicle === "All" || slot.vehicleType === filterVehicle;
      const statusMatch = filterStatus === "All" || slot.status === filterStatus;
      
      return zoneMatch && vehicleMatch && statusMatch;
    });
  };

  const getSlotStatusColor = (status: string) => {
    switch (status) {
      case 'available':   return 'bg-green-500 hover:bg-green-600';
      case 'occupied':    return 'bg-red-500 hover:bg-red-600';
      case 'reserved':    return 'bg-orange-500 hover:bg-orange-600';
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

  const handleSaveZone = () => {
    if (editingZone) {
      updateZone(
        editingZone.id,
        newZone.vehicleType as VehicleType,
        newZone.rows,
        newZone.cols,
        newZone.name.trim() || `Zone ${editingZone.id}`
      );
      
      setShowCreateZoneModal(false);
      setEditingZone(null);
      setNewZone({ name: '', vehicleType: 'Car', rows: 4, cols: 5 });
      return;
    }

    const typeLetterMap: Record<VehicleType, string> = {
      Motorcycle: 'M',
      Car: 'C',
      Van: 'V',
      Truck: 'T',
    };
    const typeLetter = typeLetterMap[newZone.vehicleType as VehicleType] || 'Z';
    
    const existingNums = zones
      .map((z) => String(z.id))
      .map((id) => id.match(new RegExp(`^${typeLetter}(\\d+)$`, 'i'))?.[1])
      .filter(Boolean)
      .map((n) => Number(n));
      
    const nextNum = (existingNums.length ? Math.max(...existingNums) : 0) + 1;
    const safeZoneId = `${typeLetter}${nextNum}`.toUpperCase();

    createZone(
      safeZoneId,
      newZone.vehicleType as VehicleType,
      newZone.rows,
      newZone.cols,
      newZone.name.trim() || `Zone ${safeZoneId}`
    );

    setShowCreateZoneModal(false);
    setEditingZone(null);
    setNewZone({ name: '', vehicleType: 'Car', rows: 4, cols: 5 });
  };

  return (
    <Layout>
      <Breadcrumb className="mb-4">
          <BreadcrumbList className="text-sm">
            <BreadcrumbItem>
              <BreadcrumbLink 
                href="/dashboard"
                className="text-blue-500/80 hover:text-blue-600 transition-colors"
              >
                Dashboard
              </BreadcrumbLink>
            </BreadcrumbItem>

            <BreadcrumbSeparator className="text-blue-600" />

            <BreadcrumbItem>
              <BreadcrumbPage className="font-medium text-blue-600">
                Parking Map
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      <PageWrapper>
        <div className="w-full-7xl mx-auto">
          {/* Header */}
          <div className="mb-8 flex items-center gap-4">

            {/* Icon */}
            <div className="p-3 bg-gradient-to-br from-teal-500 to-cyan-600 rounded-xl shadow-md">
              <Map className="w-8 h-8 text-white" />
            </div>

            {/* Title */}
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-1">Parking Map</h1>
              <p className="text-gray-600">Visual layout of all parking spaces</p>
            </div>

            {/* Clock */}
            <div className="ml-auto flex items-center gap-3 bg-gradient-to-br from-blue-50 to-white px-4 py-2 rounded-lg border border-blue-200 shadow-md">
              <Clock className="text-blue-600" size={18} />
              <span className="font-mono font-bold bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">
                {currentTime.toLocaleTimeString()}
              </span>
            </div>

          </div>

          {/* Legend + Create Zone button */}
          <div className="flex items-center justify-between mb-6">
            <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-200 flex-grow">
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-green-500 rounded"></div>
                  <span className="text-sm text-gray-700">Available</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-red-500 rounded"></div>
                  <span className="text-sm text-gray-700">Occupied</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-orange-500 rounded"></div>
                  <span className="text-sm text-gray-700">Reserved</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 bg-gray-700 rounded"></div>
                  <span className="text-sm text-gray-700">Maintenance</span>
                </div>
              </div>
            </div>

            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowCreateZoneModal(true)}
              className="ml-6 flex items-center gap-2 px-5 py-3 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors shadow-sm font-medium"
            >
              <Plus size={18} />
              Create Zone
            </motion.button>
          </div>

          {/* Level Selector */}
          <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-200 mb-6">
            <div className="flex items-center gap-4">
              {[1].map((level) => (
                <motion.button
                  variants={slotVariants}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  key={level}
                  onClick={() => setCurrentLevel(level)}
                  className={`px-6 py-2 rounded-lg font-medium transition-colors ${
                    currentLevel === level
                      ? 'bg-gray-900 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Level {level}
                </motion.button>
              ))}
            </div>
          </div>

          {/* Filter Bar */}
          <div className="mb-6 flex gap-4">
            <select
              value={filterVehicle}
              onChange={(e) => setFilterVehicle(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
            >
              <option value="All">All Vehicles</option>
              <option value="Motorcycle">Motorcycle</option>
              <option value="Car">Car</option>
              <option value="Van">Van</option>
              <option value="Truck">Truck</option>
            </select>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
            >
              <option value="All">All Status</option>
              <option value="available">Available</option>
              <option value="occupied">Occupied</option>
              <option value="reserved">Reserved</option>
              <option value="maintenance">Maintenance</option>
            </select>
          </div>

          {/* Zones Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {zones.map((zone) => {
              const zoneSlots = getZoneSlots(zone.id);
              const occupied = zoneSlots.filter((s) => s.status === 'occupied').length;
              const total = zoneSlots.length;

              if (zoneSlots.length === 0) return null;
              
              return (
                <motion.div
                  key={zone.id}
                  initial={{ opacity: 0, y: 40 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }}
                  className="bg-white rounded-xl shadow-sm p-6 border border-gray-200"
                >
                  <div className="flex items-center justify-between mb-4">
                    <motion.button
                      whileHover={{ scale: 1.15 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingZone(zone);
                        setNewZone({
                          name: zone.name || '',
                          vehicleType: zone.vehicleType || 'Car',
                          rows: zone.rows || 4,
                          cols: zone.cols || 5,
                        });
                        setShowCreateZoneModal(true);
                      }}
                      className="text-sm px-3 py-1 cursor-pointer text-gray-500 hover:text-gray-900 transition-colors"
                    >
                     <Settings2 size={18} />
                    </motion.button>

                    <div className="text-center">
                      <h3 className="text-xl font-bold text-gray-900">{zone.name}</h3>
                      <p className="text-sm text-gray-600">{zone.vehicleType}s</p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-gray-900">
                        {occupied}/{total}
                      </p>
                    </div>
                  </div>

                  <motion.div
                    className="grid gap-2"
                    variants={containerVariants}
                    initial="hidden"
                    animate="show"
                    style={{ gridTemplateColumns: `repeat(${zone.cols}, minmax(0, 1fr))` }}
                  >
                    {zoneSlots.map((slot) => (
                      <motion.button
                        variants={slotVariants}
                        whileHover={{
                          scale: slot.status === 'occupied' || slot.status === 'reserved' ? 1.1 : 1.05
                        }}
                        whileTap={{
                          scale: slot.status === 'occupied' || slot.status === 'reserved' ? 0.95 : 0.95
                        }}
                        key={slot.id}
                        onClick={() => handleSlotClick(slot)}
                        className={`aspect-square rounded-lg text-white font-medium text-sm transition-colors flex items-center justify-center shadow-sm ${getSlotStatusColor(
                          slot.status
                        )}`}
                        title={`${slot.id} - ${slot.status}`}
                      >
                        {getZoneIcon(zone.vehicleType)}
                      </motion.button>
                    ))}
                  </motion.div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Occupied Slot Info Modal */}
        <Modal isOpen={showSlotModal} onClose={() => setShowSlotModal(false)}>
          {selectedSlotInfo && (
            <div className="p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4 text-center">
                Slot {selectedSlotInfo.id}
              </h2>

              <div className="space-y-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Status</span>
                  <span className="font-medium capitalize">{selectedSlotInfo.status}</span>
                </div>

                <div className="flex justify-between">
                  <span className="text-gray-600">Vehicle Type</span>
                  <span className="font-medium">{selectedSlotInfo.vehicleType}</span>
                </div>

                <div className="flex justify-between">
                  <span className="text-gray-600">Plate Number</span>
                  <span className="font-medium">
                    {selectedSlotInfo.vehicle?.plateNumber || 'No vehicle data'}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-gray-600">Entry Time</span>
                  <span className="font-medium">
                    {selectedSlotInfo.vehicle?.entryTime
                      ? new Date(selectedSlotInfo.vehicle.entryTime).toLocaleString()
                      : 'N/A'}
                  </span>
                </div>

                {selectedSlotInfo.vehicle?.entryTime && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Duration</span>
                    <span className="font-medium">
                      {(() => {
                        const start = new Date(selectedSlotInfo.vehicle.entryTime);
                        const diff = Math.floor((Date.now() - start.getTime()) / 60000);
                        const h = Math.floor(diff / 60);
                        const m = diff % 60;
                        return h > 0 ? `${h}h ${m}m` : m > 0 ? `${m}m` : 'Just now';
                      })()}
                    </span>
                  </div>
                )}
              </div>

              <div className="mt-8">
                <button
                  onClick={() => setShowSlotModal(false)}
                  className="w-full px-4 py-3 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors font-medium"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </Modal>

        {/* Create / Edit Zone Modal */}
        <Modal isOpen={showCreateZoneModal} onClose={() => setShowCreateZoneModal(false)}>
          <div className="p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-6 text-center">
              {editingZone ? 'Edit Zone' : 'Create New Zone'}
            </h2>

            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Zone Name
                </label>
                <input
                  type="text"
                  value={newZone.name}
                  onChange={(e) => setNewZone({ ...newZone, name: e.target.value })}
                  placeholder="e.g. South Wing"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Vehicle Type
                </label>
                <select
                  value={newZone.vehicleType}
                  onChange={(e) => setNewZone({ ...newZone, vehicleType: e.target.value })}
                  disabled={!!editingZone}
                  className={`w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 ${
                    editingZone ? 'bg-gray-100 text-gray-600 cursor-not-allowed' : ''
                  }`}
                >
                  <option value="Motorcycle">Motorcycle</option>
                  <option value="Car">Car</option>
                  <option value="Van">Van</option>
                  <option value="Truck">Truck</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Rows</label>
                  <input
                    type="number"
                    min="1"
                    value={newZone.rows}
                    onChange={(e) => setNewZone({ ...newZone, rows: Number(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Columns</label>
                  <input
                    type="number"
                    min="1"
                    value={newZone.cols}
                    onChange={(e) => setNewZone({ ...newZone, cols: Number(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                  />
                </div>
              </div>
            </div>

            <div className="mt-8 flex justify-end gap-3">
              <button
                onClick={() => setShowCreateZoneModal(false)}
                className="px-5 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-100 font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveZone}
                disabled={!newZone.name.trim()}
                className="px-5 py-2.5 bg-gray-900 text-white rounded-lg hover:bg-gray-800 disabled:opacity-50 font-medium transition-colors"
              >
                {editingZone ? 'Update Zone' : 'Create Zone'}
              </button>
            </div>
          </div>
        </Modal>

{/* Reserve Slot Modal */}
<Modal 
  isOpen={showReserveModal} 
  onClose={() => { setShowReserveModal(false); setSelectedDays([]); }}
  size="wide" // Ensure your Modal.tsx handles 'max-w-5xl'
>
  <div className="flex flex-col md:flex-row min-h-[650px]">
    
    {/* LEFT SIDE: INPUT AREA (Main Form) */}
    <div className="flex-[1.6] p-10 lg:p-12 space-y-8 flex flex-col justify-between">
      <div className="space-y-8">
        <div>
          <h2 className="text-3xl font-black text-slate-800 tracking-tight">Booking</h2>
          <p className="text-slate-400 text-sm mt-1 font-medium">Fill in the vehicle and schedule details below.</p>
        </div>

        <div className="space-y-6">
          {/* Row 1: Driver & Plate */}
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-600 ml-1">Driver Name</label>
              <input
                type="text"
                placeholder="Full Name"
                value={reserveForm.name}
                onChange={(e) => setReserveForm({ ...reserveForm, name: e.target.value })}
                className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-600 ml-1">Plate Number</label>
              <input
                type="text"
                placeholder="ADD PLATE"
                value={reserveForm.plateNumber}
                onChange={(e) => setReserveForm({ ...reserveForm, plateNumber: e.target.value })}
                className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-blue-500/20 outline-none transition-all font-mono font-bold uppercase"
              />
            </div>
          </div>

          {/* Row 2: Brand, Model, Color (The 3-column row) */}
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Brand</label>
              <input 
                type="text" 
                placeholder="e.g. Toyota" 
                value={reserveForm.brand}
                onChange={(e) => setReserveForm({...reserveForm, brand: e.target.value})}
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm" 
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Model</label>
              <input 
                type="text" 
                placeholder="e.g. Vios" 
                value={reserveForm.model}
                onChange={(e) => setReserveForm({...reserveForm, model: e.target.value})}
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm" 
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Color</label>
              <input 
                type="text" 
                placeholder="e.g. Red" 
                value={reserveForm.color}
                onChange={(e) => setReserveForm({...reserveForm, color: e.target.value})}
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm" 
              />
            </div>
          </div>

          {/* Row 3: Arrival & Departure */}
          <div className="grid grid-cols-11 gap-4 items-end bg-blue-50/30 p-6 rounded-[2rem] border border-blue-50">
            <div className="col-span-5 space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500 ml-1">Arrival</label>
              <input
                type="datetime-local"
                value={reserveForm.start}
                onChange={(e) => setReserveForm({ ...reserveForm, start: e.target.value })}
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm"
              />
            </div>
            <div className="col-span-1 text-center pb-4 text-blue-400 font-black text-[10px] uppercase">To</div>
            <div className="col-span-5 space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500 ml-1">Departure</label>
              <input
                type="datetime-local"
                value={reserveForm.end}
                onChange={(e) => setReserveForm({ ...reserveForm, end: e.target.value })}
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm"
              />
            </div>
          </div>

          {/* Row 4: Notes Section */}
          <div className="space-y-2">
            <label className="text-[10px] font-bold uppercase tracking-widest text-slate-400 ml-1">Notes / Instructions</label>
            <textarea
              placeholder="Add specific instructions or guest details..."
              value={reserveForm.schedule}
              onChange={(e) => setReserveForm({ ...reserveForm, schedule: e.target.value })}
              className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-sm min-h-[80px] resize-none focus:ring-2 focus:ring-blue-500/20 outline-none"
            />
          </div>
        </div>
      </div>

      <div className="pt-6">
        <button
          onClick={handleReserve}
          className="w-full py-5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black text-lg transition-all shadow-xl shadow-blue-100 active:scale-[0.98]"
        >
          Complete Reservation
        </button>
      </div>
    </div>

    {/* RIGHT SIDE: INFO PANEL & WEEKLY LOGIC */}
    <div className="flex-1 bg-gradient-to-br from-blue-600 via-blue-500 to-cyan-500 p-10 text-white flex flex-col relative overflow-hidden">
      {/* Background Graphic */}
      <Car size={200} className="absolute -right-12 -bottom-12 opacity-10 rotate-12 pointer-events-none" />
      
      <div className="mb-auto relative z-10">
        <span className="text-blue-100 text-[10px] font-black uppercase tracking-[0.3em] opacity-80">Target Slot</span>
        <h1 className="text-7xl font-black tracking-tighter mt-2">{reserveSlot?.id || "N/A"}</h1>
      </div>

      {/* WEEKLY BUTTONS (CONNECTED) */}
      <div className="space-y-8 pt-8 border-t border-white/10 relative z-10">
        <div>
          <p className="text-[10px] font-black uppercase tracking-widest text-blue-50 mb-4">Repeat Weekly On</p>
          <div className="flex flex-wrap gap-2">
            {daysOfWeek.map((day) => (
              <button
                key={day.id}
                type="button"
                onClick={() => toggleDay(day.id)} // Function from your state
                className={`w-10 h-10 rounded-xl border-2 flex items-center justify-center text-[11px] font-black transition-all ${
                  selectedDays.includes(day.id)
                    ? 'bg-white text-blue-600 border-white shadow-lg scale-110'
                    : 'border-white/20 text-white hover:border-white/50'
                }`}
              >
                {day.label.charAt(0)}
              </button>
            ))}
          </div>
        </div>

        {/* Feature List */}
        <div className="space-y-4 text-sm font-medium">
          <div className="flex items-center gap-3 bg-white/10 p-3 rounded-xl border border-white/10">
            <div className="w-2 h-2 rounded-full bg-cyan-300 animate-pulse"></div>
            <span className="text-blue-50">Premium Zone Access</span>
          </div>
          <div className="flex items-center gap-3 bg-white/10 p-3 rounded-xl border border-white/10">
            <div className="w-2 h-2 rounded-full bg-cyan-300 animate-pulse"></div>
            <span className="text-blue-50">CCTV Coverage Active</span>
          </div>
        </div>
      </div>

      <button 
        onClick={() => setShowReserveModal(false)}
        className="mt-12 text-blue-100/50 hover:text-white font-bold text-xs transition-colors relative z-10"
      >
        Discard and Close
      </button>
    </div>
  </div>
</Modal>

        {/* Reservation Info Modal */}
        <Modal isOpen={showReservationModal} onClose={() => setShowReservationModal(false)}>
          {selectedReservation ? (
            <div className="p-6">
              <h2 className="text-xl font-bold text-orange-600 mb-6 text-center">
                Reservation Details
              </h2>

              <div className="space-y-4 text-sm bg-orange-50 p-4 rounded-xl border border-orange-100">
                <div className="flex justify-between border-b border-orange-200 pb-2">
                  <span className="text-gray-600 font-medium">Name</span>
                  <span className="font-bold text-gray-900">{selectedReservation.name}</span>
                </div>
                <div className="flex justify-between border-b border-orange-200 pb-2">
                  <span className="text-gray-600 font-medium">Plate Number</span>
                  <span className="font-bold text-gray-900 uppercase">{selectedReservation.plateNumber}</span>
                </div>
                <div className="flex justify-between border-b border-orange-200 pb-2">
                  <span className="text-gray-600 font-medium">Vehicle Type</span>
                  <span className="font-bold text-gray-900">{selectedReservation.vehicleType}</span>
                </div>
                <div className="flex justify-between border-b border-orange-200 pb-2">
                  <span className="text-gray-600 font-medium">Vehicle Specs</span>
                  <span className="font-bold text-gray-900">{selectedReservation.brand} {selectedReservation.model} ({selectedReservation.color})</span>
                </div>
                <div className="flex justify-between border-b border-orange-200 pb-2">
                  <span className="text-gray-600 font-medium">Start</span>
                  <span className="font-bold text-gray-900">
                    {selectedReservation.start ? new Date(selectedReservation.start).toLocaleString() : '-'}
                  </span>
                </div>
                <div className="flex justify-between border-b border-orange-200 pb-2">
                  <span className="text-gray-600 font-medium">End</span>
                  <span className="font-bold text-gray-900">
                    {selectedReservation.end ? new Date(selectedReservation.end).toLocaleString() : '-'}
                  </span>
                </div>
                <div className="flex justify-between border-b border-orange-200 pb-2">
                  <span className="text-gray-600 font-medium">Notes</span>
                  <span className="font-bold text-gray-900">{selectedReservation.schedule}</span>
                </div>
                <div className="flex justify-between pt-1">
                  <span className="text-gray-600 font-medium">Assigned Slot</span>
                  <span className="font-black text-orange-600 text-base">{selectedReservation.slotId}</span>
                </div>
              </div>

              <div className="mt-8 flex gap-4">
                <button
                  onClick={handleCancelClick}
                  className="flex-1 px-4 py-3 bg-red-50 text-red-600 border border-red-200 rounded-lg hover:bg-red-100 transition-colors font-medium shadow-sm"
                >
                  Cancel Reservation
                </button>
                <button
                  onClick={() => setShowReservationModal(false)}
                  className="flex-1 px-4 py-3 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors font-medium shadow-sm"
                >
                  Close Window
                </button>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center text-gray-500 font-medium">
              No reservation data found in memory.
            </div>
          )}
        </Modal>

        {/* Cancel Confirmation Modal */}
        <Modal isOpen={showCancelConfirmModal} onClose={() => setShowCancelConfirmModal(false)}>
          <div className="text-center p-4">
            <div className="flex items-center justify-center w-16 h-16 mx-auto mb-4 bg-orange-100 rounded-full">
              <AlertCircle className="text-orange-600" size={32} />
            </div>
            <h2 className="text-xl font-bold mb-2 text-gray-900">Cancel Reservation?</h2>
            <p className="text-gray-600 mb-6">Are you sure you want to cancel this reservation? The slot will become available immediately.</p>
            <div className="flex gap-4">
              <button
                onClick={() => setShowCancelConfirmModal(false)}
                className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
              >
                Nevermind
              </button>
              <button
                onClick={confirmCancelReservation}
                className="flex-1 px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium shadow-sm"
              >
                Yes, Cancel
              </button>
            </div>
          </div>
        </Modal>

        {/* Global Error Modal */}
        <Modal isOpen={showErrorModal} onClose={() => setShowErrorModal(false)}>
          <div className="text-center p-4">
            <div className="flex items-center justify-center w-16 h-16 mx-auto mb-4 bg-red-100 rounded-full">
              <AlertCircle className="text-red-600" size={32} />
            </div>
            <h2 className="text-xl font-bold mb-2 text-gray-900">Error</h2>
            <p className="text-gray-600 mb-6">{errorMessage}</p>
            <Button onClick={() => setShowErrorModal(false)} variant="modalButton" size="xl">
              Acknowledge
            </Button>
          </div>
        </Modal>

      </PageWrapper>
    </Layout>
  );
};

export default ParkingMap;