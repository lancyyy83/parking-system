import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import { Search, Car, Motorbike, Clock, CreditCard, ArrowRight, CheckCircle2, ReceiptText } from 'lucide-react';
import Modal from '../../components/Modal';
import PageWrapper from '../../components/PageWrapper';
import { motion, type Variants } from "framer-motion";
import { useParking } from '../../context/ParkingContext';

const containerVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.1
    }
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
  const [currentTime, setCurrentTime] = useState(new Date());
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  
  const [parkedVehicles, setParkedVehicles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVehicle, setSelectedVehicle] = useState<any | null>(null);
  const [paymentMethod, setPaymentMethod] = useState('Cash');

  // 1. Fetch vehicles with associated Rates from Backend
  const fetchParkedVehicles = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/checkout/parked-vehicles');
      const data = await response.json();
      setParkedVehicles(data);
      
      // Keep selection if it still exists in the list, otherwise clear it
      if (selectedVehicle) {
        const stillExists = data.find((v: any) => v.sessionId === selectedVehicle.sessionId);
        if (!stillExists) setSelectedVehicle(null);
      }
    } catch (error) {
      console.error("Error fetching vehicles:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchParkedVehicles();
  }, []);

  // 2. Real-time clock for UI updates
  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  // 3. Logic: Calculate Fee using Rates from DB
  const calculateLiveFee = (vehicle: any) => {
    if (!vehicle) return 0;
    const start = new Date(vehicle.entryTime).getTime();
    const now = currentTime.getTime();
    
    // Total hours (rounded up, e.g., 1hr 5mins = 2hrs)
    const diffInHours = Math.ceil((now - start) / (1000 * 60 * 60));
    
    const base = parseFloat(vehicle.baseRate);
    const hourly = parseFloat(vehicle.hourlyRate);

    if (diffInHours <= 4) return base;
    return base + ((diffInHours - 1) * hourly);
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

  // 4. API: Process the checkout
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
          cashierId: 1 // Link to your Auth state later
        }),
      });

      const result = await response.json();

      if (response.ok) {
        setShowReceiptModal(false);
        setShowSuccessModal(true);
        setSelectedVehicle(null);
        
        // Refresh local list and global dashboard
        fetchParkedVehicles();
        refreshParkingData(); 
      } else {
        alert(result.error || "Server error during checkout.");
      }
    } catch (error) {
      console.error("Checkout error:", error);
      alert("Network error. Please check your connection.");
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

  const getVehicleIcon = (type: string) => {
    return type === 'Motorcycle' ? <Motorbike size={24} /> : <Car size={24} />;
  };

  return (
    <Layout>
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
            
            {/* Left Column: List of Parked Vehicles */}
            <div className="xl:col-span-7">
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="p-6 border-b border-gray-100">
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search plate number or slot..."
                      className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 transition-all outline-none"
                    />
                  </div>
                </div>

                <div className="max-h-[600px] overflow-y-auto p-4">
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
                          <div className={`p-3 rounded-lg ${selectedVehicle?.sessionId === vehicle.sessionId ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-500'}`}>
                            {getVehicleIcon(vehicle.vehicleType)}
                          </div>
                          <div className="flex-1">
                            <div className="flex justify-between items-start">
                              <div>
                                <h3 className="font-bold text-gray-900 text-lg uppercase">{vehicle.plateNumber}</h3>
                                <p className="text-sm text-gray-500 font-medium uppercase tracking-tight">{vehicle.vehicleType} • {vehicle.brand} {vehicle.model}</p>
                              </div>
                              <div className="text-right">
                                <span className="text-xs font-bold text-blue-600 bg-blue-100 px-2 py-1 rounded uppercase tracking-wider">
                                  Slot {vehicle.slot}
                                </span>
                                <div className="flex items-center gap-1 mt-2 text-gray-500">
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
                  {/* Summary Card */}
                  <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200 mb-6">
                    <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                      <ReceiptText className="text-blue-600" /> Session Summary
                    </h2>
                    <div className="space-y-4">
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-500 uppercase font-bold tracking-widest text-[10px]">Entry Timestamp</span>
                        <span className="font-medium text-gray-900">{formatDateTime(selectedVehicle.entryTime)}</span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-500 uppercase font-bold tracking-widest text-[10px]">Current Duration</span>
                        <span className="font-bold text-blue-600">{calculateDuration(selectedVehicle.entryTime)}</span>
                      </div>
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

                  {/* Payment Card */}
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
                              ? 'border-blue-600 bg-blue-50 text-blue-600' 
                              : 'border-gray-100 text-gray-400 hover:border-gray-200'
                            }`}
                          >
                            {method}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      onClick={() => setShowConfirmModal(true)}
                      className="w-full py-4 bg-blue-600 text-white rounded-xl font-black text-lg hover:bg-blue-700 hover:translate-y-[-2px] active:translate-y-[0] transition-all flex items-center justify-center gap-3 shadow-xl shadow-blue-100"
                    >
                      <CreditCard size={20} /> Process Check Out <ArrowRight size={20} />
                    </button>
                  </div>
                </motion.div>
              ) : (
                <div className="h-[400px] border-2 border-dashed border-gray-200 rounded-2xl flex flex-col items-center justify-center p-8 text-center bg-gray-50/50">
                  <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-sm border border-gray-100 mb-6">
                    <Car className="text-gray-300" size={40} />
                  </div>
                  <h3 className="font-bold text-gray-900 mb-2">No Vehicle Selected</h3>
                  <p className="text-gray-500 text-sm max-w-[240px]">Select a vehicle from the list to process exit and payment.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Modal: Confirm */}
        <Modal isOpen={showConfirmModal} onClose={() => setShowConfirmModal(false)}>
          <div className="text-center p-2">
            <h2 className="text-2xl font-black text-gray-900 mb-4">Finalize Checkout?</h2>
            <p className="text-gray-500 mb-8 leading-relaxed">
              You are about to process payment for <span className="font-bold text-gray-900">{selectedVehicle?.plateNumber}</span> via <span className="font-bold text-blue-600">{paymentMethod}</span>.
            </p>
            <div className="flex gap-4">
              <button onClick={() => setShowConfirmModal(false)} className="flex-1 py-4 border-2 border-gray-100 rounded-xl font-bold text-gray-500 hover:bg-gray-50">Back</button>
              <button onClick={() => { setShowConfirmModal(false); setShowReceiptModal(true); }} className="flex-1 py-4 bg-gray-900 text-white rounded-xl font-bold hover:shadow-lg">Proceed</button>
            </div>
          </div>
        </Modal>

        {/* Modal: Receipt Style Preview */}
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
    </Layout>
  );
};

export default CheckOut;