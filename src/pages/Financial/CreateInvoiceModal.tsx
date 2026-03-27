// src/features/financial/components/CreateInvoiceModal.tsx
import { useState, useEffect } from "react";
import { X, Send, Loader2 } from "lucide-react";
import { useTime } from "framer-motion";
import Modal from "../../components/Modal";
import { CheckCircle2 } from "lucide-react";

interface CreateInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

interface Tenant {
  tenant_id: number;
  tenant_name: string;
  monthly_rate: number;
}

export default function CreateInvoiceModal({
  isOpen,
  onClose,
  onSuccess,
}: CreateInvoiceModalProps) {
  const [formData, setFormData] = useState({
    tenant_id: "",
    invoice_number: "(Auto-generated)",
    date_issued: new Date().toISOString().split("T")[0],
    billing_period: new Date().toISOString().split("T")[0],
    amount_due: 0,
    tax_percentage: 12,
    discount: 0,
    notes: "",
  });

  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [tenantsLoading, setTenantsLoading] = useState(false);
  const [tenantsError, setTenantsError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSuccess, setShowSucess] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const fetchTenants = async () => {
      setTenantsLoading(true);
      try {
        const token = sessionStorage.getItem("token");
        const res = await fetch("/api/financial/tenants-list", {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });
        const data = await res.json();
        if (Array.isArray(data)) {
          setTenants(
            data.map((item: any) => ({
              tenant_id: item.tenant_id,
              tenant_name: item.name || item.tenant_name,
              monthly_rate: Number(item.monthly_rate) || 0,
            })),
          );
        }
      } catch (err: any) {
        setTenantsError("Could not load tenant list");
      } finally {
        setTenantsLoading(false);
      }
    };
    fetchTenants();
  }, [isOpen]);

  if (!isOpen) return null;

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value } = e.target;
    if (name === "tenant_id") {
      const selectedTenant = tenants.find((t) => t.tenant_id === Number(value));
      setFormData((prev) => ({
        ...prev,
        tenant_id: value,
        amount_due: selectedTenant ? selectedTenant.monthly_rate : 0,
      }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const calculateTax = () =>
    Number(formData.amount_due) * (formData.tax_percentage / 100);
  const calculateTotal = () =>
    Number(formData.amount_due) + calculateTax() - Number(formData.discount);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.tenant_id) {
      setError("Please select a tenant");
      return;
    }
    setLoading(true);
    try {
      const token = sessionStorage.getItem("token");
      const res = await fetch("/api/financial/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          tenant_id: Number(formData.tenant_id),
          billing_period: formData.billing_period,
          total: calculateTotal(),
          status: "unpaid",
        }),
      });
      if (!res.ok) throw new Error("Failed to create invoice");
      setShowSucess(true);
      onSuccess?.();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-2">
      <div className="bg-white rounded-2xl shadow-2xl max-w-5xl w-full flex flex-col max-h-[98vh] overflow-hidden">
        {/* Compact Header */}
        <div className="bg-white border-b px-6 py-3 flex items-center justify-between">
          <h2 className="text-xl font-black text-slate-900">
            Create Tenant Invoice
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-slate-100 rounded-full"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content Area */}
        <div className="grid md:grid-cols-5 gap-4 p-5 overflow-hidden">
          {/* Left: Form (3/5 width) */}
          <div className="md:col-span-3 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-[11px] font-black uppercase text-slate-400 tracking-wider">
                  Invoice No.
                </span>
                <input
                  type="text"
                  value={formData.invoice_number}
                  readOnly
                  className="mt-1 block w-full border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 text-xs text-slate-500"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-black uppercase text-slate-400 tracking-wider">
                  Billed To
                </span>
                <select
                  name="tenant_id"
                  value={formData.tenant_id}
                  onChange={handleChange}
                  className="mt-1 block w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
                  required
                >
                  <option value="">Select Tenant</option>
                  {tenants.map((t) => (
                    <option key={t.tenant_id} value={t.tenant_id}>
                      {t.tenant_name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-[11px] font-black uppercase text-slate-400 tracking-wider">
                  Date Issued
                </span>
                <input
                  type="date"
                  name="date_issued"
                  value={formData.date_issued}
                  onChange={handleChange}
                  className="mt-1 block w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-black uppercase text-slate-400 tracking-wider">
                  Billing Period
                </span>
                <input
                  type="date"
                  name="billing_period"
                  value={formData.billing_period}
                  onChange={handleChange}
                  className="mt-1 block w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
                  required
                />
              </label>
            </div>

            <div className="p-4 bg-blue-50/50 rounded-xl border border-blue-100 space-y-3">
              <label className="block">
                <span className="text-[11px] font-black uppercase text-blue-600 tracking-wider">
                  Base Amount (₱)
                </span>
                <input
                  type="number"
                  name="amount_due"
                  value={formData.amount_due}
                  onChange={handleChange}
                  className="mt-1 block w-full border border-blue-200 rounded-lg px-3 py-2 font-bold text-blue-700 text-sm"
                  step="0.01"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-[11px] font-black uppercase text-slate-400 tracking-wider">
                    VAT (%)
                  </span>
                  <input
                    type="number"
                    name="tax_percentage"
                    value={formData.tax_percentage}
                    onChange={handleChange}
                    className="mt-1 block w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-black uppercase text-slate-400 tracking-wider">
                    Discount (₱)
                  </span>
                  <input
                    type="number"
                    name="discount"
                    value={formData.discount}
                    onChange={handleChange}
                    className="mt-1 block w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
                  />
                </label>
              </div>
            </div>

            <label className="block">
              <span className="text-[11px] font-black uppercase text-slate-400 tracking-wider">
                Notes
              </span>
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                rows={2}
                className="mt-1 block w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
                placeholder="Instructions..."
              />
            </label>
          </div>

          {/* Right: Preview (2/5 width) */}
          <div className="md:col-span-2 bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col justify-between">
            <div>
              <h3 className="text-[11px] font-black uppercase text-slate-400 tracking-widest mb-3">
                Summary Preview
              </h3>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Subtotal</span>
                  <span className="font-bold">
                    ₱
                    {Number(formData.amount_due).toLocaleString("en-PH", {
                      minimumFractionDigits: 2,
                    })}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">
                    VAT ({formData.tax_percentage}%)
                  </span>
                  <span className="font-bold">
                    ₱
                    {calculateTax().toLocaleString("en-PH", {
                      minimumFractionDigits: 2,
                    })}
                  </span>
                </div>
                {Number(formData.discount) > 0 && (
                  <div className="flex justify-between text-rose-600">
                    <span>Discount</span>
                    <span>
                      - ₱
                      {Number(formData.discount).toLocaleString("en-PH", {
                        minimumFractionDigits: 2,
                      })}
                    </span>
                  </div>
                )}
                <div className="pt-2 border-t flex justify-between items-baseline">
                  <span className="font-bold text-slate-900">Total Due</span>
                  <span className="text-xl font-black text-blue-600">
                    ₱
                    {calculateTotal().toLocaleString("en-PH", {
                      minimumFractionDigits: 2,
                    })}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 p-3 bg-white rounded-lg border border-slate-100 text-[10px] text-slate-400 leading-tight">
              Selecting a tenant will automatically pull the monthly rate from
              their active contract.
            </div>
          </div>
        </div>

        {/* Compact Footer */}
        <div className="border-t px-6 py-3 flex justify-end gap-3 items-center bg-slate-50/50">
          {error && (
            <div className="text-rose-600 text-[11px] font-bold mr-auto">
              {error}
            </div>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-50"
            disabled={loading}
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            className="px-5 py-2 bg-blue-600 text-white rounded-lg text-xs font-bold hover:bg-blue-700 flex items-center gap-2 disabled:opacity-50"
            disabled={loading}
          >
            {loading ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Send size={14} />
            )}
            {loading ? "Sending..." : "Generate Invoice"}
          </button>

          {/* Success Modal */}
          <Modal isOpen={showSuccess} onClose={() => window.location.reload()}>
            <div className="text-center py-10 px-8">
              <CheckCircle2 className="mx-auto text-emerald-500" size={64} />
              <h2 className="text-2xl font-black mt-6">Invoice Created</h2>
              <p className="text-slate-500 mt-2">
                The Invoice has been Created.
              </p>

              <button
                onClick={() => window.location.reload()} // <-- Change this line
                className="mt-10 w-full py-4 bg-slate-900 text-white rounded-2xl font-bold"
              >
                Done
              </button>
            </div>
          </Modal>
        </div>
      </div>
    </div>
  );
}
