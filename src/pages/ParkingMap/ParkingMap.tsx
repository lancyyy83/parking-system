import { useState } from 'react';
import Layout from '../../components/Layout';
import { Car, Bike, Truck, Van, Plus } from 'lucide-react';
import { useParking } from '../../context/ParkingContext';
import { motion } from "framer-motion";
import PageWrapper from '../../components/PageWrapper';
import Modal from '../../components/Modal';

const containerVariants = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.03
    }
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
  const { slots } = useParking();
  const [currentLevel, setCurrentLevel] = useState(1);
  const [selectedSlotInfo, setSelectedSlotInfo] = useState<any | null>(null);
  const [showSlotModal, setShowSlotModal] = useState(false);

  // ─── New state for Create Zone modal ───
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
    if (slot.status !== 'occupied') return;
    const vehicle = getVehicleBySlot(slot.id);
    setSelectedSlotInfo({ ...slot, vehicle });
    setShowSlotModal(true);
  };

  const getZoneSlots = (zone: string) => {
    return slots.filter((slot) => slot.zone === zone && slot.level === currentLevel);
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
      case 'Motorcycle': return <Bike size={20} />;
      case 'Car':        return <Car size={20} />;
      case 'Van':        return <Van size={20} />;
      case 'Truck':      return <Truck size={20} />;
      default:           return <Car size={20} />;
    }
  };

  const zones = [
    { id: 'A', name: 'Zone A', vehicleType: 'Motorcycle', rows: 4, cols: 5 },
    { id: 'B', name: 'Zone B', vehicleType: 'Car', rows: 4, cols: 5 },
    { id: 'C', name: 'Zone C', vehicleType: 'Car', rows: 3, cols: 5 },
    { id: 'D', name: 'Zone D', vehicleType: 'Truck', rows: 3, cols: 5 },
  ];

  // ─── Handle creating new zone (for now just console log – later add to context) ───
  const handleCreateZone = () => {
    console.log('Creating new zone:', newZone);
    // Future: dispatch to context, or send to backend
    // e.g. addZone(newZone);
    setShowCreateZoneModal(false);
    setNewZone({ name: '', vehicleType: 'Car', rows: 4, cols: 5 }); // reset form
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

          {/* Legend + Create Zone button (aligned right) */}
          <div className="flex items-center justify-between mb-6">
            {/* Legend */}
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

            {/* Create Zone Button - far right */}
            <button
              onClick={() => setShowCreateZoneModal(true)}
              className="ml-6 flex items-center gap-2 px-5 py-3 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors shadow-sm font-medium"
            >
              <Plus size={18} />
              Create Zone
            </button>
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {zones.map((zone) => {
              const zoneSlots = getZoneSlots(zone.id);
              const occupied = zoneSlots.filter((s) => s.status === 'occupied').length;
              const total = zoneSlots.length;

              return (
                <motion.div
                  key={zone.id}
                  initial={{ opacity: 0, y: 40 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }}
                  className="bg-white rounded-xl shadow-sm p-6 border border-gray-200"
                >
                  <div className="flex items-center justify-between mb-4">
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
                    style={{
                      gridTemplateColumns: `repeat(${zone.cols}, minmax(0, 1fr))`,
                    }}
                  >
                    {zoneSlots.map((slot) => (
                      <motion.button
                        variants={slotVariants}
                        whileHover={{ scale: slot.status === 'occupied' ? 1.2 : 1 }}
                        whileTap={{ scale: slot.status === 'occupied' ? 0.9 : 1 }}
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

        {/* Existing Slot Detail Modal */}
        <Modal isOpen={showSlotModal} onClose={() => setShowSlotModal(false)}>
          {selectedSlotInfo && (
            <div className="text-left">
              <div className="text-center mb-6">
                <h2 className="text-lg font-bold text-gray-900">Slot Information</h2>
                <p className="text-sm text-gray-500">{selectedSlotInfo.id}</p>
              </div>
              <div className="border-t border-dashed border-gray-300 my-4" />
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Status</span>
                  <span className="font-medium capitalize">{selectedSlotInfo.status}</span>
                </div>
                <div className="flex justify-between">
                  <span>Vehicle Type</span>
                  <span className="font-medium">{selectedSlotInfo.vehicleType}</span>
                </div>
                <div className="flex justify-between">
                  <span>Plate Number</span>
                  <span className="font-medium">{selectedSlotInfo.vehicle?.plateNumber || 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span>Entry Time</span>
                  <span className="font-medium">
                    {selectedSlotInfo.vehicle?.entryTime
                      ? new Date(selectedSlotInfo.vehicle.entryTime).toLocaleString()
                      : 'N/A'}
                  </span>
                </div>
              </div>
              <div className="border-t border-dashed border-gray-300 my-4" />
              <button
                onClick={() => setShowSlotModal(false)}
                className="w-full px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors"
              >
                Close
              </button>
            </div>
          )}
        </Modal>

        {/* New: Create Zone Modal */}
        <Modal isOpen={showCreateZoneModal} onClose={() => setShowCreateZoneModal(false)}>
          <div className="text-left">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Create New Zone</h2>

            <div className="space-y-5">
              {/* Zone Name */}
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

              {/* Vehicle Type */}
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
                  <option value="Other">Other</option>
                </select>
              </div>

              {/* Rows & Columns */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Rows
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="10"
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
                    max="10"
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
                className="px-5 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateZone}
                disabled={!newZone.name.trim()}
                className="px-5 py-2.5 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Create Zone
              </button>
            </div>
          </div>
        </Modal>
      </PageWrapper>
    </Layout>
  );
};

export default ParkingMap;