import { useState, useEffect, useMemo } from 'react';
import Layout from '../../components/Layout';
import { DollarSign, TrendingUp, Car, Clock } from 'lucide-react';
import { useParking } from '../../context/ParkingContext';

// Chart.js + react-chartjs-2 imports
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  Tooltip,
  Legend,
} from 'chart.js';
import { Line, Pie } from 'react-chartjs-2';

//breadcrumbs
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import PageWrapper from '@/components/PageWrapper';

// Register Chart.js components
ChartJS.register(
  CategoryScale, 
  LinearScale, 
  PointElement, 
  LineElement, 
  ArcElement, 
  Tooltip, 
  Legend
);

const Reports = () => {
  const { history } = useParking(); // live history from context
  const [activeTab, setActiveTab] = useState('Revenue');
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    // Trigger animation after component mounts
    setTimeout(() => setIsLoaded(true), 100);
  }, []);

  const stats = useMemo(() => {
    const totalSessions = history.length;
    const totalRevenue = history.reduce((sum, entry) => sum + (entry.fee || 0), 0);
    const avgRevenue = totalSessions > 0 ? totalRevenue / totalSessions : 0;

    // Optional: calculate real avg duration if duration exists in history
    const durations = history
      .filter(h => h.duration && typeof h.duration === 'number')
      .map(h => h.duration);
    const avgDuration = durations.length > 0
      ? durations.reduce((sum, d) => sum + d, 0) / durations.length
      : 141; // fallback

    return {
      totalRevenue,
      avgRevenue,
      totalSessions,
      avgDuration: Math.round(avgDuration),
    };
  }, [history]);

  // ────────────────────────────────────────────────
  // Last 7 days revenue (dynamic from history)
  // ────────────────────────────────────────────────
  const revenueData = useMemo(() => {
    const data = [];
    const today = new Date();

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateStr = d.toISOString().split('T')[0]; // YYYY-MM-DD

      const dayRevenue = history
        .filter(h => h.dateTime?.startsWith(dateStr))
        .reduce((sum, h) => sum + (h.fee || 0), 0);

      data.push({ date: dateStr, revenue: dayRevenue });
    }

    return data;
  }, [history]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const months = ['Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = months[date.getMonth()];
    const day = date.getDate();
    return `${month} ${day}`;
  };

  const maxRevenue = Math.max(...revenueData.map((d) => d.revenue), 240);

  // ────────────────────────────────────────────────
  // Peak Hours line chart (matches screenshot style)
  // ────────────────────────────────────────────────
  const peakHoursLabels = Array.from({ length: 24 }, (_, i) =>
    `${i.toString().padStart(2, '0')}:00`
  );

  const peakHoursData = {
    labels: peakHoursLabels,
    datasets: [
      {
        label: 'Sessions',
        data: [0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        borderColor: '#22c55e',
        backgroundColor: '#22c55e',
        pointBackgroundColor: '#22c55e',
        pointBorderColor: '#ffffff',
        pointHoverBackgroundColor: '#ffffff',
        pointHoverBorderColor: '#22c55e',
        tension: 0.4,
        borderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
      },
    ],
  };

  const peakHoursOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: 'rgba(0,0,0,0.75)',
        titleFont: { size: 13 },
        bodyFont: { size: 12 },
        padding: 10,
      },
    },
    scales: {
      x: {
        grid: { color: '#e5e7eb', drawBorder: false },
        ticks: { color: '#6b7280', font: { size: 11 } },
      },
      y: {
        type: 'linear' as const,
        min: 0,
        max: 1.2,
        ticks: {
          stepSize: 0.25,
          color: '#6b7280',
          font: { size: 11 },
        },
        grid: { color: '#e5e7eb', drawBorder: false },
      },
    },
  };

  // ────────────────────────────────────────────────
  // Vehicle Types pie chart
  // ────────────────────────────────────────────────
  const vehicleTypeData = {
    car: 120.0,
    motorcycle: 40.0,
  };

  const pieData = {
    labels: ['Car', 'Motorcycle'],
    datasets: [
      {
        label: 'Revenue',
        data: [vehicleTypeData.car, vehicleTypeData.motorcycle],
        backgroundColor: [
          'rgba(59, 130, 246, 0.8)',   // blue for Car
          'rgba(168, 85, 247, 0.8)',   // purple for Motorcycle
        ],
        borderColor: [
          'rgb(59, 130, 246)',
          'rgb(168, 85, 247)',
        ],
        borderWidth: 1,
      },
    ],
  };

  // ────────────────────────────────────────────────
