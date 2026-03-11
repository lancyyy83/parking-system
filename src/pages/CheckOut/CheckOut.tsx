import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom'; // --- FIX 1: ADDED THIS IMPORT
import Layout from '../../components/Layout';
import { 
  Search, 
  Car, 
  Motorbike, 
  Clock, 
  CreditCard, 
  ArrowRight, 
  CheckCircle2, 
  ReceiptText 
} from 'lucide-react';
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
} from "@/components/ui/breadcrumb"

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
}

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

const CheckOut = () => {
  const { refreshParkingData } = useParking();
  const [searchParams, setSearchParams] = useSearchParams(); // --- FIX 2: INITIALIZED URL LISTENER
  
  const [currentTime, setCurrentTime] = useState(new Date());
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  
  const [parkedVehicles, setParkedVehicles] = useState<ParkedVehicleData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVehicle, setSelectedVehicle] = useState<ParkedVehicleData | null>(null);
  const [paymentMethod, setPaymentMethod] = useState('Cash');

  const fetchParkedVehicles = useCallback(async () => {
    try {
      const response = await fetch('http://localhost:5000/api/checkout/parked-vehicles');
      const data = await response.json();
      setParkedVehicles(data);
      
      // --- FIX 3: THIS CONNECTS DASHBOARD CLICKS TO THE CHECKOUT AUTO-SELECT
      const plateFromUrl = searchParams.get('plate');
      
      if (plateFromUrl) {
        // Find the vehicle that matches the URL parameter
        const autoSelect = data.find((v: ParkedVehicleData) => 
          v.plateNumber.toLowerCase() === plateFromUrl.toLowerCase()
        );
        
        if (autoSelect) {
          setSelectedVehicle(autoSelect);
          // Optional: clear the URL so if they refresh, it doesn't stay locked
          setSearchParams({}, { replace: true });
        }
      } else if (selectedVehicle) {
        // Normal behavior if no URL parameter
        const exists = data.find((v: ParkedVehicleData) => v.sessionId === selectedVehicle.sessionId);
        if (!exists) setSelectedVehicle(null);
      }
      
    } catch (error) {
      console.error("Error fetching vehicles:", error);
    } finally {
      setLoading(false);
    }
  }, [selectedVehicle, searchParams, setSearchParams]);

  useEffect(() => {
    fetchParkedVehicles();
  }, [fetchParkedVehicles]);

  // Real-time clock
  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const calculateLiveFee = (vehicle: ParkedVehicleData | null) => {
    if (!vehicle || !vehicle.entryTime) return 0;
    const start = new Date(vehicle.entryTime).getTime();
    const now = new Date().getTime();
    const totalHours = Math.ceil((now - start) / (1000 * 60 * 60));
    
    const base = parseFloat(vehicle.baseRate);
    const hourly = parseFloat(vehicle.hourlyRate);

    return totalHours <= 4 ? base : base + ((totalHours - 4) * hourly); 
  };

  const calculateDuration = (entryTime: string) => {
    const start = new Date(entryTime);
    const diff = currentTime.getTime() - start.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    if (hours > 0) return `${hours}h ${remainingMinutes}m`;
    return `${minutes}m`;
  };

  const confirmCheckOut = async () => {
    if (!selectedVehicle) return;

    try {
      const response = await fetch('http://localhost:5000/api/checkout/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vehicleId: selectedVehicle.vehicleId,
          spaceId: selectedVehicle.spaceId,
          sessionId: selectedVehicle.sessionId,
          paymentMethod: paymentMethod,
          cashierId: 1 
        }),
      });

      if (response.ok) {
        setShowReceiptModal(false);
        setShowSuccessModal(true);
        setSelectedVehicle(null);
        
        await fetchParkedVehicles();
        refreshParkingData(); 
      } else {
        const result = await response.json();
        alert(result.error || "Server error during checkout.");
      }
    } catch (error) {
      console.error("Checkout error:", error);
      alert("Network error.");
    }
  };

  const filteredVehicles = parkedVehicles.filter(
    (v) =>
      v.plateNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.slot.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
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
                Check-Out
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      <PageWrapper>
        <div className="w-full pb-8">
          
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Vehicle Check-Out</h1>
              <p className="text-gray-600">Review parking duration and process payment</p>
            </div>
            <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-lg border border-gray-200 shadow-sm">
              <Clock className="text-blue-600" size={18} />
              <span className="font-mono font-bold text-gray-800">{currentTime.toLocaleTimeString()}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
            
            {/* Left Column: List */}
            <div className="xl:col-span-7">
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex flex-col h-175">
                <div className="p-6 border-b border-gray-100 bg-gray-50/30">
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search plate number or slot..."
                      className="w-full pl-12 pr-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 transition-all outline-none shadow-sm"
                    />
                  </div>
                </div>

                {/* --- FIX 4: ADDED .no-scrollbar TO THIS CONTAINER --- */}
                <div className="flex-1 overflow-y-auto p-4 no-scrollbar">
                  {loading ? (
                    <div className="py-12 text-center text-gray-400">Loading parked vehicles...</div>
                  ) : filteredVehicles.length === 0 ? (
                    <div className="py-12 text-center text-gray-400">No active vehicles found</div>
                  ) : (
                    <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-3">
                      {filteredVehicles.map((vehicle) => (
                        <motion.div
                          key={vehicle.sessionId}
                          variants={itemVariants}
                          onClick={() => setSelectedVehicle(vehicle)}
                          className={`flex items-center gap-4 p-4 border rounded-xl cursor-pointer transition-all ${
                            selectedVehicle?.sessionId === vehicle.sessionId 
                            ? 'border-blue-600 bg-blue-50/50 ring-1 ring-blue-600 shadow-sm' 
                            : 'border-gray-100 hover:border-gray-300 hover:bg-gray-50'
                          }`}
                        >
                          <div className={`p-3 rounded-lg ${selectedVehicle?.sessionId === vehicle.sessionId ? 'bg-blue-600 text-white shadow-md' : 'bg-gray-100 text-gray-500'}`}>
                            {vehicle.vehicleType === 'Motorcycle' ? <Motorbike size={24} /> : <Car size={24} />}
                          </div>
                          <div className="flex-1">
                            <div className="flex justify-between items-start">
                              <div>
                                <h3 className="font-bold text-gray-900 text-lg uppercase">{vehicle.plateNumber}</h3>
                                <p className="text-sm text-gray-500 font-medium uppercase tracking-tight">{vehicle.vehicleType} • {vehicle.brand} {vehicle.model}</p>
                              </div>
                              <div className="text-right">
                                <span className={`text-xs font-bold px-2 py-1 rounded uppercase tracking-wider ${
                                  selectedVehicle?.sessionId === vehicle.sessionId 
                                  ? 'text-white bg-blue-500' 
                                  : 'text-blue-600 bg-blue-100'
                                }`}>
                                  Slot {vehicle.slot}
                                </span>
                                <div className={`flex items-center justify-end gap-1 mt-2 ${selectedVehicle?.sessionId === vehicle.sessionId ? 'text-blue-800' : 'text-gray-500'}`}>
                                  <Clock size={14} />
                                  <span className="text-sm font-semibold">{calculateDuration(vehicle.entryTime)}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </motion.div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column: Details & Payment */}
            <div className="xl:col-span-5 space-y-6 sticky top-8">
              {selectedVehicle ? (
                <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
                  <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200 mb-6">
                    <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                      <ReceiptText className="text-blue-600" /> Session Summary
                    </h2>
                    <div className="space-y-4">
                      
                      {/* --- NEW SUMMARY DETAILS --- */}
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

                      {/* Small divider to separate vehicle details from time details */}
                      <div className="border-t border-gray-100 pt-3 mt-1 space-y-4">
                        <div className="flex justify-between items-center text-sm">
                          <span className="text-gray-500 uppercase font-bold tracking-widest text-[10px]">Entry Time</span>
                          <span className="font-medium text-gray-900">{formatDateTime(selectedVehicle.entryTime)}</span>
                        </div>

                        <div className="flex justify-between items-center text-sm">
                          <span className="text-gray-500 uppercase font-bold tracking-widest text-[10px]">Exit Time</span>
                          {/* We use currentTime.toISOString() so it plays nicely with your formatDateTime function */}
                          <span className="font-medium text-gray-900">{formatDateTime(currentTime.toISOString())}</span>
                        </div>

                        <div className="flex justify-between items-center text-sm">
                          <span className="text-gray-500 uppercase font-bold tracking-widest text-[10px]">Current Duration</span>
                          <span className="font-bold text-blue-600">{calculateDuration(selectedVehicle.entryTime)}</span>
                        </div>
                      </div>

                      {/* --- EXISTING TOTAL BLOCK --- */}
                      <div className="pt-4 border-t border-dashed border-gray-200">
                        <div className="bg-gray-900 rounded-xl p-6 text-white text-center shadow-lg">
                            <p className="text-gray-400 text-xs uppercase font-bold tracking-[0.2em] mb-1">Estimated Total</p>
                            <h3 className="text-4xl font-black">
                              ₱{calculateLiveFee(selectedVehicle).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </h3>
                        </div>
                      </div>
                      
                    </div>
                  </div>

                  <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                    <div className="mb-6">
                      <label className="block text-xs font-black text-gray-500 uppercase tracking-widest mb-3">Select Payment Method</label>
                      <div className="grid grid-cols-3 gap-3">
                        {['Cash', 'Gcash', 'PayMaya'].map((method) => (
                          <button
                            key={method}
                            onClick={() => setPaymentMethod(method)}
                            className={`py-3 rounded-lg border-2 font-bold transition-all text-sm ${
                              paymentMethod === method 
                              ? 'border-blue-600 bg-blue-50 text-blue-600 shadow-sm' 
                              : 'border-gray-100 text-gray-400 hover:border-gray-200 hover:bg-gray-50'
                            }`}
                          >
                            {method}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      onClick={() => setShowReceiptModal(true)}
                      className="w-full py-4 bg-blue-600 text-white rounded-xl font-black text-lg hover:bg-blue-700 hover:translate-y-0.5 active:translate-y-0 transition-all flex items-center justify-center gap-3 shadow-xl shadow-blue-100"
                    >
                      <CreditCard size={20} /> Process Check Out <ArrowRight size={20} />
                    </button>
                  </div>
                </motion.div>
              ) : (
                <div className="h-175 border-2 border-dashed border-gray-200 rounded-2xl flex flex-col items-center justify-center p-8 text-center bg-gray-50/50">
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

        {/* Modal: Receipt Preview */}
        <Modal isOpen={showReceiptModal} onClose={() => setShowReceiptModal(false)}>
           <div className="text-left font-mono p-4 bg-gray-50 rounded-lg">
              <div className="text-center border-b-2 border-dashed border-gray-300 pb-4 mb-6">
                <h2 className="font-black text-xl text-gray-900">PARKING RECEIPT</h2>
                <p className="text-[10px] text-gray-400 uppercase mt-1">Official Payment Record</p>
              </div>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between uppercase"><span>Plate Number</span> <span className="font-bold">{selectedVehicle?.plateNumber}</span></div>
                <div className="flex justify-between uppercase"><span>Slot Code</span> <span className="font-bold">{selectedVehicle?.slot}</span></div>
                <div className="flex justify-between border-t border-gray-200 pt-3"><span>Entry Time</span> <span>{selectedVehicle && formatDateTime(selectedVehicle.entryTime)}</span></div>
                <div className="flex justify-between"><span>Duration</span> <span className="font-bold">{selectedVehicle && calculateDuration(selectedVehicle.entryTime)}</span></div>
                <div className="flex justify-between"><span>Method</span> <span>{paymentMethod}</span></div>
                <div className="flex justify-between font-black text-xl border-t-2 border-dashed border-gray-300 pt-6 mt-6">
                  <span>TOTAL PAID</span> 
                  <span>₱{calculateLiveFee(selectedVehicle).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
              </div>
              <button onClick={confirmCheckOut} className="w-full mt-10 py-5 bg-green-600 text-white rounded-xl font-black text-lg hover:bg-green-700 shadow-xl shadow-green-100 flex items-center justify-center gap-3">
                <CheckCircle2 size={24} /> Confirm & Complete
              </button>
           </div>
        </Modal>

        {/* Modal: Success */}
        <Modal isOpen={showSuccessModal} onClose={() => setShowSuccessModal(false)}>
          <div className="text-center py-8">
            <motion.div 
              initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", damping: 10 }}
              className="w-24 h-24 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-8 shadow-inner"
            >
              <CheckCircle2 size={56} strokeWidth={3} />
            </motion.div>
            <h2 className="text-3xl font-black text-gray-900 mb-3">Payment Secured!</h2>
            <p className="text-gray-500 mb-10 text-lg">Transaction complete. The parking slot is now open for new arrivals.</p>
            <button
              onClick={() => setShowSuccessModal(false)}
              className="w-full py-4 bg-gray-900 text-white rounded-2xl font-bold text-lg hover:bg-black transition-all"
            >
              Continue 
            </button>
          </div>
        </Modal>

      </PageWrapper>

      {/* --- FIX 5: CSS TO HIDE THE SCROLLBAR --- */}
      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>

    </Layout>
  );
};

export default CheckOut;