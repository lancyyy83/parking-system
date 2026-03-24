import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import { 
  Car, 
  TrendingUp, 
  DollarSign, 
  Motorbike, 
  LayoutGrid, 
  Activity, 
  ChevronRight,
  Clock,
  AlertTriangle 
} from 'lucide-react';
import PageWrapper from '../../components/PageWrapper';
import { motion, type Variants, AnimatePresence } from "framer-motion";

// --- Interfaces ---
interface DashboardStats {
  total_revenue: number;
  active_parked_vehicles: number;
  available_slots: number;
  occupancy_rate: number;
  total_spaces: number;
}

interface LotOccupancy {
  lot_id?: number;
  lot_name: string;
  capacity: number;
  occupied_count: number;
  available_count: number;
  occupancy_percentage: number;
  vehicle_type?: string; 
}

interface ParkedVehicle {
  sessionId: string;
  plateNumber: string;
  brand: string;
  model: string;
  vehicleType: string;
  slot: string;
  isOverextended: boolean;
  isOvernight: boolean;
}

// --- Animation Variants ---
const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { 
    opacity: 1, 
    transition: { staggerChildren: 0.05 } 
  }
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: { 
    opacity: 1, 
    y: 0, 
    transition: { type: "spring", stiffness: 120, damping: 14 } 
  }
};

