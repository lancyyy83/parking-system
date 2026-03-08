import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import { Search, Car, Motorbike, Clock, CreditCard } from 'lucide-react';
import { useParking } from '../../context/ParkingContext';
import Modal from '../../components/Modal';
import PageWrapper from '../../components/PageWrapper';

const CheckOut = () => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const { parkedVehicles, checkOut } = useParking(); // Connecting to global state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVehicle, setSelectedVehicle] = useState<any | null>(null);
  const [paymentMethod, setPaymentMethod] = useState('Cash');

  useEffect(() => {
    // If we have vehicles, default to selecting the first one
    if (parkedVehicles.length > 0 && (!selectedVehicle || !parkedVehicles.find(v => v.id === selectedVehicle.id))) {
      setSelectedVehicle(parkedVehicles[0]);
    } else if (parkedVehicles.length === 0) {
      setSelectedVehicle(null);
    }
  }, [parkedVehicles]);

  useEffect(() => {
  const interval = setInterval(() => {
    setCurrentTime(new Date());
  }, 1000); // update every second

  return () => clearInterval(interval);
}, []);

const calculateDuration = (entryTime: string) => {
  const start = new Date(entryTime);
  const diff = currentTime.getTime() - start.getTime();

  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (hours > 0) {
    return `${hours}h ${remainingMinutes}m`;
  }

  if (minutes > 0) {
    return `${minutes}m`;
  }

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

  const confirmCheckOut = () => {
    if (!selectedVehicle) return;

    checkOut(selectedVehicle.id, paymentMethod);

    setShowReceiptModal(false);
    setShowSuccessModal(true);
  };



  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = months[date.getMonth()];
    const day = date.getDate();
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 || 12;
    const displayMinutes = minutes.toString().padStart(2, '0');
    return `${month} ${day}, ${displayHours}:${displayMinutes} ${ampm}`;
  };

  const getVehicleIcon = (type: string) => {
    return type === 'Motorcycle' ? <Motorbike size={24} /> : <Car size={24} />;
  };

  return (
    <Layout>
      <PageWrapper>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Vehicle Check-Out</h1>
          <p className="text-gray-600">Process vehicle exit and payment</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left Column - Find Vehicle */}
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Find Vehicle</h2>
            
            {/* Search Bar */}
            <div className="relative mb-6">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by plate number or slot..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
              />
            </div>

            {/* Vehicle List */}
            <div className="space-y-3">
              {filteredVehicles.length === 0 ? (
                <p className="text-gray-500 text-center py-4">No vehicles found.</p>
              ) : (
                filteredVehicles.map((vehicle) => (
                  <button
                    key={vehicle.id}
                    onClick={() => setSelectedVehicle(vehicle)}
                    className={`w-full p-4 rounded-lg border-2 transition-all text-left ${
                      selectedVehicle?.id === vehicle.id
                        ? 'border-gray-900 bg-gray-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="text-gray-600">{getVehicleIcon(vehicle.vehicleType)}</div>
                      <div className="flex-1">
                        <p className="font-semibold text-gray-900">{vehicle.plateNumber}</p>
                        <p className="text-sm text-gray-600">
                          {vehicle.brand} {vehicle.model}
                        </p>
                        <div className="flex items-center gap-4 mt-2">
                          <span className="text-sm text-gray-600">Slot {vehicle.slot}</span>
                          <div className="flex items-center gap-1 text-sm text-gray-600">
                            <Clock size={14} />
                            {vehicle.duration}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-gray-900">₱{(vehicle.fee || 50).toFixed(2)}</p>
                        <p className="text-xs text-gray-500">Parking Fee</p>
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Right Column - Parking Details & Payment */}
          {selectedVehicle && (
            <div className="space-y-6">
              {/* Parking Details */}
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Parking Details</h2>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Vehicle:</span>
                    <span className="font-medium text-gray-900">{selectedVehicle.plateNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Vehicle Type:</span>
                    <span className="font-medium text-gray-900">{selectedVehicle.vehicleType}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Parking Slot:</span>
                    <span className="font-medium text-gray-900">{selectedVehicle.slot}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Entry Time:</span>
                    <span className="font-medium text-gray-900">
                      {formatDateTime(selectedVehicle.entryTime)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Exit Time:</span>
                    <span className="font-medium text-gray-900">
                      {formatDateTime(new Date().toISOString())}
                    </span>
                  </div>
                  <div className="flex justify-between items-center pt-3 border-t">
                    <span className="text-gray-600 flex items-center gap-2">
                      <Clock size={16} />
                      Duration:
                    </span>
                    <span className="font-medium text-gray-900">{calculateDuration(selectedVehicle.entryTime)}</span>
                  </div>
                </div>
              </div>

              {/* Payment */}
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Payment</h2>
                <div className="mb-6">
                  <p className="text-2xl font-bold text-gray-900 mb-1">
                    Total Amount: ₱{(selectedVehicle.fee || 50).toFixed(2)}
                  </p>
                </div>
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Payment Method
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Gcash">Gcash</option>
                    <option value="PayMaya">PayMaya</option>
                    <option value="Credit Card">Credit Card</option>
                  </select>
                </div>
                <button
                  onClick={handleCheckOut}
                  className="w-full px-6 py-3 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors flex items-center justify-center gap-2"
                >
                  <CreditCard size={20} />
                  Process Payment & Check Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

    <Modal
      isOpen={showConfirmModal}
      onClose={() => setShowConfirmModal(false)}
    >
      <div className="text-center">
        <div className="flex items-center justify-center w-16 h-16 mx-auto mb-4 bg-yellow-100 rounded-full">
          <CreditCard size={32} className="text-yellow-600" />
        </div>

        <h2 className="text-xl font-bold text-gray-900 mb-2">
          Confirm Payment
        </h2>

        <p className="text-gray-600 mb-6">
          Are you sure you want to process payment and check out this vehicle?
        </p>

        <div className="flex gap-3 justify-center">
          <button
            onClick={() => setShowConfirmModal(false)}
            className="px-5 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>

          <button
            onClick={() => {
              setShowConfirmModal(false);
              setShowReceiptModal(true);
            }}
            className="px-5 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors"
          >
            Proceed
          </button>
        </div>
      </div>
    </Modal>

    <Modal
  isOpen={showReceiptModal}
  onClose={() => setShowReceiptModal(false)}
>
  <div className="text-left font-mono">

    {/* Receipt Header */}
    <div className="text-center mb-6">
      <h2 className="text-lg font-bold text-gray-900">
        PARKING RECEIPT
      </h2>
      <p className="text-sm text-gray-500">
        Transaction Summary
      </p>
    </div>

    {/* Transaction Info */}
    <div className="text-sm text-gray-600 mb-4 space-y-1">
      <p>
        <span className="font-medium">Transaction ID:</span>{" "}
        {`TXN-${Date.now()}`}
      </p>
      <p>
        <span className="font-medium">Date:</span>{" "}
        {new Date().toLocaleString()}
      </p>
    </div>

    {/* Divider */}
    <div className="border-t border-dashed border-gray-300 my-4" />

    {/* Vehicle Details */}
    <div className="space-y-2 text-sm">

      <div className="flex justify-between">
        <span>Vehicle Type</span>
        <span className="font-medium">
          {selectedVehicle?.vehicleType}
        </span>
      </div>

      <div className="flex justify-between">
        <span>Plate Number</span>
        <span className="font-medium">
          {selectedVehicle?.plateNumber}
        </span>
      </div>

      <div className="flex justify-between">
        <span>Slot</span>
        <span className="font-medium">
          {selectedVehicle?.slot}
        </span>
      </div>

      <div className="flex justify-between">
        <span>Duration</span>
        <span className="font-medium">
          {selectedVehicle && calculateDuration(selectedVehicle.entryTime)}
        </span>
      </div>

      <div className="flex justify-between">
        <span>Payment Method</span>
        <span className="font-medium">
          {paymentMethod}
        </span>
      </div>

    </div>

    {/* Fee Section */}
    <div className="space-y-2 text-sm mt-4">

      <div className="flex justify-between font-bold">
        <span>Total Fee</span>
        <span>
          ₱{(selectedVehicle?.fee || 50).toFixed(2)}
        </span>
      </div>

    </div>

    {/* Divider */}
    <div className="border-t border-dashed border-gray-300 my-4" />

    {/* Footer */}
    <div className="text-xs text-gray-500 text-center mb-6">
      Please confirm to finalize check-out.
    </div>

    {/* Buttons */}
    <div className="flex gap-4">
      <button
        onClick={() => setShowReceiptModal(false)}
        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
      >
        Cancel
      </button>

      <button
        onClick={confirmCheckOut}
        className="flex-1 px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors"
      >
        Confirm
      </button>
    </div>

  </div>
</Modal>

      <Modal
        isOpen={showSuccessModal}
        onClose={() => {
          setShowSuccessModal(false);
          navigate('/dashboard');
        }}
      >
        <div className="text-center">
          <div className="flex items-center justify-center w-16 h-16 mx-auto mb-4 bg-blue-100 rounded-full">
            <CreditCard size={32} className="text-blue-600" />
          </div>

          <h2 className="text-xl font-bold text-gray-900 mb-2">
            Check-Out Successful
          </h2>

          <p className="text-gray-600 mb-4">
            Payment has been processed successfully.
          </p>

          <p className="text-sm text-gray-500 mb-6">
            Payment Method: <span className="font-medium">{paymentMethod}</span>
          </p>

          <button
            onClick={() => {
              setShowSuccessModal(false);
              navigate('/dashboard');
            }}
            className="px-6 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors"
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