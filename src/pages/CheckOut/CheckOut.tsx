import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import { Search, Car, Bike, Clock, CreditCard } from 'lucide-react';
import axios from 'axios';

interface ParkedVehicle {
  id: string;
  plateNumber: string;
  vehicleType: string;
  brand: string;
  model: string;
  color: string;
  slot: string;
  entryTime: string;
  duration: string;
  fee: number;
}

const CheckOut = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [vehicles, setVehicles] = useState<ParkedVehicle[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState<ParkedVehicle | null>(null);
  const [paymentMethod, setPaymentMethod] = useState('Cash');

  useEffect(() => {
    fetchVehicles();
  }, []);

  useEffect(() => {
    if (vehicles.length > 0 && !selectedVehicle) {
      setSelectedVehicle(vehicles[0]);
    }
  }, [vehicles]);

  const fetchVehicles = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/vehicles/parked');
      setVehicles(response.data);
      if (response.data.length > 0) {
        setSelectedVehicle(response.data[0]);
      }
    } catch (error) {
      console.error('Error fetching vehicles:', error);
      // Mock data
      setVehicles([
        {
          id: '1',
          plateNumber: 'XYZ 5678',
          vehicleType: 'Motorcycle',
          brand: 'Honda',
          model: 'Wave',
          color: 'Red',
          slot: 'A1-05',
          entryTime: new Date(Date.now() - 49 * 60000).toISOString(),
          duration: '49 mins',
          fee: 20.0,
        },
        {
          id: '2',
          plateNumber: 'DEF 9012',
          vehicleType: 'Car',
          brand: 'Nissan',
          model: 'Urvan',
          color: 'White',
          slot: 'D1-05',
          entryTime: new Date(Date.now() - 5 * 60 * 60000).toISOString(),
          duration: '5 hrs 4 mins',
          fee: 175.0,
        },
      ]);
      setSelectedVehicle({
        id: '1',
        plateNumber: 'XYZ 5678',
        vehicleType: 'Motorcycle',
        brand: 'Honda',
        model: 'Wave',
        color: 'Red',
        slot: 'A1-05',
        entryTime: new Date(Date.now() - 49 * 60000).toISOString(),
        duration: '49 mins',
        fee: 20.0,
      });
    }
  };

  const filteredVehicles = vehicles.filter(
    (v) =>
      v.plateNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.slot.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCheckOut = async () => {
    if (!selectedVehicle) return;

    try {
      await axios.post(`http://localhost:5000/api/vehicles/${selectedVehicle.id}/check-out`, {
        paymentMethod,
      });
      alert('Vehicle checked out successfully!');
      fetchVehicles();
      setSelectedVehicle(null);
    } catch (error) {
      console.error('Error checking out vehicle:', error);
      alert('Failed to check out vehicle. Please try again.');
    }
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
    return type === 'Motorcycle' ? <Bike size={24} /> : <Car size={24} />;
  };

  return (
    <Layout>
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
              {filteredVehicles.map((vehicle) => (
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
                      <p className="font-bold text-gray-900">₱{vehicle.fee.toFixed(2)}</p>
                      <p className="text-xs text-gray-500">Parking Fee</p>
                    </div>
                  </div>
                </button>
              ))}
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
                    <span className="font-medium text-gray-900">{selectedVehicle.duration}</span>
                  </div>
                </div>
              </div>

              {/* Payment */}
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Payment</h2>
                <div className="mb-6">
                  <p className="text-2xl font-bold text-gray-900 mb-1">
                    Total Amount: ₱{selectedVehicle.fee.toFixed(2)}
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
    </Layout>
  );
};

export default CheckOut;
