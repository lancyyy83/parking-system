import { useState, useEffect, useMemo, useRef } from 'react';
import Layout from '../../components/Layout';
import { DollarSign, TrendingUp, Car, Clock, ChartColumnStacked, Calendar, ChevronRight } from 'lucide-react';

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

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, ArcElement, Tooltip, Legend);

const Reports = () => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [activeTab, setActiveTab] = useState('Revenue');
  const [isLoaded, setIsLoaded] = useState(false);
  const [dailyRevenue, setDailyRevenue] = useState([]);
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [peakHours, setPeakHours] = useState([]);
  const [reportData, setReportData] = useState<any[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);

  const [dateRange, setDateRange] = useState<{ start: string | null; end: string | null; }>({ start: null, end: null });

  const tabsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const [indicatorStyle, setIndicatorStyle] = useState({ left: 0, width: 0 });

  useEffect(() => {
    setTimeout(() => setIsLoaded(true), 100);
    const interval = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const getQueryParams = () => {
    const params = new URLSearchParams();
    if (dateRange.start) params.set('start', dateRange.start);
    if (dateRange.end) params.set('end', dateRange.end);
    return params.toString() ? `?${params.toString()}` : '';
  };

  const applyPreset = (type: string) => {
    const now = new Date();
    let start = new Date();
    let end = new Date();

    if (type === 'thisMonth') {
      start = new Date(now.getFullYear(), now.getMonth(), 1);
      end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    } else if (type === 'lastMonth') {
      start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      end = new Date(now.getFullYear(), now.getMonth(), 0);
    } else if (type === 'thisYear') {
      start = new Date(now.getFullYear(), 0, 1);
      end = new Date(now.getFullYear(), 11, 31);
    } else if (type === 'lastYear') {
      start = new Date(now.getFullYear() - 1, 0, 1);
      end = new Date(now.getFullYear() - 1, 11, 31);
    } else if (type === 'last30') {
      start.setDate(now.getDate() - 30);
    } else {
      start.setDate(now.getDate() - 7);
    }

    setDateRange({
      start: start.toISOString().split('T')[0],
      end: end.toISOString().split('T')[0]
    });
  };

  useEffect(() => {
    const token = sessionStorage.getItem('token');
    const headers = { 'Authorization': `Bearer ${token}` };
    const query = getQueryParams();
    setIsSyncing(true);

    const fetchData = async () => {
      try {
        const [rep, rev, pay, peak] = await Promise.all([
          fetch(`/api/reports${query}`, { headers }).then(res => res.json()),
          fetch(`/api/reports/daily-revenue${query}`, { headers }).then(res => res.json()),
          fetch(`/api/reports/payment-methods${query}`, { headers }).then(res => res.json()),
          fetch(`/api/reports/peak-hours${query}`, { headers }).then(res => res.json())
        ]);
        setReportData(rep || []);
        setDailyRevenue(rev || []);
        setPaymentMethods(pay || []);
        setPeakHours(peak || []);
      } catch (err) {
        console.error(err);
      } finally {
        setIsSyncing(false);
      }
    };
    fetchData();
  }, [dateRange]);

  useEffect(() => {
    const tabIndex = ['Revenue', 'Vehicle Types', 'Peak Hours', 'Payment Methods'].indexOf(activeTab);
    const currentTab = tabsRef.current[tabIndex];
    if (currentTab) {
      setIndicatorStyle({ left: currentTab.offsetLeft, width: currentTab.offsetWidth });
    }
  }, [activeTab]);

  const stats = useMemo(() => {
    const totalSessions = reportData.reduce((sum, v) => sum + Number(v.total_visits || 0), 0);
    const totalRevenue = reportData.reduce((sum, v) => sum + Number(v.revenue || 0), 0);
    const avgRevenue = totalSessions > 0 ? totalRevenue / totalSessions : 0;
    const avgDuration = reportData.length > 0 ? reportData.reduce((sum, v) => sum + Number(v.avg_duration_mins || 0), 0) / reportData.length : 0;

    return { totalRevenue, avgRevenue, totalSessions, avgDuration: Math.round(avgDuration) };
  }, [reportData]);

  const revenueData = useMemo(() => dailyRevenue.map((d: any) => ({ date: d.day, revenue: Number(d.revenue) })), [dailyRevenue]);
  const maxRevenue = Math.max(...revenueData.map((d) => d.revenue), 240);
  
  const formatDate = (ds: string) => {
    const date = new Date(ds);
    if (isNaN(date.getTime())) return '—';
    return `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][date.getMonth()]} ${date.getDate()}`;
  };

  const peakHoursChartData = useMemo(() => {
    const dataMap = new Map((peakHours || []).map((item: any) => [item.hour, item.sessions]));
    const fullDay = Array.from({ length: 24 }, (_, hour) => ({ hour, sessions: dataMap.get(hour) || 0 }));
    return {
      labels: fullDay.map(d => `${String(d.hour).padStart(2, '0')}:00`),
      datasets: [{
          label: "Sessions",
          data: fullDay.map(d => d.sessions),
          borderColor: "#22c55e",
          backgroundColor: "rgba(34, 197, 94, 0.2)",
          fill: true, tension: 0.4, borderWidth: 2, pointRadius: 4, pointBackgroundColor: "#22c55e",
      }],
    };
  }, [peakHours]);

  const peakHoursOptions = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: { backgroundColor: "rgba(0,0,0,0.75)", padding: 10 } },
    scales: { x: { grid: { display: false } }, y: { beginAtZero: true, ticks: { stepSize: 1 } } }
  };

  const vehicleTypeData = useMemo(() => ({
    car: Number(reportData.find(v => v.vehicle_type === "Car")?.total_visits || 0),
    motorcycle: Number(reportData.find(v => v.vehicle_type === "Motorcycle")?.total_visits || 0),
    van: Number(reportData.find(v => v.vehicle_type === "Van")?.total_visits || 0),
    truck: Number(reportData.find(v => v.vehicle_type === "Truck")?.total_visits || 0),
  }), [reportData]);

  const pieData = {
    labels: ['Car', 'Motorcycle', 'Van', 'Truck'],
    datasets: [{
        data: [vehicleTypeData.car, vehicleTypeData.motorcycle, vehicleTypeData.van, vehicleTypeData.truck],
        backgroundColor: ['rgba(59, 130, 246, 0.8)', 'rgba(168, 85, 247, 0.8)', 'rgba(250, 109, 8, 0.8)', 'rgba(241, 26, 26, 0.8)'],
        borderColor: ['rgb(59, 130, 246)', 'rgb(168, 85, 247)', 'rgb(249, 115, 22)', 'rgb(239, 68, 68)'],
        borderWidth: 1,
    }],
  };

  const paymentPieData = {
    labels: paymentMethods.map((p: any) => p.payment_method),
    datasets: [{
        data: paymentMethods.map((p: any) => Number(p.total_transactions)),
        backgroundColor: ['rgba(34,197,94,0.8)', 'rgba(59,130,246,0.8)', 'rgba(168,85,247,0.8)'],
    }]
  };

  // UI CONFIG FOR KPI CARDS
  const kpiConfig = [
    { label: 'Total Revenue', value: `₱${stats.totalRevenue.toLocaleString()}`, sub: 'Net Profit', icon: DollarSign, color: 'emerald' },
    { label: 'Avg Revenue', value: `₱${stats.avgRevenue.toFixed(2)}`, sub: 'Per Vehicle', icon: TrendingUp, color: 'blue' },
    { label: 'Total Sessions', value: stats.totalSessions, sub: 'Total Visits', icon: Car, color: 'purple' },
    { label: 'Avg Duration', value: `${stats.avgDuration}m`, sub: 'Stay Time', icon: Clock, color: 'amber' },
  ];

  return (
    <Layout>
      <div className="w-full mx-auto">
        <Breadcrumb className="mb-4">
          <BreadcrumbList className="text-sm">
            <BreadcrumbItem><BreadcrumbLink href="/dashboard" className="text-blue-500/80 hover:text-blue-600 transition-colors">Dashboard</BreadcrumbLink></BreadcrumbItem>
            <BreadcrumbSeparator className="text-blue-600" />
            <BreadcrumbItem><BreadcrumbPage className="font-medium text-blue-600">Reports</BreadcrumbPage></BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className={`mb-8 transition-all duration-700 ${isLoaded ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4'}`}>
          <div className="flex items-center gap-4">
            <div className="p-3 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl shadow-md"><ChartColumnStacked className="w-8 h-8 text-white" /></div>
            <div><h1 className="text-3xl font-bold text-gray-900 mb-1">Reports & Analytics</h1><p className="text-gray-600">Comprehensive parking operation insights</p></div>
            <div className="ml-auto flex items-center gap-3 bg-gradient-to-br from-blue-50 to-white px-4 py-2 rounded-lg border border-blue-200 shadow-md">
              <Clock className="text-blue-600" size={18} /><span className="font-mono font-bold bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">{currentTime.toLocaleTimeString()}</span>
            </div>
          </div>
        </div>

        {/* YEAR & DATE FILTERS */}
        <div className="mb-8 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex flex-wrap gap-2 mb-6">
            {[
              { label: 'Last 7 Days', id: 'last7' },
              { label: 'This Month', id: 'thisMonth' },
              { label: 'Last Month', id: 'lastMonth' },
              { label: 'This Year', id: 'thisYear' },
              { label: 'Last Year', id: 'lastYear' },
            ].map((p) => (
              <button 
                key={p.id} 
                onClick={() => applyPreset(p.id)} 
                className="px-4 py-2 bg-slate-50 text-slate-600 border border-slate-200 rounded-xl text-xs font-bold hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-all uppercase tracking-wider shadow-xs"
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-end gap-5">
            <div className="min-w-[200px]">
              <label className="block text-[10px] font-black uppercase text-slate-400 mb-1.5 ml-1">Start Date</label>
              <input type="date" value={dateRange.start || ''} onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value || null }))} className="w-full border border-slate-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500 transition-all bg-slate-50 text-sm font-medium" />
            </div>
            <div className="min-w-[200px]">
              <label className="block text-[10px] font-black uppercase text-slate-400 mb-1.5 ml-1">End Date</label>
              <input type="date" value={dateRange.end || ''} onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value || null }))} className="w-full border border-slate-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-500 transition-all bg-slate-50 text-sm font-medium" />
            </div>
            <button onClick={() => setDateRange({ start: null, end: null })} className="px-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl border border-slate-200 transition-all font-bold text-sm">Reset</button>
          </div>
        </div>

        {/* DESIGNED KPI CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {kpiConfig.map((card, i) => {
            const colorMap: any = {
              emerald: 'from-emerald-500 to-teal-600 text-emerald-600 bg-emerald-50 border-emerald-100',
              blue: 'from-blue-500 to-indigo-600 text-blue-600 bg-blue-50 border-blue-100',
              purple: 'from-purple-500 to-fuchsia-600 text-purple-600 bg-purple-50 border-purple-100',
              amber: 'from-amber-500 to-orange-600 text-amber-600 bg-amber-50 border-amber-100',
            };
            const theme = colorMap[card.color];

            return (
              <div 
                key={card.label} 
                className={`bg-white rounded-[2rem] shadow-sm p-6 border-2 border-transparent hover:border-slate-100 transition-all duration-500 hover:shadow-xl group relative overflow-hidden`}
              >
                <div className="flex items-start justify-between relative z-10">
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">{card.label}</p>
                    <p className="text-3xl font-black text-slate-800 tracking-tighter">{card.value}</p>
                    <div className="flex items-center gap-1 mt-2">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${theme.split(' ').slice(1).join(' ')}`}>
                        {card.sub}
                      </span>
                    </div>
                  </div>
                  <div className={`p-4 rounded-2xl bg-gradient-to-br ${theme.split(' ').slice(0, 2).join(' ')} shadow-lg shadow-current/20 group-hover:scale-110 transition-transform`}>
                    <card.icon className="text-white" size={24} />
                  </div>
                </div>
                {/* Decorative Background Element */}
                <div className={`absolute -right-4 -bottom-4 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity`}>
                   <card.icon size={120} />
                </div>
              </div>
            );
          })}
        </div>

        <div className="relative inline-flex border-b border-gray-200 mb-0">
          {['Revenue', 'Vehicle Types', 'Peak Hours', 'Payment Methods'].map((tab, idx) => (
            <button key={tab} ref={(el) => (tabsRef.current[idx] = el)} onClick={() => setActiveTab(tab)} className={`relative z-10 px-6 py-3 text-sm font-bold transition-all ${activeTab === tab ? '-translate-y-[1px] bg-white border-t border-l border-r border-gray-300 rounded-t-2xl shadow-sm text-gray-900' : 'bg-gray-50 text-gray-400 hover:text-gray-600 rounded-t-2xl'}`}>{tab}</button>
          ))}
          <span className="absolute z-10 bottom-[1px] h-[4px] rounded-full transition-all duration-500 ease-out" style={{ width: indicatorStyle.width * 0.5, left: indicatorStyle.left + (indicatorStyle.width - indicatorStyle.width * 0.5) / 2, backgroundColor: activeTab === 'Revenue' ? '#0f172a' : activeTab === 'Vehicle Types' ? '#2563eb' : activeTab === 'Peak Hours' ? '#16a34a' : '#9333ea' }} />
        </div>

        <div className={`bg-white rounded-xl rounded-t-none shadow-sm border border-gray-200 border-t-0 transition-all duration-700 ${isSyncing ? 'opacity-40 pointer-events-none' : ''}`}>
          <div className="p-8 pt-6">
            {activeTab === 'Revenue' && (
              <div>
                <div className="flex items-center justify-between mb-8">
                  <h2 className="text-2xl font-black text-slate-800 tracking-tight">Revenue Timeline</h2>
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-widest">
                    <div className="w-3 h-3 bg-blue-500 rounded-full"></div> Collection
                  </div>
                </div>
                <div className="overflow-x-auto pb-6 no-scrollbar">
                  <div style={{ minWidth: revenueData.length > 15 ? `${revenueData.length * 50}px` : '100%' }} className="h-72 flex items-end justify-between gap-3 px-2">
                    {revenueData.map((data, index) => (
                      <div key={index} className="flex-1 flex flex-col items-center group">
                        <div className="w-full flex items-end justify-center relative" style={{ height: '220px' }}>
                          <div className="w-full bg-blue-500 rounded-t-xl transition-all group-hover:bg-blue-600 group-hover:shadow-lg group-hover:shadow-blue-200" style={{ height: `${(data.revenue / maxRevenue) * 100}%` }} />
                          <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[10px] font-bold px-3 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-all scale-75 group-hover:scale-100 pointer-events-none shadow-xl z-20 whitespace-nowrap">
                            ₱{data.revenue.toLocaleString()}
                          </div>
                        </div>
                        <p className="text-[10px] font-black text-slate-400 mt-4 uppercase tracking-tighter">{formatDate(data.date)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'Peak Hours' && (
              <div>
                <h2 className="text-2xl font-black text-slate-800 tracking-tight mb-8">Hourly Traffic Density</h2>
                <div className="h-96 bg-slate-50 rounded-[2rem] border border-slate-100 p-8"><Line data={peakHoursChartData} options={peakHoursOptions} /></div>
              </div>
            )}

            {activeTab === 'Vehicle Types' && (
              <div className="space-y-6">
                <h2 className="text-2xl font-black text-slate-800 tracking-tight mb-8">Revenue Contribution by Class</h2>
                <div className="h-96 flex items-center justify-center bg-slate-50 rounded-[2rem] border border-slate-100 p-8">
                  <Pie data={pieData} options={{ maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, font: { weight: 'bold' } } } } }} />
                </div>
              </div>
            )}

            {activeTab === 'Payment Methods' && (
              <div className="space-y-6">
                <h2 className="text-2xl font-black text-slate-800 tracking-tight mb-8">Transaction Channel Mix</h2>
                <div className="h-96 flex items-center justify-center bg-slate-50 rounded-[2rem] border border-slate-100 p-8">
                  <Pie data={paymentPieData} options={{ maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, font: { weight: 'bold' } } } } }} />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      <style>{` .no-scrollbar::-webkit-scrollbar { display: none; } `}</style>
    </Layout>
  );
};

export default Reports;