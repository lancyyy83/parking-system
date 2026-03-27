// src/pages/Checkout/ValidationModal.tsx
import { useState, useEffect } from "react";
import { CheckCircle2, Loader2, ArrowRight, AlertCircle } from "lucide-react";
import Modal from "../../components/Modal";

interface ValidationModalProps {
  isOpen: boolean;
  onClose: () => void;
  plateNumber: string;
  sessionId: string;
  onSuccess: () => void;
}

export default function ValidationModal({
  isOpen,
  onClose,
  plateNumber,
  sessionId,
  onSuccess,
}: ValidationModalProps) {
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [alreadyValidated, setAlreadyValidated] = useState(false);
  const [discountType, setDiscountType] = useState("Full_Waiver");
  const [reason, setReason] = useState("Patient Consultation");

  // Check if already validated
  useEffect(() => {
    if (!isOpen || !plateNumber) return;

    const checkIfAlreadyValidated = async () => {
      try {
        const token = sessionStorage.getItem("token");
        const res = await fetch(
          `/api/validation/parked-vehicles?plate=${plateNumber.toUpperCase()}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          },
        );

        if (res.ok) {
          const data = await res.json();
          if (data?.is_validated === true) {
            setAlreadyValidated(true);
          }
        }
      } catch (err) {
        console.error("Failed to check validation status:", err);
      }
    };

    checkIfAlreadyValidated();
  }, [isOpen, plateNumber]);

  const applyValidation = async () => {
    if (!sessionId) {
      alert("Session ID is missing.");
      return;
    }

    setLoading(true);

    let storedDiscountValue = 0;
    if (discountType === "Full_Waiver") storedDiscountValue = 1.0;
    else if (discountType === "Percentage") storedDiscountValue = 0.2;
    else if (discountType === "Flat_Rate") storedDiscountValue = 50;

    try {
      const token = sessionStorage.getItem("token");
      const res = await fetch("/api/validation/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          session_id: sessionId,
          discount_type: discountType,
          discount_value: storedDiscountValue,
          reason: reason,
          validator_user_id: 1,
        }),
      });

      if (res.ok) {
        setShowSuccess(true);
      } else {
        alert("Failed to apply validation");
      }
    } catch (err) {
      console.error(err);
      alert("Error applying validation");
    } finally {
      setLoading(false);
    }
  };

  const handleSuccessClose = () => {
    onSuccess();
    onClose();
    window.location.reload();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="p-8 max-w-md w-full">
        {alreadyValidated ? (
          <div className="text-center py-10">
            <AlertCircle className="mx-auto text-amber-500" size={64} />
            <h2 className="text-2xl font-black mt-6 text-amber-600">
              Already Validated
            </h2>
            <p className="text-slate-600 mt-3">
              This vehicle ({plateNumber}) already has a discount applied.
            </p>
            <button
              onClick={onClose}
              className="mt-10 w-full py-4 bg-slate-900 text-white rounded-2xl font-bold"
            >
              Close
            </button>
          </div>
        ) : showSuccess ? (
          <div className="text-center py-10">
            <CheckCircle2 className="mx-auto text-emerald-500" size={64} />
            <h2 className="text-2xl font-black mt-6">Validation Applied</h2>
            <p className="text-slate-500 mt-2">
              The discount is now active for {plateNumber}.
            </p>
            <button
              onClick={handleSuccessClose}
              className="mt-10 w-full py-4 bg-slate-900 text-white rounded-2xl font-bold"
            >
              Done
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-black text-slate-900">
                Apply Validation
              </h2>
            </div>

            {/* Validating Vehicle */}
            <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200">
              <p className="text-xs font-black text-slate-400 uppercase tracking-widest">
                VALIDATING VEHICLE
              </p>
              <p className="text-2xl font-black font-mono text-slate-900 mt-1">
                {plateNumber || "NO PLATE SELECTED"}
              </p>
            </div>

            {/* Select Discount */}
            <div>
              <label className="text-xs font-black uppercase text-slate-400 block mb-2">
                SELECT DISCOUNT
              </label>
              <div className="relative">
                <select
                  value={discountType}
                  onChange={(e) => setDiscountType(e.target.value)}
                  className="w-full p-4 border border-slate-200 rounded-2xl font-bold bg-white appearance-none focus:ring-2 focus:ring-violet-500 outline-none pr-10"
                >
                  <option value="Full_Waiver">Full Waiver (100% Off)</option>
                  <option value="Percentage">Senior/PWD (20% Off)</option>
                  <option value="Flat_Rate">Employee Flat Rate</option>
                </select>
                <div className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">
                  ▼
                </div>
              </div>
            </div>

            {/* Reason Dropdown - with better rounded list attempt */}
            <div>
              <label className="text-xs font-black uppercase text-slate-400 block mb-2">
                REASON
              </label>
              <div className="relative">
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full p-4 border border-slate-200 rounded-2xl font-bold bg-white appearance-none focus:ring-2 focus:ring-violet-500 outline-none pr-10
                 [&>option]:rounded-lg" /* This helps a bit */
                >
                  <option>Patient Consultation</option>
                  <option>Laboratory / X-Ray</option>
                  <option>Emergency Room Visit</option>
                  <option>Dialysis Treatment</option>
                  <option>Other Medical Reason</option>
                </select>
                <div className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">
                  ▼
                </div>
              </div>
            </div>

            {/* Confirm Button */}
            <button
              onClick={applyValidation}
              disabled={loading || !sessionId}
              className="w-full py-5 bg-violet-600 hover:bg-violet-700 active:bg-violet-800 text-white rounded-2xl font-bold flex items-center justify-center gap-3 transition-all disabled:opacity-50 text-lg group"
            >
              {loading ? (
                <Loader2 className="animate-spin" size={22} />
              ) : (
                <ArrowRight
                  size={22}
                  className="group-hover:translate-x-1 transition-transform"
                />
              )}
              Confirm Validation
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}
