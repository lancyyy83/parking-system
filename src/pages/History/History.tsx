import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import { Search, Download, Car, Bike } from 'lucide-react';
import axios from 'axios';

interface HistoryEntry {
  id: string;
  dateTime: string;
  plateNumber: string;
  vehicleType: string;
  slot: string;
  duration: string;
  fee: number;
  paymentMethod: string;
  status: string;
}

const History = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [vehicleTypeFilter, setVehicleTypeFilter] = useState('All Types');
  const [timeFilter, setTimeFilter] = useState('All Time');
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [stats, setStats] = useState({
    totalSessions: 0,
    totalRevenue: 0,
    averageFee: 0,
  });

  useEffect(() => {
    fetchHistory();
  }, []);

  useEffect(() => {
    // Calculate stats
    const totalSessions = history.length;
    const totalRevenue = history.reduce((sum, entry) => sum + entry.fee, 0);
    const averageFee = totalSessions > 0 ? totalRevenue / totalSessions : 0;
    setStats({ totalSessions, totalRevenue, averageFee });
  }, [history]);

  const fetchHistory = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/history');
      setHistory(response.data);
    } catch (error) {
      console.error('Error fetching history:', error);
      // Mock data
      setHistory([
        {
          id: '1',
          dateTime: '2026-03-05T08:26:00',
          plateNumber: 'ABC 1234',
          vehicleType: 'Car',
          slot: 'B1-01',
          duration: '2 hrs 4 mins',
          fee: 80.0,
          paymentMethod: 'Cash',
          status: 'Completed',
        },
        {
          id: '2',
          dateTime: '2026-03-05T03:22:00',
          plateNumber: 'GHI 3456',
          vehicleType: 'Car',
          slot: 'B1-05',
          duration: '3 hrs',
          fee: 120.0,
          paymentMethod: 'Cash',
          status: 'Completed',
        },
        {
          id: '3',
          dateTime: '2026-03-05T04:22:00',
          plateNumber: 'JKL 7890',
          vehicleType: 'Motorcycle',
          slot: 'A1-08',
          duration: '2 hrs',
          fee: 40.0,
          paymentMethod: 'Gcash',
          status: 'Completed',
        },
      ]);
    }
  };

  const filteredHistory = history.filter((entry) => {
    const matchesSearch =
      entry.plateNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      entry.slot.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType =
      vehicleTypeFilter === 'All Types' || entry.vehicleType === vehicleTypeFilter;
    return matchesSearch && matchesType;
  });

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = months[date.getMonth()];
    const day = date.getDate();
    const year = date.getFullYear();
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const ampm = hours >= 12 ? 'AM' : 'AM';
    const displayHours = hours % 12 || 12;
    const displayMinutes = minutes.toString().padStart(2, '0');
    return `${month} ${day}, ${year}, ${displayHours}:${displayMinutes} ${ampm}`;
  };

  const getVehicleIcon = (type: string) => {
    return type === 'Motorcycle' ? <Bike size={18} /> : <Car size={18} />;
  };

  const handleExport = () => {
    // Export functionality
    const csv = [
      ['Date & Time', 'Vehicle', 'Slot', 'Duration', 'Fee', 'Payment', 'Status'],
      ...filteredHistory.map((entry) => [
        formatDateTime(entry.dateTime),
        entry.plateNumber,
        entry.slot,
        entry.duration,
        `₱${entry.fee.toFixed(2)}`,
        entry.paymentMethod,
        entry.status,
      ]),
    ]
      .map((row) => row.join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'parking-history.csv';
    a.click();
  };

  return (
    <Layout>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Parking History</h1>
          <p className="text-gray-600">View all completed parking sessions</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
            <p className="text-sm text-gray-600 mb-1">Total Sessions</p>
            <p className="text-3xl font-bold text-gray-900">{stats.totalSessions}</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
            <p className="text-sm text-gray-600 mb-1">Total Revenue</p>
            <p className="text-3xl font-bold text-gray-900">₱{stats.totalRevenue.toFixed(2)}</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
            <p className="text-sm text-gray-600 mb-1">Average Fee</p>
            <p className="text-3xl font-bold text-gray-900">₱{stats.averageFee.toFixed(2)}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200 mb-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by plate number or slot..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
              />
            </div>
            <select
              value={vehicleTypeFilter}
              onChange={(e) => setVehicleTypeFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
            >
              <option>All Types</option>
              <option>Car</option>
              <option>Motorcycle</option>
              <option>Van</option>
              <option>Truck</option>
            </select>
            <select
              value={timeFilter}
              onChange={(e) => setTimeFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
            >
              <option>All Time</option>
              <option>Today</option>
              <option>This Week</option>
              <option>This Month</option>
            </select>
            <button
              onClick={handleExport}
              className="px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors flex items-center gap-2"
            >
              <Download size={18} />
              Export
            </button>
          </div>
        </div>

        {/* History Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-xl font-bold text-gray-900">Session History</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date & Time
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Vehicle
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Slot
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Duration
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Fee
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Payment
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredHistory.map((entry) => (
                  <tr key={entry.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatDateTime(entry.dateTime)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className="text-gray-600">{getVehicleIcon(entry.vehicleType)}</span>
                        <div>
                          <p className="text-sm font-medium text-gray-900">{entry.plateNumber}</p>
                          <p className="text-xs text-gray-500">{entry.vehicleType}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {entry.slot}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {entry.duration}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      ₱{entry.fee.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {entry.paymentMethod}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-3 py-1 text-xs font-medium bg-gray-900 text-white rounded-full">
                        {entry.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default History;
