import { useState, useEffect, useMemo, useRef } from 'react';
import Layout from '../../components/Layout';
import { Search, Download, Car, Motorbike, AlertCircle, Loader2, Clock, ClipboardClock } from 'lucide-react';
import PageWrapper from '../../components/PageWrapper';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"

// Shadcn pagination
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

interface ParkingHistoryEntry {
  session_id: string;
  plate_number: string;
  vehicle_type: string;
  entry_time: string;
  exit_time?: string;
  duration_minutes: number | null;
  total_fee: number | string;
  status: string;
  slot?: string;
  payment_method?: string;

  // ✅ ADD THESE
  base_rate?: number;
  hourly_rate?: number;
  grace_period_minutes?: number;
  overnight_rate?: number;
}

const History = () => {
  const [availableMonths, setAvailableMonths] = useState<{ label: string, value: string }[]>([{ label: 'All Time', value: 'All Time' }]);
  const tabsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const [indicatorStyle, setIndicatorStyle] = useState({ left: 0, width: 0 });
  const [currentTime, setCurrentTime] = useState(new Date());
  const [history, setHistory] = useState<ParkingHistoryEntry[]>([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });
  const [fullStats, setFullStats] = useState({
    totalRevenue: 0,
    averageFee: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Real-time clock
  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [vehicleTypeFilter, setVehicleTypeFilter] = useState('All Types');
  const [monthFilter, setMonthFilter] = useState('All Time');
  const [statusTab, setStatusTab] = useState<'all' | 'parked' | 'completed'>('all');
  
  useEffect(() => {
    const tabIndex =
      statusTab === 'all' ? 0 :
      statusTab === 'parked' ? 1 :
      2;

    const currentTab = tabsRef.current[tabIndex];

    if (currentTab) {
      setIndicatorStyle({
        left: currentTab.offsetLeft,
        width: currentTab.offsetWidth
      });
    }
  }, [statusTab]); 

  // Month options (newest first)
  const monthOptions = useMemo(() => {
    const options = [{ label: 'All Time', value: 'All Time' }];
    const today = new Date();

    for (let i = 0; i < 12; i++) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const label = d.toLocaleString('default', { month: 'long', year: 'numeric' });
      const value = d.toISOString().slice(0, 7);
      options.push({ label, value });
    }
    return options;
  }, []);

  const calculateDuration = (entryTime: string) => {
    const start = new Date(entryTime);
    if (isNaN(start.getTime())) return '—';

    const diffMs = currentTime.getTime() - start.getTime();
    if (diffMs < 0) return '—';

    const minutes = Math.floor(diffMs / 60000);
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    if (hours > 0) return `${hours}h ${remainingMinutes}m`;
    if (minutes > 0) return `${minutes}m`;
    return 'Just now';
  };

  const calculateLiveFee = (entry: ParkingHistoryEntry) => {
    if (!entry.entry_time) return 0;

    const start = new Date(entry.entry_time);
    const diffMs = currentTime.getTime() - start.getTime();

    if (diffMs <= 0) return 0;

    const minutes = Math.floor(diffMs / 60000);

    const baseRate = Number(entry.base_rate || 0);
    const hourlyRate = Number(entry.hourly_rate || 0);
    const grace = Number(entry.grace_period_minutes || 0);
    const overnightRate = Number(entry.overnight_rate || 0);

    // ✅ 1. Grace period
    if (minutes <= grace) return 0;

    // ✅ 2. First 4 hours = base rate
    const baseMinutes = 4 * 60;

    let total = baseRate;

    if (minutes > baseMinutes) {
      const extraMinutes = minutes - baseMinutes;
      const extraHours = Math.ceil(extraMinutes / 60);

      total += extraHours * hourlyRate;
    }

    // ✅ 3. Overnight penalty (apply once if exceeded 24h)
    if (overnightRate > 0 && minutes >= 24 * 60) {
      total += overnightRate;
    }

    return total;
  };

  // Fetch Available Months
  useEffect(() => {
    const fetchMonths = async () => {
      try {
        const token = sessionStorage.getItem('token');
        const res = await fetch('/api/parking-history/months', {
          headers: { 'Authorization': `Bearer ${token}` } 
        });
        const json = await res.json();
        if (json.success) {
          setAvailableMonths([{ label: 'All Time', value: 'All Time' }, ...json.months]);
        }
      } catch (err) {
        console.error('Failed to fetch months:', err);
      }
    };
    fetchMonths();
  }, []);

  // Fetch data
  useEffect(() => {
    const fetchHistory = async () => {
      setLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams({
          page: pagination.page.toString(),
          limit: pagination.limit.toString(),
        });

        if (searchQuery.trim()) params.set('plate', searchQuery.trim());
        if (vehicleTypeFilter !== 'All Types') params.set('vehicle_type', vehicleTypeFilter);
        
        // --- THE FIX: Send the exact monthFilter string expected by the backend ---
        if (monthFilter !== 'All Time') {
          params.set('monthFilter', monthFilter); 
        }

        const url = `/api/parking-history?${params.toString()}`;
        const token = sessionStorage.getItem('token');
        
        const response = await fetch(url, {
          headers: { 
            'Accept': 'application/json',
            'Authorization': `Bearer ${token}` 
          },
        });

        if (!response.ok) {
          const errText = await response.text();
          throw new Error(`Server error ${response.status}: ${errText}`);
        }

        const json = await response.json();

        setHistory(json.data || []);

        setPagination(prev => ({
          ...prev,
          total: json.pagination?.total || 0,
          page: json.pagination?.page || 1,
          limit: json.pagination?.limit || prev.limit,
          totalPages: json.pagination?.totalPages || 1,
        }));

        setFullStats({
          totalRevenue: json.stats?.totalRevenue || 0,
          averageFee: json.stats?.averageFee || 0,
        });
      } catch (err: any) {
        console.error('Fetch failed:', err);
        setError(err.message || 'Failed to load parking history');
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, [pagination.page, searchQuery, vehicleTypeFilter, monthFilter]);

  // Reset page when filters change
  useEffect(() => {
    setPagination(prev => ({ ...prev, page: 1 }));
  }, [searchQuery, vehicleTypeFilter, monthFilter]);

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
    if (minutes == null || minutes <= 0) return '< 1m';
    const hrs = Math.floor(minutes / 60);
    const mins = Math.floor(minutes % 60);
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
      ...history.map((entry) => [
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
    link.download = `parking-history-page-${pagination.page}-${new Date().toISOString().slice(0,10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const renderPageNumbers = () => {
    const pages: React.ReactNode[] = [];
    const current = pagination.page;
    const total = pagination.totalPages;

    pages.push(
      <PaginationItem key={1}>
        <PaginationLink isActive={current === 1} onClick={() => setPagination(prev => ({ ...prev, page: 1 }))}>
          1
        </PaginationLink>
      </PaginationItem>
    );

    if (current > 3) {
      pages.push(<PaginationItem key="left-ellipsis"><PaginationEllipsis /></PaginationItem>);
    }

    for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) {
      pages.push(
        <PaginationItem key={i}>
          <PaginationLink isActive={current === i} onClick={() => setPagination(prev => ({ ...prev, page: i }))}>
            {i}
          </PaginationLink>
        </PaginationItem>
      );
    }

    if (current < total - 2) {
      pages.push(<PaginationItem key="right-ellipsis"><PaginationEllipsis /></PaginationItem>);
    }

    if (total > 1) {
      pages.push(
        <PaginationItem key={total}>
          <PaginationLink isActive={current === total} onClick={() => setPagination(prev => ({ ...prev, page: total }))}>
            {total}
          </PaginationLink>
        </PaginationItem>
      );
    }

    return pages;
  };

  const filteredHistory = useMemo(() => {
    if (statusTab === 'all') return history;

    if (statusTab === 'parked') {
      return history.filter(
        // Database defaults to "Active" for parked cars
        (entry) => entry.status?.toLowerCase() === 'active' || entry.status?.toLowerCase() !== 'completed'
      );
    }

    if (statusTab === 'completed') {
      return history.filter(
        (entry) => entry.status?.toLowerCase() === 'completed'
      );
    }

    return history;
  }, [history, statusTab]);

  const indicatorColor =
  statusTab === 'all'
    ? '#111827'    // gray-900
    : statusTab === 'parked'
    ? '#2563eb'    // blue-600
        : '#16a34a';   // green-600
  

  return (
    <Layout>
      <PageWrapper>
        
        <div className="w-full pb-10">
          
          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-gradient-to-br from-blue-50 to-white rounded-xl shadow-md hover:shadow-lg p-6 border border-blue-100 transition-all duration-300 group">
              <p className="text-sm text-blue-600/80 mb-1 font-semibold uppercase tracking-wide">Total Sessions</p>
              <p className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">{pagination.total}</p>
            </div>
            <div className="bg-gradient-to-br from-emerald-50 to-white rounded-xl shadow-md hover:shadow-lg p-6 border border-emerald-100 transition-all duration-300 group">
              <p className="text-sm text-emerald-600/80 mb-1 font-semibold uppercase tracking-wide">Total Revenue</p>
              <p className="text-3xl font-bold bg-gradient-to-r from-emerald-600 to-emerald-800 bg-clip-text text-transparent">
                ₱{fullStats.totalRevenue.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
            <div className="bg-gradient-to-br from-purple-50 to-white rounded-xl shadow-md hover:shadow-lg p-6 border border-purple-100 transition-all duration-300 group">
              <p className="text-sm text-purple-600/80 mb-1 font-semibold uppercase tracking-wide">Average Fee</p>
              <p className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-purple-800 bg-clip-text text-transparent">
                ₱{fullStats.averageFee.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
          </div>

          {/* Filters + Export */}
          <div className="bg-gradient-to-br from-gray-50 to-white rounded-xl shadow-lg p-5 border border-gray-200 mb-6">
            <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
              {/* Filter Group - Left side */}
              <div className="flex flex-col sm:flex-row flex-wrap gap-3 flex-1">
                {/* Search */}
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-500" size={20} />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Search plate or slot..."
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 text-sm transition-all bg-white hover:border-gray-400"
                  />
                </div>
                
                {/* Month Filter */}
                <div className="relative min-w-[160px] w-full sm:w-auto">
                  <select
                    value={monthFilter}
                    onChange={(e) => setMonthFilter(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 bg-white appearance-none hover:border-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all cursor-pointer"
                  >
                    {availableMonths.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-500">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>

                {/* Vehicle Type Filter */}
                <div className="relative min-w-[160px] w-full sm:w-auto">
                  <select
                    value={vehicleTypeFilter}
                    onChange={e => setVehicleTypeFilter(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 bg-white appearance-none hover:border-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all cursor-pointer"
                  >
                    <option>All Types</option>
                    <option>Car</option>
                    <option>Motorcycle</option>
                    <option>Van</option>
                    <option>Truck</option>
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-500">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Export Button - Right side */}
              <div className="flex-shrink-0 w-full lg:w-auto">
                <button
                  onClick={handleExport}
                  disabled={filteredHistory.length === 0}
                  className="w-full lg:w-auto flex items-center justify-center gap-2 px-5 py-2 bg-gradient-to-r from-gray-900 to-gray-700 text-white rounded-lg hover:from-gray-800 hover:to-gray-600 transition-all shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transform hover:-translate-y-0.5"
                >
                  <Download size={18} />
                  Export CSV
                </button>
              </div>
            </div>
          </div>
          
          {/* Modern Tabs */}
          <div className="relative inline-flex">
            {['all', 'parked', 'completed'].map((tab, idx) => {
              const isSelected = statusTab === tab;
              const label = tab.charAt(0).toUpperCase() + tab.slice(1);
              
              const selectedTextColor =
                tab === 'all' ? 'text-gray-900' :
                tab === 'parked' ? 'text-blue-600' :
                'text-green-600';

              return (
                <button
                  key={tab}
                  ref={(el) => (tabsRef.current[idx] = el)}
                  onClick={() => setStatusTab(tab as any)}
                  className={`relative z-10 px-5 py-2.5 text-sm font-semibold transition-all
                    ${isSelected
                      ? '-translate-y-[1px] bg-white border-t border-l border-r border-gray-300 rounded-t-lg shadow-md ' + selectedTextColor
                      : 'bg-gradient-to-b from-gray-100 to-gray-50 text-gray-500 hover:text-gray-700 hover:from-gray-200 hover:to-gray-100 border-b border-gray-200 rounded-t-lg'
                    }
                  `}
                >
                  {label}
                </button>
              );
            })}

            {/* Sliding Indicator */}
            <span
              className="absolute z-10 bottom-[1px] h-[3px] rounded-full transition-all duration-500 ease-out shadow-lg"
              style={{
                width: indicatorStyle.width * 0.6,
                left: indicatorStyle.left + (indicatorStyle.width - indicatorStyle.width * 0.6) / 2,
                backgroundColor: indicatorColor
              }}
            />
          </div>
          {/* Table Section */}
          <div className="bg-white rounded-tr-xl rounded-br-xl rounded-bl-xl shadow-lg border border-gray-200 border-t-0 overflow-hidden">
            <div className="p-5 border-b border-gray-200 bg-gradient-to-r from-gray-50 to-white">
              <h2 className="text-xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">Session History</h2>
            </div>

            {loading ? (
              <div className="p-16 text-center text-gray-500 flex flex-col items-center gap-3">
                <Loader2 size={32} className="animate-spin text-blue-600" />
                <p className="font-medium">Loading parking history...</p>
              </div>
            ) : error ? (
              <div className="p-16 text-center text-red-600 flex flex-col items-center gap-4">
                <div className="p-4 bg-red-50 rounded-full">
                  <AlertCircle size={48} className="text-red-500" />
                </div>
                <p className="text-lg font-semibold">{error}</p>
                <button
                  onClick={() => { setLoading(true); setError(null); }}
                  className="px-6 py-2 bg-gradient-to-r from-gray-900 to-gray-700 text-white rounded-lg hover:from-gray-800 hover:to-gray-600 transition-all shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
                >
                  Try Again
                </button>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-max">
                    <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Date & Time</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Vehicle</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Slot</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Duration</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Fee</th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {filteredHistory.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-12 py-16 text-center text-gray-500">
                            No parking sessions found for the selected filters
                          </td>
                        </tr>
                      ) : (
                        filteredHistory.map((entry) => (
                          <tr key={entry.session_id} className="hover:bg-gradient-to-r hover:from-blue-50/50 hover:to-transparent transition-all duration-200">
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              {formatDateTime(entry.entry_time)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center gap-3">
                                <div className="text-blue-600">{getVehicleIcon(entry.vehicle_type)}</div>
                                <div>
                                  <div className="font-semibold text-gray-900">{entry.plate_number}</div>
                                  <div className="text-xs text-gray-500">{entry.vehicle_type}</div>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                              {entry.slot || '—'}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                              {entry.status?.toLowerCase() === 'completed' || entry.exit_time
                                ? formatDuration(entry.duration_minutes)
                                : calculateDuration(entry.entry_time)}
                            </td>
                            <td
                              className={`px-6 py-4 whitespace-nowrap text-sm font-bold ${entry.status?.toLowerCase() === 'completed'
                                  ? 'text-emerald-700'
                                  : 'text-red-600'
                                }`}
                            >
                              ₱{
                                entry.status?.toLowerCase() === 'completed' || entry.exit_time
                                  ? Number(entry.total_fee || 0).toFixed(2)
                                  : Math.max(
                                    Number(entry.base_rate || 0),
                                    calculateLiveFee(entry)
                                  ).toFixed(2)
                              }
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium border ${entry.status?.toLowerCase() === 'completed'
                                    ? 'bg-green-50 text-green-700 border-green-200'
                                    : 'bg-blue-50 text-blue-700 border-blue-200'
                                  }`}
                              >
                                {/* Indicator */}
                                {entry.status?.toLowerCase() === 'completed' ? (
                                  <span className="h-2 w-2 rounded-full bg-green-500"></span>
                                ) : (
                                  <span className="relative flex h-2 w-2">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-60"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-600"></span>
                                  </span>
                                )}

                                {/* Label */}
                                {entry.status?.toLowerCase() === 'completed' ? 'Completed' : 'Active'}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                {pagination.totalPages > 1 && (
                  <div className="py-5 flex justify-center border-t border-gray-200">
                    <Pagination>
                      <PaginationContent>
                        <PaginationItem>
                          <PaginationPrevious
                            onClick={() => setPagination(prev => ({ ...prev, page: Math.max(prev.page - 1, 1) }))}
                            className={pagination.page === 1 ? "pointer-events-none opacity-50" : ""}
                          />
                        </PaginationItem>

                        {renderPageNumbers()}

                        <PaginationItem>
                          <PaginationNext
                            onClick={() => setPagination(prev => ({ ...prev, page: Math.min(prev.page + 1, prev.totalPages) }))}
                            className={pagination.page === pagination.totalPages ? "pointer-events-none opacity-50" : ""}
                          />
                        </PaginationItem>
                      </PaginationContent>
                    </Pagination>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </PageWrapper>
    </Layout>
  );
};

export default History;