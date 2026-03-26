import { useState, useEffect, useCallback } from "react";
import Layout from "../../components/Layout";
import PageWrapper from "../../components/PageWrapper";
import { Wallet, CreditCard, Banknote, FileText } from "lucide-react";
import { motion } from "framer-motion";
import CreateInvoiceModal from "./CreateInvoiceModal";
import CreatePaymentModal from "./CreatePaymentModal";

// Import shadcn pagination components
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
  remaining_balance?: number | string; // Added for the new route
  invoice_status?: string;
}

const Financials = () => {
  const [view, setView] = useState<"overview" | "invoices">("overview");
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [ShowPaymentModal, setShowPaymentModal] = useState(false);
  const [data, setData] = useState<FinancialRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // Pagination States
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [summary, setSummary] = useState({
    totalRevenue: 0,
    cashCollected: 0,
    digitalPayments: 0,
    unpaidInvoices: 0,
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    const token = sessionStorage.getItem("token");
    // Updated baseEndpoint to use the new standalone route for the invoices tab
    const baseEndpoint =
      view === "overview"
        ? "/api/financial/"
        : "/api/financial/invoices-standalone";
    const endpoint = `${baseEndpoint}?page=${currentPage}&limit=10`;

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
  }, [view, currentPage]);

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
  }, [view]);

  const handleUpdateSuccess = () => setRefreshKey((prev) => prev + 1);

  const stats = [
    {
      label: "Total Revenue",
      value: `₱${summary.totalRevenue.toLocaleString("en-PH", { minimumFractionDigits: 2 })}`,
      icon: Wallet,
      color: "bg-blue-500",
    },
    {
      label: "Cash Collected",
      value: `₱${summary.cashCollected.toLocaleString("en-PH", { minimumFractionDigits: 2 })}`,
      icon: Banknote,
      color: "bg-emerald-500",
    },
    {
      label: "Digital Payments",
      value: `₱${summary.digitalPayments.toLocaleString("en-PH", { minimumFractionDigits: 2 })}`,
      icon: CreditCard,
      color: "bg-purple-500",
    },
    {
      label: "Unpaid Invoices",
      value: summary.unpaidInvoices.toString(),
      icon: FileText,
      color: "bg-amber-500",
    },
  ];

  return (
    <Layout>
      <PageWrapper>
        <div className="w-full pb-12">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-10 gap-4">
            <div className="hidden md:block" aria-hidden="true" />

            <div className="flex gap-3 flex-wrap ml-auto">
              <button
                onClick={() => setShowPaymentModal(true)}
                className="px-6 py-2.5 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 shadow-md transition-all active:scale-95"
              >
                New Payment
              </button>
              <button
                onClick={() => setShowInvoiceModal(true)}
                className="px-6 py-2.5 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 shadow-md transition-all active:scale-95"
              >
                New Invoice +
              </button>
            </div>
          </div>

          {/* Stats Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
            {stats.map((stat, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-200 relative overflow-hidden"
              >
                <div
                  className={`absolute top-0 right-0 w-24 h-24 ${stat.color} opacity-5 rounded-bl-full -mr-6 -mt-6`}
                />
                <div
                  className={`p-3 ${stat.color} text-white rounded-2xl w-fit mb-4`}
                >
                  <stat.icon size={24} />
                </div>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                  {stat.label}
                </p>
                <h3 className="text-2xl font-black text-slate-900 mt-1">
                  {stat.value}
                </h3>
              </motion.div>
            ))}
          </div>

          {/* Main Table Card */}
          <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex flex-col md:flex-row justify-between items-center gap-4">
              <div className="flex p-1 bg-slate-200/50 rounded-xl w-full md:w-fit">
                <button
                  onClick={() => setView("overview")}
                  className={`flex-1 md:flex-none px-6 py-2 rounded-lg font-bold text-sm transition-all ${view === "overview" ? "bg-white text-blue-600 shadow-sm" : "text-slate-500"}`}
                >
                  Recent Payments
                </button>
                <button
                  onClick={() => setView("invoices")}
                  className={`flex-1 md:flex-none px-6 py-2 rounded-lg font-bold text-sm transition-all ${view === "invoices" ? "bg-white text-blue-600 shadow-sm" : "text-slate-500"}`}
                >
                  Tenant Invoices
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              {loading ? (
                <div className="p-16 text-center text-slate-500 italic">
                  Synchronizing financial records...
                </div>
              ) : (
                <>
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-white border-b border-slate-100">
                      <tr>
                        <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
                          {view === "overview"
                            ? "Transaction Info"
                            : "Invoice / Tenant"}
                        </th>
                        {view === "overview" && (
                          <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
                            Type
                          </th>
                        )}
                        <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
                          Method
                        </th>
                        {view === "invoices" && (
                          <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
                            Status
                          </th>
                        )}
                        <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
                          Amount
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {data.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="py-20 text-center text-slate-400"
                          >
                            No records found.
                          </td>
                        </tr>
                      ) : (
                        data.map((item, index) => (
                          <tr
                            key={index}
                            className="hover:bg-slate-50/50 transition-colors"
                          >
                            <td className="px-8 py-6">
                              <div className="flex flex-col">
                                <span className="font-bold text-slate-900">
                                  {view === "overview"
                                    ? item.plate_number ||
                                      item.tenant_name ||
                                      "General"
                                    : item.tenant_name}
                                </span>
                                <span className="text-xs text-slate-400 font-medium">
                                  {view === "overview"
                                    ? item.paid_at
                                      ? new Date(item.paid_at).toLocaleString(
                                          "en-PH",
                                          {
                                            dateStyle: "medium",
                                            timeStyle: "short",
                                          },
                                        )
                                      : "—"
                                    : item.billing_period
                                      ? new Date(
                                          item.billing_period,
                                        ).toLocaleDateString("en-PH", {
                                          month: "long",
                                          year: "numeric",
                                        })
                                      : "—"}
                                </span>
                              </div>
                            </td>
                            {view === "overview" && (
                              <td className="px-8 py-6">
                                <span
                                  className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-tighter ${item.session_id ? "bg-purple-50 text-purple-600" : "bg-blue-50 text-blue-600"}`}
                                >
                                  {item.session_id
                                    ? "Parking Session"
                                    : "Tenant Invoice"}
                                </span>
                              </td>
                            )}
                            <td className="px-8 py-6">
                              <span className="px-3 py-1 bg-slate-100 rounded-lg text-xs font-bold text-slate-600 uppercase">
                                {item.payment_method || "—"}
                              </span>
                            </td>
                            {view === "invoices" && (
                              <td className="px-8 py-6">
                                <span
                                  className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-tighter ${
                                    item.invoice_status === "Paid"
                                      ? "bg-emerald-50 text-emerald-600"
                                      : item.invoice_status === "Overdue"
                                        ? "bg-rose-50 text-rose-600"
                                        : "bg-amber-50 text-amber-600"
                                  }`}
                                >
                                  {item.invoice_status || "Unpaid"}
                                </span>
                              </td>
                            )}
                            <td className="px-8 py-6">
                              <span className="font-black text-slate-900 text-lg">
                                ₱
                                {Number(
                                  view === "overview"
                                    ? item.amount_paid
                                    : (item.remaining_balance ??
                                        item.amount_due ??
                                        0),
                                ).toLocaleString("en-PH", {
                                  minimumFractionDigits: 2,
                                })}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>

                  {/* shadcn Pagination UI */}
                  <div className="p-6 border-t border-slate-100 bg-slate-50/30">
                    <Pagination>
                      <PaginationContent>
                        <PaginationItem>
                          <PaginationPrevious
                            href="#"
                            onClick={(e) => {
                              e.preventDefault();
                              if (currentPage > 1) setCurrentPage((p) => p - 1);
                            }}
                            className={
                              currentPage === 1
                                ? "pointer-events-none opacity-50"
                                : "cursor-pointer"
                            }
                          />
                        </PaginationItem>

                        {[...Array(totalPages)].map((_, i) => (
                          <PaginationItem key={i}>
                            <PaginationLink
                              href="#"
                              isActive={currentPage === i + 1}
                              onClick={(e) => {
                                e.preventDefault();
                                setCurrentPage(i + 1);
                              }}
                              className="cursor-pointer"
                            >
                              {i + 1}
                            </PaginationLink>
                          </PaginationItem>
                        ))}

                        <PaginationItem>
                          <PaginationNext
                            href="#"
                            onClick={(e) => {
                              e.preventDefault();
                              if (currentPage < totalPages)
                                setCurrentPage((p) => p + 1);
                            }}
                            className={
                              currentPage === totalPages
                                ? "pointer-events-none opacity-50"
                                : "cursor-pointer"
                            }
                          />
                        </PaginationItem>
                      </PaginationContent>
                    </Pagination>
                  </div>
                </>
              )}
            </div>
          </div>
          <CreateInvoiceModal
            isOpen={showInvoiceModal}
            onClose={() => setShowInvoiceModal(false)}
            onSuccess={handleUpdateSuccess}
          />
          <CreatePaymentModal
            isOpen={ShowPaymentModal}
            onClose={() => setShowPaymentModal(false)}
            onSuccess={handleUpdateSuccess}
          />
        </div>
      </PageWrapper>
    </Layout>
  );
};

export default Financials;
