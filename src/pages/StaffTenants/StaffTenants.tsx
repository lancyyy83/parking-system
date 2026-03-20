import { useState } from 'react';
import Layout from '../../components/Layout';
import PageWrapper from '../../components/PageWrapper';
import { 
  Users, Building2, Plus, Search, FileText, 
  ShieldCheck, MoreVertical, Calendar, Clock, DollarSign 
} from 'lucide-react';
import { motion } from 'framer-motion';

const StaffTenants = () => {
  // Now supports three tabs
  const [activeTab, setActiveTab] = useState<'staff' | 'tenants' | 'contracts'>('staff');
  const [searchQuery, setSearchQuery] = useState('');

  return (
    <Layout>
      <PageWrapper>
        <div className="w-full max-w-7xl mx-auto pb-12">
          
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
            <div>
              <h1 className="text-3xl font-black text-slate-900 tracking-tight">Organization Hub</h1>
              <p className="text-slate-500 font-medium">Manage hospital departments, staff permits, and lease agreements.</p>
            </div>
            <button className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg">
              <Plus size={20} /> New {activeTab.slice(0, -1)}
            </button>
          </div>

          {/* Navigation Tabs */}
          <div className="flex gap-1 bg-slate-100 p-1.5 rounded-2xl w-fit mb-8 border border-slate-200">
            <button 
              onClick={() => setActiveTab('staff')}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm transition-all ${activeTab === 'staff' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              <Users size={18} /> Staff
            </button>
            <button 
              onClick={() => setActiveTab('tenants')}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm transition-all ${activeTab === 'tenants' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              <Building2 size={18} /> Tenants
            </button>
            <button 
              onClick={() => setActiveTab('contracts')}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm transition-all ${activeTab === 'contracts' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              <FileText size={18} /> Contracts
            </button>
          </div>

          {/* Search Bar */}
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 mb-6">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
              <input 
                type="text" 
                placeholder={`Search ${activeTab}...`} 
                className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600/20 outline-none transition-all font-medium"
              />
            </div>
          </div>

          {/* Table Container */}
          <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  {activeTab === 'contracts' ? (
                    <>
                      <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Tenant / Dept</th>
                      <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Monthly Rate</th>
                      <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Allocation</th>
                      <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Status</th>
                    </>
                  ) : (
                    <>
                      <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Name / Entity</th>
                      <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">{activeTab === 'staff' ? 'Plate' : 'Email'}</th>
                      <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Verification</th>
                      <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Actions</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeTab === 'contracts' ? (
                  // CONTRACTS VIEW
                  [1, 2].map((item) => (
                    <tr key={item} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg"><FileText size={20}/></div>
                          <div>
                            <p className="font-bold text-slate-900">NKTI Dialysis Center</p>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter">Expires: Dec 2026</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-5 font-black text-slate-700">₱15,000.00</td>
                      <td className="px-6 py-5 text-sm font-bold text-slate-500">10 Dedicated Slots</td>
                      <td className="px-6 py-5">
                        <span className="px-3 py-1 bg-emerald-50 text-emerald-600 text-[10px] font-black rounded-full uppercase">Active</span>
                      </td>
                    </tr>
                  ))
                ) : (
                  // STAFF / TENANTS VIEW (Standard Table)
                  [1, 2, 3].map((item) => (
                    <tr key={item} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-5 font-bold text-slate-900">{activeTab === 'staff' ? 'Dr. Smith' : 'Laboratory A'}</td>
                      <td className="px-6 py-5 font-mono font-bold text-slate-500 uppercase">{activeTab === 'staff' ? 'ABC 123' : 'lab@nkti.gov'}</td>
                      <td className="px-6 py-5"><ShieldCheck className="text-emerald-500" size={18}/></td>
                      <td className="px-6 py-5"><MoreVertical className="text-slate-300" size={20}/></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </PageWrapper>
    </Layout>
  );
};

export default StaffTenants;