import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../../components/Layout';
import PageWrapper from '@/components/PageWrapper';
import {
  Shield, Plus, Search, Edit2, Trash2, Copy, CheckCircle, X, Save,
  Users, Key, Settings, Lock, Unlock, Eye, EyeOff, ChevronDown,
  Loader2, AlertCircle, MoreVertical, UserCheck, UserX
} from 'lucide-react';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"

// Role type definition
interface Role {
  id: number;
  name: string;
  description: string;
  userCount: number;
  permissions: Permission[];
  createdAt: string;
  status: 'Active' | 'Inactive';
}

// Permission type definition
interface Permission {
  id: string;
  name: string;
  module: string;
  description: string;
}

// Module type definition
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

// Confirmation Modal Component
const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  loading,
  confirmText = 'Confirm',
  confirmColor = 'red'
}) => {
  if (!isOpen) return null;

  const buttonColorClass = confirmColor === 'red'
    ? 'bg-red-600 hover:bg-red-700'
    : 'bg-green-600 hover:bg-green-700';

  return (
    <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg p-8">
        <div className="text-center">
          <div className={`mx-auto flex items-center justify-center h-16 w-16 rounded-full ${
            confirmColor === 'red' ? 'bg-red-100' : 'bg-green-100'
          } mb-5`}>
            <AlertCircle className={`h-8 w-8 ${
              confirmColor === 'red' ? 'text-red-600' : 'text-green-600'
            }`} />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-3">{title}</h3>
          <p className="text-base text-gray-500 mb-8">{message}</p>
          <div className="flex space-x-4">
            <button
              onClick={onClose}
              className="flex-1 px-5 py-3 border border-gray-300 rounded-md text-base font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              disabled={loading}
              className={`flex-1 ${buttonColorClass} text-white px-5 py-3 rounded-md text-base font-medium disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center transition-colors`}
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  {confirmText}...
                </>
              ) : (
                confirmText
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Role Modal Props
interface RoleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (roleData: any) => void;
  role?: Role | null;
  loading: boolean;
}

// Role Modal Component
const RoleModal: React.FC<RoleModalProps> = ({ isOpen, onClose, onSave, role, loading }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    status: 'Active'
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (role) {
      setFormData({
        name: role.name || '',
        description: role.description || '',
        status: role.status || 'Active'
      });
    } else {
      setFormData({
        name: '',
        description: '',
        status: 'Active'
      });
    }
    setErrors({});
  }, [role, isOpen]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Role name is required';
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Description is required';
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
            {role ? 'Edit Role' : 'Create New Role'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Role Name */}
          <div>
            <label className="block text-base font-medium text-gray-700 mb-2">
              Role Name *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              className={`w-full px-4 py-3 border rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-black ${
                errors.name ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="e.g., Admin, Manager, Cashier"
            />
            {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name}</p>}
          </div>

          {/* Description */}
          <div>
            <label className="block text-base font-medium text-gray-700 mb-2">
              Description *
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
              rows={3}
              className={`w-full px-4 py-3 border rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-purple-600 ${
                errors.description ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Describe the role and its responsibilities"
            />
            {errors.description && <p className="text-red-500 text-sm mt-1">{errors.description}</p>}
          </div>

          {/* Status (only for edit) */}
          {role && (
            <div>
              <label className="block text-base font-medium text-gray-700 mb-2">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({...formData, status: e.target.value})}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-purple-600"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          )}

          {/* Modal Actions */}
          <div className="flex justify-end space-x-4 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-3 border border-gray-300 rounded-lg text-base font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="bg-black hover:bg-gray-800 text-white px-6 py-3 rounded-lg text-base font-medium inline-flex items-center disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-5 h-5 mr-2" />
                  {role ? 'Update Role' : 'Create Role'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Permission Modal Props
interface PermissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (permissions: string[]) => void;
  role: Role | null;
  modules: Module[];
  loading: boolean;
}

// Permission Modal Component
const PermissionModal: React.FC<PermissionModalProps> = ({ isOpen, onClose, onSave, role, modules, loading }) => {
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [expandedModules, setExpandedModules] = useState<string[]>([]);

  useEffect(() => {
    if (role) {
      setSelectedPermissions(role.permissions.map(p => p.id));
    } else {
      setSelectedPermissions([]);
    }
  }, [role, isOpen]);

  const toggleModule = (moduleId: string) => {
    setExpandedModules(prev =>
      prev.includes(moduleId)
        ? prev.filter(id => id !== moduleId)
        : [...prev, moduleId]
    );
  };

  const togglePermission = (permissionId: string) => {
    setSelectedPermissions(prev =>
      prev.includes(permissionId)
        ? prev.filter(id => id !== permissionId)
        : [...prev, permissionId]
    );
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
            <h2 className="text-2xl font-semibold text-gray-800">
              Manage Permissions
            </h2>
            <p className="text-base text-gray-500 mt-1">
              {role?.name} - Configure access rights
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        <div className="space-y-4 mb-8">
          {modules.map((module) => (
            <div key={module.id} className="border border-gray-200 rounded-lg overflow-hidden">
              {/* Module Header */}
              <div
                className="flex items-center justify-between p-4 bg-gray-50 cursor-pointer hover:bg-gray-100 transition-colors"
                onClick={() => toggleModule(module.id)}
              >
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-purple-50 rounded-lg">
                    {module.icon}
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-800">{module.name}</h3>
                    <p className="text-sm text-gray-500">{module.permissions.length} permissions</p>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      selectAllInModule(module);
                    }}
                    className="text-sm text-black hover:text-gray-800 font-medium"
                  >
                    {module.permissions.every(p => selectedPermissions.includes(p.id))
                      ? 'Deselect All'
                      : 'Select All'
                    }
                  </button>
                  <ChevronDown
                    className={`w-5 h-5 text-gray-500 transition-transform ${
                      expandedModules.includes(module.id) ? 'rotate-180' : ''
                    }`}
                  />
                </div>
              </div>

              {/* Module Permissions */}
              {expandedModules.includes(module.id) && (
                <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                  {module.permissions.map((permission) => (
                    <label
                      key={permission.id}
                      className="flex items-start space-x-3 p-3 hover:bg-gray-50 rounded-lg cursor-pointer"
                    >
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

        {/* Modal Actions */}
        <div className="flex justify-end space-x-4">
          <button
            onClick={onClose}
            className="px-6 py-3 border border-gray-300 rounded-lg text-base font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => onSave(selectedPermissions)}
            disabled={loading}
            className="bg-black hover:bg-gray-800 text-white px-6 py-3 rounded-lg text-base font-medium inline-flex items-center disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-5 h-5 mr-2" />
                Save Permissions
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

const RoleManagement = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  const [permissionModalLoading, setPermissionModalLoading] = useState(false);
  
  // Modals state
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [isPermissionModalOpen, setIsPermissionModalOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  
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

  // Delete confirmation
  const [confirmDelete, setConfirmDelete] = useState<{
    isOpen: boolean;
    roleId: number | null;
    roleName: string;
  }>({
    isOpen: false,
    roleId: null,
    roleName: ''
  });

  // Sample roles data
  const [roles, setRoles] = useState<Role[]>([
    {
      id: 1,
      name: 'Administrator',
      description: 'Full system access with all permissions',
      userCount: 3,
      permissions: [],
      createdAt: '2024-01-15',
      status: 'Active'
    },
    {
      id: 2,
      name: 'Manager',
      description: 'Can manage operations, view reports, but cannot modify system settings',
      userCount: 5,
      permissions: [],
      createdAt: '2024-01-20',
      status: 'Active'
    },
    {
      id: 3,
      name: 'Cashier',
      description: 'Can process check-in/out, collect payments, view basic reports',
      userCount: 8,
      permissions: [],
      createdAt: '2024-02-01',
      status: 'Active'
    },
    {
      id: 4,
      name: 'Auditor',
      description: 'Read-only access to all transactions and reports',
      userCount: 2,
      permissions: [],
      createdAt: '2024-02-15',
      status: 'Inactive'
    },
    {
      id: 5,
      name: 'Parking Attendant',
      description: 'Can perform check-in/out operations only',
      userCount: 12,
      permissions: [],
      createdAt: '2024-03-01',
      status: 'Active'
    }
  ]);

  // Sample modules and permissions
  const [modules] = useState<Module[]>([
    {
      id: 'dashboard',
      name: 'Dashboard',
      icon: <Settings className="w-5 h-5 text-black" />,
      permissions: [
        { id: 'view_dashboard', name: 'View Dashboard', module: 'dashboard', description: 'Access to dashboard overview' },
        { id: 'view_stats', name: 'View Statistics', module: 'dashboard', description: 'View system statistics and charts' }
      ]
    },
    {
      id: 'checkin',
      name: 'Check-In Operations',
      icon: <Key className="w-5 h-5 text-black" />,
      permissions: [
        { id: 'process_checkin', name: 'Process Check-In', module: 'checkin', description: 'Perform vehicle check-in' },
        { id: 'view_checkin_history', name: 'View Check-In History', module: 'checkin', description: 'View check-in records' }
      ]
    },
    {
      id: 'checkout',
      name: 'Check-Out Operations',
      icon: <Unlock className="w-5 h-5 text-black" />,
      permissions: [
        { id: 'process_checkout', name: 'Process Check-Out', module: 'checkout', description: 'Perform vehicle check-out' },
        { id: 'calculate_fees', name: 'Calculate Fees', module: 'checkout', description: 'Calculate parking fees' },
        { id: 'process_payment', name: 'Process Payment', module: 'checkout', description: 'Process payment transactions' }
      ]
    },
    {
      id: 'users',
      name: 'User Management',
      icon: <Users className="w-5 h-5 text-black" />,
      permissions: [
        { id: 'view_users', name: 'View Users', module: 'users', description: 'View user list' },
        { id: 'create_user', name: 'Create User', module: 'users', description: 'Add new users' },
        { id: 'edit_user', name: 'Edit User', module: 'users', description: 'Modify user details' },
        { id: 'delete_user', name: 'Delete User', module: 'users', description: 'Remove users from system' }
      ]
    },
    {
      id: 'roles',
      name: 'Role Management',
      icon: <Shield className="w-5 h-5 text-black" />,
      permissions: [
        { id: 'view_roles', name: 'View Roles', module: 'roles', description: 'View role list' },
        { id: 'create_role', name: 'Create Role', module: 'roles', description: 'Add new roles' },
        { id: 'edit_role', name: 'Edit Role', module: 'roles', description: 'Modify role details' },
        { id: 'delete_role', name: 'Delete Role', module: 'roles', description: 'Remove roles' },
        { id: 'manage_permissions', name: 'Manage Permissions', module: 'roles', description: 'Assign permissions to roles' }
      ]
    },
    {
      id: 'reports',
      name: 'Reports',
      icon: <Eye className="w-5 h-5 text-black" />,
      permissions: [
        { id: 'view_reports', name: 'View Reports', module: 'reports', description: 'Access reports module' },
        { id: 'export_reports', name: 'Export Reports', module: 'reports', description: 'Export reports to CSV/Excel' }
      ]
    }
  ]);

  // Handle Add Role
  const handleAddRole = () => {
    setSelectedRole(null);
    setIsRoleModalOpen(true);
  };

  // Handle Edit Role
  const handleEditRole = (role: Role) => {
    setSelectedRole(role);
    setIsRoleModalOpen(true);
  };

  // Handle Manage Permissions
  const handleManagePermissions = (role: Role) => {
    setSelectedRole(role);
    setIsPermissionModalOpen(true);
  };

  // Handle Save Role
  const handleSaveRole = async (roleData: any) => {
    try {
      setModalLoading(true);
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      if (selectedRole) {
        // Update existing role
        setRoles(prev => prev.map(r => 
          r.id === selectedRole.id 
            ? { ...r, ...roleData }
            : r
        ));
        setNotification({
          isOpen: true,
          title: 'Role Updated',
          message: 'Role has been updated successfully.',
          type: 'success'
        });
      } else {
        // Create new role
        const newRole: Role = {
          id: roles.length + 1,
          ...roleData,
          userCount: 0,
          permissions: [],
          createdAt: new Date().toISOString().split('T')[0]
        };
        setRoles(prev => [...prev, newRole]);
        setNotification({
          isOpen: true,
          title: 'Role Created',
          message: 'New role has been created successfully.',
          type: 'success'
        });
      }
      setIsRoleModalOpen(false);
    } catch (err) {
      setNotification({
        isOpen: true,
        title: 'Error',
        message: 'An error occurred while saving the role.',
        type: 'error'
      });
    } finally {
      setModalLoading(false);
    }
  };

  // Handle Save Permissions
  const handleSavePermissions = async (permissionIds: string[]) => {
    try {
      setPermissionModalLoading(true);
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setRoles(prev => prev.map(r => 
        r.id === selectedRole?.id
          ? { 
              ...r, 
              permissions: modules
                .flatMap(m => m.permissions)
                .filter(p => permissionIds.includes(p.id))
            }
          : r
      ));
      
      setNotification({
        isOpen: true,
        title: 'Permissions Updated',
        message: `Permissions for ${selectedRole?.name} have been updated.`,
        type: 'success'
      });
      setIsPermissionModalOpen(false);
    } catch (err) {
      setNotification({
        isOpen: true,
        title: 'Error',
        message: 'An error occurred while saving permissions.',
        type: 'error'
      });
    } finally {
      setPermissionModalLoading(false);
    }
  };

  // Handle Delete Role
  const handleDeleteClick = (role: Role) => {
    setConfirmDelete({
      isOpen: true,
      roleId: role.id,
      roleName: role.name
    });
  };

  const handleConfirmDelete = async () => {
    try {
      setLoading(true);
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setRoles(prev => prev.filter(r => r.id !== confirmDelete.roleId));
      setNotification({
        isOpen: true,
        title: 'Role Deleted',
        message: `${confirmDelete.roleName} has been deleted successfully.`,
        type: 'success'
      });
      setConfirmDelete({ isOpen: false, roleId: null, roleName: '' });
    } catch (err) {
      setNotification({
        isOpen: true,
        title: 'Error',
        message: 'An error occurred while deleting the role.',
        type: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  // Handle Toggle Status
  const handleToggleStatus = (role: Role) => {
    setRoles(prev => prev.map(r =>
      r.id === role.id
        ? { ...r, status: r.status === 'Active' ? 'Inactive' : 'Active' }
        : r
    ));
    setNotification({
      isOpen: true,
      title: 'Status Updated',
      message: `${role.name} has been ${role.status === 'Active' ? 'deactivated' : 'activated'}.`,
      type: 'success'
    });
  };

  // Handle Duplicate Role
  const handleDuplicateRole = (role: Role) => {
    const newRole: Role = {
      ...role,
      id: roles.length + 1,
      name: `${role.name} (Copy)`,
      userCount: 0,
      createdAt: new Date().toISOString().split('T')[0]
    };
    setRoles(prev => [...prev, newRole]);
    setNotification({
      isOpen: true,
      title: 'Role Duplicated',
      message: `${role.name} has been duplicated successfully.`,
      type: 'success'
    });
  };

  // Filter roles
  const filteredRoles = roles.filter(role => {
    const matchesSearch = 
      role.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      role.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || role.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusBadgeColor = (status: string) => {
    return status === 'Active' 
      ? 'bg-green-50 text-green-700' 
      : 'bg-red-50 text-red-700';
  };

  return (
    <Layout>
      <div className="px-6 md:px-8 pt-6">
        <Breadcrumb className="mb-6">
          <BreadcrumbList className="text-base">
            <BreadcrumbItem>
              <BreadcrumbLink 
                href="/dashboard"
                className="text-blue-500/80 hover:text-blue-600 transition-colors"
              >
                Dashboard
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="text-blue-600 text-lg" />
            <BreadcrumbItem>
              <BreadcrumbLink 
                href="/settings"
                className="text-blue-500/80 hover:text-blue-600 transition-colors"
              >
                Settings
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator className="text-blue-600 text-lg" />
            <BreadcrumbItem>
              <BreadcrumbPage className="font-medium text-blue-600 text-base">
                Role Management
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      <PageWrapper>
        <div className="min-h-screen bg-gray-50 p-6 md:p-8">
          {/* Header */}
          <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center space-x-4">
              <div className="p-3 bg-gray-50 rounded-xl">
                <Shield className="w-8 h-8 text-amber-600" />
              </div>
              <div>
                <h1 className="text-3xl font-semibold text-gray-800">Role Management</h1>
                <p className="text-base text-gray-500">Manage roles, permissions, and access control</p>
              </div>
            </div>
            <button
              onClick={handleAddRole}
              className="bg-black hover:bg-gray-800 text-white px-6 py-3 rounded-lg text-base font-medium inline-flex items-center justify-center sm:w-auto w-full transition-colors shadow-md hover:shadow-lg"
            >
              <Plus className="w-5 h-5 mr-2" />
              Create New Role
            </button>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-8">
            <div className="bg-white rounded-xl border border-gray-200 p-5 md:p-6">
              <p className="text-sm md:text-base text-gray-500">Total Roles</p>
              <p className="text-2xl md:text-3xl font-semibold text-gray-800 mt-1">{roles.length}</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-5 md:p-6">
              <p className="text-sm md:text-base text-gray-500">Active Roles</p>
              <p className="text-2xl md:text-3xl font-semibold text-green-600 mt-1">
                {roles.filter(r => r.status === 'Active').length}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-5 md:p-6">
              <p className="text-sm md:text-base text-gray-500">Total Users</p>
              <p className="text-2xl md:text-3xl font-semibold text-gray-800 mt-1">
                {roles.reduce((sum, r) => sum + r.userCount, 0)}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-5 md:p-6">
              <p className="text-sm md:text-base text-gray-500">Permissions</p>
              <p className="text-2xl md:text-3xl font-semibold text-purple-600 mt-1">
                {modules.reduce((sum, m) => sum + m.permissions.length, 0)}
              </p>
            </div>
          </div>

          {/* Filters */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 mb-8">
            <div className="flex flex-col sm:flex-row gap-4">
              {/* Search */}
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search roles..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-black"
                />
              </div>

              {/* Status Filter */}
              <div className="relative min-w-[200px]">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg text-base text-gray-700 bg-white appearance-none focus:outline-none focus:ring-2 focus:ring-black cursor-pointer"
                >
                  <option value="all">All Status</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-500">
                  <ChevronDown className="w-5 h-5" />
                </div>
              </div>
            </div>
          </div>

          {/* Roles Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 md:px-8 py-4 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Role</th>
                    <th className="px-6 md:px-8 py-4 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Users</th>
                    <th className="px-6 md:px-8 py-4 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Permissions</th>
                    <th className="px-6 md:px-8 py-4 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Created</th>
                    <th className="px-6 md:px-8 py-4 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 md:px-8 py-4 text-left text-sm font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredRoles.length > 0 ? (
                    filteredRoles.map((role) => (
                      <tr key={role.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 md:px-8 py-5">
                          <div>
                            <p className="text-base font-medium text-gray-800">{role.name}</p>
                            <p className="text-sm text-gray-500 mt-1 max-w-md">{role.description}</p>
                          </div>
                        </td>
                        <td className="px-6 md:px-8 py-5">
                          <div className="flex items-center space-x-2">
                            <Users className="w-4 h-4 text-gray-400" />
                            <span className="text-base text-gray-800">{role.userCount}</span>
                          </div>
                        </td>
                        <td className="px-6 md:px-8 py-5">
                          <button
                            onClick={() => handleManagePermissions(role)}
                            className="inline-flex items-center px-3 py-1.5 bg-gray-50 text-black rounded-lg text-sm font-medium hover:bg-gray-100 transition-colors"
                          >
                            <Key className="w-4 h-4 mr-1.5" />
                            {role.permissions.length} Permissions
                          </button>
                        </td>
                        <td className="px-6 md:px-8 py-5 text-base text-gray-600">
                          {new Date(role.createdAt).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          })}
                        </td>
                        <td className="px-6 md:px-8 py-5">
                          <button
                            onClick={() => handleToggleStatus(role)}
                            className={`inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium ${getStatusBadgeColor(role.status)}`}
                          >
                            {role.status === 'Active' ? <UserCheck className="w-4 h-4 mr-1.5" /> : <UserX className="w-4 h-4 mr-1.5" />}
                            {role.status}
                          </button>
                        </td>
                        <td className="px-6 md:px-8 py-5">
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => handleEditRole(role)}
                              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                              title="Edit role"
                            >
                              <Edit2 className="w-5 h-5 text-gray-500 hover:text-purple-600" />
                            </button>
                            <button
                              onClick={() => handleDuplicateRole(role)}
                              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                              title="Duplicate role"
                            >
                              <Copy className="w-5 h-5 text-gray-500 hover:text-blue-600" />
                            </button>
                            <button
                              onClick={() => handleDeleteClick(role)}
                              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                              title="Delete role"
                              disabled={role.userCount > 0}
                            >
                              <Trash2 className={`w-5 h-5 ${
                                role.userCount > 0 
                                  ? 'text-gray-300 cursor-not-allowed' 
                                  : 'text-gray-500 hover:text-red-600'
                              }`} />
                            </button>
                            <button
                              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                              title="More options"
                            >
                              <MoreVertical className="w-5 h-5 text-gray-500" />
                            </button>
                          </div>
                          {role.userCount > 0 && (
                            <p className="text-xs text-gray-400 mt-2">Cannot delete - has users</p>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="px-8 py-12 text-center text-gray-500">
                        <Shield className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                        <p className="text-lg">No roles found</p>
                        {searchTerm || statusFilter !== 'all' ? (
                          <p className="text-base mt-2">Try adjusting your filters</p>
                        ) : (
                          <button
                            onClick={handleAddRole}
                            className="mt-4 bg-black text-white px-6 py-3 rounded-lg text-base inline-flex items-center transition-colors hover:bg-gray-800"
                          >
                            <Plus className="w-5 h-5 mr-2" />
                            Create your first role
                          </button>
                        )}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="px-6 md:px-8 py-4 border-t border-gray-200 flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Showing {filteredRoles.length} of {roles.length} roles
              </p>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            <button
              onClick={() => console.log('Permission matrix clicked')}
              className="bg-white border border-gray-200 rounded-xl p-6 text-left hover:shadow-lg transition-shadow"
            >
              <h3 className="text-lg font-medium text-gray-800 mb-2">Permission Matrix</h3>
              <p className="text-sm text-gray-500">View and compare permissions across all roles</p>
            </button>
            <button
              onClick={() => console.log('Role hierarchy clicked')}
              className="bg-white border border-gray-200 rounded-xl p-6 text-left hover:shadow-lg transition-shadow"
            >
              <h3 className="text-lg font-medium text-gray-800 mb-2">Role Hierarchy</h3>
              <p className="text-sm text-gray-500">Configure role inheritance and hierarchy</p>
            </button>
            <button
              onClick={() => console.log('Audit logs clicked')}
              className="bg-white border border-gray-200 rounded-xl p-6 text-left hover:shadow-lg transition-shadow"
            >
              <h3 className="text-lg font-medium text-gray-800 mb-2">Audit Logs</h3>
              <p className="text-sm text-gray-500">Track role and permission changes</p>
            </button>
          </div>
        </div>

        {/* Role Modal */}
        <RoleModal
          isOpen={isRoleModalOpen}
          onClose={() => {
            setIsRoleModalOpen(false);
            setSelectedRole(null);
          }}
          onSave={handleSaveRole}
          role={selectedRole}
          loading={modalLoading}
        />

        {/* Permission Modal */}
        <PermissionModal
          isOpen={isPermissionModalOpen}
          onClose={() => {
            setIsPermissionModalOpen(false);
            setSelectedRole(null);
          }}
          onSave={handleSavePermissions}
          role={selectedRole}
          modules={modules}
          loading={permissionModalLoading}
        />

        {/* Delete Confirmation Modal */}
        <ConfirmModal
          isOpen={confirmDelete.isOpen}
          onClose={() => setConfirmDelete({ isOpen: false, roleId: null, roleName: '' })}
          onConfirm={handleConfirmDelete}
          title="Delete Role"
          message={`Are you sure you want to delete "${confirmDelete.roleName}"? This action cannot be undone.`}
          loading={loading}
          confirmText="Delete"
          confirmColor="red"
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

export default RoleManagement;