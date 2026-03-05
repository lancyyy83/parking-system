import { useEffect, useState } from 'react';
import Layout from '../../components/Layout';
import { Car, TrendingUp, DollarSign, Bike, Clock, AlertCircle } from 'lucide-react';
import axios from 'axios';

interface ParkedVehicle {
  id: string;
  plateNumber: string;
  vehicleType: string;
  brand: string;
  model: string;
  color: string;
  slot: string;
  zone: string;
  entryTime: string;
  duration: string;
  isExtended: boolean;
}

interface Zone {
  id: string;
  name: string;
  occupied: number;
  total: number;
  vehicleType: string;
}

const Dashboard = () => {
  const [stats, setStats] = useState({
    totalSpaces: 210,
    occupancyRate: 1,
    occupied: 3,
    available: 207,
    revenueToday: 160.0,
    revenueMonth: 160.0,
    activeVehicles: 3,
    avgStay: '2 hrs 30 mins',
  });

  const [parkedVehicles, setParkedVehicles] = useState<ParkedVehicle[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);

  useEffect(() => {
    // Fetch dashboard data
    const fetchData = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/dashboard');
        setStats(response.data.stats);
        setParkedVehicles(response.data.parkedVehicles);
        setZones(response.data.zones);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
        // Use mock data for now
        setParkedVehicles([
          {
            id: '1',
            plateNumber: 'ABC 1234',
            vehicleType: 'Car',
            brand: 'Toyota',
            model: 'Vios',
            color: 'Silver',
            slot: 'B1-01',
            zone: 'Zone B',
            entryTime: new Date().toISOString(),
            duration: '2 hrs 1 min',
            isExtended: false,
          },
          {
            id: '2',
            plateNumber: 'XYZ 5678',
            vehicleType: 'Motorcycle',
            brand: 'Honda',
            model: 'Wave',
            color: 'Red',
            slot: 'A1-05',
            zone: 'Zone A',
            entryTime: new Date().toISOString(),
            duration: '46 mins',
            isExtended: false,
          },
          {
            id: '3',
            plateNumber: 'DEF 9012',
            vehicleType: 'Car',
            brand: 'Nissan',
            model: 'Urvan',
            color: 'White',
            slot: 'D1-05',
            zone: 'Zone D',
            entryTime: new Date().toISOString(),
            duration: '5 hrs 1 min',
            isExtended: true,
          },
        ]);
        setZones([
          { id: 'A', name: 'Zone A', occupied: 1, total: 60, vehicleType: 'Motorcycles' },
          { id: 'B', name: 'Zone B', occupied: 1, total: 60, vehicleType: 'Cars' },
          { id: 'C', name: 'Zone C', occupied: 0, total: 45, vehicleType: 'Cars & Vans' },
          { id: 'D', name: 'Zone D', occupied: 1, total: 45, vehicleType: 'Vans & Trucks' },
        ]);
      }
    };

    fetchData();
  }, []);

  const getVehicleIcon = (type: string) => {
    return type === 'Motorcycle' ? <Bike size={24} /> : <Car size={24} />;
  };

  return (
    <Layout>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Parking Dashboard</h1>
          <p className="text-gray-600">Real-time overview of parking operations</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* Total Spaces */}
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-sm text-gray-600 mb-1">Total Spaces</p>
                <p className="text-3xl font-bold text-gray-900">{stats.totalSpaces}</p>
                <p className="text-xs text-gray-500 mt-1">Across 4 zones, 3 levels</p>
              </div>
              <div className="bg-gray-100 p-3 rounded-lg">
                <Car className="text-gray-600" size={24} />
              </div>
            </div>
          </div>

          {/* Occupancy Rate */}
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-sm text-gray-600 mb-1">Occupancy Rate</p>
                <p className="text-3xl font-bold text-gray-900">{stats.occupancyRate}%</p>
                <p className="text-xs text-gray-500 mt-1">
                  {stats.occupied} occupied, {stats.available} available
                </p>
              </div>
              <div className="bg-gray-100 p-3 rounded-lg">
                <TrendingUp className="text-gray-600" size={24} />
              </div>
            </div>
          </div>

          {/* Revenue Today */}
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-sm text-gray-600 mb-1">Revenue Today</p>
                <p className="text-3xl font-bold text-gray-900">₱{stats.revenueToday.toFixed(2)}</p>
                <p className="text-xs text-gray-500 mt-1">This month: ₱{stats.revenueMonth.toFixed(2)}</p>
              </div>
              <div className="bg-gray-100 p-3 rounded-lg">
                <DollarSign className="text-gray-600" size={24} />
              </div>
            </div>
          </div>

          {/* Active Vehicles */}
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-sm text-gray-600 mb-1">Active Vehicles</p>
                <p className="text-3xl font-bold text-gray-900">{stats.activeVehicles}</p>
                <p className="text-xs text-gray-500 mt-1">Avg. stay: {stats.avgStay}</p>
              </div>
              <div className="bg-gray-100 p-3 rounded-lg">
                <Bike className="text-gray-600" size={24} />
              </div>
            </div>
          </div>
        </div>

        {/* Currently Parked Vehicles */}
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200 mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Currently Parked Vehicles</h2>
          <div className="space-y-4">
            {parkedVehicles.map((vehicle) => (
              <div
                key={vehicle.id}
                className="flex items-center gap-4 p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <div className="text-gray-600">{getVehicleIcon(vehicle.vehicleType)}</div>
                <div className="flex-1">
                  <div className="flex items-center gap-4">
                    <div>
                      <p className="font-semibold text-gray-900">{vehicle.plateNumber}</p>
                      <p className="text-sm text-gray-600">
                        {vehicle.brand} {vehicle.model} • {vehicle.color}
                      </p>
                    </div>
                    <div className="ml-auto flex items-center gap-6">
                      <div>
                        <p className="text-sm text-gray-600">Slot</p>
                        <p className="font-medium text-gray-900">Slot {vehicle.slot}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Zone</p>
                        <p className="font-medium text-gray-900">{vehicle.zone}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock size={16} className="text-gray-500" />
                        <span className="text-sm text-gray-600">{vehicle.duration}</span>
                      </div>
                      {vehicle.isExtended && (
                        <div className="flex items-center gap-1 text-orange-600">
                          <AlertCircle size={16} />
                          <span className="text-sm font-medium">Extended stay</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Zone Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {zones.map((zone) => {
            const occupancyPercent = (zone.occupied / zone.total) * 100;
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
                      className="bg-green-500 h-2 rounded-full transition-all"
                      style={{ width: `${occupancyPercent}%` }}
                    />
                  </div>
                </div>
                <p className="text-sm text-gray-600">{zone.vehicleType}</p>
              </div>
            );
          })}
        </div>
      </div>
    </Layout>
  );
};

export default Dashboard;
