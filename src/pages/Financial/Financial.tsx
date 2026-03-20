import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import PageWrapper from '../../components/PageWrapper';
import { 
  Wallet, 
  CreditCard, 
  Banknote, 
  FileText, 
  Download, 
  Filter, 
  Calendar,
} from 'lucide-react';
import { motion } from 'framer-motion';
interface Payment {
  plate_number?: string;
  paid_at?: string;
  payment_method?: string;
  amount_paid?: number | string;
}
const Financials = () => {
  const [view, setView] = useState<'overview' | 'invoices'>('overview');
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch only when in 'overview' (Recent Payments) tab
  useEffect(() => {
  if (view !== 'overview') return;

  const fetchPayments = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/financial/');

      // 1. Try to parse the JSON even if the response isn't "ok" 
      // to see if the server sent a specific error message.
      const data = await response.json();

      if (!response.ok) {
        // Handle specific HTTP status codes
        if (response.status === 404) {
          throw new Error("Financial records endpoint not found (404).");
        }
        if (response.status === 500) {
          throw new Error("Server error (500). Please contact support.");
        }
        // Fallback for other status codes using the message from the API if it exists
        throw new Error(data.message || `Error: ${response.status} ${response.statusText}`);
      }

      // 2. Handle the "Empty" success case
      if (data.message === "NO Data Found") {
        setPayments([]);
      } else {
        // Ensure we actually got an array
        setPayments(Array.isArray(data) ? data : []);
      }
    } catch (err: any) {
      console.error('Detailed Fetch Error:', err);
      
      // 3. Differentiate between Network errors and API errors
      if (err.message.includes('Failed to fetch')) {
        setError('Network error: Please check your internet connection.');
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  fetchPayments();
}, [view]); // re-fetch when switching to overview tab

  // Sample stats (kept as placeholder)
  const stats = [
    { label: 'Total Revenue', value: '₱124,500.00', trend: '+12%', icon: Wallet, color: 'bg-blue-500' },
    { label: 'Cash Collected', value: '₱82,200.00', trend: '+5%', icon: Banknote, color: 'bg-emerald-500' },
    { label: 'Digital Payments', value: '₱42,300.00', trend: '+18%', icon: CreditCard, color: 'bg-purple-500' },
    { label: 'Pending Invoices', value: '14', trend: '-2%', icon: FileText, color: 'bg-amber-500' },
  ];

  // Dummy data ONLY for Tenant Invoices tab (as requested)
  const dummyInvoices = [
    { description: 'Dialysis Center (Feb 2026)', method: 'Bank Transfer', amount: '12,000.00', date: 'Feb 15, 2026 • 14:30' },
    { description: 'Pharmacy Lease (Q1 2026)', method: 'Bank Transfer', amount: '45,000.00', date: 'Jan 10, 2026 • 10:15' },
    { description: 'Clinic Space B-03', method: 'Check', amount: '18,500.00', date: 'Mar 05, 2026 • 09:45' },
    { description: 'Optical Shop (Mar 2026)', method: 'Bank Transfer', amount: '22,000.00', date: 'Mar 01, 2026 • 16:20' },
    { description: 'Lab Services (Jan–Mar)', method: 'Cash', amount: '8,900.00', date: 'Feb 28, 2026 • 11:00' },
  ];

  return (
    <Layout>
      <PageWrapper>
        <div className="w-full pb-12">
          
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-10 gap-4">
            <div>
              <h1 className="text-3xl font-black text-slate-900 tracking-tight">Financial Control</h1>
              <p className="text-slate-500 font-medium">Revenue tracking, tenant billing, and payment auditing.</p>
            </div>
            <div className="flex gap-3">
              <button className="flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-200 rounded-xl font-bold text-slate-600 hover:bg-slate-50 transition-all shadow-sm">
                <Calendar size={18} /> Last 30 Days
              </button>
              <button className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition-all shadow-lg">
                <Download size={18} /> Export Report
              </button>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
            {stats.map((stat, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-200 relative overflow-hidden"
              >
                <div className={`absolute top-0 right-0 w-24 h-24 ${stat.color} opacity-5 rounded-bl-full -mr-6 -mt-6`}></div>
                <div className="flex items-center gap-4 mb-4">
                  <div className={`p-3 ${stat.color} text-white rounded-2xl shadow-lg shadow-blue-100`}>
                    <stat.icon size={24} />
                  </div>
                  <span className={`text-xs font-black px-2 py-1 rounded-lg ${stat.trend.startsWith('+') ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                    {stat.trend}
                  </span>
                </div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{stat.label}</p>
                <h3 className="text-2xl font-black text-slate-900 mt-1">{stat.value}</h3>
              </motion.div>
            ))}
          </div>

          {/* Main Content */}
          <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200 overflow-hidden">
            
            {/* Tabs + Filter */}
            <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex flex-col md:flex-row justify-between items-center gap-4">
              <div className="flex p-1 bg-slate-200/50 rounded-xl w-full md:w-fit">
                <button 
                  onClick={() => setView('overview')}
                  className={`flex-1 md:flex-none px-6 py-2 rounded-lg font-bold text-sm transition-all ${view === 'overview' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500'}`}
                >
                  Recent Payments
                </button>
                <button 
                  onClick={() => setView('invoices')}
                  className={`flex-1 md:flex-none px-6 py-2 rounded-lg font-bold text-sm transition-all ${view === 'invoices' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500'}`}
                >
                  Tenant Invoices
                </button>
              </div>
              <div className="flex gap-2 w-full md:w-auto">
                <button className="flex-1 md:flex-none px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-bold text-slate-600 flex items-center justify-center gap-2">
                  <Filter size={16}/> Filter
                </button>
              </div>
            </div>

            {/* Content based on active tab */}
            <div className="overflow-x-auto">
              {view === 'overview' ? (
                // ── Recent Payments ── real data or states
                loading ? (
                  <div className="p-16 text-center text-slate-500">
                    Loading recent payments...
                  </div>
                ) : error ? (
                  <div className="p-12 text-center text-red-600 font-medium">
                    {error}
                  </div>
                ) : payments.length === 0 ? (
                  <div className="px-8 py-16 text-center text-slate-400">
                    <div className="flex flex-col items-center gap-3">
                      <Wallet size={48} className="text-slate-300" />
                      <p className="text-lg font-medium">No payments found</p>
                      <p className="text-sm">Recent transactions will appear here</p>
                    </div>
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-white border-b border-slate-100">
                      <tr>
                        <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Transaction Info</th>
                        <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Method</th>
                        <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {payments.map((payment, index) => (
                        <tr key={index} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-8 py-6">
                            <div className="flex flex-col">
                              <span className="font-bold text-slate-900">
                                {payment.plate_number || '—'}
                              </span>
                              <span className="text-xs text-slate-400 font-medium">
                                {payment.paid_at 
                                  ? new Date(payment.paid_at).toLocaleString('en-PH', { 
                                      dateStyle: 'medium', 
                                      timeStyle: 'short' 
                                    })
                                  : '—'}
                              </span>
                            </div>
                          </td>
                          <td className="px-8 py-6">
                            <span className="px-3 py-1 bg-slate-100 rounded-lg text-xs font-bold text-slate-600 uppercase tracking-wider">
                              {payment.payment_method || '—'}
                            </span>
                          </td>
                          <td className="px-8 py-6">
                            <span className="font-black text-slate-900 text-lg">
                              ₱{Number(payment.amount_paid || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )
              ) : (
                // ── Tenant Invoices ── dummy data kept
                <table className="w-full text-left border-collapse">
                  <thead className="bg-white border-b border-slate-100">
                    <tr>
                      <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Invoice / Tenant</th>
                      <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Method</th>
                      <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {dummyInvoices.map((inv, index) => (
                      <tr key={index} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-8 py-6">
                          <div className="flex flex-col">
                            <span className="font-bold text-slate-900">{inv.description}</span>
                            <span className="text-xs text-slate-400 font-medium">{inv.date}</span>
                          </div>
                        </td>
                        <td className="px-8 py-6">
                          <span className="px-3 py-1 bg-slate-100 rounded-lg text-xs font-bold text-slate-600 uppercase tracking-wider">
                            {inv.method}
                          </span>
                        </td>
                        <td className="px-8 py-6">
                          <span className="font-black text-slate-900 text-lg">₱{inv.amount}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      </PageWrapper>
    </Layout>
  );
};

export default Financials;