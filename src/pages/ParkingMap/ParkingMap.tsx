import { useState } from 'react';
import Layout from '../../components/Layout';
import { Car, Motorbike, Truck, Van } from 'lucide-react';
import { useParking } from '../../context/ParkingContext';
import { motion } from "framer-motion";
import PageWrapper from '../../components/PageWrapper';

const containerVariants = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.03
    }
  }
};

const slotVariants = {
  hidden: {
    opacity: 0,
    scale: 0.6,
    y: 10
  },
  show: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      type: "spring",
      stiffness: 300,
      damping: 18
    }
  }
};

const ParkingMap = () => {
  const { slots } = useParking(); // Connecting to global live map state
  const [currentLevel, setCurrentLevel] = useState(1);

  const getZoneSlots = (zone: string) => {
    return slots.filter((slot) => slot.zone === zone && slot.level === currentLevel);
  };

  const getSlotStatusColor = (status: string) => {
    switch (status) {
      case 'available':
        return 'bg-green-500 hover:bg-green-600';
      case 'occupied':
        return 'bg-red-500 hover:bg-red-600';
      case 'reserved':
        return 'bg-orange-500 hover:bg-orange-600';
      case 'maintenance':
        return 'bg-gray-700 hover:bg-gray-800';
      default:
        return 'bg-gray-300';
    }
  };

  const getZoneIcon = (vehicleType: string) => {
    switch (vehicleType) {
      case 'Motorcycle':
        return <Motorbike size={20} />;
      case 'Car':
        return <Car size={20} />;
      case 'Van':
        return <Van size={20} />;
      case 'Truck':
        return <Truck size={20} />;
      default:
        return <Car size={20} />;
    }
  };

  const zones = [
    { id: 'A', name: 'Zone A', vehicleType: 'Motorcycle', rows: 4, cols: 5 },
    { id: 'B', name: 'Zone B', vehicleType: 'Car', rows: 4, cols: 5 },
    { id: 'C', name: 'Zone C', vehicleType: 'Car', rows: 3, cols: 5 },
    { id: 'D', name: 'Zone D', vehicleType: 'Truck', rows: 3, cols: 5 },
  ];

  return (
    <Layout>
      <PageWrapper>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Parking Map</h1>
          <p className="text-gray-600">Visual layout of all parking spaces</p>
        </div>

        {/* Legend */}
        <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-200 mb-6">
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

        {/* Level Selector */}
        <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-200 mb-6">
          <div className="flex items-center gap-4">
            {[1].map((level) => ( // Simplified to level 1 for the static mockup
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

                {/* Slots Grid */}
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
                      whileHover={{ scale: 1.15 }}
                      whileTap={{ scale: 0.95 }}
                      key={slot.id}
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
      </PageWrapper>
    </Layout>
  );
};

export default ParkingMap;