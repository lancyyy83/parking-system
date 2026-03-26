// src/pages/Validations.tsx
import { useState } from "react";
import Layout from "../../components/Layout";
import PageWrapper from "../../components/PageWrapper";
import {
  Search,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Modal from "../../components/Modal";

const Validations = () => {
  const [searchPlate, setSearchPlate] = useState("");
  const [activeSession, setActiveSession] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [discountType, setDiscountType] = useState("Full_Waiver");
  const [reason, setReason] = useState("Patient Consultation");

  const handleLookup = async () => {
    if (!searchPlate.trim()) return;

    setLoading(true);
    setActiveSession(null);

    try {
      const token = sessionStorage.getItem("token");

      if (!token) {
        alert("Please login again. No authentication token found.");
        return;
      }

      // Using the exact route you specified: /api/validation
      const res = await fetch(
        `/api/validation/parked-vehicles?plate=${searchPlate.toUpperCase()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (!res.ok) {
        throw new Error("Session not found");
      }

      const data = await res.json();

      if (!data) {
        alert("Vehicle not found in the parking lot or session is not active.");
        setActiveSession(null);
      } else {
        setActiveSession(data);
      }
    } catch (err) {
      alert("Vehicle not found in the parking lot or session is not active.");
      setActiveSession(null);
    } finally {
      setLoading(false);
    }
  };

  const applyValidation = async () => {
    if (!activeSession) return;

    try {
      const token = sessionStorage.getItem("token");

      if (!token) {
        alert("Authentication required. Please login again.");
        return;
      }

      const res = await fetch("/api/validation", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          session_id: activeSession.session_id,
          discount_type: discountType,
          reason: reason,
          applied_by: "Admin",
        }),
      });

      if (res.ok) {
        setShowSuccess(true);
        setActiveSession(null);
        setSearchPlate("");
      } else {
        alert("Failed to apply validation");
      }
    } catch (err) {
      console.error(err);
      alert("Error applying validation");
    }
  };

  return (
    <Layout>
      <PageWrapper>
        <div className="w-full pb-12">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            {/* Empty spacer to keep the clock on the right side */}
            <div aria-hidden="true" />

            <div className="bg-white px-4 py-2 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-2 text-sm font-medium">
              <Clock size={18} className="text-slate-400" />
              {new Date().toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* LEFT: Lookup Panel */}
            <div className="lg:col-span-5">
              <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-8">
                <div className="uppercase text-xs font-black tracking-[0.1em] text-violet-600 mb-6">
                  1. FIND VEHICLE
                </div>

                <div className="relative mb-4">
                  <Search
                    className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400"
                    size={20}
                  />
                  <input
                    type="text"
                    placeholder="Enter Plate Number..."
                    value={searchPlate}
                    onChange={(e) =>
                      setSearchPlate(e.target.value.toUpperCase())
                    }
                    onKeyDown={(e) => e.key === "Enter" && handleLookup()}
                    className="w-full pl-14 pr-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl text-lg font-medium focus:border-violet-500 outline-none"
                  />
                </div>

                <button
                  onClick={handleLookup}
                  disabled={loading || !searchPlate.trim()}
                  className="w-full py-4 bg-slate-900 hover:bg-black text-white rounded-2xl font-bold flex items-center justify-center gap-3 disabled:opacity-70 transition-all"
                >
                  {loading ? (
                    <Loader2 className="animate-spin" size={20} />
                  ) : (
                    <Search size={20} />
                  )}
                  Check Status
                </button>

                <div className="mt-8 bg-violet-50 border border-violet-100 p-5 rounded-2xl text-sm">
                  <div className="flex gap-3">
                    <AlertCircle className="text-violet-600 mt-0.5" size={20} />
                    <p className="text-violet-700">
                      Validations applied here are instantly reflected at the
                      exit gate. Ensure you verify the patient's medical receipt
                      before applying a waiver.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT: Result Area */}
            <div className="lg:col-span-7">
              <AnimatePresence mode="wait">
                {activeSession ? (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden"
                  >
                    <div className="bg-slate-900 p-8 text-white">
                      <p className="text-xs font-black uppercase tracking-widest text-slate-400">
                        ACTIVE SESSION
                      </p>
                      <h2 className="text-5xl font-black font-mono mt-2">
                        {activeSession.plate_number}
                      </h2>
                      <p className="mt-2 text-slate-300">
                        Entered:{" "}
                        {new Date(activeSession.entry_time).toLocaleString()}
                      </p>
                    </div>

                    <div className="p-8 space-y-8">
                      <div className="grid grid-cols-2 gap-6">
                        <div>
                          <p className="text-xs font-black uppercase text-slate-400 mb-1">
                            Space
                          </p>
                          <p className="text-2xl font-bold">
                            {activeSession.space_id || "—"}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-black uppercase text-slate-400 mb-1">
                            Current Fee
                          </p>
                          <p className="text-2xl font-bold">
                            ₱
                            {Number(
                              activeSession.total_fee || 0,
                            ).toLocaleString()}
                          </p>
                        </div>
                      </div>

                      <div className="pt-6 border-t">
                        <label className="text-xs font-black uppercase tracking-widest text-slate-400 block mb-3">
                          Discount / Waiver Type
                        </label>
                        <select
                          value={discountType}
                          onChange={(e) => setDiscountType(e.target.value)}
                          className="w-full p-4 border border-slate-200 rounded-2xl font-medium focus:outline-none focus:ring-2 focus:ring-violet-500"
                        >
                          <option value="Full_Waiver">
                            Full Waiver (100%)
                          </option>
                          <option value="Senior">
                            Senior Citizen Discount
                          </option>
                          <option value="PWD">PWD Discount</option>
                          <option value="Employee">Hospital Employee</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-xs font-black uppercase tracking-widest text-slate-400 block mb-3">
                          Reason
                        </label>
                        <select
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          className="w-full p-4 border border-slate-200 rounded-2xl font-medium focus:outline-none focus:ring-2 focus:ring-violet-500"
                        >
                          <option>Patient Consultation</option>
                          <option>Laboratory / X-Ray</option>
                          <option>Emergency Room Visit</option>
                          <option>Dialysis Treatment</option>
                          <option>Other Medical Reason</option>
                        </select>
                      </div>

                      <button
                        onClick={applyValidation}
                        className="w-full py-5 bg-violet-600 hover:bg-violet-700 text-white rounded-2xl font-bold text-lg transition-all flex items-center justify-center gap-3"
                      >
                        Apply Validation <ArrowRight size={22} />
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <div className="h-full min-h-[500px] border-4 border-dashed border-slate-100 rounded-3xl flex flex-col items-center justify-center text-center p-12">
                    <div className="w-20 h-20 bg-slate-100 rounded-2xl flex items-center justify-center mb-6">
                      <span className="text-4xl">🏷️</span>
                    </div>
                    <h3 className="text-2xl font-bold text-slate-300">
                      Awaiting Plate Lookup
                    </h3>
                    <p className="text-slate-400 mt-3 max-w-xs">
                      Enter a license plate on the left to begin the validation
                      process.
                    </p>
                  </div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Success Modal */}
        <Modal isOpen={showSuccess} onClose={() => setShowSuccess(false)}>
          <div className="text-center py-10 px-8">
            <CheckCircle2 className="mx-auto text-emerald-500" size={64} />
            <h2 className="text-2xl font-black mt-6">Validation Applied</h2>
            <p className="text-slate-500 mt-2">
              The discount/waiver has been linked to this session.
            </p>
            <p className="text-sm text-emerald-600 mt-1">
              Exit gate will reflect updated fee.
            </p>

            <button
              onClick={() => setShowSuccess(false)}
              className="mt-10 w-full py-4 bg-slate-900 text-white rounded-2xl font-bold"
            >
              Done
            </button>
          </div>
        </Modal>
      </PageWrapper>
    </Layout>
  );
};

export default Validations;
