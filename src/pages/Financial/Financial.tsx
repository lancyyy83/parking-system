import { useState, useEffect, useCallback } from "react";
import Layout from "../../components/Layout";
import PageWrapper from "../../components/PageWrapper";
import { 
  Wallet, 
  CreditCard, 
  Banknote, 
  FileText, 
  Search, 
  Download, 
  Filter,
  History,
  X,
  Loader2
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import CreateInvoiceModal from "./CreateInvoiceModal";
import CreatePaymentModal from "./CreatePaymentModal";

import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "../../components/ui/pagination";

interface FinancialRecord {
  plate_number?: string;
  paid_at?: string;
  payment_method?: string;
  amount_paid?: number | string;
  invoice_id?: number | null;
  session_id?: number | null;
  tenant_name?: string;
  billing_period?: string;
  amount_due?: number | string;
  remaining_balance?: number | string;
  invoice_status?: string;
}

interface PaymentHistory {
  payment_id: number;
  amount_paid: string | number;
  payment_method: string;
  transaction_reference: string | null;
  paid_at: string;
}

const PaymentHistoryModal = ({ invoiceId, tenantName, onClose }: { invoiceId: number | null, tenantName: string, onClose: () => void }) => {
  const [history, setHistory] = useState<PaymentHistory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!invoiceId) return;
    const fetchHistory = async () => {
      setLoading(true);
      try {
        const token = sessionStorage.getItem("token");
        const res = await fetch(`/api/financial/invoices-standalone/${invoiceId}/history`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        if (data.success) setHistory(data.data);
      } catch (err) {
        console.error("Failed to load history");
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, [invoiceId]);

  if (!invoiceId) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden border border-slate-200">
        <div className="bg-slate-50 p-6 border-b border-slate-200 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-black text-slate-800 flex items-center gap-2">
              <History size={20} className="text-blue-600" /> Payment Ledger
            </h2>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mt-1">Invoice #{invoiceId} • {tenantName}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full text-slate-400 transition-colors">
            <X size={24} />
          </button>
        </div>

        <div className="p-6 max-h-[60vh] overflow-y-auto">
          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="animate-spin text-blue-500" size={32} /></div>
          ) : history.length === 0 ? (
            <div className="text-center py-12 text-slate-500 italic font-medium">No payments have been recorded for this invoice yet.</div>
          ) : (
            <div className="space-y-3">
              {history.map((payment) => (
                <div key={payment.payment_id} className="flex flex-col sm:flex-row sm:items-center justify-between bg-white border border-slate-100 p-4 rounded-2xl shadow-sm hover:border-blue-100 transition-colors gap-4">
                  <div>
                    <p className="font-bold text-slate-800 text-sm">
                      {new Date(payment.paid_at).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" })}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="px-2 py-0.5 bg-slate-100 rounded text-[10px] font-black uppercase text-slate-600">
                        {payment.payment_method}
                      </span>
                      {payment.transaction_reference && (
                        <span className="text-xs text-slate-400 font-mono">Ref: {payment.transaction_reference}</span>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-black uppercase text-emerald-600 tracking-widest block mb-0.5">Amount Paid</span>
                    <span className="text-xl font-black text-slate-900">
                      ₱{Number(payment.amount_paid).toLocaleString("en-PH", { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const Financials = () => {
  const [view, setView] = useState<"overview" | "invoices">("overview");
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [ShowPaymentModal, setShowPaymentModal] = useState(false);
  const [data, setData] = useState<FinancialRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshKey, setRefreshKey] = useState(0);

  const [historyInvoiceId, setHistoryInvoiceId] = useState<number | null>(null);
  const [historyTenantName, setHistoryTenantName] = useState("");

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [summary, setSummary] = useState({
    totalRevenue: 0,
    cashCollected: 0,
    digitalPayments: 0,
    unpaidInvoices: 0,
  });

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setCurrentPage(1); 
    }, 500);
    return () => clearTimeout(handler);
  }, [searchInput]);

  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const token = sessionStorage.getItem("token");
    const baseEndpoint = view === "overview" ? "/api/financial/" : "/api/financial/invoices-standalone";
    
    const endpoint = `${baseEndpoint}?page=${currentPage}&limit=10&search=${encodeURIComponent(debouncedSearch)}&status=${encodeURIComponent(statusFilter)}`;

    try {
      const response = await fetch(endpoint, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const result = await response.json();
      if (response.ok && result.success) {
        setData(Array.isArray(result.data) ? result.data : []);
        setTotalPages(result.pagination?.totalPages || 1);
      } else {
        setData([]);
      }
    } catch (err) {
      console.error("Fetch Error:", err);
      setData([]);
    } finally {
      setLoading(false);
    }
  }, [view, currentPage, debouncedSearch, statusFilter]);

  const fetchSummary = useCallback(async () => {
    const token = sessionStorage.getItem("token");
    try {
      const res = await fetch("/api/financial/summary", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const statsData = await res.json();
        setSummary({
          totalRevenue: statsData.totalRevenue || 0,
          cashCollected: statsData.cashCollected || 0,
          digitalPayments: statsData.digitalPayments || 0,
          unpaidInvoices: statsData.pendingInvoices || 0,
        });
      }
    } catch (err) {
      console.error("Summary error:", err);
    }
  }, []);

  useEffect(() => {
    fetchData();
    fetchSummary();
  }, [fetchData, fetchSummary, refreshKey]);

  useEffect(() => {
    setCurrentPage(1);
    setSearchInput("");
    setStatusFilter("All");
  }, [view]);

  const handleUpdateSuccess = () => setRefreshKey((prev) => prev + 1);

  const exportToCSV = () => {
    if (data.length === 0) return;

    let headers = "";
    let csvContent = "";

    if (view === "overview") {
      headers = "Transaction Info,Date,Type,Method,Amount Paid\n";
      csvContent = data.map(item => {
        const info = `"${item.plate_number || item.tenant_name || 'General'}"`;
        const date = `"${item.paid_at ? new Date(item.paid_at).toLocaleString('en-PH') : ''}"`;
        const type = `"${item.session_id ? 'Parking Session' : 'Tenant Invoice'}"`;
        const method = `"${item.payment_method || ''}"`;
        const amount = `"${Number(item.amount_paid || 0).toFixed(2)}"`;
        return `${info},${date},${type},${method},${amount}`;
      }).join("\n");
    } else {
      headers = "Tenant,Billing Period,Status,Total Due,Total Paid,Remaining Balance\n";
      csvContent = data.map(item => {
        const tenant = `"${item.tenant_name || ''}"`;
        const period = `"${item.billing_period ? new Date(item.billing_period).toLocaleDateString('en-PH', { month: 'long', year: 'numeric' }) : ''}"`;
        const status = `"${item.invoice_status || 'Unpaid'}"`;
        const due = `"${Number(item.amount_due || 0).toFixed(2)}"`;
        const paid = `"${Number(item.amount_paid || 0).toFixed(2)}"`;
        const balance = `"${Number(item.remaining_balance ?? item.amount_due ?? 0).toFixed(2)}"`;
        return `${tenant},${period},${status},${due},${paid},${balance}`;
      }).join("\n");
    }

    const blob = new Blob([headers + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `Financial_Report_${view}_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const stats = [
    { label: "Total Revenue", value: `₱${summary.totalRevenue.toLocaleString("en-PH", { minimumFractionDigits: 2 })}`, icon: Wallet, color: "bg-blue-500" },
    { label: "Cash Collected", value: `₱${summary.cashCollected.toLocaleString("en-PH", { minimumFractionDigits: 2 })}`, icon: Banknote, color: "bg-emerald-500" },
    { label: "Digital Payments", value: `₱${summary.digitalPayments.toLocaleString("en-PH", { minimumFractionDigits: 2 })}`, icon: CreditCard, color: "bg-purple-500" },
    { label: "Unpaid Invoices", value: summary.unpaidInvoices.toString(), icon: FileText, color: "bg-amber-500" },
  ];

  const SkeletonRow = () => (
    <tr className="animate-pulse border-b border-slate-50">
      <td className="px-8 py-6">
        <div className="h-4 bg-slate-200 rounded w-32 mb-2"></div>
        <div className="h-3 bg-slate-100 rounded w-24"></div>
      </td>
      <td className="px-8 py-6"><div className="h-6 bg-slate-200 rounded-lg w-24"></div></td>
      {view === "overview" && <td className="px-8 py-6"><div className="h-6 bg-slate-100 rounded-lg w-20"></div></td>}
      <td className="px-8 py-6 flex justify-end">
        {view === "overview" ? <div className="h-6 bg-slate-200 rounded w-24"></div> : <div className="h-16 bg-slate-100 rounded-xl w-full max-w-sm"></div>}
      </td>
    </tr>
  );

  return (
    <Layout>
      <PageWrapper>
        <div className="w-full pb-12">
          
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-10 gap-4">
            <div className="hidden md:block" aria-hidden="true" />
            <div className="flex gap-3 flex-wrap ml-auto">
              <button onClick={() => setShowPaymentModal(true)} className="px-6 py-2.5 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 shadow-md transition-all active:scale-95">New Payment</button>
              <button onClick={() => setShowInvoiceModal(true)} className="px-6 py-2.5 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 shadow-md transition-all active:scale-95">New Invoice +</button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
            {stats.map((stat, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }} className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-200 relative overflow-hidden">
                <div className={`absolute top-0 right-0 w-24 h-24 ${stat.color} opacity-5 rounded-bl-full -mr-6 -mt-6`} />
                <div className={`p-3 ${stat.color} text-white rounded-2xl w-fit mb-4`}><stat.icon size={24} /></div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{stat.label}</p>
                <h3 className="text-2xl font-black text-slate-900 mt-1">{stat.value}</h3>
              </motion.div>
            ))}
          </div>

          <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200 overflow-hidden">
            
            <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
              <div className="flex p-1 bg-slate-200/50 rounded-xl w-full lg:w-fit shrink-0">
                <button onClick={() => setView("overview")} className={`flex-1 lg:flex-none px-6 py-2 rounded-lg font-bold text-sm transition-all ${view === "overview" ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>Recent Payments</button>
                <button onClick={() => setView("invoices")} className={`flex-1 lg:flex-none px-6 py-2 rounded-lg font-bold text-sm transition-all ${view === "invoices" ? "bg-white text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>Tenant Invoices</button>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-3 w-full lg:w-auto">
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input type="text" placeholder={`Search ${view === 'overview' ? 'plate or tenant' : 'tenant name'}...`} value={searchInput} onChange={(e) => setSearchInput(e.target.value)} className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"/>
                </div>
                
                {view === 'invoices' && (
                  <div className="relative w-full sm:w-40 shrink-0">
                    <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium focus:border-blue-500 outline-none appearance-none cursor-pointer">
                      <option value="All">All Statuses</option>
                      <option value="Unpaid">Unpaid</option>
                      <option value="Partially Paid">Partially Paid</option>
                      <option value="Paid">Paid</option>
                      <option value="Overdue">Overdue</option>
                    </select>
                  </div>
                )}

                <button onClick={exportToCSV} className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl text-sm font-bold hover:bg-slate-50 hover:text-blue-600 transition-colors shrink-0 shadow-sm">
                  <Download size={18} /> Export
                </button>
              </div>
            </div>

            <div className="overflow-x-auto min-h-[400px]">
              <table className="w-full text-left border-collapse min-w-[800px]">
                <thead className="bg-white border-b border-slate-100">
                  <tr>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
                      {view === "overview" ? "Transaction Info" : "Invoice / Tenant"}
                    </th>
                    {view === "overview" && (
                      <>
                        <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Type</th>
                        <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Method</th>
                      </>
                    )}
                    {view === "invoices" && (
                      <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Status</th>
                    )}
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 text-right">
                      {view === "overview" ? "Amount Paid" : "Financial Details"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {loading ? (
                    [...Array(5)].map((_, i) => <SkeletonRow key={i} />)
                  ) : data.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-24 text-center">
                        <div className="flex flex-col items-center justify-center">
                          <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4"><FileText size={32} className="text-slate-300" /></div>
                          <h3 className="text-lg font-bold text-slate-700 mb-1">No records found</h3>
                          <p className="text-sm text-slate-500">
                            {searchInput || statusFilter !== "All" 
                              ? "Try adjusting your search or filters." 
                              : "You're all caught up! There are no records here."}
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    data.map((item, index) => (
                      <tr key={index} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-8 py-6">
                          <div className="flex flex-col">
                            <span className="font-bold text-slate-900">
                              {view === "overview" ? item.plate_number || item.tenant_name || "General" : item.tenant_name}
                            </span>
                            <span className="text-xs text-slate-400 font-medium mt-0.5">
                              {view === "overview"
                                ? item.paid_at ? new Date(item.paid_at).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" }) : "—"
                                : item.billing_period ? new Date(item.billing_period).toLocaleDateString("en-PH", { month: "long", year: "numeric" }) : "—"}
                            </span>
                          </div>
                        </td>

                        {view === "overview" && (
                          <>
                            <td className="px-8 py-6">
                              <span className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-tighter ${item.session_id ? "bg-purple-50 text-purple-600" : "bg-blue-50 text-blue-600"}`}>
                                {item.session_id ? "Parking Session" : "Tenant Invoice"}
                              </span>
                            </td>
                            <td className="px-8 py-6">
                              <span className="px-3 py-1 bg-slate-100 rounded-lg text-xs font-bold text-slate-600 uppercase">{item.payment_method || "—"}</span>
                            </td>
                          </>
                        )}

                        {view === "invoices" && (
                          <td className="px-8 py-6">
                            <span className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-tighter ${
                              item.invoice_status === "Paid" ? "bg-emerald-50 text-emerald-600" 
                              : item.invoice_status === "Overdue" ? "bg-rose-50 text-rose-600" 
                              : item.invoice_status === "Partially Paid" ? "bg-amber-50 text-amber-600"
                              : "bg-slate-100 text-slate-600"
                            }`}>
                              {item.invoice_status || "Unpaid"}
                            </span>
                          </td>
                        )}

                        <td className="px-8 py-6">
                          <div className="flex justify-end">
                            {view === "overview" ? (
                              <span className="font-black text-slate-900 text-lg">₱{Number(item.amount_paid || 0).toLocaleString("en-PH", { minimumFractionDigits: 2 })}</span>
                            ) : (
                              <div className="flex flex-col items-end">
                                <div className="flex items-center gap-5 sm:gap-8 bg-slate-50 border border-slate-100 px-5 py-3 rounded-2xl w-fit">
                                  <div className="flex flex-col text-right">
                                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Total Due</span>
                                    <span className="font-bold text-slate-700 text-sm">₱{Number(item.amount_due || 0).toLocaleString("en-PH", { minimumFractionDigits: 2 })}</span>
                                  </div>
                                  <div className="w-px h-8 bg-slate-200"></div>
                                  <div className="flex flex-col text-right">
                                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Paid</span>
                                    <span className="font-bold text-emerald-600 text-sm">₱{Number(item.amount_paid || 0).toLocaleString("en-PH", { minimumFractionDigits: 2 })}</span>
                                  </div>
                                  <div className="w-px h-8 bg-slate-200"></div>
                                  <div className="flex flex-col text-right">
                                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Balance</span>
                                    <span className={`font-black text-base ${Number(item.remaining_balance ?? item.amount_due ?? 0) > 0 ? "text-rose-600" : "text-slate-300"}`}>
                                      ₱{Number(item.remaining_balance ?? item.amount_due ?? 0).toLocaleString("en-PH", { minimumFractionDigits: 2 })}
                                    </span>
                                  </div>
                                </div>
                                <button 
                                  onClick={() => {
                                    setHistoryInvoiceId(item.invoice_id || null);
                                    setHistoryTenantName(item.tenant_name || "");
                                  }}
                                  className="mt-2 text-[10px] font-bold text-blue-500 hover:text-blue-700 flex items-center gap-1 transition-colors pr-2"
                                >
                                  <History size={12} /> View Payment History
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>

              {!loading && data.length > 0 && (
                <div className="p-6 border-t border-slate-100 bg-slate-50/30">
                  <Pagination>
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious href="#" onClick={(e) => { e.preventDefault(); if (currentPage > 1) setCurrentPage((p) => p - 1); }} className={currentPage === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"} />
                      </PaginationItem>
                      {[...Array(totalPages)].map((_, i) => (
                        <PaginationItem key={i}>
                          <PaginationLink href="#" isActive={currentPage === i + 1} onClick={(e) => { e.preventDefault(); setCurrentPage(i + 1); }} className="cursor-pointer">
                            {i + 1}
                          </PaginationLink>
                        </PaginationItem>
                      ))}
                      <PaginationItem>
                        <PaginationNext href="#" onClick={(e) => { e.preventDefault(); if (currentPage < totalPages) setCurrentPage((p) => p + 1); }} className={currentPage === totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"} />
                      </PaginationItem>
                    </PaginationContent>
                  </Pagination>
                </div>
              )}
            </div>
          </div>
          
          <CreateInvoiceModal isOpen={showInvoiceModal} onClose={() => setShowInvoiceModal(false)} onSuccess={handleUpdateSuccess} />
          <CreatePaymentModal isOpen={ShowPaymentModal} onClose={() => setShowPaymentModal(false)} onSuccess={handleUpdateSuccess} />
          
          <AnimatePresence>
            {historyInvoiceId && (
              <PaymentHistoryModal 
                invoiceId={historyInvoiceId} 
                tenantName={historyTenantName} 
                onClose={() => setHistoryInvoiceId(null)} 
              />
            )}
          </AnimatePresence>

        </div>
      </PageWrapper>
    </Layout>
  );
};

export default Financials;