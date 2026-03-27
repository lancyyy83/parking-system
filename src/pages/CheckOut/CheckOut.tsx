import { useState, useEffect, useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import Layout from "../../components/Layout";
import PageWrapper from "../../components/PageWrapper";
import {
  Search,
  Car,
  Clock,
  CreditCard,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Receipt,
  Tag,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Modal from "../../components/Modal";
import { motion, type Variants } from "framer-motion";
import ValidationModal from "./ValidationModal"; // ← Added this import

// --- Types & Constants ---
interface ParkedVehicleData {
  vehicleId: number;
  plateNumber: string;
  brand: string;
  model: string;
  vehicleType: string;
  spaceId: number;
  slot: string;
  sessionId: string;
  entryTime: string;
  baseRate: string;
  hourlyRate: string;
  overnightRate: string;
  isOverextended: boolean;
  isOvernight: boolean;
  // Validation Fields
  discount_type?: "Full_Waiver" | "Flat_Rate" | "Percentage" | null;
  discount_value?: string | number | null;
}

type TabType = "all" | "overextended" | "overnight";

const CHECKOUT_TABS: { id: TabType; label: string; icon: LucideIcon }[] = [
  { id: "all", label: "All Parked", icon: Car },
  { id: "overextended", label: "Over 4 Hrs", icon: Clock },
  { id: "overnight", label: "Overnight", icon: AlertTriangle },
];

const containerVariants: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.05 } },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 10, scale: 0.98 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring", stiffness: 200, damping: 20 },
  },
};

const parseServerDate = (dateString: string) => {
  let formattedString = dateString;
  if (!dateString.includes("Z") && !dateString.includes("+")) {
    formattedString = dateString.replace(" ", "T") + "Z";
  }
  return new Date(formattedString);
};

