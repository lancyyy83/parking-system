import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import PageWrapper from '../../components/PageWrapper';
import {
  Users, Building2, Plus, Search, FileText,
  ShieldCheck, MoreVertical, Calendar, Clock, DollarSign,
  Loader2, AlertCircle, Edit2, Trash2, X, CheckCircle,
  Eye, Mail, Phone, Car, Tag, Filter, Save
} from 'lucide-react';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"

// Types based on your hospital_tenant table
interface Staff {
  staff_id: number;
  name: string;
  email: string | null;
  tenant_type: string;
  status: 'Active' | 'Suspended' | 'Inactive';
  created_at: string;
  updated_at: string;
}

interface Tenant {
  tenant_id: number;
  name: string;
  tenant_type: string;
  billing_email: string | null;
  status: 'Active' | 'Suspended' | 'Inactive';
  contract_count?: number;
  staff_count?: number;
  created_at: string;
  updated_at: string;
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
  created_at: string;
  updated_at: string;
}

interface Stats {
  active_staff: number;
  active_tenants: number;
  verified_staff: number;
  active_contracts: number;
  total_monthly_revenue: number;
  expiring_soon: number;
}

// Notification Modal Props
interface NotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  message: string;
  type: 'success' | 'error';
}

// Success/Error Notification Modal Component
const NotificationModal: React.FC<NotificationModalProps> = ({ isOpen, onClose, title, message, type }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg p-8">
        <div className="text-center">
          {type === 'success' ? (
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
            className={`w-full px-5 py-3 rounded-md text-base font-medium text-white ${type === 'success' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'
              } transition-colors`}
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );
};

// Staff Modal Component
interface StaffModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (staffData: any) => void;
  staff?: Staff | null;
  loading: boolean;
}

