import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import PageWrapper from '../../components/PageWrapper';
import { 
  Wallet, 
  TrendingUp, 
  CreditCard, 
  Banknote, 
  FileText, 
  Download, 
  Filter, 
  ArrowUpRight, 
  ArrowDownRight, 
  Calendar,
  CheckCircle2 // Make sure this is here!
} from 'lucide-react';
import { motion } from 'framer-motion';

const Financials = () => {
  const [view, setView] = useState<'overview' | 'invoices'>('overview');

  const stats = [
    { label: 'Total Revenue', value: '₱124,500.00', trend: '+12%', icon: Wallet, color: 'bg-blue-500' },
    { label: 'Cash Collected', value: '₱82,200.00', trend: '+5%', icon: Banknote, color: 'bg-emerald-500' },
    { label: 'Digital Payments', value: '₱42,300.00', trend: '+18%', icon: CreditCard, color: 'bg-purple-500' },
    { label: 'Pending Invoices', value: '14', trend: '-2%', icon: FileText, color: 'bg-amber-500' },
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

          {/* Stats Grid */}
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

          {/* Main Content Area */}
          <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200 overflow-hidden">
            
            {/* Toolbar */}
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
                <button className="flex-1 md:flex-none px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-bold text-slate-600 flex items-center justify-center gap-2"><Filter size={16}/> Filter</button>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-white border-b border-slate-100">
                  <tr>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Transaction Info</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Method</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Amount</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {[1, 2, 3, 4, 5].map((item) => (
                    <tr key={item} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-8 py-6">
                        <div className="flex flex-col">
                          <span className="font-bold text-slate-900">{view === 'overview' ? 'ABC-1234 (Slot C1-02)' : 'Dialysis Center (Feb 2026)'}</span>
                          <span className="text-xs text-slate-400 font-medium">Mar 20, 2026 • 09:14 AM</span>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <span className="px-3 py-1 bg-slate-100 rounded-lg text-xs font-bold text-slate-600 uppercase tracking-wider">
                          {view === 'overview' ? (item % 2 === 0 ? 'Gcash' : 'Cash') : 'Bank Transfer'}
                        </span>
                      </td>
                      <td className="px-8 py-6">
                        <span className="font-black text-slate-900 text-lg">₱{view === 'overview' ? '150.00' : '12,000.00'}</span>
                      </td>
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-1.5 text-emerald-600 font-bold text-sm">
                          <CheckCircle2 size={16} /> Paid
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </PageWrapper>
    </Layout>
  );
};

export default Financials;