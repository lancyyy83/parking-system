// src/features/financial/components/CreatePaymentModal.tsx
import { useState, useEffect } from "react";
import { X, CheckCircle, Loader2 } from "lucide-react";
import Modal from "../../components/Modal";
import { CheckCircle2 } from "lucide-react";

interface CreatePaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

interface UnpaidInvoice {
  invoice_id: number;
  tenant_name: string;
  amount_due: number;
  amount_paid?: number; // ← Added for partial payment support
  billing_period: string;
}

export default function CreatePaymentModal({
  isOpen,
  onClose,
  onSuccess,
}: CreatePaymentModalProps) {
  const [formData, setFormData] = useState({
    invoice_id: "",
    tenant_name: "",
    amount_paid: 0,
    payment_method: "Cash",
    transaction_reference: "",
    // FIX: Generate local ISO string instead of UTC
    paid_at: (() => {
      const now = new Date();
      const offset = now.getTimezoneOffset() * 60000; // offset in milliseconds
      const localISOTime = new Date(now.getTime() - offset)
        .toISOString()
        .slice(0, 16);
      return localISOTime;
    })(),
  });

  const [invoices, setInvoices] = useState<UnpaidInvoice[]>([]);
  const [loadingInvoices, setLoadingInvoices] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const fetchUnpaidInvoices = async () => {
      setLoadingInvoices(true);
      setError(null);
      setInvoices([]);

      try {
        const token = sessionStorage.getItem("token");

        const res = await fetch("/api/financial/tenants", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}: Failed to fetch invoices`);
        }

        const result = await res.json();

        let allInvoices: any[] = [];

        if (result?.success && Array.isArray(result.data)) {
          allInvoices = result.data;
        } else if (Array.isArray(result)) {
          allInvoices = result;
        } else {
          console.warn(
            "Unexpected response format from /api/financial/tenants:",
            result,
          );
          allInvoices = [];
        }

        // Filter for Unpaid or Partially Paid status
        const unpaid = allInvoices.filter(
          (inv: any) =>
            inv.invoice_status === "Unpaid" ||
            inv.status === "Unpaid" ||
            inv.invoice_status === "Partially Paid" ||
            inv.status === "Partially Paid",
        );

        // Remove duplicates by invoice_id to prevent redundant dropdown options
        const uniqueInvoices = unpaid.filter(
          (value, index, self) =>
            index === self.findIndex((t) => t.invoice_id === value.invoice_id),
        );

        setInvoices(uniqueInvoices);
      } catch (err: any) {
        console.error("Failed to load invoices:", err);
        setError(
          err.message || "Failed to load unpaid invoices. Please try again.",
        );
        setInvoices([]);
      } finally {
        setLoadingInvoices(false);
      }
    };

    fetchUnpaidInvoices();
  }, [isOpen]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;

    if (name === "invoice_id") {
      const selectedInvoice = invoices.find(
        (inv) => inv.invoice_id === Number(value),
      );

      if (selectedInvoice) {
        const alreadyPaid = Number(selectedInvoice.amount_paid || 0);
        const remaining = Number(selectedInvoice.amount_due) - alreadyPaid;

        setFormData((prev) => ({
          ...prev,
          invoice_id: value,
          tenant_name: selectedInvoice.tenant_name || "",
          amount_paid: remaining > 0 ? remaining : 0, // ← Key change for partial payments
        }));
      } else {
        setFormData((prev) => ({
          ...prev,
          invoice_id: value,
          tenant_name: "",
          amount_paid: 0,
        }));
      }
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.invoice_id) return setError("Please select an invoice");

    setIsSubmitting(true);
    setError(null);

    try {
      const token = sessionStorage.getItem("token");
      const res = await fetch("/api/financial/payments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          invoice_id: Number(formData.invoice_id),
          amount_paid: Number(formData.amount_paid),
          payment_method: formData.payment_method,
          transaction_reference: formData.transaction_reference,
          paid_at: formData.paid_at,
        }),
      });

      if (res.ok) {
        setShowSuccess(true);
        onSuccess?.();
      }

      if (!res.ok) throw new Error("Failed to record payment");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden">
        {/* Header */}
        <div className="bg-white border-b px-8 py-5 flex items-center justify-between">
          <h2 className="text-2xl font-black text-slate-900">
            Record Tenant Payment
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-full"
          >
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Invoice Selection */}
            <div className="md:col-span-2">
              <label className="block text-sm font-bold text-slate-700 mb-1">
                Select Unpaid Invoice
              </label>
              <select
                name="invoice_id"
                value={formData.invoice_id}
                onChange={handleChange}
                className="w-full border border-slate-300 rounded-lg px-4 py-2.5 bg-white"
                required
              >
                <option value="">-- Choose Invoice --</option>
                {invoices.map((inv) => (
                  <option key={inv.invoice_id} value={inv.invoice_id}>
                    Inv #{inv.invoice_id} - {inv.tenant_name} (₱
                    {Number(inv.amount_due).toLocaleString()})
                  </option>
                ))}
              </select>
            </div>

            {/* Tenant Name (Auto-filled) */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">
                Tenant Name
              </label>
              <input
                type="text"
                value={formData.tenant_name}
                readOnly
                className="w-full border border-slate-300 rounded-lg px-4 py-2.5 bg-slate-50 text-slate-500 cursor-not-allowed"
              />
            </div>

            {/* Amount Paid (Auto-filled/Editable) */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">
                Amount Paid (₱)
              </label>
              <input
                type="number"
                name="amount_paid"
                value={formData.amount_paid}
                onChange={handleChange}
                className="w-full border border-slate-300 rounded-lg px-4 py-2.5 font-bold text-green-600"
                step="0.01"
                required
              />
            </div>

            {/* Payment Method */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">
                Payment Method
              </label>
              <select
                name="payment_method"
                value={formData.payment_method}
                onChange={handleChange}
                className="w-full border border-slate-300 rounded-lg px-4 py-2.5"
              >
                <option value="Cash">Cash</option>
                <option value="GCash">GCash</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Check">Check</option>
              </select>
            </div>

            {/* Date Paid */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">
                Date & Time Paid
              </label>
              <input
                type="datetime-local"
                name="paid_at"
                value={formData.paid_at}
                onChange={handleChange}
                className="w-full border border-slate-300 rounded-lg px-4 py-2.5"
                required
              />
            </div>

            {/* Reference Number */}
            <div className="md:col-span-2">
              <label className="block text-sm font-bold text-slate-700 mb-1">
                Transaction Reference (Optional)
              </label>
              <input
                type="text"
                name="transaction_reference"
                value={formData.transaction_reference}
                onChange={handleChange}
                placeholder="e.g. GCash Ref # or Check #"
                className="w-full border border-slate-300 rounded-lg px-4 py-2.5"
              />
            </div>
          </div>

          {error && (
            <div className="text-rose-600 text-sm font-bold">{error}</div>
          )}

          {/* Action Buttons */}
          <div className="flex justify-end gap-4 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 border border-slate-300 rounded-lg font-bold text-slate-700 hover:bg-slate-50"
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !formData.invoice_id}
              className="px-6 py-2.5 bg-green-600 text-white rounded-lg font-bold hover:bg-green-700 flex items-center gap-2 disabled:opacity-50"
            >
              {isSubmitting ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <CheckCircle size={18} />
              )}
              {isSubmitting ? "Recording..." : "Confirm Payment"}
            </button>
          </div>
          {/* Success Modal */}
          <Modal isOpen={showSuccess} onClose={() => window.location.reload()}>
            <div className="text-center py-10 px-8">
              <CheckCircle2 className="mx-auto text-emerald-500" size={64} />
              <h2 className="text-2xl font-black mt-6">Payment Created</h2>
              <p className="text-slate-500 mt-2">The payment has been saved.</p>

              <button
                onClick={() => window.location.reload()} // <-- Change this line
                className="mt-10 w-full py-4 bg-slate-900 text-white rounded-2xl font-bold"
              >
                Done
              </button>
            </div>
          </Modal>
        </form>
      </div>
    </div>
  );
}
