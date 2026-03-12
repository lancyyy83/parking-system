import { useState, useEffect, useMemo, useRef } from 'react';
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
  
  const [activeTab, setActiveTab] = useState('Revenue');
  const [isLoaded, setIsLoaded] = useState(false);
  const [dailyRevenue, setDailyRevenue] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [peakHours, setPeakHours] = useState([]);

  // ─── Modern tabs setup (same as History.tsx) ─────────────────────────────
  const tabsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const [indicatorStyle, setIndicatorStyle] = useState({ left: 0, width: 0 });

  useEffect(() => {
    // Trigger animation after component mounts
    setTimeout(() => setIsLoaded(true), 100);
  }, []);

  // Update indicator when tab changes (same logic as History)
  useEffect(() => {
    const tabIndex = ['Revenue', 'Vehicle Types', 'Peak Hours', 'Payment Methods'].indexOf(activeTab);
    const currentTab = tabsRef.current[tabIndex];

    if (currentTab) {
      setIndicatorStyle({
        left: currentTab.offsetLeft,
        width: currentTab.offsetWidth
      });
    }
  }, [activeTab]);

  const [reportData, setReportData] = useState<any[]>([]);
  useEffect(() => {
    const fetchReports = async () => {
      try {
        const res = await fetch("http://localhost:5000/api/reports");
        const data = await res.json();
        setReportData(data);
      } catch (err) {
        console.error("Failed to load reports", err);
      }
    };
    const fetchRevenue = async () => {
      const res = await fetch("http://localhost:5000/api/reports/daily-revenue");
      const data = await res.json();
      setDailyRevenue(data);
    };

    const fetchPayments = async () => {
      const res = await fetch("http://localhost:5000/api/reports/payment-methods");
      const data = await res.json();
      setPaymentMethods(data);
    };

    const fetchPeakHours = async () => {
      const res = await fetch("http://localhost:5000/api/reports/peak-hours");
      const data = await res.json();
      setPeakHours(data);
    };

    fetchRevenue();
    fetchPayments();
    fetchPeakHours();
    fetchReports();
  }, []);


 const stats = useMemo(() => {

  const totalSessions = reportData.reduce(
    (sum, v) => sum + Number(v.total_visits || 0),
    0
  );

  const totalRevenue = reportData.reduce(
    (sum, v) => sum + Number(v.revenue || 0),
    0
  );

  const avgRevenue =
    totalSessions > 0 ? totalRevenue / totalSessions : 0;

  const avgDuration =
    reportData.length > 0
      ? reportData.reduce(
          (sum, v) => sum + Number(v.avg_duration_mins || 0),
          0
        ) / reportData.length
      : 0;

  return {
    totalRevenue,
    avgRevenue,
    totalSessions,
    avgDuration: Math.round(avgDuration),
  };

}, [reportData]);

  // ────────────────────────────────────────────────
  // Last 7 days revenue (dynamic from history)
  // ────────────────────────────────────────────────
  const revenueData = useMemo(() => {
  return dailyRevenue.map((d: any) => ({
    date: d.day,
    revenue: Number(d.revenue)
  }));
}, [dailyRevenue]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const months = ['Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = months[date.getMonth()];
    const day = date.getDate();
    return `${month} ${day}`;
  };

  const maxRevenue = Math.max(...revenueData.map((d) => d.revenue), 240);

 // ────────────────────────────────────────────────
// Peak Hours Chart (Safety Fix)
// ────────────────────────────────────────────────


const peakHoursChartData = useMemo(() => {
  // 1. Create a map of the data we actually have
  const dataMap = new Map((peakHours || []).map((item: any) => [item.hour, item.sessions]));

  // 2. Generate a full 24-hour array (0 to 23)
  const fullDay = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    sessions: dataMap.get(hour) || 0 // Use 0 if no data for that hour
  }));

  return {
    labels: fullDay.map(d => `${String(d.hour).padStart(2, '0')}:00`),
    datasets: [
      {
        label: "Sessions",
        data: fullDay.map(d => d.sessions),
        borderColor: "#22c55e",
        backgroundColor: "rgba(34, 197, 94, 0.2)",
        fill: true,
        tension: 0.4,
        borderWidth: 2,
        pointRadius: 4,
        pointBackgroundColor: "#22c55e",
      },
    ],
  };
}, [peakHours]);

const peakHoursOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: "rgba(0,0,0,0.75)",
      titleFont: { size: 13 },
      bodyFont: { size: 12 },
      padding: 10,
      callbacks: {
        label: (context: any) =>
          `Sessions: ${context.parsed.y}`,
      },
    },
  },
  scales: {
    x: {
      grid: { color: "#e5e7eb", drawBorder: false },
      ticks: {
        color: "#6b7280",
        font: { size: 11 },
      },
    },
    y: {
      beginAtZero: true,
      ticks: {
        stepSize: 1,
        color: "#6b7280",
        font: { size: 11 },
      },
      grid: { color: "#e5e7eb", drawBorder: false },
    },
  },
};

  // ────────────────────────────────────────────────
  // Vehicle Types pie chart
  // ────────────────────────────────────────────────
  const vehicleTypeData = useMemo(() => {

  const car = reportData.find(v => v.vehicle_type === "Car");
  const motorcycle = reportData.find(v => v.vehicle_type === "Motorcycle");
  const van = reportData.find(v => v.vehicle_type === "Van");
  const truck = reportData.find(v => v.vehicle_type === "Truck");

  return {
    car: Number(car?.total_visits || 0),
    motorcycle: Number(motorcycle?.total_visits || 0),
    van: Number(van?.total_visits || 0),
    truck: Number(truck?.total_visits || 0),
  };

}, [reportData]);

  const pieData = {
    labels: ['Car', 'Motorcycle', 'Van', 'Truck'],
    datasets: [
      {
        label: 'Revenue',
        data: [vehicleTypeData.car, vehicleTypeData.motorcycle, vehicleTypeData.van, vehicleTypeData.truck],
        backgroundColor: [
          'rgba(59, 130, 246, 0.8)',   // blue for Car
          'rgba(168, 85, 247, 0.8)',   // purple for Motorcycle
          'rgba(250, 109, 8, 0.8)',    // orange for Van
          'rgba(241, 26, 26, 0.8)',     // red for Truck
        ],
        borderColor: [
          'rgb(59, 130, 246)',
          'rgb(168, 85, 247)',
          'rgb(249, 115, 22)',
          'rgb(239, 68, 68)',
        ],
        borderWidth: 1,
      },
    ],
  };

  // ────────────────────────────────────────────────
