import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../../components/Layout';
import PageWrapper from '@/components/PageWrapper';
import {
  Shield, Plus, Search, Edit2, Trash2, Copy, CheckCircle, X, Save,
  Users, Key, Settings, Lock, Unlock, Eye, ChevronDown,
  Loader2, AlertCircle, MoreVertical
} from 'lucide-react';

// Matches the test.role table schema exactly
interface Role {
  role_id: number;
  role_name: string;
  permissions: string[]; // JSONB array of permission IDs
}

interface Permission {
  id: string;
  name: string;
  module: string;
  description: string;
}

interface Module {
  id: string;
  name: string;
  icon: React.ReactNode;
  permissions: Permission[];
}

// Notification Modal Props
interface NotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  message: string;
  type: 'success' | 'error';
}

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
            className={`w-full px-5 py-3 rounded-md text-base font-medium text-white ${
              type === 'success' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'
            } transition-colors`}
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );
};

// Confirmation Modal Props
interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  loading?: boolean;
  confirmText?: string;
  confirmColor?: 'red' | 'green';
}

const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen, onClose, onConfirm, title, message, loading,
  confirmText = 'Confirm', confirmColor = 'red'
}) => {
  if (!isOpen) return null;

  const buttonColorClass = confirmColor === 'red' ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700';

  return (
    <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg p-8">
        <div className="text-center">
          <div className={`mx-auto flex items-center justify-center h-16 w-16 rounded-full ${confirmColor === 'red' ? 'bg-red-100' : 'bg-green-100'} mb-5`}>
            <AlertCircle className={`h-8 w-8 ${confirmColor === 'red' ? 'text-red-600' : 'text-green-600'}`} />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-3">{title}</h3>
          <p className="text-base text-gray-500 mb-8">{message}</p>
          <div className="flex space-x-4">
            <button onClick={onClose} className="flex-1 px-5 py-3 border border-gray-300 rounded-md text-base font-medium text-gray-700 hover:bg-gray-50 transition-colors" disabled={loading}>
              Cancel
            </button>
            <button onClick={onConfirm} disabled={loading} className={`flex-1 ${buttonColorClass} text-white px-5 py-3 rounded-md text-base font-medium disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center transition-colors`}>
              {loading ? <><Loader2 className="w-5 h-5 mr-2 animate-spin" />{confirmText}...</> : confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Role Modal Component
interface RoleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (roleData: any) => void;
  role?: Role | null;
  loading: boolean;
}

const RoleModal: React.FC<RoleModalProps> = ({ isOpen, onClose, onSave, role, loading }) => {
  const [formData, setFormData] = useState({ role_name: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (role) {
      setFormData({ role_name: role.role_name || '' });
    } else {
      setFormData({ role_name: '' });
    }
    setErrors({});
  }, [role, isOpen]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.role_name.trim()) newErrors.role_name = 'Role name is required';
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
          <h2 className="text-2xl font-semibold text-gray-800">{role ? 'Edit Role' : 'Create New Role'}</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-base font-medium text-gray-700 mb-2">Role Name *</label>
            <input
              type="text"
              value={formData.role_name}
              onChange={(e) => setFormData({...formData, role_name: e.target.value})}
              className={`w-full px-4 py-3 border rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-black ${errors.role_name ? 'border-red-500' : 'border-gray-300'}`}
              placeholder="e.g., SystemAdmin, Cashier"
            />
            {errors.role_name && <p className="text-red-500 text-sm mt-1">{errors.role_name}</p>}
          </div>

          <div className="flex justify-end space-x-4 pt-4">
            <button type="button" onClick={onClose} className="px-6 py-3 border border-gray-300 rounded-lg text-base font-medium text-gray-700 hover:bg-gray-50 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="bg-black hover:bg-gray-800 text-white px-6 py-3 rounded-lg text-base font-medium inline-flex items-center disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
              {loading ? <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Saving...</> : <><Save className="w-5 h-5 mr-2" /> {role ? 'Update Role' : 'Create Role'}</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Permission Modal Component
interface PermissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (permissions: string[]) => void;
  role: Role | null;
  modules: Module[];
  loading: boolean;
}

const PermissionModal: React.FC<PermissionModalProps> = ({ isOpen, onClose, onSave, role, modules, loading }) => {
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [expandedModules, setExpandedModules] = useState<string[]>([]);

  useEffect(() => {
    if (role) {
      setSelectedPermissions(role.permissions || []);
    } else {
      setSelectedPermissions([]);
    }
  }, [role, isOpen]);

  const toggleModule = (moduleId: string) => {
    setExpandedModules(prev => prev.includes(moduleId) ? prev.filter(id => id !== moduleId) : [...prev, moduleId]);
  };

  const togglePermission = (permissionId: string) => {
    setSelectedPermissions(prev => prev.includes(permissionId) ? prev.filter(id => id !== permissionId) : [...prev, permissionId]);
  };

  const selectAllInModule = (module: Module) => {
    const modulePermissionIds = module.permissions.map(p => p.id);
    const allSelected = modulePermissionIds.every(id => selectedPermissions.includes(id));

    if (allSelected) {
      setSelectedPermissions(prev => prev.filter(id => !modulePermissionIds.includes(id)));
    } else {
      setSelectedPermissions(prev => [...new Set([...prev, ...modulePermissionIds])]);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl p-8 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-2xl font-semibold text-gray-800">Manage Permissions</h2>
            <p className="text-base text-gray-500 mt-1">{role?.role_name} - Configure access rights (JSONB)</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        <div className="space-y-4 mb-8">
          {modules.map((module) => (
            <div key={module.id} className="border border-gray-200 rounded-lg overflow-hidden">
              <div className="flex items-center justify-between p-4 bg-gray-50 cursor-pointer hover:bg-gray-100 transition-colors" onClick={() => toggleModule(module.id)}>
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-purple-50 rounded-lg">{module.icon}</div>
                  <div>
                    <h3 className="font-semibold text-gray-800">{module.name}</h3>
                    <p className="text-sm text-gray-500">{module.permissions.length} permissions</p>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <button
                    onClick={(e) => { e.stopPropagation(); selectAllInModule(module); }}
                    className="text-sm text-black hover:text-gray-800 font-medium"
                  >
                    {module.permissions.every(p => selectedPermissions.includes(p.id)) ? 'Deselect All' : 'Select All'}
                  </button>
                  <ChevronDown className={`w-5 h-5 text-gray-500 transition-transform ${expandedModules.includes(module.id) ? 'rotate-180' : ''}`} />
                </div>
              </div>

              {expandedModules.includes(module.id) && (
                <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                  {module.permissions.map((permission) => (
                    <label key={permission.id} className="flex items-start space-x-3 p-3 hover:bg-gray-50 rounded-lg cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedPermissions.includes(permission.id)}
                        onChange={() => togglePermission(permission.id)}
                        className="mt-1 w-4 h-4 text-black rounded border-gray-300 focus:ring-gray-500"
                      />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-800">{permission.name}</p>
                        <p className="text-xs text-gray-500">{permission.description}</p>
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="flex justify-end space-x-4">
          <button onClick={onClose} className="px-6 py-3 border border-gray-300 rounded-lg text-base font-medium text-gray-700 hover:bg-gray-50 transition-colors">
            Cancel
          </button>
          <button onClick={() => onSave(selectedPermissions)} disabled={loading} className="bg-black hover:bg-gray-800 text-white px-6 py-3 rounded-lg text-base font-medium inline-flex items-center disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
            {loading ? <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Saving...</> : <><Save className="w-5 h-5 mr-2" /> Save JSONB Permissions</>}
          </button>
        </div>
      </div>
    </div>
  );
};

const RoleManagement = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  const [permissionModalLoading, setPermissionModalLoading] = useState(false);
  
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [isPermissionModalOpen, setIsPermissionModalOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  
  const [notification, setNotification] = useState<{ isOpen: boolean; title: string; message: string; type: 'success' | 'error'; }>({ isOpen: false, title: '', message: '', type: 'success' });
  const [confirmDelete, setConfirmDelete] = useState<{ isOpen: boolean; role_id: number | null; role_name: string; }>({ isOpen: false, role_id: null, role_name: '' });

  const [roles, setRoles] = useState<Role[]>([]);

  // FULL COMPREHENSIVE MODULE LIST MAPPED FROM authMiddleware.js
  const [modules] = useState<Module[]>([
      {
        id: 'dashboard', name: 'Dashboard & Analytics', icon: <Eye className="w-5 h-5 text-black" />,
        permissions: [
          { id: 'view_dashboard', name: 'View Dashboard', module: 'dashboard', description: 'Access dashboard overview and live map data.' },
          { id: 'view_stats', name: 'View System Stats', module: 'dashboard', description: 'Access system audit logs and detailed statistics.' }
        ]
      },
      {
        id: 'sidebar_nav', name: 'Sidebar Navigation Visibility', icon: <Search className="w-5 h-5 text-black" />,
        permissions: [
          { id: 'show_nav_map', name: 'Show Parking Map', module: 'sidebar_nav', description: 'Show the Parking Map button in the sidebar.' },
          { id: 'show_nav_checkin', name: 'Show Check In/Out', module: 'sidebar_nav', description: 'Show Check In, Check Out, and Booking buttons.' },
          { id: 'show_nav_validations', name: 'Show Validations', module: 'sidebar_nav', description: 'Show the Validations button in the sidebar.' },
          { id: 'show_nav_staff', name: 'Show Staff & Tenants', module: 'sidebar_nav', description: 'Show the Staff & Tenants button in the sidebar.' },
          { id: 'show_nav_financials', name: 'Show Financials', module: 'sidebar_nav', description: 'Show the Financials button in the sidebar.' },
          { id: 'show_nav_rates', name: 'Show Rates', module: 'sidebar_nav', description: 'Show the Rates button in the sidebar.' },
          { id: 'show_nav_history', name: 'Show History', module: 'sidebar_nav', description: 'Show the History button in the sidebar.' },
          { id: 'show_nav_reports', name: 'Show Reports', module: 'sidebar_nav', description: 'Show the Reports button in the sidebar.' }
        ]
      },
      {
        id: 'gate_ops', name: 'Gate Operations', icon: <Key className="w-5 h-5 text-black" />,
        permissions: [
          { id: 'process_checkin', name: 'Process Check-In', module: 'gate_ops', description: 'Perform manual check-in and manage reservations.' },
          { id: 'process_checkout', name: 'Process Check-Out', module: 'gate_ops', description: 'View parked vehicles and initiate check-out.' },
          { id: 'process_payment', name: 'Process Payments', module: 'gate_ops', description: 'Collect fees and finalize check-outs.' }
        ]
      },
      {
        id: 'records', name: 'Records & Reports', icon: <Search className="w-5 h-5 text-black" />,
        permissions: [
          { id: 'view_checkin_history', name: 'View Parking History', module: 'records', description: 'Access full vehicle entry/exit history logs.' },
          { id: 'view_reports', name: 'View Financial Reports', module: 'records', description: 'View financial breakdown, revenue, and tenant reports.' }
        ]
      },
      {
        id: 'configuration', name: 'System Configuration', icon: <Settings className="w-5 h-5 text-black" />,
        permissions: [
          { id: 'manage_map', name: 'Manage Parking Map', module: 'configuration', description: 'Edit zone layouts, add/remove spaces, and configure lot capacity.' },
          { id: 'manage_rates', name: 'Manage Parking Rates', module: 'configuration', description: 'Create and update base, hourly, and overnight rates.' }
        ]
      },
      {
        id: 'users', name: 'User & Staff Management', icon: <Users className="w-5 h-5 text-black" />,
        permissions: [
          { id: 'view_users', name: 'View Users & Staff', module: 'users', description: 'View the list of system users, staff, and external tenants.' },
          { id: 'create_user', name: 'Create Users', module: 'users', description: 'Create new system users.' },
          { id: 'edit_user', name: 'Edit Users & Staff', module: 'users', description: 'Modify users, staff members, and hospital tenants.' },
          { id: 'delete_user', name: 'Delete Users & Staff', module: 'users', description: 'Permanently remove user and tenant records.' }
        ]
      },
      {
        id: 'roles', name: 'Role Management', icon: <Shield className="w-5 h-5 text-black" />,
        permissions: [
          { id: 'view_roles', name: 'View Roles', module: 'roles', description: 'View the list of security roles.' },
          { id: 'manage_permissions', name: 'Manage Permissions', module: 'roles', description: 'Create, edit, duplicate, and delete roles and permissions.' }
        ]
      }
    ]);

  // --- 1. FETCH ROLES ---
  const fetchRoles = useCallback(async () => {
    try {
      setLoading(true);
      const token = sessionStorage.getItem('token');
      const response = await fetch('/api/role', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setRoles(data.data);
      } else {
        setNotification({ isOpen: true, title: 'Error', message: 'Failed to load roles.', type: 'error' });
      }
    } catch (err) {
      setNotification({ isOpen: true, title: 'Network Error', message: 'Could not connect to server.', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRoles();
  }, [fetchRoles]);

  // --- UI Triggers ---
  const handleAddRole = () => { setSelectedRole(null); setIsRoleModalOpen(true); };
  const handleEditRole = (role: Role) => { setSelectedRole(role); setIsRoleModalOpen(true); };
  const handleManagePermissions = (role: Role) => { setSelectedRole(role); setIsPermissionModalOpen(true); };
  const handleDeleteClick = (role: Role) => { setConfirmDelete({ isOpen: true, role_id: role.role_id, role_name: role.role_name }); };

  // --- 2. CREATE/UPDATE ROLE NAME ---
  const handleSaveRole = async (roleData: any) => {
    try {
      setModalLoading(true);
      const token = sessionStorage.getItem('token');
      const url = selectedRole ? `/api/role/${selectedRole.role_id}` : '/api/role';
      const method = selectedRole ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(roleData)
      });
      
      const data = await response.json();

      if (data.success) {
        await fetchRoles(); // Refresh roles table
        setNotification({ isOpen: true, title: 'Success', message: `Role ${selectedRole ? 'updated' : 'created'} successfully.`, type: 'success' });
        setIsRoleModalOpen(false);
      } else {
        setNotification({ isOpen: true, title: 'Error', message: data.message, type: 'error' });
      }
    } catch (err) {
      setNotification({ isOpen: true, title: 'Error', message: 'An error occurred while saving.', type: 'error' });
    } finally {
      setModalLoading(false);
    }
  };

  // --- 3. UPDATE JSONB PERMISSIONS ---
  const handleSavePermissions = async (permissionIds: string[]) => {
    if (!selectedRole) return;
    try {
      setPermissionModalLoading(true);
      const token = sessionStorage.getItem('token');
      
      const response = await fetch(`/api/role/${selectedRole.role_id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ permissions: permissionIds })
      });

      const data = await response.json();

      if (data.success) {
        await fetchRoles(); // Refresh roles
        setNotification({ isOpen: true, title: 'Success', message: `Permissions for ${selectedRole.role_name} updated.`, type: 'success' });
        setIsPermissionModalOpen(false);
      } else {
        setNotification({ isOpen: true, title: 'Error', message: data.message, type: 'error' });
      }
    } catch (err) {
      setNotification({ isOpen: true, title: 'Error', message: 'Failed to update permissions.', type: 'error' });
    } finally {
      setPermissionModalLoading(false);
    }
  };

  // --- 4. DELETE ROLE ---
  const handleConfirmDelete = async () => {
    if (!confirmDelete.role_id) return;
    try {
      setLoading(true);
      const token = sessionStorage.getItem('token');
      
      const response = await fetch(`/api/role/${confirmDelete.role_id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      const data = await response.json();

      if (data.success) {
        await fetchRoles(); // Refresh roles
        setNotification({ isOpen: true, title: 'Success', message: 'Role deleted successfully.', type: 'success' });
      } else {
        // Catches "Cannot delete because users are assigned" error
        setNotification({ isOpen: true, title: 'Cannot Delete', message: data.message, type: 'error' });
      }
      setConfirmDelete({ isOpen: false, role_id: null, role_name: '' });
    } catch (err) {
      setNotification({ isOpen: true, title: 'Error', message: 'An error occurred while deleting.', type: 'error' });
      setConfirmDelete({ isOpen: false, role_id: null, role_name: '' });
    } finally {
      setLoading(false);
    }
  };

  // --- 5. DUPLICATE ROLE ---
  const handleDuplicateRole = async (role: Role) => {
    try {
      setLoading(true);
      const token = sessionStorage.getItem('token');
      const payload = {
        role_name: `${role.role_name} (Copy)`,
        permissions: role.permissions
      };

      const response = await fetch('/api/role', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });
      
      const data = await response.json();

      if (data.success) {
        await fetchRoles(); // Refresh roles
        setNotification({ isOpen: true, title: 'Success', message: 'Role duplicated successfully.', type: 'success' });
      } else {
        setNotification({ isOpen: true, title: 'Error', message: data.message, type: 'error' });
      }
    } catch (err) {
      setNotification({ isOpen: true, title: 'Error', message: 'Failed to duplicate role.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const filteredRoles = roles.filter(role => role.role_name.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <Layout>
      <PageWrapper>
        <div className="min-h-screen bg-gray-50 p-6 md:p-8">
          <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center space-x-4">
              <div className="p-3 bg-gray-50 rounded-xl"><Shield className="w-8 h-8 text-amber-600" /></div>
              <div>
                <h1 className="text-3xl font-semibold text-gray-800">Role Management</h1>
                <p className="text-base text-gray-500">Manage roles and permissions (JSONB mapping)</p>
              </div>
            </div>
            <button onClick={handleAddRole} className="bg-black hover:bg-gray-800 text-white px-6 py-3 rounded-lg text-base font-medium inline-flex items-center shadow-md transition-colors">
              <Plus className="w-5 h-5 mr-2" /> Create New Role
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-6 mb-8">
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <p className="text-sm md:text-base text-gray-500">Total Roles</p>
              <p className="text-2xl md:text-3xl font-semibold text-gray-800 mt-1">{roles.length}</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <p className="text-sm md:text-base text-gray-500">System Modules</p>
              <p className="text-2xl md:text-3xl font-semibold text-gray-800 mt-1">{modules.length}</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <p className="text-sm md:text-base text-gray-500">Available Permissions</p>
              <p className="text-2xl md:text-3xl font-semibold text-purple-600 mt-1">
                {modules.reduce((sum, m) => sum + m.permissions.length, 0)}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 mb-8">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search roles by name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-black"
              />
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            {loading ? (
              <div className="p-12 text-center">
                 <Loader2 className="w-8 h-8 animate-spin text-purple-600 mx-auto mb-4" />
                 <p className="text-gray-500">Loading roles from database...</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-6 py-4 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Role Name</th>
                      <th className="px-6 py-4 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Assigned Permissions</th>
                      <th className="px-6 py-4 text-left text-sm font-medium text-gray-500 uppercase tracking-wider text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {filteredRoles.length > 0 ? (
                      filteredRoles.map((role) => (
                        <tr key={role.role_id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-5">
                            <p className="text-base font-bold text-gray-800">{role.role_name}</p>
                          </td>
                          <td className="px-6 py-5">
                            <button
                              onClick={() => handleManagePermissions(role)}
                              className="inline-flex items-center px-3 py-1.5 bg-gray-100 text-black rounded-lg text-sm font-bold hover:bg-gray-200 transition-colors"
                            >
                              <Key className="w-4 h-4 mr-1.5 text-gray-600" />
                              {role.permissions?.length || 0} JSONB Permissions
                            </button>
                          </td>
                          <td className="px-6 py-5">
                            <div className="flex items-center justify-end space-x-2">
                              <button onClick={() => handleEditRole(role)} className="p-2 hover:bg-gray-200 rounded-lg transition-colors" title="Edit role">
                                <Edit2 className="w-5 h-5 text-gray-500 hover:text-purple-600" />
                              </button>
                              <button onClick={() => handleDuplicateRole(role)} className="p-2 hover:bg-gray-200 rounded-lg transition-colors" title="Duplicate role">
                                <Copy className="w-5 h-5 text-gray-500 hover:text-blue-600" />
                              </button>
                              <button onClick={() => handleDeleteClick(role)} className="p-2 hover:bg-gray-200 rounded-lg transition-colors" title="Delete role">
                                <Trash2 className="w-5 h-5 text-gray-500 hover:text-red-600" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={3} className="px-8 py-12 text-center text-gray-500">
                          <Shield className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                          <p className="text-lg">No roles found</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
            <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
              <p className="text-sm text-gray-500">Showing {filteredRoles.length} of {roles.length} roles</p>
            </div>
          </div>
        </div>

        {/* Modals */}
        <RoleModal isOpen={isRoleModalOpen} onClose={() => { setIsRoleModalOpen(false); setSelectedRole(null); }} onSave={handleSaveRole} role={selectedRole} loading={modalLoading} />
        <PermissionModal isOpen={isPermissionModalOpen} onClose={() => { setIsPermissionModalOpen(false); setSelectedRole(null); }} onSave={handleSavePermissions} role={selectedRole} modules={modules} loading={permissionModalLoading} />
        <ConfirmModal isOpen={confirmDelete.isOpen} onClose={() => setConfirmDelete({ isOpen: false, role_id: null, role_name: '' })} onConfirm={handleConfirmDelete} title="Delete Role" message={`Are you sure you want to delete "${confirmDelete.role_name}"?`} loading={loading} confirmText="Delete" confirmColor="red" />
        <NotificationModal isOpen={notification.isOpen} onClose={() => setNotification({ ...notification, isOpen: false })} title={notification.title} message={notification.message} type={notification.type} />
      </PageWrapper>
    </Layout>
  );
};

export default RoleManagement;