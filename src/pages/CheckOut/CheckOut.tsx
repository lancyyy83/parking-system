import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import { Search, Car, Motorbike, Clock, CreditCard, ArrowRight, CheckCircle2 } from 'lucide-react';
import Modal from '../../components/Modal';
import PageWrapper from '../../components/PageWrapper';
import { motion, type Variants } from "framer-motion";
import { useParking } from '../../context/ParkingContext';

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

  // 1. Fetch vehicles from Backend on mount
  const fetchParkedVehicles = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/checkout/parked-vehicles');
      const data = await response.json();
      setParkedVehicles(data);
      
      // Auto-select first vehicle if none selected
      if (data.length > 0 && !selectedVehicle) {
        setSelectedVehicle(data[0]);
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

  // 2. Real-time clock for duration calculations
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const calculateDuration = (entryTime: string) => {
    const start = new Date(entryTime);
    const diff = currentTime.getTime() - start.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    if (hours > 0) return `${hours}h ${remainingMinutes}m`;
    if (minutes > 0) return `${minutes}m`;
    return 'Just now';
  };

  const filteredVehicles = parkedVehicles.filter(
    (v) =>
      v.plateNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.slot.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCheckOut = () => {
    if (!selectedVehicle) return;
    setShowConfirmModal(true);
  };

  // 3. Finalize Checkout via API
  const confirmCheckOut = async () => {
    if (!selectedVehicle) return;

    try {
      const response = await fetch('http://localhost:5000/api/checkout/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          vehicleId: selectedVehicle.id,
          spaceId: selectedVehicle.spaceId
        }),
      });

      if (response.ok) {
        setShowReceiptModal(false);
        setShowSuccessModal(true);

        // Reset selection so the screen clears for the next car
        setSelectedVehicle(null);

        // Refresh the list so the departed car disappears
        fetchParkedVehicles();
        // Refresh parking map so slot status updates immediately without reload
        refreshParkingData();
      } else {
        alert("Failed to process checkout on server.");
      }
    } catch (error) {
      console.error("Checkout error:", error);
      alert("Network error occurred.");
    }
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[date.getMonth()]} ${date.getDate()}, ${date.getHours() % 12 || 12}:${date.getMinutes().toString().padStart(2, '0')} ${date.getHours() >= 12 ? 'PM' : 'AM'}`;
  };

  const getVehicleIcon = (type: string) => {
    return type === 'Motorcycle' ? <Motorbike size={24} /> : <Car size={24} />;
  };

  return (
    <Layout>
      <PageWrapper>
        {/* FIX: Removed max-w-[1400px], mx-auto, and horizontal padding to let it stretch! */}
        <div className="w-full pb-8">
          
          {/* Dashboard Style Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Vehicle Check-Out</h1>
              <p className="text-gray-600">Process vehicle exit and payment</p>
            </div>
            <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-lg border border-gray-200 shadow-sm">
              <Clock className="text-blue-500" size={18} />
              <span className="font-medium text-gray-700">{currentTime.toLocaleTimeString()}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
            
            {/* Left Column: Search & List (7 Units Wide) */}
            <div className="xl:col-span-7 space-y-6">
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200 overflow-hidden">
                <h2 className="text-xl font-bold text-gray-900 mb-6">Find Vehicle</h2>
                <div className="mb-6">
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search plate number, model, or slot code..."
                      className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all text-sm"
                    />
                  </div>
                </div>

                <div className="divide-y divide-gray-100">
                  {loading ? (
                    <div className="py-12 text-center text-gray-400">Loading sessions...</div>
                  ) : filteredVehicles.length === 0 ? (
                    <div className="py-12 text-center text-gray-400">No active vehicles found</div>
                  ) : (
                    <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-4">
                      {filteredVehicles.map((vehicle) => (
                        <motion.div
                          key={vehicle.id}
                          variants={itemVariants}
                          onClick={() => setSelectedVehicle(vehicle)}
                          className={`flex items-center gap-4 p-4 border rounded-lg cursor-pointer transition-colors ${
                            selectedVehicle?.id === vehicle.id ? 'border-gray-900 bg-gray-50' : 'border-gray-200 hover:bg-gray-50'
                          }`}
                        >
                          <div className="text-gray-600">
                            {getVehicleIcon(vehicle.brand)}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center">
                              <div>
                                <p className="font-semibold text-gray-900">{vehicle.plateNumber}</p>
                                <p className="text-sm text-gray-600">
                                  {vehicle.brand} {vehicle.model} {vehicle.color ? `• ${vehicle.color}` : ''}
                                </p>
                              </div>
                              
                              <div className="ml-auto flex items-center gap-12 pr-4">
                                <div className="min-w-20">
                                  <p className="text-xs text-gray-500">Slot</p>
                                  <p className="font-medium text-gray-900 text-sm">Slot {vehicle.slot}</p>
                                </div>
                                <div className="flex items-center gap-2 min-w-25">
                                  <Clock size={16} className="text-gray-400" />
                                  <span className="text-sm text-gray-600">{calculateDuration(vehicle.entryTime)}</span>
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

            {/* Right Column: Details (5 Units Wide) - Sticky */}
            <div className="xl:col-span-5 space-y-6 sticky top-8">
              {selectedVehicle ? (
                <>
                  <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                    <h2 className="text-xl font-bold text-gray-900 mb-6">Parking Details</h2>
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Plate Number:</span>
                        <span className="font-medium text-gray-900">{selectedVehicle.plateNumber}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Entry Time:</span>
                        <span className="font-medium text-gray-900">{formatDateTime(selectedVehicle.entryTime)}</span>
                      </div>
                      <div className="flex justify-between items-center pt-4 border-t border-gray-100">
                        <span className="text-sm text-gray-600 flex items-center gap-2">
                          <Clock size={16} className="text-gray-400" /> Duration:
                        </span>
                        <span className="font-medium text-gray-900">{calculateDuration(selectedVehicle.entryTime)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                    <h2 className="text-xl font-bold text-gray-900 mb-6">Payment</h2>
                    <div className="bg-gray-50 p-4 rounded-lg border border-gray-100 mb-6 flex justify-between items-center">
                      <span className="text-gray-600 font-medium">Total Amount</span>
                      <span className="text-2xl font-bold text-gray-900">₱{(selectedVehicle.fee || 50).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                    </div>
                    <div className="mb-6">
                      <label className="block text-sm font-medium text-gray-700 mb-2">Payment Method</label>
                      <select
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                      >
                        <option value="Cash">Cash</option>
                        <option value="Gcash">Gcash</option>
                        <option value="PayMaya">PayMaya</option>
                      </select>
                    </div>
                    <button
                      onClick={handleCheckOut}
                      className="w-full py-4 bg-gray-900 text-white rounded-xl font-bold text-lg hover:bg-gray-800 transition-colors flex items-center justify-center gap-3"
                    >
                      <CreditCard size={20} /> Process Check Out <ArrowRight size={20} />
                    </button>
                  </div>
                </>
              ) : (
                <div className="h-[400px] border-2 border-dashed border-gray-200 rounded-xl flex flex-col items-center justify-center p-8 text-center bg-gray-50">
                  <div className="bg-white p-4 rounded-full shadow-sm border border-gray-100 mb-4">
                    <Car className="text-gray-400" size={32} />
                  </div>
                  <p className="text-gray-500 font-medium">Select a vehicle from the list to view session details</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Modal: Confirm */}
        <Modal isOpen={showConfirmModal} onClose={() => setShowConfirmModal(false)}>
          <div className="text-center">
            <h2 className="text-xl font-bold mb-4">Confirm Payment</h2>
            <p className="mb-6">Process checkout for <b>{selectedVehicle?.plateNumber}</b>?</p>
            <div className="flex gap-3 justify-center">
              <button onClick={() => setShowConfirmModal(false)} className="px-5 py-2 border rounded-lg text-gray-700 hover:bg-gray-50">Cancel</button>
              <button onClick={() => { setShowConfirmModal(false); setShowReceiptModal(true); }} className="px-5 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800">Proceed</button>
            </div>
          </div>
        </Modal>

        {/* Modal: Receipt */}
        <Modal isOpen={showReceiptModal} onClose={() => setShowReceiptModal(false)}>
           <div className="text-left font-mono">
              <h2 className="text-center font-bold text-lg border-b pb-2 mb-4">PARKING RECEIPT</h2>
              <div className="space-y-1 text-sm">
                <p>Plate: {selectedVehicle?.plateNumber}</p>
                <p>Slot: {selectedVehicle?.slot}</p>
                <p>In: {selectedVehicle && formatDateTime(selectedVehicle.entryTime)}</p>
                <p>Duration: {selectedVehicle && calculateDuration(selectedVehicle.entryTime)}</p>
                <p>Method: {paymentMethod}</p>
                <p className="font-bold pt-2 border-t mt-2">TOTAL: ₱{(selectedVehicle?.fee || 50).toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
              </div>
              <div className="flex gap-4 mt-6">
                <button onClick={() => setShowReceiptModal(false)} className="flex-1 py-2 border rounded-lg text-gray-700 hover:bg-gray-50">Back</button>
                <button onClick={confirmCheckOut} className="flex-1 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800">Confirm & Print</button>
              </div>
           </div>
        </Modal>

        {/* Modal: Success */}
        <Modal isOpen={showSuccessModal} onClose={() => setShowSuccessModal(false)}>
          <div className="text-center py-4">
            <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 size={48} />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Check-Out Complete</h2>
            <p className="text-gray-500 mb-8">The vehicle has been cleared and the slot is now available.</p>
            <button
              onClick={() => setShowSuccessModal(false)}
              className="w-full py-3 bg-gray-900 text-white rounded-xl font-bold hover:bg-gray-800 transition-colors"
            >
              Process Next Vehicle
            </button>
          </div>
        </Modal>

      </PageWrapper>
    </Layout>
  );
};

export default CheckOut;