const CheckOut = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const [currentTime, setCurrentTime] = useState(new Date());
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showValidationModal, setShowValidationModal] = useState(false); // ← Added

  const [parkedVehicles, setParkedVehicles] = useState<ParkedVehicleData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedVehicle, setSelectedVehicle] =
    useState<ParkedVehicleData | null>(null);
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [activeTab, setActiveTab] = useState<TabType>("all");

  const API_BASE = "/api/checkout";

  const fetchParkedVehicles = useCallback(async () => {
    try {
      const token = sessionStorage.getItem("token");
      const response = await fetch(`${API_BASE}/parked-vehicles`, {
        headers: {
          Authorization: token ? `Bearer ${token}` : "",
          "Content-Type": "application/json",
        },
      });
      const data = await response.json();
      const vehiclesArray = Array.isArray(data) ? data : [];
      setParkedVehicles(vehiclesArray);

      const plateFromUrl = searchParams.get("plate");
      if (plateFromUrl && vehiclesArray.length > 0) {
        const autoSelect = vehiclesArray.find(
          (v: ParkedVehicleData) =>
            v.plateNumber.toLowerCase() === plateFromUrl.toLowerCase(),
        );
        if (autoSelect) {
          setSelectedVehicle(autoSelect);
          setSearchParams({}, { replace: true });
        }
      }
    } catch (error) {
      console.error("Error fetching vehicles:", error);
    } finally {
      setLoading(false);
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    fetchParkedVehicles();
  }, [fetchParkedVehicles]);

  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const filteredVehicles = useMemo(() => {
    return (parkedVehicles || []).filter((v) => {
      const matchesSearch =
        v.plateNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        v.slot.toLowerCase().includes(searchQuery.toLowerCase());
      if (activeTab === "overnight") return matchesSearch && v.isOvernight;
      if (activeTab === "overextended")
        return matchesSearch && v.isOverextended;
      return matchesSearch;
    });
  }, [parkedVehicles, searchQuery, activeTab]);

  const getFeeDetails = (vehicle: ParkedVehicleData | null) => {
    if (!vehicle || !vehicle.entryTime)
      return {
        base: 0,
        hourly: 0,
        penalty: 0,
        subtotal: 0,
        discount: 0,
        total: 0,
      };

    const start = parseServerDate(vehicle.entryTime).getTime();
    const diffMs = Math.max(0, currentTime.getTime() - start);
    const totalMinutes = Math.floor(diffMs / 60000);

    const baseFee = parseFloat(vehicle.baseRate) || 0;
    const hourlyRate = parseFloat(vehicle.hourlyRate) || 0;
    const overnightPenalty = parseFloat(vehicle.overnightRate) || 0;

    let hourlyFee = 0;
    if (totalMinutes > 240) {
      const excessMinutes = totalMinutes - 240;
      const billedHours = Math.ceil(excessMinutes / 60);
      hourlyFee = billedHours * hourlyRate;
    }

    const penaltyFee = vehicle.isOvernight ? overnightPenalty : 0;
    const subtotal = baseFee + hourlyFee + penaltyFee;

    // Discount Calculation
    let discountAmount = 0;
    if (vehicle.discount_type) {
      const dVal = parseFloat(String(vehicle.discount_value || 0));
      if (vehicle.discount_type === "Full_Waiver") {
        discountAmount = subtotal;
      } else if (vehicle.discount_type === "Flat_Rate") {
        discountAmount = Math.min(subtotal, dVal);
      } else if (vehicle.discount_type === "Percentage") {
        const factor = dVal > 1 ? dVal / 100 : dVal;
        discountAmount = subtotal * factor;
      }
    }

    return {
      base: baseFee,
      hourly: hourlyFee,
      penalty: penaltyFee,
      subtotal,
      discount: discountAmount,
      total: Math.max(0, subtotal - discountAmount),
    };
  };

  const calculateDuration = (entryTime: string) => {
    const start = parseServerDate(entryTime);
    const diff = Math.max(0, currentTime.getTime() - start.getTime());
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    return hours > 0 ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
  };

  const confirmCheckOut = async () => {
    if (!selectedVehicle) return;
    try {
      const token = sessionStorage.getItem("token");
      const response = await fetch(`${API_BASE}/process`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : "",
        },
        body: JSON.stringify({
          vehicleId: selectedVehicle.vehicleId,
          spaceId: selectedVehicle.spaceId,
          sessionId: selectedVehicle.sessionId,
          paymentMethod: paymentMethod,
        }),
      });

      if (response.ok) {
        setShowReceiptModal(false);
        setTimeout(() => {
          setShowSuccessModal(true);
          fetchParkedVehicles();
        }, 300);
      } else {
        const errorData = await response.json();
        alert(`Error: ${errorData.error || "Check-out failed"}`);
      }
    } catch (error) {
      console.error("Checkout Error:", error);
    }
  };

  // Added for refreshing after validation
  const refreshAfterValidation = () => {
    fetchParkedVehicles();
    if (selectedVehicle) {
      const updated = parkedVehicles.find(
        (v) => v.sessionId === selectedVehicle.sessionId,
      );
      if (updated) setSelectedVehicle(updated);
    }
  };

  const feeDetails = getFeeDetails(selectedVehicle);

  return (
    <Layout>
      <PageWrapper>
        <div className="w-full pb-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* --- LEFT COLUMN --- */}
            <div className="lg:col-span-7 xl:col-span-8 flex flex-col h-[calc(100vh-12rem)] min-h-[600px] bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="p-6 bg-slate-50 border-b border-slate-200 space-y-4">
                <div className="flex bg-slate-200/50 p-1 rounded-xl w-full max-w-md">
                  {CHECKOUT_TABS.map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-bold transition-all ${
                        activeTab === tab.id
                          ? "bg-white text-slate-900 shadow-sm"
                          : "text-slate-500 hover:text-slate-700 hover:bg-slate-200/50"
                      }`}
                    >
                      <tab.icon
                        size={16}
                        className={activeTab === tab.id ? "text-primary" : ""}
                      />
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="relative">
                  <Search
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                    size={20}
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by plate number or bay..."
                    className="w-full pl-12 pr-4 py-3.5 bg-white border-2 border-slate-200 rounded-xl focus:ring-0 focus:border-primary outline-none transition-colors uppercase placeholder:normal-case font-bold text-slate-800"
                  />
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50 custom-scroll">
                {loading ? (
                  <div className="h-full flex items-center justify-center text-slate-400 font-medium">
                    Loading active sessions...
                  </div>
                ) : filteredVehicles.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center">
                    <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                      <Car className="text-slate-300" size={32} />
                    </div>
                    <p className="text-slate-500 font-medium">
                      No vehicles match your search.
                    </p>
                  </div>
                ) : (
                  <motion.div
                    variants={containerVariants}
                    initial="hidden"
                    animate="visible"
                    className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2"
                  >
                    {filteredVehicles.map((vehicle) => {
                      const isSelected =
                        selectedVehicle?.sessionId === vehicle.sessionId;
                      let statusRing =
                        "border-slate-200 hover:border-slate-300 hover:bg-white bg-white";
                      if (isSelected)
                        statusRing =
                          "border-primary bg-blue-50/50 ring-2 ring-primary/20 shadow-md";
                      else if (vehicle.isOvernight)
                        statusRing =
                          "border-red-200 bg-red-50 hover:bg-red-100 hover:border-red-300";
                      else if (vehicle.isOverextended)
                        statusRing =
                          "border-amber-200 bg-amber-50 hover:bg-amber-100 hover:border-amber-300";

                      return (
                        <motion.div
                          key={vehicle.sessionId}
                          variants={itemVariants}
                          whileHover={{ scale: isSelected ? 1 : 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => setSelectedVehicle(vehicle)}
                          className={`p-5 rounded-2xl border-2 cursor-pointer transition-all ${statusRing}`}
                        >
                          <div className="flex justify-between items-start mb-3">
                            <span className="font-black font-mono text-xl text-slate-900 tracking-wider">
                              {vehicle.plateNumber}
                            </span>
                            <div className="flex gap-1.5">
                              {vehicle.discount_type && (
                                <Tag
                                  size={16}
                                  className="text-emerald-500 mt-1"
                                />
                              )}
                              <span
                                className={`text-xs font-black uppercase tracking-wider px-2.5 py-1 rounded-md ${isSelected ? "bg-primary text-white" : "bg-slate-100 text-slate-600"}`}
                              >
                                Bay {vehicle.slot}
                              </span>
                            </div>
                          </div>
                          <div className="flex justify-between items-end">
                            <div className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                              {vehicle.vehicleType}
                            </div>
                            <div
                              className={`flex items-center gap-1.5 text-sm font-bold ${vehicle.isOvernight ? "text-red-600" : vehicle.isOverextended ? "text-amber-600" : "text-slate-500"}`}
                            >
                              <Clock size={14} />{" "}
                              {calculateDuration(vehicle.entryTime)}
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </motion.div>
                )}
              </div>
            </div>

            {/* --- RIGHT COLUMN --- */}
            <div className="lg:col-span-5 xl:col-span-4 sticky top-8">
              {selectedVehicle ? (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-200 overflow-hidden"
                >
                  <div className="bg-slate-900 p-6 text-white text-center relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none"></div>
                    <Receipt className="mx-auto mb-2 text-primary" size={28} />
                    <h2 className="text-xl font-black uppercase tracking-widest">
                      Transaction
                    </h2>
                  </div>

                  <div className="p-6 space-y-6 bg-slate-50/50">
                    <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                      <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">
                          Plate Number
                        </p>
                        <p className="text-2xl font-black font-mono text-slate-900">
                          {selectedVehicle.plateNumber}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">
                          Assigned Bay
                        </p>
                        <p className="text-xl font-black text-primary">
                          {selectedVehicle.slot}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="flex justify-between text-sm font-medium text-slate-600">
                        <span>Duration</span>
                        <span className="font-bold text-slate-900">
                          {calculateDuration(selectedVehicle.entryTime)}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm font-medium text-slate-600">
                        <span>Base Rate (First 4 Hrs)</span>
                        <span className="font-bold text-slate-900">
                          ₱{feeDetails.base.toFixed(2)}
                        </span>
                      </div>
                      {feeDetails.hourly > 0 && (
                        <div className="flex justify-between text-sm font-medium text-slate-600">
                          <span>Hourly Extension</span>
                          <span className="font-bold text-slate-900">
                            ₱{feeDetails.hourly.toFixed(2)}
                          </span>
                        </div>
                      )}
                      {feeDetails.penalty > 0 && (
                        <div className="flex justify-between text-sm font-black text-red-500">
                          <span>Overnight Penalty</span>
                          <span>+₱{feeDetails.penalty.toFixed(2)}</span>
                        </div>
                      )}
                      {feeDetails.discount > 0 && (
                        <div className="flex justify-between text-sm font-black text-emerald-600 bg-emerald-50 p-2 rounded-lg border border-emerald-100">
                          <span className="flex items-center gap-1">
                            <ShieldCheck size={14} />
                            {selectedVehicle.discount_type?.replace("_", " ")}
                          </span>
                          <span>-₱{feeDetails.discount.toFixed(2)}</span>
                        </div>
                      )}
                    </div>

                    <div
                      className={`p-6 rounded-2xl text-center shadow-inner border-2 ${selectedVehicle.isOvernight ? "bg-red-50 border-red-100 text-red-600" : "bg-slate-900 border-slate-800 text-white"}`}
                    >
                      <p className="text-[10px] uppercase font-bold tracking-[0.2em] mb-1 opacity-70">
                        Amount Due
                      </p>
                      <h3 className="text-4xl font-black tracking-tighter">
                        ₱
                        {feeDetails.total.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </h3>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">
                        Tender Type
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {["Cash", "GCash", "PayMaya"].map((method) => (
                          <button
                            key={method}
                            onClick={() => setPaymentMethod(method)}
                            className={`py-3 rounded-xl border-2 font-bold text-sm transition-all ${paymentMethod === method ? "border-primary bg-blue-50 text-primary shadow-sm" : "border-slate-200 text-slate-500 hover:bg-white hover:border-slate-300"}`}
                          >
                            {method}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* NEW: Validation Button Added Here */}
                    <button
                      onClick={() => setShowValidationModal(true)}
                      className="w-full py-3.5 border-2 border-violet-200 hover:border-violet-400 hover:bg-violet-50 text-violet-700 rounded-xl font-bold flex items-center justify-center gap-2 transition-all"
                    >
                      <Tag size={18} />
                      Apply Validation / Waiver
                    </button>

                    <button
                      onClick={() => setShowReceiptModal(true)}
                      className="w-full py-4 bg-primary text-white rounded-xl font-black text-lg hover:bg-primary/90 transition-all flex items-center justify-center gap-2 shadow-lg shadow-primary/30"
                    >
                      <CreditCard size={20} /> Process Payment
                    </button>
                  </div>
                </motion.div>
              ) : (
                <div className="h-[600px] border-2 border-dashed border-slate-200 rounded-3xl flex flex-col items-center justify-center p-8 text-center bg-slate-50">
                  <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-sm border border-slate-200 mb-6">
                    <CreditCard className="text-slate-300" size={32} />
                  </div>
                  <h3 className="font-black text-xl text-slate-800 mb-2">
                    Awaiting Selection
                  </h3>
                  <p className="text-slate-500 text-sm max-w-[200px]">
                    Select a parked vehicle from the list to review charges.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* --- RECEIPT MODAL --- */}
        <Modal
          isOpen={showReceiptModal}
          onClose={() => setShowReceiptModal(false)}
          size="md"
        >
          <div className="text-left font-mono p-8 bg-white rounded-3xl border border-slate-200">
            <div className="text-center border-b-2 border-dashed border-slate-200 pb-6 mb-6">
              <h2 className="font-black text-2xl text-slate-900 tracking-tighter">
                PAYMENT RECEIPT
              </h2>
              <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-1">
                NKTI Parking Operations
              </p>
            </div>

            <div className="space-y-4 text-sm text-slate-600 mb-8">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-bold uppercase text-slate-400">
                  Plate Number
                </span>
                <span className="font-black text-lg text-slate-900">
                  {selectedVehicle?.plateNumber}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-bold uppercase text-slate-400">
                  Assigned Bay
                </span>
                <span className="font-bold text-primary">
                  {selectedVehicle?.slot || "N/A"}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-bold uppercase text-slate-400">
                  Tender
                </span>
                <span className="font-bold text-slate-800">
                  {paymentMethod}
                </span>
              </div>

              {feeDetails.discount > 0 && (
                <div className="flex justify-between items-center text-emerald-600 font-bold">
                  <span className="text-[10px] uppercase">
                    Discount ({selectedVehicle?.discount_type})
                  </span>
                  <span>-₱{feeDetails.discount.toFixed(2)}</span>
                </div>
              )}

              <div className="border-t-2 border-dashed border-slate-200 pt-4 mt-4">
                <div className="flex justify-between items-baseline">
                  <span className="font-black text-slate-400 text-xs uppercase tracking-widest">
                    TOTAL PAID
                  </span>
                  <span className="font-black text-3xl text-slate-900 tracking-tighter">
                    ₱
                    {feeDetails.total.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                    })}
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={confirmCheckOut}
              className="w-full py-5 bg-emerald-500 text-white rounded-2xl font-black text-xl hover:bg-emerald-600 shadow-xl shadow-emerald-500/30 transition-all active:scale-[0.98] flex items-center justify-center gap-3"
            >
              <CheckCircle2 size={24} /> Confirm Payment
            </button>
          </div>
        </Modal>

        {/* --- SUCCESS MODAL --- */}
        <Modal
          isOpen={showSuccessModal}
          onClose={() => {
            setShowSuccessModal(false);
            setSelectedVehicle(null);
          }}
          size="sm"
        >
          <div className="text-center p-10">
            <div className="w-20 h-20 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6 border border-emerald-100 shadow-sm">
              <ShieldCheck size={40} strokeWidth={3} />
            </div>
            <h2 className="text-2xl font-black text-slate-900 mb-2 tracking-tighter">
              Payment Cleared
            </h2>
            <p className="text-slate-500 text-sm mb-8">
              Gate barrier raised. Vehicle logged out.
            </p>
            <button
              onClick={() => {
                setShowSuccessModal(false);
                setSelectedVehicle(null);
              }}
              className="w-full py-4 bg-slate-900 hover:bg-black text-white rounded-xl font-bold text-lg transition-all shadow-lg active:scale-95"
            >
              Close & Next
            </button>
          </div>
        </Modal>

        {/* NEW: Validation Modal */}
        <ValidationModal
          isOpen={showValidationModal}
          onClose={() => setShowValidationModal(false)}
          plateNumber={selectedVehicle?.plateNumber || ""}
          sessionId={selectedVehicle?.sessionId || ""}
          onSuccess={refreshAfterValidation}
        />
      </PageWrapper>

      <style>{`
        .custom-scroll::-webkit-scrollbar { width: 6px; }
        .custom-scroll::-webkit-scrollbar-track { background: transparent; }
        .custom-scroll::-webkit-scrollbar-thumb { background-color: #cbd5e1; border-radius: 20px; }
      `}</style>
    </Layout>
  );
};

export default CheckOut;