// Payment Methods pie chart (static)
// ────────────────────────────────────────────────
const paymentPieData = {
  labels: paymentMethods.map((p: any) => p.payment_method),
  datasets: [
    {
      label: "Payments",
      data: paymentMethods.map((p: any) => Number(p.total_transactions)),
      backgroundColor: [
        'rgba(34,197,94,0.8)',
        'rgba(59,130,246,0.8)',
        'rgba(168,85,247,0.8)',
      ]
    }
  ]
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
            return `${label}: ${value.toFixed(0)}`;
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

        {/* Modern Tabs – exact style from History.tsx */}
        <div
          className={`bg-white rounded-xl shadow-sm border border-gray-200 mb-6 transition-all duration-700 delay-500 ${
            isLoaded ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
          }`}
        >
          <div className="relative inline-flex">

            {['Revenue', 'Vehicle Types', 'Peak Hours', 'Payment Methods'].map((tab, idx) => {
              const isSelected = activeTab === tab;
              const label = tab;

              const selectedTextColor =
                tab === 'Revenue' ? 'text-gray-900' :
                tab === 'Vehicle Types' ? 'text-blue-600' :
                tab === 'Peak Hours' ? 'text-green-600' :
                'text-purple-600';

              return (
                <button
                  key={tab}
                  ref={(el) => (tabsRef.current[idx] = el)}
                  onClick={() => setActiveTab(tab)}
                  className={`relative z-10 px-5 py-2.5 text-sm font-medium transition-all
                    ${isSelected
                      ? '-translate-y-[1px] bg-white border-t border-l border-r border-gray-300 rounded-t-lg shadow-sm ' + selectedTextColor
                      : 'bg-gray-100 text-gray-500 hover:text-gray-700 border-b border-gray-200 rounded-t-lg'
                    }
                  `}
                >
                  {label}
                </button>
              );
            })}

            {/* Sliding Indicator – same positioning & width shrink as History */}
            <span
              className="absolute z-10 bottom-[1px] h-[3px] rounded-full transition-all duration-500 ease-out"
              style={{
                width: indicatorStyle.width * 0.6,
                left: indicatorStyle.left + (indicatorStyle.width - indicatorStyle.width * 0.6) / 2,
                backgroundColor:
                  activeTab === 'Revenue' ? '#111827' :
                  activeTab === 'Vehicle Types' ? '#2563eb' :
                  activeTab === 'Peak Hours' ? '#16a34a' :
                  '#9333ea' // purple-600
              }}
            />
          </div>

          {/* Tab Content – completely unchanged */}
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

            {activeTab === 'Peak Hours' && (
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-6">Sessions by Hour</h2>
                <div className="h-80 bg-white rounded-lg border border-gray-200 p-4">
                  <Line data={peakHoursChartData} options={peakHoursOptions} />
                </div>
                <div className="flex items-center justify-center gap-2 mt-4 text-sm text-gray-600">
                  <div className="w-4 h-4 bg-green-500 rounded-full"></div>
                  <span>Sessions</span>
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
                      <span className="font-medium">Car:</span> {vehicleTypeData.car.toFixed(0)}
                    </div>
                    <div>
                      <div className="inline-block w-4 h-4 rounded-full bg-purple-500 mr-2"></div>
                      <span className="font-medium">Motorcycle:</span> {vehicleTypeData.motorcycle.toFixed(0)}
                    </div>
                    <div>
                      <div className="inline-block w-4 h-4 rounded-full bg-orange-500 mr-2"></div>
                      <span className="font-medium">Van:</span> {vehicleTypeData.van.toFixed(0)}
                    </div>
                    <div>
                      <div className="inline-block w-4 h-4 rounded-full bg-red-500 mr-2"></div>
                      <span className="font-medium">Truck:</span> {vehicleTypeData.truck.toFixed(0)}
                    </div>
                    
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'Payment Methods' && (
              <div className="space-y-6">
                <h2 className="text-xl font-bold text-gray-900">Payment Method Distribution</h2>
                <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
                  {/* Chart Container */}
                  <div className="h-64 mb-8">
                    <Pie data={paymentPieData} options={paymentPieOptions} />
                  </div>

                  {/* Simplified Legend */}
                  <div className="flex flex-wrap justify-center gap-8 border-t pt-6">
                    {paymentMethods.map((p: any) => (
                      <div key={p.payment_method} className="flex items-center gap-2">
                        <span className="text-gray-600 font-medium">{p.payment_method}:</span>
                        <span className="text-lg font-bold text-gray-900">{p.total_transactions}</span>
                        <span className="text-sm text-gray-400 ml-1">(₱{Number(p.revenue).toFixed(0)})</span>
                      </div>
                    ))}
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