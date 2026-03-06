import { useState, useMemo } from 'react';
import Layout from '../../components/Layout';
import { Search, Download, Car, Motorbike } from 'lucide-react';
import { useParking } from '../../context/ParkingContext';
import PageWrapper from '../../components/PageWrapper';

const History = () => {
  const { history } = useParking();
  const [searchQuery, setSearchQuery] = useState('');
  const [vehicleTypeFilter, setVehicleTypeFilter] = useState('All Types');
  const [monthFilter, setMonthFilter] = useState('All Time'); // new state

  // ────────────────────────────────────────────────
  // Generate month options (last 12 months + All Time)
  // ────────────────────────────────────────────────
  const monthOptions = useMemo(() => {
    const options = [{ label: 'All Time', value: 'All Time' }];
    const today = new Date();

    for (let i = 0; i < 12; i++) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const label = d.toLocaleString('default', { month: 'long', year: 'numeric' });
      const value = d.toISOString().slice(0, 7); // YYYY-MM
      options.push({ label, value });
    }

    return options;
  }, []);

  // ────────────────────────────────────────────────
  // Filtered history (search + vehicle type + month)
  // ────────────────────────────────────────────────
  const filteredHistory = useMemo(() => {
    return history.filter((entry) => {
      const matchesSearch =
        entry.plateNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        entry.slot?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesType =
        vehicleTypeFilter === 'All Types' || entry.vehicleType === vehicleTypeFilter;

      // Month filter
      let matchesMonth = true;
      if (monthFilter !== 'All Time') {
        const entryMonth = entry.dateTime?.slice(0, 7); // YYYY-MM
        matchesMonth = entryMonth === monthFilter;
      }

      return matchesSearch && matchesType && matchesMonth;
    });
  }, [history, searchQuery, vehicleTypeFilter, monthFilter]);

  // ────────────────────────────────────────────────
  // Stats based on filtered history
  // ────────────────────────────────────────────────
  const stats = useMemo(() => {
    const totalSessions = filteredHistory.length;
    const totalRevenue = filteredHistory.reduce((sum, entry) => sum + (entry.fee || 0), 0);
    const averageFee = totalSessions > 0 ? totalRevenue / totalSessions : 0;

    return {
      totalSessions,
      totalRevenue,
      averageFee,
    };
  }, [filteredHistory]);

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = months[date.getMonth()];
    const day = date.getDate();
    const year = date.getFullYear();
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 || 12;
    const displayMinutes = minutes.toString().padStart(2, '0');

    return `${month} ${day}, ${year}, ${displayHours}:${displayMinutes} ${ampm}`;
  };

  const getVehicleIcon = (type: string) => {
    return type === 'Motorcycle' ? <Motorbike size={18} /> : <Car size={18} />;
  };

  const handleExport = () => {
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
    window.URL.revokeObjectURL(url);
  };

  return (
    <Layout>
      <PageWrapper>
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Parking History</h1>
            <p className="text-gray-600">View all completed parking sessions</p>
          </div>

          {/* Month Filter – placed above stats cards */}
          <div className="mb-6 flex justify-end">
            <div className="flex items-center gap-3">
              <label className="text-sm font-medium text-gray-700">Month:</label>
              <select
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 text-sm"
              >
                {monthOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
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

                  {filteredHistory.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-6 py-8 text-center text-gray-500">
                        No history records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </PageWrapper>
    </Layout>
  );
};

export default History;