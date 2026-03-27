import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "../../components/Layout";
import PageWrapper from "../../components/PageWrapper";
import TenantMapAssigner from "./TenantMapAssigner";
import {
  Users,
  Building2,
  Plus,
  Search,
  FileText,
  Loader2,
  AlertCircle,
  Edit2,
  Trash2,
  X,
  CheckCircle,
  Car,
  Save,
  MapPin,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

// --- TYPES ---
interface Staff {
  staff_id: number;
  name: string;
  email: string | null;
  tenant_type: string;
  status: "Active" | "Suspended" | "Inactive";
}

interface Tenant {
  tenant_id: number;
  name: string;
  tenant_type: string;
  billing_email: string | null;
  status: "Active" | "Suspended" | "Inactive";
  contract_count?: number;
  staff_count?: number;
}

interface Contract {
  contract_id: number;
  tenant_id: number;
  start_date: string;
  end_date: string;
  monthly_rate: number;
  max_slots: number;
  status: string;
  tenant_name?: string;
  tenant_type?: string;
  days_remaining?: number;
  computed_status?: string;
}

interface Stats {
  active_staff: number;
  active_tenants: number;
  verified_staff: number;
  active_contracts: number;
  total_monthly_revenue: number;
  expiring_soon: number;
}

// --- MODALS ---

// 1. Notification Modal
interface NotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  message: string;
  type: "success" | "error";
}

const NotificationModal: React.FC<NotificationModalProps> = ({
  isOpen,
  onClose,
  title,
  message,
  type,
}) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center z-[100]">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg p-8">
        <div className="text-center">
          {type === "success" ? (
            <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-green-100 mb-5">
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
          ) : (
            <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-red-100 mb-5">
              <AlertCircle className="h-8 w-8 text-red-600" />
            </div>
          )}
          <h3 className="text-xl font-semibold text-gray-900 mb-3">{title}</h3>
          <p className="text-base text-gray-500 mb-8">{message}</p>
          <button
            onClick={onClose}
            className={`w-full px-5 py-3 rounded-md text-base font-medium text-white ${
              type === "success"
                ? "bg-green-600 hover:bg-green-700"
                : "bg-red-600 hover:bg-red-700"
            } transition-colors`}
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );
};

// 2. Vehicle Manager Modal
interface VehicleManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  tenant: Tenant | null;
}

