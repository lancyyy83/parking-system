import { useMemo } from 'react';
import Layout from '../../components/Layout';
import { Car, TrendingUp, DollarSign, Motorbike, Clock, AlertCircle } from 'lucide-react';
import { useParking } from '../../context/ParkingContext';
import PageWrapper from '../../components/PageWrapper';
// Fixed: Imported Variants using type-only syntax
import { motion, type Variants } from "framer-motion";

const containerVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.15
    }
  }
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 25 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      type: "spring",
      stiffness: 120,
      damping: 14
    }
  }
};

const Dashboard = () => {
  const { parkedVehicles, slots, history } = useParking();

  const stats = useMemo(() => {
    const totalSpaces = slots.length;
    const occupied = slots.filter(s => s.status === 'occupied').length;
    const available = totalSpaces - occupied;
    const occupancyRate = totalSpaces > 0 ? Math.round((occupied / totalSpaces) * 100) : 0;
    const revenueToday = history.reduce((sum, entry) => sum + entry.fee, 0); 

    return {
      totalSpaces,
      occupancyRate,
      occupied,
      available,
      revenueToday,
      revenueMonth: revenueToday, 
      activeVehicles: parkedVehicles.length,
      avgStay: '1 hr 15 mins', 
    };
  }, [slots, parkedVehicles, history]);

  const zones = useMemo(() => {
    const zoneMappings = [
      { id: 'A', name: 'Zone A', vehicleType: 'Motorcycles' },
      { id: 'B', name: 'Zone B', vehicleType: 'Cars' },
      { id: 'C', name: 'Zone C', vehicleType: 'Cars & Vans' },
      { id: 'D', name: 'Zone D', vehicleType: 'Vans & Trucks' },
    ];
    
    return zoneMappings.map(zoneInfo => {
      const zoneSlots = slots.filter(s => s.zone === zoneInfo.id);
      return {
        ...zoneInfo,
        occupied: zoneSlots.filter(s => s.status === 'occupied').length,
        total: zoneSlots.length,
      };
    });
  }, [slots]);

  const getVehicleIcon = (type: string) => {
    return type === 'Motorcycle' ? <Motorbike size={24} /> : <Car size={24} />;
  };

  return (
    <Layout>
      <div className="w-full">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Parking Dashboard</h1>
          <p className="text-gray-600">Real-time overview of parking operations</p>
        </div>

        {/* Stats Cards */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">

          <motion.div variants={itemVariants} className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Total Spaces</p>
                <p className="text-3xl font-bold text-gray-900">{stats.totalSpaces}</p>
                <p className="text-xs text-gray-500 mt-1">Across 4 zones, 1 level</p>
              </div>
              <div className="bg-gray-100 p-3 rounded-lg text-gray-600">
                <Car size={24} />
              </div>
            </div>
          </motion.div>

          <motion.div variants={itemVariants} className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Occupancy Rate</p>
                <p className="text-3xl font-bold text-gray-900">{stats.occupancyRate}%</p>
                <p className="text-xs text-gray-500 mt-1">{stats.occupied} occupied, {stats.available} available</p>
              </div>
              <div className="bg-gray-100 p-3 rounded-lg text-gray-600">
                <TrendingUp size={24} />
              </div>
            </div>
          </motion.div>

          <motion.div variants={itemVariants} className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Revenue Today</p>
                <p className="text-3xl font-bold text-gray-900">₱{stats.revenueToday.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
                <p className="text-xs text-gray-500 mt-1">This month: ₱{stats.revenueMonth.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
              </div>
              <div className="bg-gray-100 p-3 rounded-lg text-gray-600">
                <DollarSign size={24} />
              </div>
            </div>
          </motion.div>

          <motion.div variants={itemVariants} className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Active Vehicles</p>
                <p className="text-3xl font-bold text-gray-900">{stats.activeVehicles}</p>
                <p className="text-xs text-gray-500 mt-1">Avg. stay: {stats.avgStay}</p>
              </div>
              <div className="bg-gray-100 p-3 rounded-lg text-gray-600">
                <Motorbike size={24} />
              </div>
            </div>
          </motion.div>
        </motion.div>

        {/* Currently Parked Vehicles Section */}
        <PageWrapper>
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200 mb-8">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Currently Parked Vehicles</h2>
            
            {parkedVehicles.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-gray-500">No vehicles currently parked.</p>
              </div>
            ) : (
              <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-4">
                {parkedVehicles.map((vehicle) => (
                  <motion.div
                    key={vehicle.id}
                    variants={itemVariants}
                    className="flex items-center gap-4 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <div className="text-gray-600">{getVehicleIcon(vehicle.vehicleType)}</div>
                    <div className="flex-1">
                      <div className="flex items-center">
                        <div>
                          <p className="font-semibold text-gray-900">{vehicle.plateNumber}</p>
                          <p className="text-sm text-gray-600">
                            {vehicle.brand} {vehicle.model} • {vehicle.color}
                          </p>
                        </div>
                        
                        <div className="ml-auto flex items-center gap-12 pr-4">
                          {/* Fixed: Used canonical min-w-20 instead of min-w-[80px] */}
                          <div className="min-w-20">
                            <p className="text-xs text-gray-500">Slot</p>
                            <p className="font-medium text-gray-900 text-sm">Slot {vehicle.slot}</p>
                          </div>
                          {/* Fixed: Used canonical min-w-20 instead of min-w-[80px] */}
                          <div className="min-w-20">
                            <p className="text-xs text-gray-500">Zone</p>
                            <p className="font-medium text-gray-900 text-sm">Zone {vehicle.zone}</p>
                          </div>
                          {/* Fixed: Used canonical min-w-25 instead of min-w-[100px] */}
                          <div className="flex items-center gap-2 min-w-25">
                            <Clock size={16} className="text-gray-400" />
                            <span className="text-sm text-gray-600">{vehicle.duration}</span>
                          </div>
                          {vehicle.isExtended && (
                            <div className="flex items-center gap-1 text-orange-600 bg-orange-50 px-2 py-1 rounded-md">
                              <AlertCircle size={14} />
                              <span className="text-xs font-medium uppercase">Extended</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </div>
        </PageWrapper>

        {/* Zone Overview Section */}
        <PageWrapper>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {zones.map((zone) => {
              const occupancyPercent = zone.total > 0 ? (zone.occupied / zone.total) * 100 : 0;
              return (
                <div key={zone.id} className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                  <h3 className="text-lg font-bold text-gray-900 mb-4">{zone.name}</h3>
                  <div className="mb-2">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-2xl font-bold text-gray-900">
                        {zone.occupied}/{zone.total}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all duration-700"
                        style={{ width: `${occupancyPercent}%` }}
                      />
                    </div>
                  </div>
                  <p className="text-sm text-gray-600 italic">{zone.vehicleType}</p>
                </div>
              );
            })}
          </div>
        </PageWrapper>
      </div>
    </Layout>
  );
};

export default Dashboard;