// Payment Methods pie chart (static)
// ────────────────────────────────────────────────
const paymentMethodData = {
  cash: 180,
  gcash: 95,
  paymaya: 70,
  creditCard: 55,
};

const paymentPieData = {
  labels: ['Cash', 'GCash', 'PayMaya', 'Credit Card'],
  datasets: [
    {
      label: 'Payments',
      data: [
        paymentMethodData.cash,
        paymentMethodData.gcash,
        paymentMethodData.paymaya,
        paymentMethodData.creditCard,
      ],
      backgroundColor: [
        'rgba(34,197,94,0.8)',   // green
        'rgba(59,130,246,0.8)',  // blue
        'rgba(168,85,247,0.8)',  // purple
        'rgba(249,115,22,0.8)',  // orange
      ],
      borderColor: [
        'rgb(34,197,94)',
        'rgb(59,130,246)',
        'rgb(168,85,247)',
        'rgb(249,115,22)',
      ],
      borderWidth: 1,
    },
  ],
};

const paymentPieOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'bottom' as const,
      labels: {
        font: { size: 14 },
        padding: 20,
      },
    },
    tooltip: {
      callbacks: {
        label: (context: any) => {
          const label = context.label || '';
          const value = context.parsed || 0;
          return `${label}: ${value} payments`;
        },
      },
    },
  },
};

  const pieOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom' as const,
        labels: {
          font: { size: 14 },
          padding: 20,
        },
      },
      tooltip: {
        callbacks: {
          label: (context: any) => {
            const label = context.label || '';
            const value = context.parsed || 0;
            return `${label}: ₱${value.toFixed(2)}`;
          },
        },
      },
    },
  };

  return (
    <Layout>
      <div className="w-full mx-auto">
        <Breadcrumb className="mb-4">
          <BreadcrumbList className="text-sm">
            <BreadcrumbItem>
              <BreadcrumbLink 
                href="/dashboard"
                className="text-blue-500/80 hover:text-blue-600 transition-colors"
              >
                Dashboard
              </BreadcrumbLink>
            </BreadcrumbItem>

            <BreadcrumbSeparator className="text-blue-600" />

            <BreadcrumbItem>
              <BreadcrumbPage className="font-medium text-blue-600">
                Reports
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        {/* Header */}
        <div
          className={`mb-8 transition-all duration-700 ${
            isLoaded ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4'
          }`}
        >
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Reports & Analytics</h1>
          <p className="text-gray-600">Comprehensive parking operation insights</p>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div
            className={`bg-white rounded-xl shadow-sm p-6 border border-gray-200 transition-all duration-700 delay-100 ${
              isLoaded ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-sm text-gray-600 mb-1">Total Revenue</p>
                <p className="text-3xl font-bold text-gray-900">₱{stats.totalRevenue.toFixed(2)}</p>
                <p className="text-xs text-gray-500 mt-1">All time</p>
              </div>
              <div className="bg-gray-100 p-3 rounded-lg">
                <DollarSign className="text-gray-600" size={24} />
              </div>
            </div>
          </div>

          <div
            className={`bg-white rounded-xl shadow-sm p-6 border border-gray-200 transition-all duration-700 delay-200 ${
              isLoaded ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-sm text-gray-600 mb-1">Avg Revenue</p>
                <p className="text-3xl font-bold text-gray-900">₱{stats.avgRevenue.toFixed(2)}</p>
                <p className="text-xs text-gray-500 mt-1">Per session</p>
              </div>
              <div className="bg-gray-100 p-3 rounded-lg">
                <TrendingUp className="text-gray-600" size={24} />
              </div>
            </div>
          </div>

          <div
            className={`bg-white rounded-xl shadow-sm p-6 border border-gray-200 transition-all duration-700 delay-300 ${
              isLoaded ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-sm text-gray-600 mb-1">Total Sessions</p>
                <p className="text-3xl font-bold text-gray-900">{stats.totalSessions}</p>
                <p className="text-xs text-gray-500 mt-1">Completed</p>
              </div>
              <div className="bg-gray-100 p-3 rounded-lg">
                <Car className="text-gray-600" size={24} />
              </div>
            </div>
          </div>

          <div
            className={`bg-white rounded-xl shadow-sm p-6 border border-gray-200 transition-all duration-700 delay-400 ${
              isLoaded ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}
          >
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-sm text-gray-600 mb-1">Avg Duration</p>
                <p className="text-3xl font-bold text-gray-900">{stats.avgDuration}</p>
                <p className="text-xs text-gray-500 mt-1">Minutes</p>
              </div>
              <div className="bg-gray-100 p-3 rounded-lg">
                <Clock className="text-gray-600" size={24} />
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div
          className={`bg-white rounded-xl shadow-sm border border-gray-200 mb-6 transition-all duration-700 delay-500 ${
            isLoaded ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
          }`}
        >
          <div className="border-b border-gray-200">
            <div className="flex gap-4 px-6">
              {['Revenue', 'Vehicle Types', 'Peak Hours', 'Payment Methods'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-3 font-medium border-b-2 transition-colors ${
                    activeTab === tab
                      ? 'border-gray-900 text-gray-900'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {/* Tab Content */}
          <div className="p-6">
            {activeTab === 'Revenue' && (
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-6">Daily Revenue (Last 7 Days)</h2>
                <div className="h-64 flex items-end justify-between gap-2">
                  {revenueData.map((data, index) => {
                    const height = maxRevenue > 0 ? (data.revenue / maxRevenue) * 100 : 0;
                    return (
                      <div
                        key={index}
                        className="flex-1 flex flex-col items-center"
                        style={{
                          animation: `slideUp 0.6s ease-out ${0.6 + index * 0.1}s both`,
                        }}
                      >
                        <div className="w-full flex items-end justify-center" style={{ height: '200px' }}>
                          <div
                            className="w-full bg-blue-500 rounded-t transition-all hover:bg-blue-600"
                            style={{ height: `${height}%` }}
                            title={`${formatDate(data.date)}: ₱${data.revenue.toFixed(2)}`}
                          />
                        </div>
                        <p className="text-xs text-gray-600 mt-2">{formatDate(data.date)}</p>
                      </div>
                    );
                  })}
                </div>
                <div className="flex items-center justify-center gap-2 mt-4">
                  <div className="w-4 h-4 bg-blue-500 rounded"></div>
                  <span className="text-sm text-gray-600">Revenue</span>
                </div>
              </div>
            )}

            {activeTab === 'Vehicle Types' && (
              <div className="space-y-6">
                <h2 className="text-xl font-bold text-gray-900">Revenue by Vehicle Type</h2>

                <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
                  <div className="h-80">
                    <Pie data={pieData} options={pieOptions}/>
                    
                  </div>
                  

                  {/* Legend / Summary below chart */}
                  <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-center">
                    <div>
                      <div className="inline-block w-4 h-4 rounded-full bg-blue-500 mr-2"></div>
                      <span className="font-medium">Car:</span> ₱{vehicleTypeData.car.toFixed(2)}
                    </div>
                    <div>
                      <div className="inline-block w-4 h-4 rounded-full bg-purple-500 mr-2"></div>
                      <span className="font-medium">Motorcycle:</span> ₱{vehicleTypeData.motorcycle.toFixed(2)}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'Peak Hours' && (
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-6">Sessions by Hour</h2>
                <div className="h-80 bg-white rounded-lg border border-gray-200 p-4">
                  <Line data={peakHoursData} options={peakHoursOptions} />
                </div>
                <div className="flex items-center justify-center gap-2 mt-4 text-sm text-gray-600">
                  <div className="w-4 h-4 bg-green-500 rounded-full"></div>
                  <span>Sessions</span>
                </div>
              </div>
            )}
            {activeTab === 'Payment Methods' && (
              <div className="space-y-6">
                <h2 className="text-xl font-bold text-gray-900">Payment Method Distribution</h2>

                <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
                  <div className="h-80">
                    <Pie data={paymentPieData} options={paymentPieOptions} />
                  </div>

                  {/* Summary */}
                  <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center text-sm">
                    <div>
                      <div className="w-4 h-4 bg-green-500 inline-block mr-2 rounded-full"></div>
                      Cash: {paymentMethodData.cash}
                    </div>

                    <div>
                      <div className="w-4 h-4 bg-blue-500 inline-block mr-2 rounded-full"></div>
                      GCash: {paymentMethodData.gcash}
                    </div>

                    <div>
                      <div className="w-4 h-4 bg-purple-500 inline-block mr-2 rounded-full"></div>
                      PayMaya: {paymentMethodData.paymaya}
                    </div>

                    <div>
                      <div className="w-4 h-4 bg-orange-500 inline-block mr-2 rounded-full"></div>
                      Credit Card: {paymentMethodData.creditCard}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default Reports;