const VehicleManagerModal: React.FC<VehicleManagerModalProps> = ({
  isOpen,
  onClose,
  tenant,
}) => {
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [vehicleTypes, setVehicleTypes] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [plateForm, setPlateForm] = useState({
    plate_number: "",
    type_id: "",
    brand: "",
    model: "",
    color: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notification, setNotification] = useState<{
    show: boolean;
    message: string;
    type: "success" | "error";
  }>({
    show: false,
    message: "",
    type: "success",
  });
  const [confirmRemove, setConfirmRemove] = useState<{
    show: boolean;
    plate: string;
    vehicleName: string;
  }>({
    show: false,
    plate: "",
    vehicleName: "",
  });

  useEffect(() => {
    if (isOpen && tenant) {
      loadVehicles();
      loadTypes();
    }
  }, [isOpen, tenant]);

  const showNotification = (message: string, type: "success" | "error") => {
    setNotification({ show: true, message, type });
    setTimeout(() => {
      setNotification({ show: false, message: "", type: "success" });
    }, 3000);
  };

  const loadTypes = async () => {
    try {
      const token = sessionStorage.getItem("token");
      const res = await fetch("/api/staff-tenants/vehicle-types", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setVehicleTypes(data.data);
      }
    } catch (err) {
      console.error("Error loading vehicle types:", err);
    }
  };

  const loadVehicles = async () => {
    setIsLoading(true);
    try {
      const token = sessionStorage.getItem("token");
      const res = await fetch(
        `/api/staff-tenants/${tenant?.tenant_id}/vehicles`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await res.json();
      if (data.success) {
        setVehicles(data.data);
      }
    } catch (err) {
      console.error("Error loading vehicles:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!plateForm.plate_number.trim())
      newErrors.plate_number = "Plate number is required";
    if (!plateForm.type_id) newErrors.type_id = "Vehicle type is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    setIsSaving(true);
    try {
      const token = sessionStorage.getItem("token");
      const res = await fetch(
        `/api/staff-tenants/${tenant?.tenant_id}/vehicles`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(plateForm),
        }
      );
      const data = await res.json();
      if (data.success) {
        showNotification(
          `✅ Vehicle ${plateForm.plate_number} added successfully!`,
          "success"
        );
        setPlateForm({
          plate_number: "",
          type_id: "",
          brand: "",
          model: "",
          color: "",
        });
        setErrors({});
        loadVehicles();
      } else {
        showNotification(
          `❌ ${data.message || "Failed to add vehicle"}`,
          "error"
        );
      }
    } catch (err) {
      console.error(err);
      showNotification(
        "❌ An error occurred while adding the vehicle",
        "error"
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemoveClick = (plate: string, vehicleName: string) => {
    setConfirmRemove({
      show: true,
      plate: plate,
      vehicleName: vehicleName,
    });
  };

  const handleConfirmRemove = async () => {
    const { plate } = confirmRemove;
    setIsRemoving(true);
    setConfirmRemove({ show: false, plate: "", vehicleName: "" });
    try {
      const token = sessionStorage.getItem("token");
      const res = await fetch(
        `/api/staff-tenants/${tenant?.tenant_id}/vehicles/${plate}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await res.json();
      if (data.success) {
        showNotification(`✅ Vehicle ${plate} removed successfully!`, "success");
        loadVehicles();
      } else {
        showNotification(
          `❌ ${data.message || "Failed to remove vehicle"}`,
          "error"
        );
      }
    } catch (err) {
      console.error(err);
      showNotification("❌ Failed to remove vehicle", "error");
    } finally {
      setIsRemoving(false);
    }
  };

  if (!isOpen || !tenant) return null;

  return (
    <>
      <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center z-50">
        <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
          <div className="flex justify-between items-center p-6 border-b border-gray-200 shrink-0">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-purple-100 text-purple-600 rounded-lg">
                <Car size={24} />
              </div>
              <div>
                <h2 className="text-2xl font-semibold text-gray-800">
                  Registered Vehicles
                </h2>
                <p className="text-sm text-gray-500 mt-1">
                  Manage vehicles for {tenant.name}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            >
              <X className="w-6 h-6 text-gray-500" />
            </button>
          </div>

          {notification.show && (
            <div
              className={`mx-6 mt-4 p-3 rounded-lg flex items-center gap-2 ${
                notification.type === "success"
                  ? "bg-green-50 border border-green-200"
                  : "bg-red-50 border border-red-200"
              }`}
            >
              {notification.type === "success" ? (
                <CheckCircle className="w-5 h-5 text-green-600" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-600" />
              )}
              <p
                className={`text-sm ${
                  notification.type === "success" ? "text-green-700" : "text-red-700"
                }`}
              >
                {notification.message}
              </p>
            </div>
          )}

          <div className="mx-6 mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Car className="w-5 h-5 text-blue-600" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-blue-800">
                  Vehicle Registration
                </p>
                <p className="text-sm text-blue-700">
                  Registered vehicles will be whitelisted for parking access.
                  {vehicles.length > 0 &&
                    ` Currently ${vehicles.length} vehicle${vehicles.length !== 1 ? "s" : ""} registered.`}
                </p>
              </div>
            </div>
          </div>

          <div className="p-6 border-b border-gray-200">
            <h3 className="text-sm font-semibold text-gray-700 mb-4">
              Add New Vehicle
            </h3>
            <form onSubmit={handleAddVehicle} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Plate Number *
                  </label>
                  <input
                    type="text"
                    placeholder="ABC-1234"
                    value={plateForm.plate_number}
                    onChange={(e) =>
                      setPlateForm({
                        ...plateForm,
                        plate_number: e.target.value.toUpperCase(),
                      })
                    }
                    className={`w-full px-4 py-2.5 border rounded-lg text-sm font-mono uppercase focus:ring-2 focus:ring-blue-600 ${
                      errors.plate_number ? "border-red-500" : "border-gray-300"
                    }`}
                  />
                  {errors.plate_number && (
                    <p className="text-red-500 text-xs mt-1">{errors.plate_number}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Vehicle Type *
                  </label>
                  <select
                    value={plateForm.type_id}
                    onChange={(e) =>
                      setPlateForm({ ...plateForm, type_id: e.target.value })
                    }
                    className={`w-full px-4 py-2.5 border rounded-lg text-sm focus:ring-2 focus:ring-blue-600 ${
                      errors.type_id ? "border-red-500" : "border-gray-300"
                    }`}
                  >
                    <option value="">Select Type</option>
                    {vehicleTypes.map((vt) => (
                      <option key={vt.type_id} value={vt.type_id}>
                        {vt.type_name}
                      </option>
                    ))}
                  </select>
                  {errors.type_id && (
                    <p className="text-red-500 text-xs mt-1">{errors.type_id}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Brand
                  </label>
                  <input
                    type="text"
                    placeholder="Toyota, Honda, etc."
                    value={plateForm.brand}
                    onChange={(e) =>
                      setPlateForm({ ...plateForm, brand: e.target.value })
                    }
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Model
                  </label>
                  <input
                    type="text"
                    placeholder="Camry, Civic, etc."
                    value={plateForm.model}
                    onChange={(e) =>
                      setPlateForm({ ...plateForm, model: e.target.value })
                    }
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Color
                  </label>
                  <input
                    type="text"
                    placeholder="White, Black, Silver, etc."
                    value={plateForm.color}
                    onChange={(e) =>
                      setPlateForm({ ...plateForm, color: e.target.value })
                    }
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-medium inline-flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
                  >
                    {isSaving ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> Adding...
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" /> Add Vehicle
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            <h3 className="text-sm font-semibold text-gray-700 mb-4">
              Registered Vehicles ({vehicles.length})
            </h3>
            {isLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
              </div>
            ) : vehicles.length === 0 ? (
              <div className="text-center py-12 bg-gray-50 rounded-lg">
                <Car className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p className="text-gray-500">No vehicles registered yet</p>
                <p className="text-sm text-gray-400 mt-1">
                  Add a vehicle using the form above
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {vehicles.map((v) => (
                  <div
                    key={v.plate_number}
                    className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className="p-2 bg-gray-100 rounded-lg">
                        <Car size={20} className="text-gray-600" />
                      </div>
                      <div>
                        <p className="font-mono font-bold text-gray-800">
                          {v.plate_number}
                        </p>
                        <p className="text-sm text-gray-500">
                          {v.type_name} • {v.brand} {v.model}{" "}
                          {v.color ? `(${v.color})` : ""}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() =>
                        handleRemoveClick(v.plate_number, `${v.brand} ${v.model}`)
                      }
                      disabled={isRemoving}
                      className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                    >
                      {isRemoving ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Trash2 size={18} />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end p-6 border-t border-gray-200 bg-white shrink-0">
            <button
              onClick={onClose}
              className="px-6 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>

      {confirmRemove.show && (
        <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center z-[60]">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
            <div className="text-center">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
                <AlertCircle className="h-6 w-6 text-red-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Remove Vehicle
              </h3>
              <p className="text-sm text-gray-500 mb-4">
                Are you sure you want to remove vehicle{" "}
                <span className="font-mono font-bold">
                  {confirmRemove.plate}
                </span>
                ?
                <br />
                <span className="text-xs text-gray-400">
                  This action cannot be undone.
                </span>
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() =>
                    setConfirmRemove({ show: false, plate: "", vehicleName: "" })
                  }
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmRemove}
                  className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition-colors"
                >
                  Remove
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

// 3. Staff Modal
interface StaffModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (staffData: any) => void;
  staff?: Staff | null;
  loading: boolean;
}

const StaffModal: React.FC<StaffModalProps> = ({
  isOpen,
  onClose,
  onSave,
  staff,
  loading,
}) => {
  const [formData, setFormData] = useState({
    name: "",
    tenant_type: "Internal_Department",
    billing_email: "",
    status: "Active",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (staff) {
      setFormData({
        name: staff.name || "",
        tenant_type: staff.tenant_type || "Internal_Department",
        billing_email: staff.email || "",
        status: staff.status || "Active",
      });
    } else {
      setFormData({
        name: "",
        tenant_type: "Internal_Department",
        billing_email: "",
        status: "Active",
      });
    }
    setErrors({});
  }, [staff, isOpen]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = "Name is required";
    if (!formData.billing_email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(formData.billing_email)) {
      newErrors.email = "Email is invalid";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) onSave(formData);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center p-6 border-b border-gray-200">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-100 text-blue-600 rounded-lg">
              <Users size={24} />
            </div>
            <div>
              <h2 className="text-2xl font-semibold text-gray-800">
                {staff ? "Edit Staff Member" : "Add New Staff Member"}
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                {staff ? "Update staff information" : "Create a new staff member"}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full">
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Full Name *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className={`w-full px-4 py-3 border rounded-lg text-sm focus:ring-2 focus:ring-blue-600 ${
                errors.name ? "border-red-500" : "border-gray-300"
              }`}
              placeholder="Enter full name"
            />
            {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email *
            </label>
            <input
              type="email"
              value={formData.billing_email}
              onChange={(e) =>
                setFormData({ ...formData, billing_email: e.target.value })
              }
              className={`w-full px-4 py-3 border rounded-lg text-sm focus:ring-2 focus:ring-blue-600 ${
                errors.email ? "border-red-500" : "border-gray-300"
              }`}
              placeholder="email@example.com"
            />
            {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
          </div>
          {staff && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-600"
              >
                <option value="Active">Active</option>
                <option value="Suspended">Suspended</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          )}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-lg text-sm font-medium inline-flex items-center gap-2 disabled:opacity-50 transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" /> {staff ? "Update" : "Create"}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// 4. Tenant Modal
interface TenantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (tenantData: any) => void;
  tenant?: Tenant | null;
  loading: boolean;
}

const TenantModal: React.FC<TenantModalProps> = ({
  isOpen,
  onClose,
  onSave,
  tenant,
  loading,
}) => {
  const [formData, setFormData] = useState({
    name: "",
    tenant_type: "External_Clinic",
    billing_email: "",
    status: "Active",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (tenant) {
      setFormData({
        name: tenant.name || "",
        tenant_type: tenant.tenant_type || "External_Clinic",
        billing_email: tenant.billing_email || "",
        status: tenant.status || "Active",
      });
    } else {
      setFormData({
        name: "",
        tenant_type: "External_Clinic",
        billing_email: "",
        status: "Active",
      });
    }
    setErrors({});
  }, [tenant, isOpen]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = "Tenant name is required";
    if (!formData.billing_email.trim()) {
      newErrors.email = "Billing email is required";
    } else if (!/\S+@\S+\.\S+/.test(formData.billing_email)) {
      newErrors.email = "Email is invalid";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) onSave(formData);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center p-6 border-b border-gray-200">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-green-100 text-green-600 rounded-lg">
              <Building2 size={24} />
            </div>
            <div>
              <h2 className="text-2xl font-semibold text-gray-800">
                {tenant ? "Edit Tenant" : "Add New Tenant"}
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                {tenant ? "Update tenant information" : "Create a new tenant"}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full">
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tenant Name *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className={`w-full px-4 py-3 border rounded-lg text-sm focus:ring-2 focus:ring-blue-600 ${
                errors.name ? "border-red-500" : "border-gray-300"
              }`}
              placeholder="e.g., NKTI Dialysis Center"
            />
            {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Billing Email *
            </label>
            <input
              type="email"
              value={formData.billing_email}
              onChange={(e) =>
                setFormData({ ...formData, billing_email: e.target.value })
              }
              className={`w-full px-4 py-3 border rounded-lg text-sm focus:ring-2 focus:ring-blue-600 ${
                errors.email ? "border-red-500" : "border-gray-300"
              }`}
              placeholder="billing@example.com"
            />
            {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
          </div>
          {tenant && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-600"
              >
                <option value="Active">Active</option>
                <option value="Suspended">Suspended</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          )}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-lg text-sm font-medium inline-flex items-center gap-2 disabled:opacity-50 transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" /> {tenant ? "Update" : "Create"}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// 5. Contract Modal
interface ContractModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (contractData: any) => void;
  contract?: Contract | null;
  tenants: Tenant[];
  loading: boolean;
}

const ContractModal: React.FC<ContractModalProps> = ({
  isOpen,
  onClose,
  onSave,
  contract,
  tenants,
  loading,
}) => {
  const [formData, setFormData] = useState({
    tenant_id: "",
    start_date: "",
    end_date: "",
    monthly_rate: "",
    max_slots: "",
    status: "Inactive",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (contract) {
      setFormData({
        tenant_id: contract.tenant_id?.toString() || "",
        start_date: contract.start_date?.split("T")[0] || "",
        end_date: contract.end_date?.split("T")[0] || "",
        monthly_rate: contract.monthly_rate?.toString() || "",
        max_slots: contract.max_slots?.toString() || "",
        status: contract.status || "Inactive",
      });
    } else {
      const today = new Date().toISOString().split("T")[0];
      const nextYear = new Date();
      nextYear.setFullYear(nextYear.getFullYear() + 1);
      setFormData({
        tenant_id: "",
        start_date: today,
        end_date: nextYear.toISOString().split("T")[0],
        monthly_rate: "",
        max_slots: "",
        status: "Inactive",
      });
    }
    setErrors({});
  }, [contract, isOpen]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.tenant_id) newErrors.tenant_id = "Tenant is required";
    if (!formData.start_date) newErrors.start_date = "Start date is required";
    if (!formData.end_date) newErrors.end_date = "End date is required";
    if (!formData.monthly_rate) newErrors.monthly_rate = "Monthly rate is required";
    if (!formData.max_slots) newErrors.max_slots = "Max slots is required";
    if (formData.start_date && formData.end_date) {
      if (new Date(formData.end_date) <= new Date(formData.start_date)) {
        newErrors.end_date = "End date must be after start date";
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) onSave(formData);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center p-6 border-b border-gray-200">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-amber-100 text-amber-600 rounded-lg">
              <FileText size={24} />
            </div>
            <div>
              <h2 className="text-2xl font-semibold text-gray-800">
                {contract ? "Edit Contract" : "Add New Contract"}
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                {contract ? "Update contract details" : "Create a new contract for a tenant"}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full">
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Tenant *
            </label>
            <select
              value={formData.tenant_id}
              onChange={(e) => setFormData({ ...formData, tenant_id: e.target.value })}
              className={`w-full px-4 py-3 border rounded-lg text-sm focus:ring-2 focus:ring-blue-600 ${
                errors.tenant_id ? "border-red-500" : "border-gray-300"
              }`}
            >
              <option value="">Select Tenant</option>
              {tenants.map((t) => (
                <option key={t.tenant_id} value={t.tenant_id}>
                  {t.name}
                </option>
              ))}
            </select>
            {errors.tenant_id && (
              <p className="text-red-500 text-xs mt-1">{errors.tenant_id}</p>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Start Date *
              </label>
              <input
                type="date"
                value={formData.start_date}
                onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                className={`w-full px-4 py-3 border rounded-lg text-sm focus:ring-2 focus:ring-blue-600 ${
                  errors.start_date ? "border-red-500" : "border-gray-300"
                }`}
              />
              {errors.start_date && (
                <p className="text-red-500 text-xs mt-1">{errors.start_date}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                End Date *
              </label>
              <input
                type="date"
                value={formData.end_date}
                onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                className={`w-full px-4 py-3 border rounded-lg text-sm focus:ring-2 focus:ring-blue-600 ${
                  errors.end_date ? "border-red-500" : "border-gray-300"
                }`}
              />
              {errors.end_date && (
                <p className="text-red-500 text-xs mt-1">{errors.end_date}</p>
              )}
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Monthly Rate (₱) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.monthly_rate}
                onChange={(e) => setFormData({ ...formData, monthly_rate: e.target.value })}
                className={`w-full px-4 py-3 border rounded-lg text-sm focus:ring-2 focus:ring-blue-600 ${
                  errors.monthly_rate ? "border-red-500" : "border-gray-300"
                }`}
                placeholder="15000.00"
              />
              {errors.monthly_rate && (
                <p className="text-red-500 text-xs mt-1">{errors.monthly_rate}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Max Slots *
              </label>
              <input
                type="number"
                min="1"
                value={formData.max_slots}
                onChange={(e) => setFormData({ ...formData, max_slots: e.target.value })}
                className={`w-full px-4 py-3 border rounded-lg text-sm focus:ring-2 focus:ring-blue-600 ${
                  errors.max_slots ? "border-red-500" : "border-gray-300"
                }`}
                placeholder="10"
              />
              {errors.max_slots && (
                <p className="text-red-500 text-xs mt-1">{errors.max_slots}</p>
              )}
            </div>
          </div>
          {contract && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-600"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
                <option value="Pending">Pending</option>
                <option value="Expired">Expired</option>
              </select>
            </div>
          )}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-lg text-sm font-medium inline-flex items-center gap-2 disabled:opacity-50 transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" /> {contract ? "Update" : "Create"}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// --- MAIN COMPONENT ---
const StaffTenants = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<"staff" | "tenants" | "contracts">("staff");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);

  // Data states
  const [staff, setStaff] = useState<Staff[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [stats, setStats] = useState<Stats>({
    active_staff: 0,
    active_tenants: 0,
    verified_staff: 0,
    active_contracts: 0,
    total_monthly_revenue: 0,
    expiring_soon: 0,
  });

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Modal states
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [isTenantModalOpen, setIsTenantModalOpen] = useState(false);
  const [isContractModalOpen, setIsContractModalOpen] = useState(false);
  const [isAllocationModalOpen, setIsAllocationModalOpen] = useState(false);
  const [isVehicleModalOpen, setIsVehicleModalOpen] = useState(false);

  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null);
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);
  const [selectedContract, setSelectedContract] = useState<Contract | null>(null);

  // Notification state
  const [notification, setNotification] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: "success" | "error";
  }>({
    isOpen: false,
    title: "",
    message: "",
    type: "success",
  });

  const API_BASE = "/api/staff-tenants";

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, searchQuery]);

  useEffect(() => {
    if (activeTab === "staff") fetchStaff();
    else if (activeTab === "tenants") fetchTenants();
    else if (activeTab === "contracts") fetchContracts();
    fetchStats();
  }, [activeTab, searchQuery]);

  const fetchStaff = async () => {
    try {
      setLoading(true);
      const token = sessionStorage.getItem("token");
      const response = await fetch(
        `${API_BASE}/staff?search=${encodeURIComponent(searchQuery)}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await response.json();
      if (data.success) setStaff(data.data || []);
    } catch (error) {
      console.error("Error fetching staff:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTenants = async () => {
    try {
      setLoading(true);
      const token = sessionStorage.getItem("token");
      const response = await fetch(
        `${API_BASE}/tenants?search=${encodeURIComponent(searchQuery)}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await response.json();
      if (data.success) setTenants(data.data || []);
    } catch (error) {
      console.error("Error fetching tenants:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchContracts = async () => {
    try {
      setLoading(true);
      const token = sessionStorage.getItem("token");
      const response = await fetch(
        `${API_BASE}/contracts?search=${encodeURIComponent(searchQuery)}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await response.json();
      if (data.success) setContracts(data.data || []);
    } catch (error) {
      console.error("Error fetching contracts:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const token = sessionStorage.getItem("token");
      const response = await fetch(`${API_BASE}/stats`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (data.success) setStats(data.data);
    } catch (error) {
      console.error("Error fetching stats:", error);
    }
  };

  const showNotification = (title: string, message: string, type: "success" | "error") => {
    setNotification({ isOpen: true, title, message, type });
  };

  // Pagination Logic
  const getCurrentData = () => {
    let data: any[] = [];
    if (activeTab === "staff") data = staff;
    else if (activeTab === "tenants") data = tenants;
    else data = contracts;

    const startIndex = (currentPage - 1) * itemsPerPage;
    return data.slice(startIndex, startIndex + itemsPerPage);
  };

  const totalItems =
    activeTab === "staff"
      ? staff.length
      : activeTab === "tenants"
      ? tenants.length
      : contracts.length;

  const totalPages = Math.ceil(totalItems / itemsPerPage);

  const handlePageChange = (page: number) => {
    if (page < 1 || page > totalPages) return;
    setCurrentPage(page);
  };

  const handleManageAllocations = (item: any) => {
    setSelectedTenant({
      tenant_id: item.tenant_id || item.staff_id,
      name: item.name,
      tenant_type: item.tenant_type,
      billing_email: item.email || item.billing_email,
      status: item.status,
    });
    setIsAllocationModalOpen(true);
  };

  const handleManageVehicles = (item: any) => {
    setSelectedTenant({
      tenant_id: item.tenant_id || item.staff_id,
      name: item.name,
      tenant_type: item.tenant_type,
      billing_email: item.email || item.billing_email,
      status: item.status,
    });
    setIsVehicleModalOpen(true);
  };

  const handleAddStaff = () => {
    setSelectedStaff(null);
    setIsStaffModalOpen(true);
  };

  const handleEditStaff = (staffItem: Staff) => {
    setSelectedStaff(staffItem);
    setIsStaffModalOpen(true);
  };

  const handleSaveStaff = async (staffData: any) => {
    try {
      setModalLoading(true);
      const token = sessionStorage.getItem("token");
      const url = selectedStaff
        ? `${API_BASE}/${selectedStaff.staff_id}`
        : `${API_BASE}/`;
      const response = await fetch(url, {
        method: selectedStaff ? "PUT" : "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(staffData),
      });
      const data = await response.json();
      if (data.success) {
        await fetchStaff();
        setIsStaffModalOpen(false);
        showNotification(
          selectedStaff ? "Staff Updated" : "Staff Created",
          data.message || "Saved successfully",
          "success"
        );
      } else {
        showNotification("Error", data.message || "Failed to save staff", "error");
      }
    } catch (error) {
      showNotification("Error", "An error occurred while saving", "error");
    } finally {
      setModalLoading(false);
    }
  };

  const handleAddTenant = () => {
    setSelectedTenant(null);
    setIsTenantModalOpen(true);
  };

  const handleEditTenant = (tenantItem: Tenant) => {
    setSelectedTenant(tenantItem);
    setIsTenantModalOpen(true);
  };

  const handleSaveTenant = async (tenantData: any) => {
    try {
      setModalLoading(true);
      const token = sessionStorage.getItem("token");
      const url = selectedTenant
        ? `${API_BASE}/${selectedTenant.tenant_id}`
        : `${API_BASE}/`;
      const response = await fetch(url, {
        method: selectedTenant ? "PUT" : "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(tenantData),
      });
      const data = await response.json();
      if (data.success) {
        await fetchTenants();
        setIsTenantModalOpen(false);
        showNotification(
          selectedTenant ? "Tenant Updated" : "Tenant Created",
          data.message || "Saved successfully",
          "success"
        );
      } else {
        showNotification("Error", data.message || "Failed to save tenant", "error");
      }
    } catch (error) {
      showNotification("Error", "An error occurred while saving", "error");
    } finally {
      setModalLoading(false);
    }
  };

  const handleAddContract = () => {
    setSelectedContract(null);
    setIsContractModalOpen(true);
  };

  const handleEditContract = (contractItem: Contract) => {
    setSelectedContract(contractItem);
    setIsContractModalOpen(true);
  };

  const handleSaveContract = async (contractData: any) => {
    try {
      setModalLoading(true);
      const token = sessionStorage.getItem("token");
      const url = selectedContract
        ? `${API_BASE}/contracts/${selectedContract.contract_id}`
        : `${API_BASE}/contracts`;
      const response = await fetch(url, {
        method: selectedContract ? "PUT" : "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(contractData),
      });
      const data = await response.json();
      if (data.success) {
        await fetchContracts();
        setIsContractModalOpen(false);
        showNotification(
          selectedContract ? "Contract Updated" : "Contract Created",
          data.message || "Saved successfully",
          "success"
        );
      } else {
        showNotification("Error", data.message || "Failed to save contract", "error");
      }
    } catch (error) {
      showNotification("Error", "An error occurred while saving", "error");
    } finally {
      setModalLoading(false);
    }
  };

  const currentData = getCurrentData();

  return (
    <Layout>
      <PageWrapper>
        <div className="w-full pb-12">
          {/* Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <p className="text-xs text-gray-500">Active Staff</p>
              <p className="text-2xl font-bold text-gray-800">{stats.active_staff}</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <p className="text-xs text-gray-500">Active Tenants</p>
              <p className="text-2xl font-bold text-gray-800">{stats.active_tenants}</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <p className="text-xs text-gray-500">Active Contracts</p>
              <p className="text-2xl font-bold text-gray-800">{stats.active_contracts}</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <p className="text-xs text-gray-500">Monthly Revenue</p>
              <p className="text-2xl font-bold text-blue-600">
                ₱{stats.total_monthly_revenue.toLocaleString()}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <p className="text-xs text-gray-500">Expiring Soon</p>
              <p className="text-2xl font-bold text-amber-600">{stats.expiring_soon}</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <p className="text-xs text-gray-500">Verified Staff</p>
              <p className="text-2xl font-bold text-green-600">{stats.verified_staff}</p>
            </div>
          </div>

          {/* Header and Tabs */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div className="flex gap-1 bg-slate-100 p-1.5 rounded-2xl w-fit border border-slate-200">
              <button
                onClick={() => setActiveTab("staff")}
                className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm transition-all ${
                  activeTab === "staff"
                    ? "bg-white text-blue-600 shadow-sm"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                <Users size={18} /> Staff
              </button>
              <button
                onClick={() => setActiveTab("tenants")}
                className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm transition-all ${
                  activeTab === "tenants"
                    ? "bg-white text-blue-600 shadow-sm"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                <Building2 size={18} /> Tenants
              </button>
              <button
                onClick={() => setActiveTab("contracts")}
                className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm transition-all ${
                  activeTab === "contracts"
                    ? "bg-white text-blue-600 shadow-sm"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                <FileText size={18} /> Contracts
              </button>
            </div>

            <button
              onClick={() => {
                if (activeTab === "staff") handleAddStaff();
                else if (activeTab === "tenants") handleAddTenant();
                else handleAddContract();
              }}
              className="flex items-center gap-2 px-6 py-2.5 w-fit bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg"
            >
              <Plus size={20} />
              New{" "}
              {activeTab === "staff"
                ? "Staff Member"
                : activeTab === "tenants"
                ? "Tenant"
                : "Contract"}
            </button>
          </div>

          {/* Search Bar */}
          <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 mb-6">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search ${activeTab}...`}
                className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-600/20 outline-none transition-all font-medium"
              />
            </div>
          </div>

          {/* Table Container */}
          <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
            {loading ? (
              <div className="p-12 text-center">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
                <p className="text-gray-500">Loading data...</p>
              </div>
            ) : (
              <>
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      {activeTab === "contracts" ? (
                        <>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">
                            Tenant / Dept
                          </th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">
                            Start Date
                          </th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">
                            End Date
                          </th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">
                            Monthly Rate
                          </th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">
                            Slots
                          </th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">
                            Status
                          </th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">
                            Actions
                          </th>
                        </>
                      ) : activeTab === "staff" ? (
                        <>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">
                            Name
                          </th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">
                            Email
                          </th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">
                            Status
                          </th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">
                            Actions
                          </th>
                        </>
                      ) : (
                        <>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">
                            Tenant Name
                          </th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">
                            Type
                          </th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">
                            Billing Email
                          </th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">
                            Status
                          </th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">
                            Contracts
                          </th>
                          <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">
                            Actions
                          </th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {currentData.length > 0 ? (
                      currentData.map((item) => {
                        if (activeTab === "contracts") {
                          const c = item as Contract;
                          return (
                            <tr key={`contract-${c.contract_id}`} className="hover:bg-slate-50/50 transition-colors">
                              <td className="px-6 py-5">
                                <div>
                                  <p className="font-bold text-slate-900">{c.tenant_name}</p>
                                  <p className="text-xs text-slate-400">{c.tenant_type}</p>
                                </div>
                              </td>
                              <td className="px-6 py-5 text-sm text-slate-600">
                                {new Date(c.start_date).toLocaleDateString()}
                              </td>
                              <td className="px-6 py-5 text-sm text-slate-600">
                                {new Date(c.end_date).toLocaleDateString()}
                              </td>
                              <td className="px-6 py-5 font-bold text-slate-700">
                                ₱{parseFloat(c.monthly_rate.toString()).toLocaleString()}.00
                              </td>
                              <td className="px-6 py-5 text-sm text-slate-600">
                                {c.max_slots} slots
                              </td>
                              <td className="px-6 py-5">
                                <span
                                  className={`px-3 py-1 text-[10px] font-black rounded-full uppercase ${
                                    c.computed_status === "Active"
                                      ? "bg-emerald-50 text-emerald-600"
                                      : c.computed_status === "Expiring"
                                      ? "bg-amber-50 text-amber-600"
                                      : "bg-slate-50 text-slate-600"
                                  }`}
                                >
                                  {c.computed_status || c.status}
                                </span>
                              </td>
                              <td className="px-6 py-5">
                                <button
                                  onClick={() => handleEditContract(c)}
                                  className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                                  title="Edit contract"
                                >
                                  <Edit2 className="w-4 h-4 text-slate-400" />
                                </button>
                              </td>
                            </tr>
                          );
                        } else if (activeTab === "staff") {
                          const s = item as Staff;
                          return (
                            <tr key={`staff-${s.staff_id}`} className="hover:bg-slate-50/50 transition-colors">
                              <td className="px-6 py-5 font-bold text-slate-900">{s.name}</td>
                              <td className="px-6 py-5 text-sm text-slate-600">
                                {s.email || "—"}
                              </td>
                              <td className="px-6 py-5">
                                <span
                                  className={`px-2 py-1 rounded-full text-xs font-bold ${
                                    s.status === "Active"
                                      ? "bg-green-50 text-green-600"
                                      : s.status === "Suspended"
                                      ? "bg-amber-50 text-amber-600"
                                      : "bg-slate-50 text-slate-600"
                                  }`}
                                >
                                  {s.status}
                                </span>
                              </td>
                              <td className="px-6 py-5">
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    onClick={() => handleManageVehicles(s)}
                                    className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-purple-600"
                                    title="Manage Vehicles"
                                  >
                                    <Car className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => handleManageAllocations(s)}
                                    className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-amber-600"
                                    title="Assign Parking Bays"
                                  >
                                    <MapPin className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => handleEditStaff(s)}
                                    className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-blue-600"
                                    title="Edit Staff"
                                  >
                                    <Edit2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        } else {
                          const t = item as Tenant;
                          return (
                            <tr key={`tenant-${t.tenant_id}`} className="hover:bg-slate-50/50 transition-colors">
                              <td className="px-6 py-5 font-bold text-slate-900">{t.name}</td>
                              <td className="px-6 py-5 text-sm text-slate-600">{t.tenant_type}</td>
                              <td className="px-6 py-5 text-sm text-slate-600">
                                {t.billing_email || "—"}
                              </td>
                              <td className="px-6 py-5">
                                <span
                                  className={`px-2 py-1 rounded-full text-xs font-bold ${
                                    t.status === "Active"
                                      ? "bg-green-50 text-green-600"
                                      : t.status === "Suspended"
                                      ? "bg-amber-50 text-amber-600"
                                      : "bg-slate-50 text-slate-600"
                                  }`}
                                >
                                  {t.status}
                                </span>
                              </td>
                              <td className="px-6 py-5 text-sm text-slate-600">
                                {t.contract_count || 0} active
                              </td>
                              <td className="px-6 py-5">
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    onClick={() => handleManageVehicles(t)}
                                    className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-purple-600"
                                    title="Manage Vehicles"
                                  >
                                    <Car className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => handleManageAllocations(t)}
                                    className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-amber-600"
                                    title="Assign Parking Bays"
                                  >
                                    <MapPin className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => handleEditTenant(t)}
                                    className="p-2 hover:bg-slate-100 rounded-lg transition-colors text-blue-600"
                                    title="Edit Tenant"
                                  >
                                    <Edit2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        }
                      })
                    ) : (
                      <tr>
                        <td
                          colSpan={activeTab === "contracts" ? 7 : 6}
                          className="px-6 py-12 text-center text-slate-400"
                        >
                          No {activeTab} found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>

                {/* Pagination */}
                {totalItems > 0 && (
                  <div className="flex flex-col sm:flex-row items-center justify-between border-t border-slate-200 px-6 py-4 bg-slate-50">
                    <div className="flex items-center gap-4 text-sm text-slate-600 mb-4 sm:mb-0">
                      <span>Show</span>
                      <select
                        value={itemsPerPage}
                        onChange={(e) => {
                          setItemsPerPage(Number(e.target.value));
                          setCurrentPage(1);
                        }}
                        className="border border-slate-300 rounded-lg px-3 py-1.5 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        <option value={10}>10</option>
                        <option value={25}>25</option>
                        <option value={50}>50</option>
                      </select>
                      <span>entries</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handlePageChange(currentPage - 1)}
                        disabled={currentPage === 1}
                        className="flex items-center gap-1 px-4 py-2 text-sm font-medium rounded-xl border border-slate-300 hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        <ChevronLeft size={18} />
                        Previous
                      </button>

                      <div className="flex items-center gap-1 px-2">
                        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                          let pageNum = i + 1;
                          if (totalPages > 5 && currentPage > 3) {
                            pageNum = currentPage - 2 + i;
                            if (pageNum > totalPages) pageNum = totalPages - 4 + i;
                          }
                          return (
                            <button
                              key={pageNum}
                              onClick={() => handlePageChange(pageNum)}
                              className={`w-9 h-9 rounded-xl text-sm font-medium transition-all ${
                                currentPage === pageNum
                                  ? "bg-blue-600 text-white shadow-sm"
                                  : "hover:bg-slate-100 text-slate-700"
                              }`}
                            >
                              {pageNum}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        onClick={() => handlePageChange(currentPage + 1)}
                        disabled={currentPage === totalPages}
                        className="flex items-center gap-1 px-4 py-2 text-sm font-medium rounded-xl border border-slate-300 hover:bg-white disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        Next
                        <ChevronRight size={18} />
                      </button>
                    </div>

                    <div className="text-sm text-slate-500 mt-4 sm:mt-0">
                      Showing {(currentPage - 1) * itemsPerPage + 1} to{" "}
                      {Math.min(currentPage * itemsPerPage, totalItems)} of {totalItems} entries
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Modals */}
        <StaffModal
          isOpen={isStaffModalOpen}
          onClose={() => setIsStaffModalOpen(false)}
          onSave={handleSaveStaff}
          staff={selectedStaff}
          loading={modalLoading}
        />
        <TenantModal
          isOpen={isTenantModalOpen}
          onClose={() => setIsTenantModalOpen(false)}
          onSave={handleSaveTenant}
          tenant={selectedTenant}
          loading={modalLoading}
        />
        <ContractModal
          isOpen={isContractModalOpen}
          onClose={() => setIsContractModalOpen(false)}
          onSave={handleSaveContract}
          contract={selectedContract}
          tenants={tenants}
          loading={modalLoading}
        />
        <TenantMapAssigner
          isOpen={isAllocationModalOpen}
          onClose={() => setIsAllocationModalOpen(false)}
          tenant={selectedTenant as Tenant}
        />
        <VehicleManagerModal
          isOpen={isVehicleModalOpen}
          onClose={() => setIsVehicleModalOpen(false)}
          tenant={selectedTenant as Tenant}
        />
        <NotificationModal
          isOpen={notification.isOpen}
          onClose={() => setNotification({ ...notification, isOpen: false })}
          title={notification.title}
          message={notification.message}
          type={notification.type}
        />
      </PageWrapper>
    </Layout>
  );
};

export default StaffTenants;