const StaffModal: React.FC<StaffModalProps> = ({ isOpen, onClose, onSave, staff, loading }) => {
  const [formData, setFormData] = useState({
    name: '',
    tenant_type: 'Internal_Department',
    billing_email: '',
    status: 'Active'
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (staff) {
      setFormData({
        name: staff.name || '',
        tenant_type: staff.tenant_type || 'Internal_Department',
        billing_email: staff.email || '',
        status: staff.status || 'Active'
      });
    } else {
      setFormData({
        name: '',
        tenant_type: 'Internal_Department',
        billing_email: '',
        status: 'Active'
      });
    }
    setErrors({});
  }, [staff, isOpen]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }

    if (!formData.billing_email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.billing_email)) {
      newErrors.email = 'Email is invalid';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      onSave(formData);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl p-8 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-semibold text-gray-800">
            {staff ? 'Edit Staff Member' : 'Add New Staff Member'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full">
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Full Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className={`w-full px-4 py-3 border rounded-lg text-sm focus:ring-2 focus:ring-blue-600 ${errors.name ? 'border-red-500' : 'border-gray-300'
                }`}
              placeholder="Enter full name"
            />
            {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Email *</label>
            <input
              type="email"
              value={formData.billing_email}
              onChange={(e) => setFormData({ ...formData, billing_email: e.target.value })}
              className={`w-full px-4 py-3 border rounded-lg text-sm focus:ring-2 focus:ring-blue-600 ${errors.email ? 'border-red-500' : 'border-gray-300'
                }`}
              placeholder="email@example.com"
            />
            {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
          </div>

          {staff && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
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

          <div className="flex justify-end space-x-4 pt-4">
            <button type="button" onClick={onClose} className="px-6 py-3 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg text-sm font-medium inline-flex items-center disabled:opacity-50">
              {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...</> : <><Save className="w-4 h-4 mr-2" /> {staff ? 'Update' : 'Create'}</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Tenant Modal Component
interface TenantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (tenantData: any) => void;
  tenant?: Tenant | null;
  loading: boolean;
}

const TenantModal: React.FC<TenantModalProps> = ({ isOpen, onClose, onSave, tenant, loading }) => {
  const [formData, setFormData] = useState({
    name: '',
    tenant_type: 'External_Clinic',
    billing_email: '',
    status: 'Active'
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (tenant) {
      setFormData({
        name: tenant.name || '',
        tenant_type: tenant.tenant_type || 'External_Clinic',
        billing_email: tenant.billing_email || '',
        status: tenant.status || 'Active'
      });
    } else {
      setFormData({
        name: '',
        tenant_type: 'External_Clinic',
        billing_email: '',
        status: 'Active'
      });
    }
    setErrors({});
  }, [tenant, isOpen]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Tenant name is required';
    }

    if (!formData.billing_email.trim()) {
      newErrors.email = 'Billing email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.billing_email)) {
      newErrors.email = 'Email is invalid';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      onSave(formData);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl p-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-semibold text-gray-800">
            {tenant ? 'Edit Tenant' : 'Add New Tenant'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full">
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Tenant Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className={`w-full px-4 py-3 border rounded-lg text-sm focus:ring-2 focus:ring-blue-600 ${errors.name ? 'border-red-500' : 'border-gray-300'
                }`}
              placeholder="e.g., NKTI Dialysis Center"
            />
            {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Billing Email *</label>
            <input
              type="email"
              value={formData.billing_email}
              onChange={(e) => setFormData({ ...formData, billing_email: e.target.value })}
              className={`w-full px-4 py-3 border rounded-lg text-sm focus:ring-2 focus:ring-blue-600 ${errors.email ? 'border-red-500' : 'border-gray-300'
                }`}
              placeholder="billing@example.com"
            />
            {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
          </div>

          {tenant && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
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

          <div className="flex justify-end space-x-4 pt-4">
            <button type="button" onClick={onClose} className="px-6 py-3 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg text-sm font-medium inline-flex items-center disabled:opacity-50">
              {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...</> : <><Save className="w-4 h-4 mr-2" /> {tenant ? 'Update' : 'Create'}</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Contract Modal Component
interface ContractModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (contractData: any) => void;
  contract?: Contract | null;
  tenants: Tenant[];
  loading: boolean;
}

const ContractModal: React.FC<ContractModalProps> = ({ isOpen, onClose, onSave, contract, tenants, loading }) => {
  const [formData, setFormData] = useState({
    tenant_id: '',
    start_date: '',
    end_date: '',
    monthly_rate: '',
    max_slots: '',
    status: 'Inactive'
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (contract) {
      setFormData({
        tenant_id: contract.tenant_id?.toString() || '',
        start_date: contract.start_date?.split('T')[0] || '',
        end_date: contract.end_date?.split('T')[0] || '',
        monthly_rate: contract.monthly_rate?.toString() || '',
        max_slots: contract.max_slots?.toString() || '',
        status: contract.status || 'Inactive'
      });
    } else {
      const today = new Date().toISOString().split('T')[0];
      const nextYear = new Date();
      nextYear.setFullYear(nextYear.getFullYear() + 1);

      setFormData({
        tenant_id: '',
        start_date: today,
        end_date: nextYear.toISOString().split('T')[0],
        monthly_rate: '',
        max_slots: '',
        status: 'Inactive'
      });
    }
    setErrors({});
  }, [contract, isOpen]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.tenant_id) newErrors.tenant_id = 'Tenant is required';
    if (!formData.start_date) newErrors.start_date = 'Start date is required';
    if (!formData.end_date) newErrors.end_date = 'End date is required';
    if (!formData.monthly_rate) newErrors.monthly_rate = 'Monthly rate is required';
    if (!formData.max_slots) newErrors.max_slots = 'Max slots is required';

    if (formData.start_date && formData.end_date) {
      if (new Date(formData.end_date) <= new Date(formData.start_date)) {
        newErrors.end_date = 'End date must be after start date';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      onSave(formData);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl p-8 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-semibold text-gray-800">
            {contract ? 'Edit Contract' : 'Add New Contract'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full">
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Tenant *</label>
            <select
              value={formData.tenant_id}
              onChange={(e) => setFormData({ ...formData, tenant_id: e.target.value })}
              className={`w-full px-4 py-3 border rounded-lg text-sm focus:ring-2 focus:ring-blue-600 ${errors.tenant_id ? 'border-red-500' : 'border-gray-300'
                }`}
            >
              <option value="">Select Tenant</option>
              {tenants.map(tenant => (
                <option key={tenant.tenant_id} value={tenant.tenant_id}>
                  {tenant.name}
                </option>
              ))}
            </select>
            {errors.tenant_id && <p className="text-red-500 text-xs mt-1">{errors.tenant_id}</p>}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Start Date *</label>
              <input
                type="date"
                value={formData.start_date}
                onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                className={`w-full px-4 py-3 border rounded-lg text-sm focus:ring-2 focus:ring-blue-600 ${errors.start_date ? 'border-red-500' : 'border-gray-300'
                  }`}
              />
              {errors.start_date && <p className="text-red-500 text-xs mt-1">{errors.start_date}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">End Date *</label>
              <input
                type="date"
                value={formData.end_date}
                onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                className={`w-full px-4 py-3 border rounded-lg text-sm focus:ring-2 focus:ring-blue-600 ${errors.end_date ? 'border-red-500' : 'border-gray-300'
                  }`}
              />
              {errors.end_date && <p className="text-red-500 text-xs mt-1">{errors.end_date}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Monthly Rate (₱) *</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.monthly_rate}
                onChange={(e) => setFormData({ ...formData, monthly_rate: e.target.value })}
                className={`w-full px-4 py-3 border rounded-lg text-sm focus:ring-2 focus:ring-blue-600 ${errors.monthly_rate ? 'border-red-500' : 'border-gray-300'
                  }`}
                placeholder="15000.00"
              />
              {errors.monthly_rate && <p className="text-red-500 text-xs mt-1">{errors.monthly_rate}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Max Slots *</label>
              <input
                type="number"
                min="1"
                value={formData.max_slots}
                onChange={(e) => setFormData({ ...formData, max_slots: e.target.value })}
                className={`w-full px-4 py-3 border rounded-lg text-sm focus:ring-2 focus:ring-blue-600 ${errors.max_slots ? 'border-red-500' : 'border-gray-300'
                  }`}
                placeholder="10"
              />
              {errors.max_slots && <p className="text-red-500 text-xs mt-1">{errors.max_slots}</p>}
            </div>
          </div>

          {contract && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({...formData, status: e.target.value})}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-600"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
                <option value="Pending">Pending</option>
                <option value="Expired">Expired</option>
              </select>
              <p className="text-xs text-gray-500 mt-1">
                Note: Contract status will be automatically updated based on dates when set to Active
              </p>
            </div>
          )}

          <div className="flex justify-end space-x-4 pt-4">
            <button type="button" onClick={onClose} className="px-6 py-3 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg text-sm font-medium inline-flex items-center disabled:opacity-50">
              {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...</> : <><Save className="w-4 h-4 mr-2" /> {contract ? 'Update' : 'Create'}</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Vehicle Modal Component
interface VehicleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (vehicleData: any) => void;
  tenantId?: number;
  loading: boolean;
}

const VehicleModal: React.FC<VehicleModalProps> = ({ isOpen, onClose, onSave, tenantId, loading }) => {
  const [formData, setFormData] = useState({
    plate_number: '',
    vehicle_type: 'Car',
    brand: '',
    model: '',
    color: '',
    tenant_id: tenantId || ''
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (tenantId) {
      setFormData(prev => ({ ...prev, tenant_id: tenantId.toString() }));
    }
  }, [tenantId]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.plate_number.trim()) {
      newErrors.plate_number = 'Plate number is required';
    } else if (!/^[A-Z0-9-]{3,20}$/i.test(formData.plate_number)) {
      newErrors.plate_number = 'Invalid plate number format';
    }

    if (!formData.tenant_id) {
      newErrors.tenant_id = 'Please select a tenant';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      onSave({
        ...formData,
        plate_number: formData.plate_number.toUpperCase(),
        tenant_id: parseInt(formData.tenant_id)
      });
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl p-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-semibold text-gray-800">Register Vehicle</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full">
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Plate Number *</label>
              <input
                type="text"
                value={formData.plate_number}
                onChange={(e) => setFormData({ ...formData, plate_number: e.target.value.toUpperCase() })}
                className={`w-full px-4 py-3 border rounded-lg text-sm font-mono uppercase focus:ring-2 focus:ring-blue-600 ${errors.plate_number ? 'border-red-500' : 'border-gray-300'}`}
                placeholder="ABC-1234"
              />
              {errors.plate_number && <p className="text-red-500 text-xs mt-1">{errors.plate_number}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Vehicle Type</label>
              <select
                value={formData.vehicle_type}
                onChange={(e) => setFormData({ ...formData, vehicle_type: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-600"
              >
                <option value="Car">Car</option>
                <option value="SUV">SUV</option>
                <option value="Motorcycle">Motorcycle</option>
                <option value="Van">Van</option>
                <option value="Truck">Truck</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Brand</label>
              <input
                type="text"
                value={formData.brand}
                onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-600"
                placeholder="Toyota, Honda, etc."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Model</label>
              <input
                type="text"
                value={formData.model}
                onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-600"
                placeholder="Camry, Civic, etc."
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Color</label>
            <input
              type="text"
              value={formData.color}
              onChange={(e) => setFormData({ ...formData, color: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-600"
              placeholder="White, Black, Silver, etc."
            />
          </div>

          <div className="flex justify-end space-x-4 pt-4">
            <button type="button" onClick={onClose} className="px-6 py-3 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg text-sm font-medium inline-flex items-center disabled:opacity-50">
              {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...</> : <><Save className="w-4 h-4 mr-2" /> Register Vehicle</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Space Assignment Modal
interface SpaceAssignmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (spaceIds: number[]) => void;
  tenant: Tenant | null;
  availableSpaces: any[];
  assignedSpaces: any[];
  loading: boolean;
}

const SpaceAssignmentModal: React.FC<SpaceAssignmentModalProps> = ({
  isOpen,
  onClose,
  onSave,
  tenant,
  availableSpaces,
  assignedSpaces,
  loading
}) => {
  const [selectedSpaces, setSelectedSpaces] = useState<number[]>([]);

  useEffect(() => {
    if (assignedSpaces) {
      setSelectedSpaces(assignedSpaces.map(s => s.space_id));
    } else {
      setSelectedSpaces([]);
    }
  }, [assignedSpaces, isOpen]);

  const toggleSpace = (spaceId: number) => {
    setSelectedSpaces(prev =>
      prev.includes(spaceId)
        ? prev.filter(id => id !== spaceId)
        : [...prev, spaceId]
    );
  };

  const handleSubmit = () => {
    onSave(selectedSpaces);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-3xl p-8 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-semibold text-gray-800">Assign Parking Spaces</h2>
            <p className="text-sm text-gray-500 mt-1">Tenant: {tenant?.name}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full">
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        <div className="mb-6 p-4 bg-blue-50 rounded-lg">
          <p className="text-sm text-blue-800">
            <strong>Contract Max Slots: {tenant?.contract_count || 0}</strong><br />
            Select specific parking spaces to assign to this tenant.
            {assignedSpaces.length > 0 && ` Currently assigned: ${assignedSpaces.length} spaces`}
          </p>
        </div>

        <div className="space-y-4 mb-8">
          {/* Available Spaces Section */}
          {availableSpaces.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-3">Available Spaces</h3>
              <div className="grid grid-cols-3 md:grid-cols-5 gap-3">
                {availableSpaces.map(space => (
                  <button
                    key={space.space_id}
                    type="button"
                    onClick={() => toggleSpace(space.space_id)}
                    className={`p-3 rounded-lg border-2 text-center transition-all ${
                      selectedSpaces.includes(space.space_id)
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-gray-200 hover:border-blue-300 text-gray-600'
                    }`}
                  >
                    <p className="font-mono font-bold text-sm">{space.space_code}</p>
                    <p className="text-xs text-gray-500">{space.space_type}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Already Assigned Spaces Section */}
          {assignedSpaces.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-gray-700 mb-3">Currently Assigned</h3>
              <div className="grid grid-cols-3 md:grid-cols-5 gap-3">
                {assignedSpaces.map(space => (
                  <div
                    key={space.space_id}
                    className="p-3 rounded-lg border-2 border-green-200 bg-green-50 text-center"
                  >
                    <p className="font-mono font-bold text-sm text-green-700">{space.space_code}</p>
                    <p className="text-xs text-gray-500">{space.space_type}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end space-x-4 pt-4 border-t border-gray-200">
          <button onClick={onClose} className="px-6 py-3 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg text-sm font-medium inline-flex items-center disabled:opacity-50"
          >
            {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...</> : <><Save className="w-4 h-4 mr-2" /> Assign Spaces</>}
          </button>
        </div>
      </div>
    </div>
  );
};

// Zone Allocation Modal
interface ZoneAllocationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (allocations: any[]) => void;
  tenant: Tenant | null;
  zones: any[];
  currentAllocations: any[];
  loading: boolean;
}

const ZoneAllocationModal: React.FC<ZoneAllocationModalProps> = ({
  isOpen,
  onClose,
  onSave,
  tenant,
  zones,
  currentAllocations,
  loading
}) => {
  const [allocations, setAllocations] = useState<Record<string, number>>({});

  useEffect(() => {
    const initialAllocations: Record<string, number> = {};
    currentAllocations.forEach(alloc => {
      initialAllocations[alloc.zone_name] = alloc.allocated_spaces;
    });
    setAllocations(initialAllocations);
  }, [currentAllocations, isOpen]);

  const handleAllocationChange = (zoneName: string, value: number) => {
    setAllocations(prev => ({
      ...prev,
      [zoneName]: value
    }));
  };

  const handleSubmit = () => {
    const allocationsArray = Object.entries(allocations).map(([zone_name, allocated_spaces]) => ({
      zone_name,
      allocated_spaces
    }));
    onSave(allocationsArray);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl p-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-semibold text-gray-800">Zone Allocation</h2>
            <p className="text-sm text-gray-500 mt-1">Tenant: {tenant?.name}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full">
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        <div className="mb-6 p-4 bg-blue-50 rounded-lg">
          <p className="text-sm text-blue-800">
            Define how many spaces this tenant can use in each parking zone.
            This creates a flexible quota rather than assigning specific spaces.
          </p>
        </div>

        <div className="space-y-4 mb-8">
          {zones.map(zone => (
            <div key={zone.zone_id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
              <div>
                <p className="font-semibold text-gray-800">{zone.name}</p>
                <p className="text-xs text-gray-500">
                  {zone.lot_name || 'Main Lot'} • {zone.space_count || 0} total spaces
                </p>
              </div>
              <div className="flex items-center gap-3">
                <label className="text-sm text-gray-600">Allocated:</label>
                <input
                  type="number"
                  min="0"
                  max={zone.space_count || 99}
                  value={allocations[zone.name] || 0}
                  onChange={(e) => handleAllocationChange(zone.name, parseInt(e.target.value) || 0)}
                  className="w-20 px-3 py-2 border border-gray-300 rounded-lg text-center focus:ring-2 focus:ring-blue-600"
                />
                <span className="text-sm text-gray-500">spaces</span>
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-end space-x-4 pt-4 border-t border-gray-200">
          <button onClick={onClose} className="px-6 py-3 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg text-sm font-medium inline-flex items-center disabled:opacity-50"
          >
            {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...</> : <><Save className="w-4 h-4 mr-2" /> Save Allocations</>}
          </button>
        </div>
      </div>
    </div>
  );
};

// View Vehicles Modal
interface ViewVehiclesModalProps {
  isOpen: boolean;
  onClose: () => void;
  staff: Staff | null;
  vehicles: any[];
  loading: boolean;
  onRegisterVehicle: () => void;
}

const ViewVehiclesModal: React.FC<ViewVehiclesModalProps> = ({ isOpen, onClose, staff, vehicles, loading, onRegisterVehicle }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl p-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-semibold text-gray-800">Registered Vehicles</h2>
            <p className="text-sm text-gray-500 mt-1">Staff: {staff?.name}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full">
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          </div>
        ) : vehicles.length > 0 ? (
          <div className="space-y-3">
            {vehicles.map((vehicle) => (
              <div key={vehicle.vehicle_id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50">
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-blue-50 rounded-lg">
                    <Car className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-mono font-bold text-gray-800">{vehicle.plate_number}</p>
                    <p className="text-sm text-gray-500">
                      {vehicle.brand} {vehicle.model} • {vehicle.color} • {vehicle.vehicle_type}
                    </p>
                  </div>
                </div>
                <button className="text-red-500 hover:text-red-700">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            <Car className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p>No vehicles registered for this staff member</p>
            <button
              onClick={onRegisterVehicle}
              className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700"
            >
              Register Vehicle
            </button>
          </div>
        )}

        <div className="flex justify-end mt-6 pt-4 border-t border-gray-200">
          <button onClick={onClose} className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

// Main Component
const StaffTenants = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'staff' | 'tenants' | 'contracts'>('staff');
  const [searchQuery, setSearchQuery] = useState('');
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
    expiring_soon: 0
  });

  // Modal states
  const [isStaffModalOpen, setIsStaffModalOpen] = useState(false);
  const [isTenantModalOpen, setIsTenantModalOpen] = useState(false);
  const [isContractModalOpen, setIsContractModalOpen] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null);
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);
  const [selectedContract, setSelectedContract] = useState<Contract | null>(null);
  
  // Additional modal states
  const [isVehicleModalOpen, setIsVehicleModalOpen] = useState(false);
  const [isSpaceAssignmentModalOpen, setIsSpaceAssignmentModalOpen] = useState(false);
  const [isZoneAllocationModalOpen, setIsZoneAllocationModalOpen] = useState(false);
  const [isViewVehiclesModalOpen, setIsViewVehiclesModalOpen] = useState(false);
  const [selectedStaffForVehicle, setSelectedStaffForVehicle] = useState<Staff | null>(null);
  const [staffVehicles, setStaffVehicles] = useState<any[]>([]);
  const [availableSpaces, setAvailableSpaces] = useState<any[]>([]);
  const [assignedSpaces, setAssignedSpaces] = useState<any[]>([]);
  const [zones, setZones] = useState<any[]>([]);
  const [currentAllocations, setCurrentAllocations] = useState<any[]>([]);

  // Notification state
  const [notification, setNotification] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: 'success' | 'error';
  }>({
    isOpen: false,
    title: '',
    message: '',
    type: 'success'
  });

  // Fetch data based on active tab
  useEffect(() => {
    if (activeTab === 'staff') {
      fetchStaff();
    } else if (activeTab === 'tenants') {
      fetchTenants();
    } else if (activeTab === 'contracts') {
      fetchContracts();
    }
    fetchStats();
  }, [activeTab, searchQuery]);

  const API_BASE = '/api/staff-tenants';

  const fetchStaff = async () => {
    try {
      setLoading(true);
      const token = sessionStorage.getItem('token');
      const response = await fetch(
        `${API_BASE}/staff?search=${encodeURIComponent(searchQuery)}`,
        { headers: { 'Authorization': `Bearer ${token}` } }
      );
      const data = await response.json();
      if (data.success) {
        setStaff(data.data);
      } else {
        console.error('Failed to fetch staff:', data.message);
      }
    } catch (error) {
      console.error('Error fetching staff:', error);
      showNotification('Error', 'Failed to load staff data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchTenants = async () => {
    try {
      setLoading(true);
      const token = sessionStorage.getItem('token');
      const response = await fetch(
        `${API_BASE}/tenants?search=${encodeURIComponent(searchQuery)}`,
        { headers: { 'Authorization': `Bearer ${token}` } }
      );
      const data = await response.json();
      if (data.success) {
        setTenants(data.data);
      } else {
        console.error('Failed to fetch tenants:', data.message);
      }
    } catch (error) {
      console.error('Error fetching tenants:', error);
      showNotification('Error', 'Failed to load tenant data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchContracts = async () => {
    try {
      setLoading(true);
      const token = sessionStorage.getItem('token');
      const response = await fetch(
        `${API_BASE}/contracts?search=${encodeURIComponent(searchQuery)}`,
        { headers: { 'Authorization': `Bearer ${token}` } }
      );
      const data = await response.json();
      if (data.success) {
        setContracts(data.data);
      } else {
        console.error('Failed to fetch contracts:', data.message);
      }
    } catch (error) {
      console.error('Error fetching contracts:', error);
      showNotification('Error', 'Failed to load contract data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const token = sessionStorage.getItem('token');
      const response = await fetch(`${API_BASE}/stats`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setStats(data.data);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const fetchStaffVehicles = async (staffId: number) => {
    try {
      const token = sessionStorage.getItem('token');
      const response = await fetch(`${API_BASE}/staff/${staffId}/vehicles`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setStaffVehicles(data.data);
      }
    } catch (error) {
      console.error('Error fetching staff vehicles:', error);
    }
  };

  const fetchAvailableSpaces = async () => {
    try {
      const token = sessionStorage.getItem('token');
      const response = await fetch(`${API_BASE}/parking-spaces/available`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setAvailableSpaces(data.data);
      }
    } catch (error) {
      console.error('Error fetching available spaces:', error);
    }
  };

  const fetchAssignedSpaces = async (tenantId: number) => {
    try {
      const token = sessionStorage.getItem('token');
      const response = await fetch(`${API_BASE}/tenants/${tenantId}/spaces`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setAssignedSpaces(data.data);
      }
    } catch (error) {
      console.error('Error fetching assigned spaces:', error);
    }
  };

  const fetchZones = async () => {
    try {
      const token = sessionStorage.getItem('token');
      const response = await fetch(`${API_BASE}/parking-zones`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setZones(data.data);
      }
    } catch (error) {
      console.error('Error fetching zones:', error);
    }
  };

  const fetchCurrentAllocations = async (tenantId: number) => {
    try {
      const token = sessionStorage.getItem('token');
      const response = await fetch(`${API_BASE}/tenants/${tenantId}/zone-allocations`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setCurrentAllocations(data.data);
      }
    } catch (error) {
      console.error('Error fetching current allocations:', error);
    }
  };

  const showNotification = (title: string, message: string, type: 'success' | 'error') => {
    setNotification({ isOpen: true, title, message, type });
  };

  // Handlers for Staff
  const handleAddStaff = () => {
    setSelectedStaff(null);
    setIsStaffModalOpen(true);
  };

  const handleEditStaff = (staff: Staff) => {
    setSelectedStaff(staff);
    setIsStaffModalOpen(true);
  };

  const handleSaveStaff = async (staffData: any) => {
    try {
      setModalLoading(true);
      const token = sessionStorage.getItem('token');
      const url = selectedStaff
        ? `${API_BASE}/${selectedStaff.staff_id}`
        : `${API_BASE}/`;

      const response = await fetch(url, {
        method: selectedStaff ? 'PUT' : 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(staffData)
      });

      const data = await response.json();

      if (data.success) {
        await fetchStaff();
        setIsStaffModalOpen(false);
        showNotification(
          selectedStaff ? 'Staff Updated' : 'Staff Created',
          data.message,
          'success'
        );
      } else {
        showNotification('Error', data.message || 'Failed to save staff', 'error');
      }
    } catch (error) {
      console.error('Error saving staff:', error);
      showNotification('Error', 'An error occurred while saving', 'error');
    } finally {
      setModalLoading(false);
    }
  };

  // Handlers for Tenants
  const handleAddTenant = () => {
    setSelectedTenant(null);
    setIsTenantModalOpen(true);
  };

  const handleEditTenant = (tenant: Tenant) => {
    setSelectedTenant(tenant);
    setIsTenantModalOpen(true);
  };

  const handleSaveTenant = async (tenantData: any) => {
    try {
      setModalLoading(true);
      const token = sessionStorage.getItem('token');
      const url = selectedTenant
        ? `${API_BASE}/${selectedTenant.tenant_id}`
        : `${API_BASE}/`;

      const response = await fetch(url, {
        method: selectedTenant ? 'PUT' : 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(tenantData)
      });

      const data = await response.json();

      if (data.success) {
        await fetchTenants();
        setIsTenantModalOpen(false);
        showNotification(
          selectedTenant ? 'Tenant Updated' : 'Tenant Created',
          data.message,
          'success'
        );
      } else {
        showNotification('Error', data.message || 'Failed to save tenant', 'error');
      }
    } catch (error) {
      console.error('Error saving tenant:', error);
      showNotification('Error', 'An error occurred while saving', 'error');
    } finally {
      setModalLoading(false);
    }
  };

  // Handlers for Staff Vehicles
  const handleViewStaffVehicles = (staff: Staff) => {
    setSelectedStaffForVehicle(staff);
    fetchStaffVehicles(staff.staff_id);
    setIsViewVehiclesModalOpen(true);
  };

  const handleRegisterVehicleForStaff = (staff: Staff) => {
    setSelectedStaffForVehicle(staff);
    setIsVehicleModalOpen(true);
  };

  const handleSaveVehicle = async (vehicleData: any) => {
    try {
      setModalLoading(true);
      const token = sessionStorage.getItem('token');
      const response = await fetch(`${API_BASE}/vehicles`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(vehicleData)
      });

      const data = await response.json();

      if (data.success) {
        setIsVehicleModalOpen(false);
        // Refresh vehicles if view modal is open
        if (selectedStaffForVehicle) {
          fetchStaffVehicles(selectedStaffForVehicle.staff_id);
        }
        showNotification('Vehicle Registered', data.message, 'success');
      } else {
        showNotification('Error', data.message || 'Failed to register vehicle', 'error');
      }
    } catch (error) {
      console.error('Error saving vehicle:', error);
      showNotification('Error', 'An error occurred while saving', 'error');
    } finally {
      setModalLoading(false);
    }
  };

  // Handlers for Space Assignment
  const handleAssignSpaces = async (tenant: Tenant) => {
    setSelectedTenant(tenant);
    await Promise.all([
      fetchAvailableSpaces(),
      fetchAssignedSpaces(tenant.tenant_id)
    ]);
    setIsSpaceAssignmentModalOpen(true);
  };

  const handleSaveSpaceAssignment = async (spaceIds: number[]) => {
    try {
      setModalLoading(true);
      const token = sessionStorage.getItem('token');
      const response = await fetch(`${API_BASE}/tenants/${selectedTenant?.tenant_id}/spaces`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ space_ids: spaceIds })
      });

      const data = await response.json();

      if (data.success) {
        setIsSpaceAssignmentModalOpen(false);
        showNotification('Spaces Assigned', data.message, 'success');
      } else {
        showNotification('Error', data.message || 'Failed to assign spaces', 'error');
      }
    } catch (error) {
      console.error('Error assigning spaces:', error);
      showNotification('Error', 'An error occurred while assigning spaces', 'error');
    } finally {
      setModalLoading(false);
    }
  };

  // Handlers for Zone Allocation
  const handleAllocateZones = async (tenant: Tenant) => {
    setSelectedTenant(tenant);
    await Promise.all([
      fetchZones(),
      fetchCurrentAllocations(tenant.tenant_id)
    ]);
    setIsZoneAllocationModalOpen(true);
  };

  const handleSaveZoneAllocation = async (allocations: any[]) => {
    try {
      setModalLoading(true);
      const token = sessionStorage.getItem('token');
      const response = await fetch(`${API_BASE}/tenants/${selectedTenant?.tenant_id}/zone-allocations`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ allocations })
      });

      const data = await response.json();

      if (data.success) {
        setIsZoneAllocationModalOpen(false);
        showNotification('Allocations Saved', data.message, 'success');
      } else {
        showNotification('Error', data.message || 'Failed to save allocations', 'error');
      }
    } catch (error) {
      console.error('Error saving allocations:', error);
      showNotification('Error', 'An error occurred while saving allocations', 'error');
    } finally {
      setModalLoading(false);
    }
  };

  // Handlers for Contracts
  const handleAddContract = () => {
    setSelectedContract(null);
    setIsContractModalOpen(true);
  };

  const handleEditContract = (contract: Contract) => {
    setSelectedContract(contract);
    setIsContractModalOpen(true);
  };

  const handleSaveContract = async (contractData: any) => {
    try {
      setModalLoading(true);
      const token = sessionStorage.getItem('token');
      const url = selectedContract
        ? `${API_BASE}/contracts/${selectedContract.contract_id}`
        : `${API_BASE}/contracts`;

      const response = await fetch(url, {
        method: selectedContract ? 'PUT' : 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(contractData)
      });

      const data = await response.json();

      if (data.success) {
        await fetchContracts();
        setIsContractModalOpen(false);
        showNotification(
          selectedContract ? 'Contract Updated' : 'Contract Created',
          data.message,
          'success'
        );
      } else {
        showNotification('Error', data.message || 'Failed to save contract', 'error');
      }
    } catch (error) {
      console.error('Error saving contract:', error);
      showNotification('Error', 'An error occurred while saving', 'error');
    } finally {
      setModalLoading(false);
    }
  };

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
                onClick={() => setActiveTab('staff')}
                className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm transition-all ${activeTab === 'staff' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                  }`}
              >
                <Users size={18} /> Staff
              </button>
              <button
                onClick={() => setActiveTab('tenants')}
                className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm transition-all ${activeTab === 'tenants' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                  }`}
              >
                <Building2 size={18} /> Tenants
              </button>
              <button
                onClick={() => setActiveTab('contracts')}
                className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm transition-all ${activeTab === 'contracts' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                  }`}
              >
                <FileText size={18} /> Contracts
              </button>
            </div>

            <button
              onClick={() => {
                if (activeTab === 'staff') handleAddStaff();
                else if (activeTab === 'tenants') handleAddTenant();
                else handleAddContract();
              }}
              className="flex items-center gap-2 px-6 py-2.5 w-fit bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg"
            >
              <Plus size={20} />
              New {activeTab === 'staff' ? 'Staff Member' :
                activeTab === 'tenants' ? 'Tenant' : 'Contract'}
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
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    {activeTab === 'contracts' ? (
                      <>
                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Tenant / Dept</th>
                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Start Date</th>
                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">End Date</th>
                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Monthly Rate</th>
                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Slots</th>
                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Status</th>
                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Actions</th>
                      </>
                    ) : activeTab === 'staff' ? (
                      <>
                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Name</th>
                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Email</th>
                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Vehicles</th>
                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Status</th>
                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Actions</th>
                      </>
                    ) : (
                      <>
                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Tenant Name</th>
                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Type</th>
                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Billing Email</th>
                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Status</th>
                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Contracts</th>
                        <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Actions</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeTab === 'contracts' ? (
                    contracts.length > 0 ? contracts.map((contract) => (
                      <tr key={`contract-${contract.contract_id}`} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-5">
                          <div>
                            <p className="font-bold text-slate-900">{contract.tenant_name}</p>
                            <p className="text-xs text-slate-400">{contract.tenant_type}</p>
                          </div>
                        </td>
                        <td className="px-6 py-5 text-sm text-slate-600">
                          {new Date(contract.start_date).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-5 text-sm text-slate-600">
                          {new Date(contract.end_date).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-5 font-bold text-slate-700">
                          ₱{parseFloat(contract.monthly_rate.toString()).toLocaleString()}.00
                        </td>
                        <td className="px-6 py-5 text-sm text-slate-600">
                          {contract.max_slots} slots
                        </td>
                        <td className="px-6 py-5">
                          <span className={`px-3 py-1 text-[10px] font-black rounded-full uppercase ${contract.computed_status === 'Active' ? 'bg-emerald-50 text-emerald-600' :
                              contract.computed_status === 'Expiring' ? 'bg-amber-50 text-amber-600' :
                                'bg-slate-50 text-slate-600'
                            }`}>
                            {contract.computed_status || contract.status}
                          </span>
                        </td>
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleEditContract(contract)}
                              className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                              title="Edit contract"
                            >
                              <Edit2 className="w-4 h-4 text-slate-400" />
                            </button>
                            <button className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
                              <MoreVertical className="w-4 h-4 text-slate-400" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                          No contracts found
                        </td>
                      </tr>
                    )
                  ) : activeTab === 'staff' ? (
                    staff.length > 0 ? staff.map((member) => (
                      <tr key={`staff-${member.staff_id}`} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-5 font-bold text-slate-900">{member.name}</td>
                        <td className="px-6 py-5 text-sm text-slate-600">{member.email || '—'}</td>
                        <td className="px-6 py-5">
                          <button
                            onClick={() => handleViewStaffVehicles(member)}
                            className="inline-flex items-center gap-1 px-3 py-1 bg-blue-50 text-blue-600 rounded-lg text-xs font-medium hover:bg-blue-100 transition-colors"
                          >
                            <Car size={14} />
                            <span>View Vehicles</span>
                          </button>
                        </td>
                        <td className="px-6 py-5">
                          <span className={`px-2 py-1 rounded-full text-xs font-bold ${member.status === 'Active' ? 'bg-green-50 text-green-600' :
                              member.status === 'Suspended' ? 'bg-amber-50 text-amber-600' :
                                'bg-slate-50 text-slate-600'
                            }`}>
                            {member.status}
                          </span>
                        </td>
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleEditStaff(member)}
                              className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                              title="Edit staff"
                            >
                              <Edit2 className="w-4 h-4 text-slate-400" />
                            </button>
                            <button
                              onClick={() => handleRegisterVehicleForStaff(member)}
                              className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                              title="Register vehicle"
                            >
                              <Car className="w-4 h-4 text-slate-400" />
                            </button>
                            <button className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
                              <MoreVertical className="w-4 h-4 text-slate-400" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan={5} className="px-6 py-12 text-center text-slate-400">
                          No staff members found
                        </td>
                      </tr>
                    )
                  ) : (
                    tenants.length > 0 ? tenants.map((tenant) => (
                      <tr key={`tenant-${tenant.tenant_id}`} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-5 font-bold text-slate-900">{tenant.name} \</td>
                        <td className="px-6 py-5 text-sm text-slate-600">{tenant.tenant_type} \</td>
                        <td className="px-6 py-5 text-sm text-slate-600">{tenant.billing_email || '—'} \</td>
                        <td className="px-6 py-5">
                          <span className={`px-2 py-1 rounded-full text-xs font-bold ${tenant.status === 'Active' ? 'bg-green-50 text-green-600' :
                              tenant.status === 'Suspended' ? 'bg-amber-50 text-amber-600' :
                                'bg-slate-50 text-slate-600'
                            }`}>
                            {tenant.status}
                          </span>
                        </td>
                        <td className="px-6 py-5 text-sm text-slate-600">
                          {tenant.contract_count || 0} active
                        </td>
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleEditTenant(tenant)}
                              className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                              title="Edit tenant"
                            >
                              <Edit2 className="w-4 h-4 text-slate-400" />
                            </button>
                            <button
                              onClick={() => handleAssignSpaces(tenant)}
                              className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                              title="Assign parking spaces"
                            >
                              <Tag className="w-4 h-4 text-slate-400" />
                            </button>
                            <button
                              onClick={() => handleAllocateZones(tenant)}
                              className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                              title="Zone allocation"
                            >
                              <Filter className="w-4 h-4 text-slate-400" />
                            </button>
                            <button className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
                              <MoreVertical className="w-4 h-4 text-slate-400" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                          No tenants found
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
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

        <VehicleModal
          isOpen={isVehicleModalOpen}
          onClose={() => setIsVehicleModalOpen(false)}
          onSave={handleSaveVehicle}
          tenantId={selectedStaffForVehicle?.tenant_id}
          loading={modalLoading}
        />

        <SpaceAssignmentModal
          isOpen={isSpaceAssignmentModalOpen}
          onClose={() => setIsSpaceAssignmentModalOpen(false)}
          onSave={handleSaveSpaceAssignment}
          tenant={selectedTenant}
          availableSpaces={availableSpaces}
          assignedSpaces={assignedSpaces}
          loading={modalLoading}
        />

        <ZoneAllocationModal
          isOpen={isZoneAllocationModalOpen}
          onClose={() => setIsZoneAllocationModalOpen(false)}
          onSave={handleSaveZoneAllocation}
          tenant={selectedTenant}
          zones={zones}
          currentAllocations={currentAllocations}
          loading={modalLoading}
        />

        <ViewVehiclesModal
          isOpen={isViewVehiclesModalOpen}
          onClose={() => setIsViewVehiclesModalOpen(false)}
          staff={selectedStaffForVehicle}
          vehicles={staffVehicles}
          loading={modalLoading}
          onRegisterVehicle={() => handleRegisterVehicleForStaff(selectedStaffForVehicle!)}
        />

        {/* Notification Modal */}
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