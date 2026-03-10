import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import { Car, TrendingUp, DollarSign, Motorbike, Clock, LayoutGrid, Activity } from 'lucide-react';
import PageWrapper from '../../components/PageWrapper';
import { motion, type Variants, AnimatePresence } from "framer-motion";

interface DashboardStats {
  total_revenue: number;
  active_parked_vehicles: number;
  available_slots: number;
  occupancy_rate: number;
  total_spaces: number;
}

interface LotOccupancy {
  lot_id: number;
  lot_name: string;
  capacity: number;
  occupied_count: number;
  available_count: number;
  occupancy_percentage: number;
  vehicle_type?: string; 
}

// FIX 1: Added interface to remove "Unexpected any"
interface ParkedVehicle {
  sessionId: string;
  plateNumber: string;
  brand: string;
  model: string;
  vehicleType: string;
  slot: string;
}

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { 
    opacity: 1, 
    transition: { staggerChildren: 0.1 } 
  }
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: { 
    opacity: 1, 
    y: 0, 
    transition: { type: "spring", stiffness: 100, damping: 15 } 
  }
};

const Dashboard = () => {
  const [dbStats, setDbStats] = useState<DashboardStats | null>(null);
  
  // FIX 1: Applied interface here instead of <any[]>
  const [parkedVehicles, setParkedVehicles] = useState<ParkedVehicle[]>([]);
  
  const [lotOccupancy, setLotOccupancy] = useState<LotOccupancy[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [statsRes, vehiclesRes, occupancyRes] = await Promise.all([
        fetch('http://localhost:5000/api/dashboard/stats'),
        fetch('http://localhost:5000/api/checkout/parked-vehicles'),
        fetch('http://localhost:5000/api/dashboard/occupancy')
      ]);
      
      setDbStats(await statsRes.json());
      setParkedVehicles(await vehiclesRes.json());
      setLotOccupancy(await occupancyRes.json());
    } catch (err) {
      console.error("Dashboard Sync Error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  const getVehicleIcon = (type: string) => 
    type?.toLowerCase().includes('motor') ? <Motorbike size={22} /> : <Car size={22} />;

  if (loading) return (
    <Layout>
      <div className="h-screen flex items-center justify-center font-bold text-gray-400">
        <Activity className="animate-spin mr-2" /> Initializing Dashboard...
      </div>
    </Layout>
  );

  return (
    <Layout>
      <div className="w-full pb-10">
        {/* Header Section */}
        <div className="mb-8 flex justify-between items-end">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Parking Dashboard</h1>
            <p className="text-gray-600">Real-time occupancy and revenue tracking from database</p>
          </div>
          <div className="hidden md:block text-right">
             <span className="text-[10px] font-black text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-100 uppercase tracking-widest">
               Live System Active
             </span>
          </div>
        </div>

        {/* 1. Stats Cards Grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"
        >
          <motion.div variants={itemVariants} className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500 font-medium mb-1 uppercase tracking-tight">Total Capacity</p>
                <p className="text-3xl font-black text-gray-900">{dbStats?.total_spaces || 0}</p>
                {/* FIX 2: Added space to stop spellchecker warning */}
                <p className="text-xs text-gray-400 mt-1 font-medium">Defined in parking lot table</p>
              </div>
              <div className="bg-gray-100 p-3 rounded-lg text-gray-600">
                <LayoutGrid size={24} />
              </div>
            </div>
          </motion.div>

          <motion.div variants={itemVariants} className="bg-white rounded-xl shadow-sm p-6 border border-gray-200 border-l-4 border-l-blue-600">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500 font-medium mb-1 uppercase tracking-tight">Occupancy Rate</p>
                <p className="text-3xl font-black text-gray-900">{dbStats?.occupancy_rate || 0}%</p>
                <p className="text-xs text-blue-600 mt-1 font-bold">{dbStats?.active_parked_vehicles || 0} units active</p>
              </div>
              <div className="bg-blue-50 p-3 rounded-lg text-blue-600">
                <TrendingUp size={24} />
              </div>
            </div>
          </motion.div>

          <motion.div variants={itemVariants} className="bg-white rounded-xl shadow-sm p-6 border border-gray-200 border-l-4 border-l-green-600">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500 font-medium mb-1 uppercase tracking-tight">Gross Revenue</p>
                <p className="text-3xl font-black text-gray-900">₱{Number(dbStats?.total_revenue || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
                <p className="text-xs text-green-600 mt-1 font-bold">Total earnings to date</p>
              </div>
              <div className="bg-green-50 p-3 rounded-lg text-green-600">
                <DollarSign size={24} />
              </div>
            </div>
          </motion.div>

          <motion.div variants={itemVariants} className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500 font-medium mb-1 uppercase tracking-tight">Available Slots</p>
                <p className="text-3xl font-black text-gray-900">{dbStats?.available_slots || 0}</p>
                <p className="text-xs text-gray-400 mt-1 font-medium">Ready for check-in</p>
              </div>
              <div className="bg-gray-100 p-3 rounded-lg text-gray-600">
                <Car size={24} />
              </div>
            </div>
          </motion.div>
        </motion.div>

        {/* 2. Currently Parked Vehicles Section */}
        <PageWrapper>
          <div className="bg-white rounded-2xl shadow-sm p-6 border border-gray-200 mb-8">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-xl font-black text-gray-900 uppercase tracking-tight">Currently Parked Vehicles</h2>
              <div className="flex items-center gap-2 text-xs font-bold text-gray-400">
                <Clock size={14} /> AUTO-REFRESHING
              </div>
            </div>
            
            <AnimatePresence mode='popLayout'>
              {parkedVehicles.length === 0 ? (
                <div className="py-20 text-center bg-gray-50 rounded-xl border border-dashed border-gray-200">
                  <Car className="mx-auto text-gray-300 mb-4" size={48} />
                  <p className="text-gray-500 font-medium">No active parking sessions found in database.</p>
                </div>
              ) : (
                <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-4">
                  {parkedVehicles.map((vehicle) => (
                    <motion.div
                      key={vehicle.sessionId}
                      variants={itemVariants}
                      layout
                      className="flex items-center gap-4 p-5 border border-gray-100 rounded-xl hover:border-blue-200 hover:shadow-md transition-all bg-white"
                    >
                      <div className="p-3 bg-gray-900 text-white rounded-lg shadow-sm">
                        {getVehicleIcon(vehicle.vehicleType)}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-black text-gray-900 text-xl tracking-tight uppercase leading-none">{vehicle.plateNumber}</p>
                            <p className="text-xs text-gray-500 font-bold mt-1 uppercase">
                              {vehicle.brand} {vehicle.model} • {vehicle.vehicleType}
                            </p>
                          </div>
                          
                          <div className="flex items-center gap-12 text-right">
                            <div>
                              <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest mb-1">Assigned Slot</p>
                              <p className="font-black text-blue-600 text-lg uppercase leading-none">{vehicle.slot}</p>
                            </div>
                            <div className="hidden sm:flex items-center gap-2 bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-100">
                              <span className="relative flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                              </span>
                              <span className="text-[10px] font-black text-blue-700 uppercase">Active Session</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </PageWrapper>

        {/* 3. Zone Overview Section (Now Mapped to PostgreSQL View) */}
        <PageWrapper>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {lotOccupancy.map((lot, index) => {
              const occupancyPercent = Number(lot.occupancy_percentage) || 0;
              const isHighOccupancy = occupancyPercent > 80;

              return (
                <motion.div 
                  key={index} 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-white rounded-xl shadow-sm p-6 border border-gray-200"
                >
                  <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest mb-4">
                    {lot.lot_name}
                  </h3>
                  <div className="mb-4">
                    <div className="flex items-end justify-between mb-2">
                      <span className="text-3xl font-black text-gray-900 leading-none">
                        {lot.occupied_count}/{lot.capacity}
                      </span>
                      <span className={`text-xs font-black px-2 py-0.5 rounded ${isHighOccupancy ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-600'}`}>
                        {Math.round(occupancyPercent)}%
                      </span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${occupancyPercent}%` }}
                        className={`h-full rounded-full transition-all duration-1000 ${isHighOccupancy ? 'bg-red-500' : 'bg-blue-600'}`}
                      />
                    </div>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t border-gray-50">
                    <p className="text-[10px] text-gray-400 font-bold uppercase">
                      {lot.vehicle_type ? `${lot.vehicle_type} Allowed` : 'General Parking'}
                    </p>
                    <div className="flex gap-1">
                      {[...Array(5)].map((_, i) => (
                        <div 
                          key={i} 
                          className={`w-1 h-3 rounded-full ${i < (lot.occupied_count / lot.capacity) * 5 ? 'bg-blue-600' : 'bg-gray-200'}`} 
                        />
                      ))}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </PageWrapper>
      </div>
    </Layout>
  );
};

export default Dashboard;