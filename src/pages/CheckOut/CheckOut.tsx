import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import Layout from '../../components/Layout';
import { 
  Search, 
  Car, 
  Motorbike, 
  Clock, 
  CreditCard, 
  ArrowRight, 
  CheckCircle2, 
  ReceiptText,
  AlertTriangle,
  History,
  LogOut,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Modal from '../../components/Modal';
import PageWrapper from '../../components/PageWrapper';
import { motion, type Variants } from "framer-motion";
import { useParking } from '../../context/ParkingContext';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

// --- Types & Constants ---

interface ParkedVehicleData {
  vehicleId: number;
  plateNumber: string;
  brand: string;
  model: string;
  vehicleType: string;
  spaceId: number;
  slot: string;
  sessionId: string;
  entryTime: string;
  baseRate: string;
  hourlyRate: string;
  overnightRate: string;
  isOverextended: boolean; 
  isOvernight: boolean;    
}

type TabType = 'all' | 'overextended' | 'overnight';

interface TabConfig {
  id: TabType;
  label: string;
  icon: LucideIcon;
}

const CHECKOUT_TABS: TabConfig[] = [
  { id: 'all', label: 'All', icon: History },
  { id: 'overextended', label: 'Overextended', icon: Clock },
  { id: 'overnight', label: 'Overnight', icon: AlertTriangle },
];

const containerVariants: Variants = {
  hidden: {},
  visible: { 
    transition: { staggerChildren: 0.1 } 
  }
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 15 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 120, damping: 14 }
  }
};

//  1.HELPER FUNCTION  
const parseServerDate = (dateString: string) => {
  let formattedString = dateString;
  if (!dateString.includes('Z') && !dateString.includes('+')) {
    formattedString = dateString.replace(' ', 'T') + 'Z';
  }
  return new Date(formattedString);
};

