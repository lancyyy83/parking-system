import { useState } from 'react';
import Layout from '../../components/Layout';
import { Car, Motorbike, Truck, Van, Plus, Settings2 } from 'lucide-react';
import { useParking, type VehicleType } from '../../context/ParkingContext';
import { motion } from "framer-motion";
import PageWrapper from '../../components/PageWrapper';
import Modal from '../../components/Modal';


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
  };
  const [showReservationModal, setShowReservationModal] = useState(false);
  const [selectedReservation, setSelectedReservation] = useState<any | null>(null);
  const [showReserveModal, setShowReserveModal] = useState(false);
  const [reserveSlot, setReserveSlot] = useState<any | null>(null);

  const [reserveForm, setReserveForm] = useState({
    name: '',
    plateNumber: '',
    vehicleType: 'Car',
    brand: '',
    model: '',
    color: '',
    schedule: '',
  });


  const handleReserve = async () => {
    if (!reserveSlot) return;

    updateSlotStatus(reserveSlot.id, 'reserved');

    addReservation({
      id: Date.now().toString(),
      ...reserveForm,
      slotId: reserveSlot.id,
    });

    // Persist reservation to backend (new schema: user_id, lot_id required; no clinic_id/appt_id)
    try {
      const now = new Date();
      const oneHourLater = new Date(now.getTime() + 60 * 60 * 1000);
      const payload: Record<string, unknown> = {
        space_code: reserveSlot.id,
        start_at: now.toISOString(),
        end_at: oneHourLater.toISOString(),
        status: 'Active',
      };
      let userId = localStorage.getItem('userId');
      if (!userId) {
        const token = localStorage.getItem('token');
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
      if (userId != null && userId !== '') payload.user_id = Number(userId);

      const res = await fetch('/api/reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        console.error('Reservation save failed:', err);
      }
    } catch (err) {
      console.error('Failed to save reservation to backend:', err);
    }

    setShowReserveModal(false);
    setReserveSlot(null);

    setReserveForm(defaultReserveForm); // ✅ extra safety reset
  };

  const {
    slots,
    zones,
    parkedVehicles,
    createZone,
    updateZone,
    updateSlotStatus,
    reservations,
    addReservation
  } = useParking();
  const [editingZone, setEditingZone] = useState<any | null>(null);
  const [filterVehicle, setFilterVehicle] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const [currentLevel, setCurrentLevel] = useState(1);
  const [selectedSlotInfo, setSelectedSlotInfo] = useState<any | null>(null);
  const [showSlotModal, setShowSlotModal] = useState(false);

  // ─── Create Zone Modal State ───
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

  const handleSlotClick = (slot: any) => {
    // 🟥 Occupied → show vehicle modal
    if (slot.status === 'occupied') {
      const vehicle = getVehicleBySlot(slot.id);

      setSelectedSlotInfo({
        ...slot,
        vehicle: vehicle || { plateNumber: 'N/A', entryTime: null }
      });

      setShowSlotModal(true);
      return;
    }

    // 🟠 Reserved → show reservation info
    if (slot.status === 'reserved') {
      const reservation = reservations.find(r => r.slotId === slot.id);

      setSelectedReservation(reservation || null);
      setShowReservationModal(true);
      return;
    }

    // 🟢 Available → open reserve modal
    if (slot.status === 'available') {
      setReserveSlot(slot);
      // ✅ reset form, but keep vehicle type fixed based on the zone/slot specification
      setReserveForm({ ...defaultReserveForm, vehicleType: slot.vehicleType || defaultReserveForm.vehicleType });
      setShowReserveModal(true);
    }
  };

  const getZoneSlots = (zone: string) => {
    return slots.filter((slot) => {
      const zoneMatch = slot.zone === zone;

      const vehicleMatch =
        filterVehicle === "All" || slot.vehicleType === filterVehicle;

      const statusMatch =
        filterStatus === "All" || slot.status === filterStatus;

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
      // Update existing zone using context
      updateZone(
        editingZone.id,
        newZone.vehicleType as VehicleType,
        newZone.rows,
        newZone.cols,
        currentLevel
      );
      // Zones from context; would need context.setZones or refetch to update display
      setShowCreateZoneModal(false);
      setEditingZone(null);
      setNewZone({ name: '', vehicleType: 'Car', rows: 4, cols: 5 });
      return;
    }
    // Create new zone using context (context adds to zones and slots)
    const zoneLetter = (newZone.name.match(/[A-Za-z]/) || ['Z'])[0].toUpperCase();
    createZone(
      zoneLetter,
      newZone.vehicleType as VehicleType,
      newZone.rows,
      newZone.cols,
      currentLevel,
      newZone.name.trim() || `Zone ${zoneLetter}`
    );

    // Reset modal state
    setShowCreateZoneModal(false);
    setEditingZone(null);
    setNewZone({ name: '', vehicleType: 'Car', rows: 4, cols: 5 });
  };




  return (
    <Layout>
      <PageWrapper>
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Parking Map</h1>
            <p className="text-gray-600">Visual layout of all parking spaces</p>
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
              whileHover={{ scale: 1.15 }}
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
                  whileHover={{ scale: 1.15 }}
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

          {/* Zones Grid */}

          {/* Filter Bar */}
          <div className="mb-6 flex gap-4">

            <select
              value={filterVehicle}
              onChange={(e) => setFilterVehicle(e.target.value)}
              className="px-4 py-2 border rounded-lg bg-white"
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
              className="px-4 py-2 border rounded-lg bg-white"
            >
              <option value="All">All Status</option>
              <option value="available">Available</option>
              <option value="occupied">Occupied</option>
              <option value="reserved">Reserved</option>
              <option value="maintenance">Maintenance</option>
            </select>

          </div>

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
                        setNewZone(zone);
                        setShowCreateZoneModal(true);
                      }}
                      className="text-sm px-3 py-1 cursor-pointer"
                    >
                     <Settings2 size={18} />
                    </motion.button>

                    <div>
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
                          scale: slot.status === 'occupied' || slot.status === 'reserved' ? 1.2 : 1
                        }}
                        whileTap={{
                          scale: slot.status === 'occupied' || slot.status === 'reserved' ? 0.9 : 1
                        }}
                        key={slot.id}
                        onClick={() => handleSlotClick(slot)}
                        className={`aspect-square rounded-lg text-white font-medium text-sm transition-colors flex items-center justify-center ${getSlotStatusColor(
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

                {selectedSlotInfo.vehicle?.additionalInfo && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Additional Info</span>
                    <span className="font-medium">{selectedSlotInfo.vehicle.additionalInfo}</span>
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

        {/* Create Zone Modal */}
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
                  placeholder="e.g. Zone E"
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
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                >
                  <option value="Motorcycle">Motorcycle</option>
                  <option value="Car">Car</option>
                  <option value="Van">Van</option>
                  <option value="Truck">Truck</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Rows
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={newZone.rows}
                    onChange={(e) => setNewZone({ ...newZone, rows: Number(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Columns
                  </label>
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
                className="px-5 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveZone}
                disabled={!newZone.name.trim()}
                className="px-5 py-2.5 bg-gray-900 text-white rounded-lg hover:bg-gray-800 disabled:opacity-50"
              >
                Create Zone
              </button>
            </div>
          </div>
        </Modal>

        <Modal isOpen={showReserveModal} onClose={() => setShowReserveModal(false)}>
          <div className="p-6">
            <h2 className="text-xl font-bold mb-4">
              Reserve Slot {reserveSlot?.id}
            </h2>

            <div className="space-y-3">

              <input
                type="text"
                placeholder="Name"
                value={reserveForm.name}
                onChange={(e) =>
                  setReserveForm({ ...reserveForm, name: e.target.value })
                }
                className="w-full px-3 py-2 border rounded-lg"
              />

              <input
                type="text"
                placeholder="Plate Number"
                value={reserveForm.plateNumber}
                onChange={(e) =>
                  setReserveForm({ ...reserveForm, plateNumber: e.target.value })
                }
                className="w-full px-3 py-2 border rounded-lg"
              />

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Vehicle Type (from zone)
                </label>
                <input
                  type="text"
                  value={reserveForm.vehicleType}
                  disabled
                  className="w-full px-3 py-2 border rounded-lg bg-gray-100 text-gray-700 cursor-not-allowed"
                />
              </div>

              <input
                type="text"
                placeholder="Brand"
                value={reserveForm.brand}
                onChange={(e) =>
                  setReserveForm({ ...reserveForm, brand: e.target.value })
                }
                className="w-full px-3 py-2 border rounded-lg"
              />

              <input
                type="text"
                placeholder="Model"
                value={reserveForm.model}
                onChange={(e) =>
                  setReserveForm({ ...reserveForm, model: e.target.value })
                }
                className="w-full px-3 py-2 border rounded-lg"
              />

              <input
                type="text"
                placeholder="Color"
                value={reserveForm.color}
                onChange={(e) =>
                  setReserveForm({ ...reserveForm, color: e.target.value })
                }
                className="w-full px-3 py-2 border rounded-lg"
              />

              <input
                type="text"
                placeholder="Schedule / Notes"
                value={reserveForm.schedule}
                onChange={(e) =>
                  setReserveForm({ ...reserveForm, schedule: e.target.value })
                }
                className="w-full px-3 py-2 border rounded-lg"
              />

            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowReserveModal(false)}
                className="px-4 py-2 border rounded-lg"
              >
                Cancel
              </button>

              <button
                onClick={handleReserve}
                className="px-4 py-2 bg-orange-500 text-white rounded-lg"
              >
                Reserve
              </button>
            </div>
          </div>
        </Modal>

        {/* Reservation Info Modal */}
        <Modal
          isOpen={showReservationModal}
          onClose={() => setShowReservationModal(false)}
        >
          {selectedReservation ? (
            <div className="p-6">
              <h2 className="text-xl font-bold text-orange-600 mb-4 text-center">
                Reservation Details
              </h2>

              <div className="space-y-3 text-sm">

                <div className="flex justify-between">
                  <span className="text-gray-600">Name</span>
                  <span className="font-medium">{selectedReservation.name}</span>
                </div>

                <div className="flex justify-between">
                  <span className="text-gray-600">Plate Number</span>
                  <span className="font-medium">{selectedReservation.plateNumber}</span>
                </div>

                <div className="flex justify-between">
                  <span className="text-gray-600">Vehicle Type</span>
                  <span className="font-medium">{selectedReservation.vehicleType}</span>
                </div>

                <div className="flex justify-between">
                  <span className="text-gray-600">Brand</span>
                  <span className="font-medium">{selectedReservation.brand}</span>
                </div>

                <div className="flex justify-between">
                  <span className="text-gray-600">Model</span>
                  <span className="font-medium">{selectedReservation.model}</span>
                </div>

                <div className="flex justify-between">
                  <span className="text-gray-600">Color</span>
                  <span className="font-medium">{selectedReservation.color}</span>
                </div>

                <div className="flex justify-between">
                  <span className="text-gray-600">Schedule</span>
                  <span className="font-medium">{selectedReservation.schedule}</span>
                </div>

                <div className="flex justify-between">
                  <span className="text-gray-600">Slot</span>
                  <span className="font-medium">{selectedReservation.slotId}</span>
                </div>

              </div>

              <div className="mt-8">
                <button
                  onClick={() => setShowReservationModal(false)}
                  className="w-full px-4 py-3 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors font-medium"
                >
                  Close
                </button>
              </div>
            </div>
          ) : (
            <div className="p-6 text-center text-gray-500">
              No reservation data found.
            </div>
          )}
        </Modal>
      </PageWrapper>
    </Layout>
  );
};

export default ParkingMap;