const Dashboard = () => {
  const navigate = useNavigate();
  const [dbStats, setDbStats] = useState<DashboardStats | null>(null);
  const [parkedVehicles, setParkedVehicles] = useState<ParkedVehicle[]>([]);
  const [lotOccupancy, setLotOccupancy] = useState<LotOccupancy[]>([]);
  const [loading, setLoading] = useState(true);
  const tips = [
    "Click any parked car to instantly process their checkout payment.",
    "Hover over a slot to see vehicle type and status before selecting.",
    "Use the search bar to quickly find a plate number in the system.",
    "Reserved slots are highlighted in orange for easy identification.",
    "You can print receipts directly from the check-in confirmation panel."
  ];

  const [currentTipIndex, setCurrentTipIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTipIndex((prev) => (prev + 1) % tips.length);
    }, 5000); 

    return () => clearInterval(interval);
  }, []);

  const fadeVariants = {
    initial: { opacity: 0, y: 5 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -5 },
  };
  
  // --- PAGINATION STATE ---
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const fetchData = async () => {
    try {
      const token = sessionStorage.getItem('token');
      const headers = {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      };

      const [statsRes, vehiclesRes, occupancyRes] = await Promise.all([
        fetch('/api/dashboard/stats', { headers }),
        fetch('/api/checkout/parked-vehicles', { headers }),
        fetch('/api/dashboard/occupancy', { headers })
      ]);
      
      if (!statsRes.ok) throw new Error('Network response was not ok');

      const rawStats = await statsRes.json();
      const rawVehicles = await vehiclesRes.json();
      const rawOccupancy = await occupancyRes.json();

      // Set Stats & Vehicles Directly
      setDbStats(rawStats);
      setParkedVehicles(rawVehicles);

      // Map the Occupancy data to match the Frontend Interface exactly
      const formattedOccupancy = rawOccupancy.map((lot: any) => {
        const capacity = parseInt(lot.total_spaces) || 0;
        const occupied = parseInt(lot.occupied_spaces) || 0;
        const available = parseInt(lot.available_spaces) || 0;
        const percentage = capacity > 0 ? (occupied / capacity) * 100 : 0;

        return {
          lot_name: lot.lot_name,
          capacity: capacity,
          occupied_count: occupied,
          available_count: available,
          occupancy_percentage: percentage,
          vehicle_type: 'Mixed' // Defaulting to mixed unless specified in DB
        };
      });

      setLotOccupancy(formattedOccupancy);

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

  // --- PAGINATION LOGIC ---
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = parkedVehicles.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(parkedVehicles.length / itemsPerPage);

  const getVehicleIcon = (type: string) => 
    type?.toLowerCase().includes('motor') ? <Motorbike size={20} /> : <Car size={20} />;

  const handleCheckoutRedirect = (plateNumber: string) => {
    navigate(`/check-out?plate=${plateNumber}`); 
  };
  
  if (loading) return (
    <Layout>
      <div className="h-screen flex flex-col items-center justify-center font-medium text-gray-500">
        <Activity className="animate-spin mb-4 text-blue-600" size={32} />
        <p>Synchronizing Real-time Data...</p>
      </div>
    </Layout>
  );

  return (
    <Layout>
      <div className="w-full pb-10">

        {/* --- 1. Top Stats Grid --- */}
        <PageWrapper>
          <motion.div variants={containerVariants} initial="hidden" animate="visible" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {[
              { label: 'Total Capacity', value: dbStats?.total_spaces, sub: 'Space Limit', icon: <LayoutGrid size={22} />, color: 'gray' },
              { label: 'Occupancy Rate', value: `${dbStats?.occupancy_rate || 0}%`, sub: `${dbStats?.active_parked_vehicles || 0} Units In`, icon: <TrendingUp size={22} />, color: 'blue' },
              { label: 'Total Revenue', value: `₱${Number(dbStats?.total_revenue || 0).toLocaleString(undefined, {minimumFractionDigits: 2})}`, sub: 'Net Collection', icon: <DollarSign size={22} />, color: 'green' },
              { label: 'Available Slots', value: dbStats?.available_slots, sub: 'Entry Allowed', icon: <Car size={22} />, color: 'indigo' },
            ].map((stat, i) => (
              <motion.div key={i} variants={itemVariants} className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">{stat.label}</p>
                  <p className="text-3xl font-bold text-gray-900 tracking-tight">{stat.value}</p>
                  <p className="text-xs font-semibold text-gray-500 mt-1">{stat.sub}</p>
                </div>
                <div className={`p-4 rounded-xl bg-${stat.color}-50 text-${stat.color}-600`}>
                  {stat.icon}
                </div>
              </motion.div>
            ))}
          </motion.div>
        </PageWrapper>

        {/* --- 2. Main Content Split --- */}
        <PageWrapper>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Live Traffic Feed (Main Column) */}
            <div className="lg:col-span-2">
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 flex flex-col h-[40rem] overflow-hidden">
                <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/30">
                  <div className="flex items-center gap-2">
                    <Activity size={18} className="text-blue-500" />
                    <h2 className="text-sm font-bold text-gray-800 uppercase tracking-wider">Currently Parked Vehicles</h2>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto invisible-scroll p-6">
                  <AnimatePresence mode='popLayout'>
                    {parkedVehicles.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-gray-400">
                        <Car size={48} className="mb-4 opacity-20" />
                        <p className="text-sm font-medium text-center">No active parking sessions found in the database.<br/>New entries will appear here automatically.</p>
                      </div>
                    ) : (
                      <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-4">
                        {currentItems.map((vehicle) => (
                          <motion.div 
                            key={vehicle.sessionId} 
                            variants={itemVariants} 
                            layout
                            onClick={() => handleCheckoutRedirect(vehicle.plateNumber)}
                            className={`group flex items-center justify-between p-5 border rounded-2xl transition-all cursor-pointer active:scale-[0.98] hover:shadow-lg ${
                              vehicle.isOvernight 
                                ? 'bg-red-50/40 border-red-200 hover:border-red-400' 
                                : vehicle.isOverextended 
                                  ? 'bg-yellow-50/40 border-yellow-200 hover:border-yellow-400' 
                                  : 'bg-white border-gray-100 hover:border-blue-400'
                            }`}
                          >
                            <div className="flex items-center gap-5">
                              {/* Dynamic Icon Background */}
                              <div className={`p-3.5 rounded-xl transition-colors shadow-sm ${
                                vehicle.isOvernight 
                                  ? 'bg-red-600 text-white' 
                                  : vehicle.isOverextended 
                                    ? 'bg-yellow-500 text-white' 
                                    : 'bg-gray-900 text-white group-hover:bg-blue-600'
                              }`}>
                                {getVehicleIcon(vehicle.vehicleType)}
                              </div>

                              <div>
                                <div className="flex items-center gap-3">
                                  <p className="font-bold text-gray-900 text-xl tracking-tight leading-none uppercase">{vehicle.plateNumber}</p>
                                  
                                  {/* Status Badges */}
                                  {vehicle.isOvernight && (
                                    <span className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black bg-red-100 text-red-600 uppercase tracking-tighter border border-red-200">
                                      <AlertTriangle size={10} /> Overnight
                                    </span>
                                  )}
                                  {vehicle.isOverextended && !vehicle.isOvernight && (
                                    <span className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black bg-yellow-100 text-yellow-700 uppercase tracking-tighter border border-yellow-200">
                                      <Clock size={10} /> Overstay
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs text-gray-500 font-semibold mt-2 uppercase tracking-wide">
                                  {vehicle.brand} {vehicle.model} <span className="mx-2 text-gray-300">|</span> {vehicle.vehicleType}
                                </p>
                              </div>
                            </div>
                            
                            <div className="flex items-center gap-10">
                               <div className="text-right">
                                  <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest mb-1">Assigned Slot</p>
                                  <p className="font-bold text-blue-600 text-xl tracking-tight leading-none uppercase">{vehicle.slot}</p>
                               </div>
                               <div className="h-10 w-10 rounded-full bg-gray-50 flex items-center justify-center text-gray-300 group-hover:bg-blue-600 group-hover:text-white transition-all shadow-inner">
                                  <ChevronRight size={22} />
                               </div>
                            </div>
                          </motion.div>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                
                {/* --- BOX-LESS PAGINATION --- */}
                {totalPages > 1 && (
                  <div className="p-4 bg-white border-t border-gray-50 flex justify-end items-center gap-4 shrink-0">
                    <div className="flex gap-4">
                      {[...Array(totalPages)].map((_, i) => (
                        <button
                          key={i}
                          onClick={() => setCurrentPage(i + 1)}
                          className={`text-sm font-black transition-all hover:opacity-80 ${
                            currentPage === i + 1 
                            ? 'text-blue-600 scale-110' 
                            : 'text-gray-300'
                          }`}
                        >
                          {i + 1}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Zone Overview Sidebar */}
            <div className="flex flex-col h-[40rem] space-y-4">
              <h2 className="text-sm font-bold text-gray-800 uppercase tracking-wider px-1 flex items-center gap-2 shrink-0">
                <LayoutGrid size={16} className="text-gray-400" /> Lot Utilization
              </h2>
              
              <div className="flex flex-col flex-1 overflow-hidden">
                <div className="overflow-y-auto invisible-scroll space-y-4 pb-4">
                  {lotOccupancy.map((lot, index) => {
                    const occupancyVal = Number(lot.occupancy_percentage) || 0;
                    const isHigh = occupancyVal >= 80;

                    return (
                      <motion.div key={index} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm shrink-0">
                        <div className="flex justify-between items-start mb-4">
                          <div>
                            <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">{lot.lot_name}</h3>
                            <p className="text-2xl font-bold text-gray-900">{lot.occupied_count} <span className="text-sm font-medium text-gray-400">/ {lot.capacity}</span></p>
                          </div>
                          <span className={`text-[10px] font-bold px-3 py-1 rounded-full ${isHigh ? 'bg-red-50 text-red-600 border border-red-100' : 'bg-green-50 text-green-600 border border-green-100'}`}>
                            {Math.round(occupancyVal)}%
                          </span>
                        </div>
                        
                        <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden mb-4">
                          <motion.div 
                            initial={{ width: 0 }} 
                            animate={{ width: `${occupancyVal}%` }} 
                            className={`h-full rounded-full transition-all duration-1000 ${isHigh ? 'bg-red-500' : 'bg-blue-600'}`} 
                          />
                        </div>
                        
                        <div className="flex justify-between items-center text-[10px] text-gray-400 font-bold uppercase">
                          <span>{lot.vehicle_type || 'Mixed'} Access</span>
                          <div className="flex gap-1">
                            {[...Array(5)].map((_, i) => (
                              <div key={i} className={`w-1.5 h-4 rounded-full ${i < (lot.occupied_count / lot.capacity) * 5 ? (isHigh ? 'bg-red-400' : 'bg-blue-500') : 'bg-gray-100'}`} />
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>

                <div className="bg-gray-900 rounded-2xl p-6 text-white shadow-xl relative overflow-hidden group shrink-0 mt-auto">
                  <div className="relative z-10">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">
                      Quick Tip
                    </p>
                    <AnimatePresence mode="wait">
                      <motion.h4
                        key={currentTipIndex}
                        variants={fadeVariants}
                        initial="initial"
                        animate="animate"
                        exit="exit"
                        transition={{ duration: 0.5, ease: "easeInOut" }}
                        className="text-sm font-bold mb-4 leading-relaxed min-h-[3rem]"
                      >
                        {tips[currentTipIndex]}
                      </motion.h4>
                    </AnimatePresence>
                  </div>
                  <Activity
                    className="absolute -right-6 -bottom-6 text-white/5 group-hover:text-white/10 transition-colors"
                    size={120}
                  />
                </div>
              </div>
            </div>

          </div>
        </PageWrapper>
      </div>

      <style>{`
        .invisible-scroll::-webkit-scrollbar {
          display: none;
        }
        .invisible-scroll {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </Layout>
  );
};

export default Dashboard;