const CheckOut = () => {
  const { refreshParkingData } = useParking();
  const [searchParams, setSearchParams] = useSearchParams();
  
  const [currentTime, setCurrentTime] = useState(new Date());
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  
  const [parkedVehicles, setParkedVehicles] = useState<ParkedVehicleData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVehicle, setSelectedVehicle] = useState<ParkedVehicleData | null>(null);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [activeTab, setActiveTab] = useState<TabType>('all');

  const fetchParkedVehicles = useCallback(async () => {
    try {
      const token = sessionStorage.getItem('token');
      const response = await fetch('/api/checkout/parked-vehicles', {
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
          'Content-Type': 'application/json'
        }
      });
      const data = await response.json();
      const vehiclesArray = Array.isArray(data) ? data : [];
      setParkedVehicles(vehiclesArray);
      
      const plateFromUrl = searchParams.get('plate');
      if (plateFromUrl && vehiclesArray.length > 0) {
        const autoSelect = vehiclesArray.find((v: ParkedVehicleData) => 
          v.plateNumber.toLowerCase() === plateFromUrl.toLowerCase()
        );
        if (autoSelect) {
          setSelectedVehicle(autoSelect);
          setSearchParams({}, { replace: true });
        }
      }
    } catch (error) {
      console.error("Error fetching vehicles:", error);
    } finally {
      setLoading(false);
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    fetchParkedVehicles();
  }, [fetchParkedVehicles]);

  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const filteredVehicles = useMemo(() => {
    return (parkedVehicles || []).filter((v) => {
      const matchesSearch = v.plateNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            v.slot.toLowerCase().includes(searchQuery.toLowerCase());
      
      if (activeTab === 'overnight') return matchesSearch && v.isOvernight;
      if (activeTab === 'overextended') return matchesSearch && v.isOverextended;
      return matchesSearch;
    });
  }, [parkedVehicles, searchQuery, activeTab]);

  // ... your filteredVehicles useMemo is right above this ...

  //  2. getFeeDetails 
  const getFeeDetails = (vehicle: ParkedVehicleData | null) => {
    if (!vehicle || !vehicle.entryTime) return { base: 0, hourly: 0, penalty: 0, total: 0 };
    
    const start = parseServerDate(vehicle.entryTime).getTime();
    const now = currentTime.getTime(); 
    const diffMs = Math.max(0, now - start);
    const totalHours = Math.ceil(diffMs / (1000 * 60 * 60));
    
    // Parse dynamic rates from the database
    const baseFee = parseFloat(vehicle.baseRate) || 0;
    const hourlyRate = parseFloat(vehicle.hourlyRate) || 0;
    const overnightRate = parseFloat(vehicle.overnightRate) || 0; // Parses your rates table value

    // Calculate totals
    const hourlyFee = totalHours <= 4 ? 0 : ((totalHours - 4) * hourlyRate);
    
    // Apply the penalty fee using the database rate
    const penaltyFee = vehicle.isOvernight ? overnightRate : 0; 

    return { 
      base: baseFee, 
      hourly: hourlyFee, 
      penalty: penaltyFee, 
      total: baseFee + hourlyFee + penaltyFee 
    };
  };

  //  3.  calculateDuration 
  const calculateDuration = (entryTime: string) => {
    const start = parseServerDate(entryTime);
    const diff = Math.max(0, currentTime.getTime() - start.getTime());
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return hours > 0 ? `${hours}h ${remainingMinutes}m` : `${minutes}m`;
  };


  const confirmCheckOut = async () => {
      if (!selectedVehicle) return;
      try {
        const token = sessionStorage.getItem('token');
        const response = await fetch('/api/checkout/process', {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': token ? `Bearer ${token}` : ''
          },
          body: JSON.stringify({
            vehicleId: selectedVehicle.vehicleId,
            spaceId: selectedVehicle.spaceId,
            sessionId: selectedVehicle.sessionId,
            paymentMethod: paymentMethod,
            cashierId: 1 
          }),
        });

        if (response.ok) {
          // 1. Hide the receipt first
          setShowReceiptModal(false);
          
          // 2. Show the success modal 
          // DO NOT set selectedVehicle to null yet so the success modal 
          // doesn't lose the context of what was just paid.
          setShowSuccessModal(true);

          // 3. Refresh the data in the background
          refreshParkingData(); 
          await fetchParkedVehicles();
        }
      } catch (error) { console.error(error); }
    };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  };

  const feeDetails = getFeeDetails(selectedVehicle);

  return (
    <Layout>
      <Breadcrumb className="mb-4">
        <BreadcrumbList className="text-sm">
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link to="/dashboard" className="text-blue-500/80 hover:text-blue-600">Dashboard</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator className="text-blue-600" />
          <BreadcrumbItem>
            <BreadcrumbPage className="font-medium text-blue-600">Check-Out</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <PageWrapper>
        <div className="w-full pb-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">

            <div className="flex items-center gap-4">
              
              {/* Icon */}
              <div className="p-3 bg-linear-to-r from-red-500 to-pink-600 rounded-xl shadow-md">
                <LogOut className="w-8 h-8 text-white" />
              </div>

              {/* Title */}
              <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-1">Vehicle Check-Out</h1>
                <p className="text-gray-600">Review parking duration and process payment</p>
              </div>

            </div>

            {/* Clock */}
            <div className="ml-auto flex items-center gap-3 bg-linear-to-r from-blue-50 to-white px-4 py-2 rounded-lg border border-blue-200 shadow-md">
              <Clock className="text-blue-600" size={18} />
              <span className="font-mono font-bold bg-linear-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">
                {currentTime.toLocaleTimeString()}
              </span>
            </div>

          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
            
            {/* Left Column: List with Tabs */}
            <div className="xl:col-span-7">
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex flex-col h-187.5">
                <div className="p-6 border-b border-gray-100 bg-gray-50/30 space-y-4">
                  
                  {/* TAB SYSTEM (MOVED ABOVE SEARCH) */}
                  <div className="flex p-1 bg-gray-100 rounded-xl w-fit">
                    {CHECKOUT_TABS.map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-bold transition-all ${
                          activeTab === tab.id 
                          ? 'bg-white text-blue-600 shadow-sm' 
                          : 'text-gray-500 hover:text-gray-700'
                        }`}
                      >
                        <tab.icon size={16} />
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* SEARCH BAR */}
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search plate number or slot..."
                      className="w-full pl-12 pr-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none shadow-sm"
                    />
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 no-scrollbar">
                  {loading ? (
                    <div className="py-12 text-center text-gray-400">Loading parked vehicles...</div>
                  ) : filteredVehicles.length === 0 ? (
                    <div className="py-12 text-center text-gray-400">No active vehicles found</div>
                  ) : (
                    <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-3">
                      {filteredVehicles.map((vehicle) => {
                        let cardStyle = "border-gray-100 hover:border-gray-300 hover:bg-gray-50";
                        let tagStyle = "bg-gray-100 text-gray-500";
                        let iconColor = "text-gray-500";

                        if (selectedVehicle?.sessionId === vehicle.sessionId) {
                            cardStyle = "border-blue-600 bg-blue-50/50 ring-1 ring-blue-600 shadow-sm";
                            tagStyle = "bg-blue-600 text-white shadow-md";
                            iconColor = "text-blue-800";
                        } else if (vehicle.isOvernight) {
                            cardStyle = "border-red-200 bg-red-50 hover:bg-red-100 hover:border-red-300";
                            tagStyle = "bg-red-100 text-red-600";
                            iconColor = "text-red-600";
                        } else if (vehicle.isOverextended) {
                            cardStyle = "border-yellow-200 bg-yellow-50 hover:bg-yellow-100 hover:border-yellow-300";
                            tagStyle = "bg-yellow-100 text-yellow-700";
                            iconColor = "text-yellow-600";
                        }

                        return (
                          <motion.div
                            key={vehicle.sessionId}
                            variants={itemVariants}
                            onClick={() => setSelectedVehicle(vehicle)}
                            className={`flex items-center gap-4 p-4 border rounded-xl cursor-pointer transition-all ${cardStyle}`}
                          >
                            <div className={`p-3 rounded-lg ${tagStyle}`}>
                              {vehicle.vehicleType === 'Motorcycle' ? <Motorbike size={24} /> : <Car size={24} />}
                            </div>
                            <div className="flex-1">
                              <div className="flex justify-between items-start">
                                <div>
                                  <div className="flex items-center gap-2">
                                    <h3 className="font-bold text-gray-900 text-lg uppercase">{vehicle.plateNumber}</h3>
                                    {vehicle.isOvernight && <AlertTriangle size={16} className="text-red-500" />}
                                  </div>
                                  <p className="text-sm text-gray-500 font-medium uppercase tracking-tight">{vehicle.vehicleType} • {vehicle.brand} {vehicle.model}</p>
                                </div>
                                <div className="text-right">
                                  <span className={`text-xs font-bold px-2 py-1 rounded uppercase tracking-wider ${
                                    selectedVehicle?.sessionId === vehicle.sessionId ? 'text-white bg-blue-500' : 'text-blue-600 bg-blue-100'
                                  }`}>
                                    Slot {vehicle.slot}
                                  </span>
                                  <div className={`flex items-center justify-end gap-1 mt-2 ${iconColor}`}>
                                    <Clock size={14} />
                                    <span className="text-sm font-semibold">{calculateDuration(vehicle.entryTime)}</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </motion.div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column: Summary */}
            <div className="xl:col-span-5 space-y-6 sticky top-8">
              {selectedVehicle ? (
                <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
                  <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200 mb-6">
                    <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                      <ReceiptText className="text-blue-600" /> Session Summary
                    </h2>
                    <div className="space-y-4">
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-500 uppercase font-bold tracking-widest text-[10px]">Plate Number</span>
                        <span className="font-bold text-gray-900 uppercase tracking-wide">{selectedVehicle.plateNumber}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-500 uppercase font-bold tracking-widest text-[10px]">Vehicle Type</span>
                        <span className="font-medium text-gray-900">{selectedVehicle.vehicleType}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-500 uppercase font-bold tracking-widest text-[10px]">Parking Slot</span>
                        <span className="font-medium text-gray-900">Slot {selectedVehicle.slot}</span>
                      </div>

                      <div className="border-t border-gray-100 pt-3 mt-1 space-y-4">
                        <div className="flex justify-between items-center text-sm">
                          <span className="text-gray-500 uppercase font-bold tracking-widest text-[10px]">Entry Time</span>
                          <span className="font-medium text-gray-900">{formatDateTime(selectedVehicle.entryTime)}</span>
                        </div>
                        <div className="flex justify-between items-center text-sm">
                          <span className="text-gray-500 uppercase font-bold tracking-widest text-[10px]">Exit Time</span>
                          <span className="font-medium text-gray-900">{formatDateTime(currentTime.toISOString())}</span>
                        </div>
                        <div className="flex justify-between items-center text-sm">
                          <span className="text-gray-500 uppercase font-bold tracking-widest text-[10px]">Total Duration</span>
                          <span className={`font-bold ${selectedVehicle.isOvernight ? 'text-red-600' : selectedVehicle.isOverextended ? 'text-yellow-600' : 'text-blue-600'}`}>
                            {calculateDuration(selectedVehicle.entryTime)}
                          </span>
                        </div>
                      </div>

                      <div className="border-t border-gray-100 pt-3 mt-1 space-y-2">
                        <div className="flex justify-between items-center text-sm">
                          <span className="text-gray-500">Base Rate (First 4 Hrs)</span>
                          <span className="font-medium">₱{feeDetails.base.toFixed(2)}</span>
                        </div>
                        {feeDetails.hourly > 0 && (
                          <div className="flex justify-between items-center text-sm">
                            <span className="text-gray-500">Hourly Extension</span>
                            <span className="font-medium">₱{feeDetails.hourly.toFixed(2)}</span>
                          </div>
                        )}
                        {feeDetails.penalty > 0 && (
                          <div className="flex justify-between items-center text-sm text-red-600 font-bold">
                            <span>Overnight Penalty</span>
                            <span>₱{feeDetails.penalty.toFixed(2)}</span>
                          </div>
                        )}
                      </div>

                      <div className="pt-4 border-t border-dashed border-gray-200">
                        <div className={`rounded-xl p-6 text-center shadow-lg ${selectedVehicle.isOvernight ? 'bg-red-600' : 'bg-gray-900'} text-white`}>
                            <p className="text-white/70 text-xs uppercase font-bold tracking-[0.2em] mb-1">Estimated Total</p>
                            <h3 className="text-4xl font-black">
                              ₱{feeDetails.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </h3>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                    <label className="block text-xs font-black text-gray-500 uppercase tracking-widest mb-3">Select Payment Method</label>
                    <div className="grid grid-cols-3 gap-3 mb-6">
                      {['Cash', 'Gcash', 'PayMaya'].map((method) => (
                        <button
                          key={method}
                          onClick={() => setPaymentMethod(method)}
                          className={`py-3 rounded-lg border-2 font-bold transition-all text-sm ${paymentMethod === method ? 'border-blue-600 bg-blue-50 text-blue-600 shadow-sm' : 'border-gray-100 text-gray-400 hover:border-gray-200'}`}
                        >
                          {method}
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={() => setShowReceiptModal(true)}
                      className="w-full py-4 bg-blue-600 text-white rounded-xl font-black text-lg hover:bg-blue-700 hover:translate-y-0.5 transition-all flex items-center justify-center gap-3 shadow-xl shadow-blue-100"
                    >
                      <CreditCard size={20} /> Process Check Out <ArrowRight size={20} />
                    </button>
                  </div>
                </motion.div>
              ) : (
                <div className="h-187.5 border-2 border-dashed border-gray-200 rounded-2xl flex flex-col items-center justify-center p-8 text-center bg-gray-50/50">
                  <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-sm border border-gray-100 mb-6">
                    <Car className="text-gray-300" size={40} />
                  </div>
                  <h3 className="font-bold text-gray-900 mb-2">No Vehicle Selected</h3>
                  <p className="text-gray-500 text-sm max-w-60">Select a vehicle from the list to process exit and payment.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Receipt Modal */}
        <Modal isOpen={showReceiptModal} onClose={() => setShowReceiptModal(false)} size="md">
          <div className="text-left font-mono p-8 bg-white rounded-[2rem]">
            {/* Header */}
            <div className="text-center border-b-2 border-dashed border-slate-200 pb-6 mb-6">
              <h2 className="font-black text-2xl text-slate-900 tracking-tighter">PARKING RECEIPT</h2>
              <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-1">Official Transaction Record</p>
            </div>

            <div className="space-y-4 text-sm text-slate-600">
              {/* SECTION: VEHICLE & LOCATION */}
              <div className="space-y-2 pb-4 border-b border-slate-100">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold uppercase text-slate-400">Plate Number</span>
                  <span className="font-black text-lg text-slate-900">{selectedVehicle?.plateNumber}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold uppercase text-slate-400">Vehicle Type</span>
                  <span className="font-bold text-slate-700">{selectedVehicle?.vehicleType || 'Car'}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold uppercase text-slate-400">Parking Slot</span>
                  <span className="font-bold text-blue-600 px-2 py-0.5 bg-blue-50 rounded-md border border-blue-100">
                    {selectedVehicle?.slot || 'N/A'}
                  </span>
                </div>
              </div>

              {/* SECTION: TIMING */}
              <div className="space-y-2 py-2">
                <div className="flex justify-between text-xs">
                  <span>Entry Time</span>
                  <span className="font-medium text-slate-800">{selectedVehicle && formatDateTime(selectedVehicle.entryTime)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span>Exit Time</span>
                  <span className="font-medium text-slate-800">{formatDateTime(new Date().toISOString())}</span>
                </div>
                <div className="flex justify-between items-center pt-2">
                  <span className="text-[10px] font-bold uppercase text-slate-400">Total Duration</span>
                  <span className="font-black text-slate-900">{selectedVehicle && calculateDuration(selectedVehicle.entryTime)}</span>
                </div>
              </div>

              {/* SECTION: FEES */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-2">
                <div className="flex justify-between text-[11px] uppercase font-bold text-slate-400">
                  <span>Description</span>
                  <span>Amount</span>
                </div>
                <div className="h-px bg-slate-200 my-1"></div>
                <div className="flex justify-between text-xs">
                  <span>Base Fee (First 4hrs)</span>
                  <span>₱{feeDetails.base.toFixed(2)}</span>
                </div>
                {feeDetails.hourly > 0 && (
                  <div className="flex justify-between text-xs">
                    <span>Hourly Extension</span>
                    <span>₱{feeDetails.hourly.toFixed(2)}</span>
                  </div>
                )}
                {feeDetails.penalty > 0 && (
                  <div className="flex justify-between text-xs text-red-500 font-bold">
                    <span>Overnight Penalty</span>
                    <span>₱{feeDetails.penalty.toFixed(2)}</span>
                  </div>
                )}
              </div>

              {/* TOTAL */}
              <div className="flex justify-between items-baseline border-t-2 border-dashed border-slate-200 pt-6 mt-6">
                <span className="font-black text-slate-400 text-xs uppercase tracking-widest">TOTAL PAID</span>
                <span className="font-black text-3xl text-slate-900 tracking-tighter">
                  ₱{feeDetails.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            {/* ACTIONS */}
            <div className="mt-10 space-y-3">
              <button 
                onClick={confirmCheckOut} 
                className="w-full py-5 bg-green-600 text-white rounded-2xl font-black text-xl hover:bg-green-700 shadow-xl shadow-green-100 transition-all active:scale-[0.98] flex items-center justify-center gap-3"
              >
                <CheckCircle2 size={24} /> Confirm & Complete
              </button>
            </div>
          </div>
        </Modal>

        {/* Success Modal */}
        <Modal isOpen={showSuccessModal} onClose={() => setShowSuccessModal(false)} size="sm">
          <div className="text-center p-10"> {/* Added more padding */}
            <motion.div 
              initial={{ scale: 0 }} 
              animate={{ scale: 1 }} 
              className="w-20 h-20 bg-green-50 text-green-600 rounded-full flex items-center justify-center mx-auto mb-8 border border-green-100 shadow-sm"
            >
              <CheckCircle2 size={40} strokeWidth={3} />
            </motion.div>
            <h2 className="text-3xl font-black text-slate-900 mb-3 tracking-tighter">Payment Secured</h2>
            <p className="text-slate-500 text-sm mb-8">
              The transaction is complete and the slot has been released.
            </p>
            <button 
              onClick={() => setShowSuccessModal(false)} 
              className="w-full py-4 bg-slate-900 hover:bg-black text-white rounded-2xl font-bold text-lg transition-all shadow-xl active:scale-95"
            >
              Return to List
            </button>
          </div>
        </Modal>

      </PageWrapper>

      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </Layout>
  );
};

export default CheckOut;