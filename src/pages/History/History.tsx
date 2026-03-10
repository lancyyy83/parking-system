import { useState, useEffect, useMemo } from 'react';
import Layout from '../../components/Layout';
import { Search, Download, Car, Motorbike, AlertCircle } from 'lucide-react';
import PageWrapper from '../../components/PageWrapper';

interface ParkingHistoryEntry {
  session_id: string;
  plate_number: string;
  vehicle_type: string;
  entry_time: string;     // ISO timestamp
  exit_time?: string;
  duration_minutes: number | null;
  total_fee: number | string;
  status: string;
  // optional / if added to view later
  slot?: string;
  payment_method?: string;
}

const History = () => {
  const [history, setHistory] = useState<ParkingHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [vehicleTypeFilter, setVehicleTypeFilter] = useState('All Types');
  const [monthFilter, setMonthFilter] = useState('All Time');

  // Fetch parking history
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        setLoading(true);
        setError(null);

        // You can later add query params: ?plate=...&vehicle_type=...&start_date=...
        const response = await fetch('http://localhost:5000/api/parking-history?page=1&limit=200', {
          headers: { 'Accept': 'application/json' },
        });

        if (!response.ok) {
          throw new Error(`Server responded with ${response.status}`);
        }

        const json = await response.json();
        setHistory(json.data || []);
      } catch (err: any) {
        console.error('Failed to load parking history:', err);
        setError(err.message || 'Failed to load parking history');
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();

    // Optional: auto-refresh every 60s (useful during testing)
    // const interval = setInterval(fetchHistory, 60000);
    // return () => clearInterval(interval);
  }, []);

  // Month dropdown options (last 12 months + All Time)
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

  // Client-side filtering
  const filteredHistory = useMemo(() => {
    return history.filter((entry) => {
      const searchLower = searchQuery.toLowerCase();
      const matchesSearch =
        (entry.plate_number || '').toLowerCase().includes(searchLower) ||
        (entry.slot || '').toLowerCase().includes(searchLower);

      const matchesType =
        vehicleTypeFilter === 'All Types' || entry.vehicle_type === vehicleTypeFilter;

      let matchesMonth = true;
      if (monthFilter !== 'All Time') {
        const entryMonth = entry.entry_time?.slice(0, 7); // YYYY-MM
        matchesMonth = entryMonth === monthFilter;
      }

      return matchesSearch && matchesType && matchesMonth;
    });
  }, [history, searchQuery, vehicleTypeFilter, monthFilter]);

  // Stats
  const stats = useMemo(() => {
    const totalSessions = filteredHistory.length;
    const totalRevenue = filteredHistory.reduce((sum, e) => sum + Number(e.total_fee || 0), 0);
    const averageFee = totalSessions > 0 ? totalRevenue / totalSessions : 0;

    return { totalSessions, totalRevenue, averageFee };
  }, [filteredHistory]);

  const formatDateTime = (isoString?: string) => {
    if (!isoString) return '—';
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return 'Invalid date';
    
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = months[date.getMonth()];
    const day = date.getDate();
    const year = date.getFullYear();
    const hours = date.getHours();
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 || 12;

    return `${month} ${day}, ${year} ${displayHours}:${minutes} ${ampm}`;
  };

  const formatDuration = (minutes: number | null) => {
    if (minutes == null || minutes <= 0) return '—';
    const hrs = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hrs > 0) return `${hrs}h ${mins}m`;
    return `${mins}m`;
  };

  const getVehicleIcon = (type?: string) => {
    switch (type?.toLowerCase()) {
      case 'motorcycle': return <Motorbike size={18} />;
      case 'car':
      default: return <Car size={18} />;
    }
  };

  const handleExport = () => {
    if (filteredHistory.length === 0) return;

    const csvRows = [
      ['Date & Time', 'Plate Number', 'Vehicle Type', 'Slot', 'Duration', 'Fee', 'Status'],
      ...filteredHistory.map((entry) => [
        formatDateTime(entry.entry_time),
        entry.plate_number || '',
        entry.vehicle_type || '',
        entry.slot || '—',
        formatDuration(entry.duration_minutes),
        `₱${Number(entry.total_fee || 0).toFixed(2)}`,
        entry.status || 'Completed',
      ]),
    ];

    const csvContent = csvRows.map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `parking-history-${new Date().toISOString().slice(0,10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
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

          {/* Month Filter */}
          <div className="mb-6 flex justify-end">
            <div className="flex items-center gap-3">
              <label className="text-sm font-medium text-gray-700">Month:</label>
              <select
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 text-sm"
              >
                {monthOptions.map(opt => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
              <p className="text-sm text-gray-600 mb-1">Total Sessions</p>
              <p className="text-3xl font-bold text-gray-900">{stats.totalSessions}</p>
            </div>
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
              <p className="text-sm text-gray-600 mb-1">Total Revenue</p>
              <p className="text-3xl font-bold text-gray-900">
                ₱{stats.totalRevenue.toLocaleString('en-PH', { minimumFractionDigits: 2 })}
              </p>
            </div>
            <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
              <p className="text-sm text-gray-600 mb-1">Average Fee</p>
              <p className="text-3xl font-bold text-gray-900">
                ₱{stats.averageFee.toLocaleString('en-PH', { minimumFractionDigits: 2 })}
              </p>
            </div>
          </div>

          {/* Filters + Export */}
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200 mb-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search plate number or slot..."
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                />
              </div>
              <select
                value={vehicleTypeFilter}
                onChange={e => setVehicleTypeFilter(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900 min-w-[160px]"
              >
                <option>All Types</option>
                <option>Car</option>
                <option>Motorcycle</option>
                <option>Van</option>
                <option>Truck</option>
              </select>
              <button
                onClick={handleExport}
                disabled={filteredHistory.length === 0}
                className="px-5 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Download size={18} />
                Export CSV
              </button>
            </div>
          </div>

          {/* Table / Loading / Error */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-900">Session History</h2>
            </div>

            {loading ? (
              <div className="p-12 text-center text-gray-500">Loading parking history...</div>
            ) : error ? (
              <div className="p-12 text-center text-red-600 flex flex-col items-center gap-3">
                <AlertCircle size={32} />
                <div>{error}</div>
                <button
                  onClick={() => { setLoading(true); setError(null); }}
                  className="mt-2 px-4 py-2 bg-gray-800 text-white rounded hover:bg-gray-700"
                >
                  Try Again
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-max">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date & Time</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vehicle</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Slot</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Duration</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fee</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredHistory.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-10 text-center text-gray-500">
                          No parking sessions found matching your filters
                        </td>
                      </tr>
                    ) : (
                      filteredHistory.map((entry) => (
                        <tr key={entry.session_id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {formatDateTime(entry.entry_time)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center gap-3">
                              <div className="text-gray-600">
                                {getVehicleIcon(entry.vehicle_type)}
                              </div>
                              <div>
                                <div className="font-medium text-gray-900">{entry.plate_number}</div>
                                <div className="text-xs text-gray-500">{entry.vehicle_type}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {entry.slot || '—'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {formatDuration(entry.duration_minutes)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            ₱{Number(entry.total_fee || 0).toFixed(2)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`px-3 py-1 text-xs font-medium rounded-full ${
                              entry.status?.toLowerCase() === 'completed' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                            }`}>
                              {entry.status || 'Completed'}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </PageWrapper>
    </Layout>
  );
};

export default History;