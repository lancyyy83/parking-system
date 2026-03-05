import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import { Car, Bike, Truck, Van } from 'lucide-react';
import axios from 'axios';

interface Slot {
  id: string;
  zone: string;
  level: number;
  number: string;
  status: 'available' | 'occupied' | 'reserved' | 'maintenance';
  vehicleType: string;
}

const ParkingMap = () => {
  const [currentLevel, setCurrentLevel] = useState(1);
  const [slots, setSlots] = useState<Slot[]>([]);

  useEffect(() => {
    fetchSlots();
  }, [currentLevel]);

  const fetchSlots = async () => {
    try {
      const response = await axios.get(`http://localhost:5000/api/slots?level=${currentLevel}`);
      setSlots(response.data);
    } catch (error) {
      console.error('Error fetching slots:', error);
      // Mock data
      const mockSlots: Slot[] = [];
      
      // Zone A - Motorcycles (20 slots)
      for (let i = 1; i <= 20; i++) {
        mockSlots.push({
          id: `A1-${i.toString().padStart(2, '0')}`,
          zone: 'A',
          level: 1,
          number: i.toString().padStart(2, '0'),
          status: i === 5 ? 'occupied' : 'available',
          vehicleType: 'Motorcycle',
        });
      }
      
      // Zone B - Cars (20 slots)
      for (let i = 1; i <= 20; i++) {
        mockSlots.push({
          id: `B1-${i.toString().padStart(2, '0')}`,
          zone: 'B',
          level: 1,
          number: i.toString().padStart(2, '0'),
          status: 'available',
          vehicleType: 'Car',
        });
      }
      
      // Zone C - Cars & Vans (15 slots)
      for (let i = 1; i <= 15; i++) {
        mockSlots.push({
          id: `C1-${i.toString().padStart(2, '0')}`,
          zone: 'C',
          level: 1,
          number: i.toString().padStart(2, '0'),
          status: 'available',
          vehicleType: 'Car',
        });
      }
      
      // Zone D - Vans & Trucks (15 slots)
      for (let i = 1; i <= 15; i++) {
        mockSlots.push({
          id: `D1-${i.toString().padStart(2, '0')}`,
          zone: 'D',
          level: 1,
          number: i.toString().padStart(2, '0'),
          status: 'available',
          vehicleType: 'Truck',
        });
      }
      
      setSlots(mockSlots);
    }
  };

  const getZoneSlots = (zone: string) => {
    return slots.filter((slot) => slot.zone === zone && slot.level === currentLevel);
  };

  const getSlotStatusColor = (status: string) => {
    switch (status) {
      case 'available':
        return 'bg-green-500 hover:bg-green-600';
      case 'occupied':
        return 'bg-red-500 hover:bg-red-600';
      case 'reserved':
        return 'bg-orange-500 hover:bg-orange-600';
      case 'maintenance':
        return 'bg-gray-700 hover:bg-gray-800';
      default:
        return 'bg-gray-300';
    }
  };

  const getZoneIcon = (vehicleType: string) => {
    switch (vehicleType) {
      case 'Motorcycle':
        return <Bike size={20} />;
      case 'Car':
        return <Car size={20} />;
      case 'Van':
        return <Van size={20} />;
      case 'Truck':
        return <Truck size={20} />;
      default:
        return <Car size={20} />;
    }
  };

  const zones = [
    { id: 'A', name: 'Zone A', vehicleType: 'Motorcycles', rows: 4, cols: 5 },
    { id: 'B', name: 'Zone B', vehicleType: 'Cars', rows: 4, cols: 5 },
    { id: 'C', name: 'Zone C', vehicleType: 'Cars & Vans', rows: 3, cols: 5 },
    { id: 'D', name: 'Zone D', vehicleType: 'Vans & Trucks', rows: 3, cols: 5 },
  ];

  return (
    <Layout>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Parking Map</h1>
          <p className="text-gray-600">Visual layout of all parking spaces</p>
        </div>

        {/* Legend */}
        <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-200 mb-6">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-green-500 rounded"></div>
              <span className="text-sm text-gray-700">Available</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-red-500 rounded"></div>
              <span className="text-sm text-gray-700">Occupied</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-orange-500 rounded"></div>
              <span className="text-sm text-gray-700">Reserved</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-gray-700 rounded"></div>
              <span className="text-sm text-gray-700">Maintenance</span>
            </div>
          </div>
        </div>

        {/* Level Selector */}
        <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-200 mb-6">
          <div className="flex items-center gap-4">
            {[1, 2, 3].map((level) => (
              <button
                key={level}
                onClick={() => setCurrentLevel(level)}
                className={`px-6 py-2 rounded-lg font-medium transition-colors ${
                  currentLevel === level
                    ? 'bg-gray-900 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Level {level}
              </button>
            ))}
          </div>
        </div>

        {/* Zones Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {zones.map((zone) => {
            const zoneSlots = getZoneSlots(zone.id);
            const occupied = zoneSlots.filter((s) => s.status === 'occupied').length;
            const total = zoneSlots.length;
            const vehicleType = zoneSlots[0]?.vehicleType || 'Car';

            return (
              <div key={zone.id} className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">{zone.name}</h3>
                    <p className="text-sm text-gray-600">{zone.vehicleType}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-gray-900">
                      {occupied}/{total}
                    </p>
                  </div>
                </div>

                {/* Slots Grid */}
                <div
                  className="grid gap-2"
                  style={{
                    gridTemplateColumns: `repeat(${zone.cols}, minmax(0, 1fr))`,
                  }}
                >
                  {zoneSlots.map((slot) => (
                    <button
                      key={slot.id}
                      className={`aspect-square rounded-lg text-white font-medium text-sm transition-colors flex items-center justify-center ${getSlotStatusColor(
                        slot.status
                      )}`}
                      title={`${slot.id} - ${slot.status}`}
                    >
                      {getZoneIcon(vehicleType)}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Layout>
  );
};

export default ParkingMap;
