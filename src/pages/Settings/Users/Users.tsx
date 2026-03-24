import React, { useState, useCallback } from 'react';
import Layout from '../../../components/Layout';
import PageWrapper from '@/components/PageWrapper';
import { Users, Plus, Search, MoreVertical, Edit2, UserCheck, UserX, Shield, X, Save, Loader2, CheckCircle, AlertCircle, ToggleLeft, ToggleRight } from 'lucide-react';

// Matches the JOIN query from the backend
interface User {
  user_id: number;
  name: string;
  email: string;
  role_id: number;
  role_name: string;
  tenant_id: number | null;
  tenant_name: string | null;
  status: 'Active' | 'Inactive';
}

// Strict interface for saving
interface UserFormData {
  name: string;
  email: string;
  role_id: number;
  tenant_id: number | null;
  status: 'Active' | 'Inactive';
  password?: string;
}

interface UserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (userData: UserFormData) => void;
  user?: User | null;
  loading: boolean;
}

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
            <AlertCircle className={`h-8 w-8 ${confirmColor === 'red' ? 'text-red-600' : 'text-green-600'}`} />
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
              {loading ? <><Loader2 className="w-5 h-5 mr-2 animate-spin" />{confirmText}...</> : confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const UserModal: React.FC<UserModalProps> = ({ isOpen, onClose, onSave, user, loading }) => {
  interface ModalFormData {
    name: string;
    email: string;
    role_id: string; // Stored as string for select, parsed to int on submit
    tenant_id: string; 
    status: 'Active' | 'Inactive';
    password?: string;
    confirmPassword?: string;
  }

  const [formData, setFormData] = useState<ModalFormData>({
    name: user?.name || '',
    email: user?.email || '',
    role_id: user?.role_id?.toString() || '2', // Default to 2 (e.g., Cashier)
    tenant_id: user?.tenant_id?.toString() || '',
    password: '',
    confirmPassword: '',
    status: user?.status || 'Active'
  });
  
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  const [prevUserId, setPrevUserId] = useState(user?.user_id);

  if (isOpen !== prevIsOpen || user?.user_id !== prevUserId) {
    setPrevIsOpen(isOpen);
    setPrevUserId(user?.user_id);
    if (isOpen) {
      setFormData({
        name: user?.name || '',
        email: user?.email || '',
        role_id: user?.role_id?.toString() || '2',
        tenant_id: user?.tenant_id?.toString() || '',
        password: '',
        confirmPassword: '',
        status: user?.status || 'Active'
      });
      setErrors({});
    }
  }

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email is invalid';
    }

    if (!user && !formData.password) {
      newErrors.password = 'Password is required for new users';
    }
    if (formData.password && formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      const submitData: UserFormData = {
        name: formData.name,
        email: formData.email,
        role_id: parseInt(formData.role_id, 10),
        tenant_id: formData.tenant_id ? parseInt(formData.tenant_id, 10) : null,
        status: formData.status
      };

      if (formData.password) {
        submitData.password = formData.password;
      }

      onSave(submitData);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl p-8 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-semibold text-gray-800">{user ? 'Edit User' : 'Add New User'}</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-base font-medium text-gray-700 mb-2">Full Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-black ${errors.name ? 'border-red-500' : 'border-gray-300'}`}
              placeholder="Enter full name"
            />
            {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name}</p>}
          </div>

          <div>
            <label className="block text-base font-medium text-gray-700 mb-2">Email Address *</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})}
              className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-black ${errors.email ? 'border-red-500' : 'border-gray-300'}`}
              placeholder="Enter email address"
            />
            {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email}</p>}
          </div>

          {/* Form Role Dropdown (Must match your database IDs) */}
          <div>
            <label className="block text-base font-medium text-gray-700 mb-2">System Role *</label>
            <select
              value={formData.role_id}
              onChange={(e) => setFormData({...formData, role_id: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black"
            >
              <option value="1">System Admin</option>
              <option value="2">Cashier</option>
              <option value="3">Front Desk Nurse</option>
            </select>
          </div>

          {user && (
            <div>
              <label className="block text-base font-medium text-gray-700 mb-2">Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({...formData, status: e.target.value as 'Active' | 'Inactive'})}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-black"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          )}

          <div>
            <label className="block text-base font-medium text-gray-700 mb-2">
              {user ? 'New Password (leave blank to keep current)' : 'Password *'}
            </label>
            <input
              type="password"
              value={formData.password || ''}
              onChange={(e) => setFormData({...formData, password: e.target.value})}
              className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-black ${errors.password ? 'border-red-500' : 'border-gray-300'}`}
              placeholder={user ? 'Enter new password' : 'Enter password'}
            />
            {errors.password && <p className="text-red-500 text-sm mt-1">{errors.password}</p>}
          </div>

          <div>
            <label className="block text-base font-medium text-gray-700 mb-2">
              Confirm Password {!user && '*'}
            </label>
            <input
              type="password"
              value={formData.confirmPassword || ''}
              onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})}
              className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-black ${errors.confirmPassword ? 'border-red-500' : 'border-gray-300'}`}
              placeholder="Confirm password"
            />
            {errors.confirmPassword && <p className="text-red-500 text-sm mt-1">{errors.confirmPassword}</p>}
          </div>

          <div className="flex justify-end space-x-4 pt-4">
            <button type="button" onClick={onClose} className="px-6 py-3 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="bg-black hover:bg-gray-800 text-white px-6 py-3 rounded-lg flex items-center transition-colors disabled:opacity-50">
              {loading ? <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Saving...</> : <><Save className="w-5 h-5 mr-2" /> {user ? 'Update User' : 'Create User'}</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const UsersPage = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalLoading, setModalLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  
  const [notification, setNotification] = useState<{isOpen: boolean; title: string; message: string; type: 'success' | 'error'}>({
    isOpen: false, title: '', message: '', type: 'success'
  });

  const [confirmToggle, setConfirmToggle] = useState<{isOpen: boolean; userId: number | null; userName: string; newStatus: 'Active' | 'Inactive'}>({
    isOpen: false, userId: null, userName: '', newStatus: 'Active'
  });

  const [stats, setStats] = useState({ total: 0, active: 0, inactive: 0, admins: 0 });

  const calculateStats = useCallback((userData: User[]) => {
    const total = userData.length;
    const active = userData.filter(u => u.status === 'Active').length;
    const inactive = userData.filter(u => u.status === 'Inactive').length;
    const admins = userData.filter(u => u.role_name?.toLowerCase().includes('admin')).length; 
    setStats({ total, active, inactive, admins });
  }, []);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const token = sessionStorage.getItem('token');
      
      const response = await fetch('/api/user', {
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) throw new Error('Failed to fetch users');
      
      const data = await response.json();
      
      if (data.success) {
        setUsers(data.data);
        calculateStats(data.data);
      } else {
        throw new Error(data.message || 'Failed to fetch users');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, [calculateStats]);

  React.useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleAddUser = () => {
    setSelectedUser(null);
    setIsModalOpen(true);
  };

  const handleEditUser = (user: User) => {
    setSelectedUser(user);
    setIsModalOpen(true);
  };

  const handleSaveUser = async (userData: UserFormData) => {
    try {
      setModalLoading(true);
      const token = sessionStorage.getItem('token');
      const url = selectedUser ? `/api/user/${selectedUser.user_id}` : '/api/user';
      
      const response = await fetch(url, {
        method: selectedUser ? 'PUT' : 'POST',
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(userData)
      });

      const data = await response.json();

      if (data.success) {
        await fetchUsers();
        setIsModalOpen(false);
        setNotification({
          isOpen: true,
          title: selectedUser ? 'User Updated' : 'User Created',
          message: selectedUser ? 'User has been updated successfully.' : 'New user has been created successfully.',
          type: 'success'
        });
      } else {
        setNotification({ isOpen: true, title: 'Error', message: data.message || 'Failed to save user', type: 'error' });
      }
    } catch (err) {
      setNotification({ isOpen: true, title: 'Error', message: 'An error occurred while saving the user', type: 'error' });
    } finally {
      setModalLoading(false);
    }
  };

  const handleConfirmToggle = async () => {
    if (!confirmToggle.userId) return;
    try {
      setActionLoading(true);
      const token = sessionStorage.getItem('token');
      const response = await fetch(`/api/user/${confirmToggle.userId}/toggle-status`, {
        method: 'PATCH',
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
          'Content-Type': 'application/json'
        }
      });
      const data = await response.json();

      if (data.success) {
        await fetchUsers();
        setConfirmToggle({ isOpen: false, userId: null, userName: '', newStatus: 'Active' });
      } else {
        setNotification({ isOpen: true, title: 'Error', message: data.message, type: 'error' });
      }
    } finally {
      setActionLoading(false);
    }
  };

  // --- DYNAMIC FILTER EXTRACTION ---
  const uniqueRoles = Array.from(new Set(users.map(user => user.role_name))).filter(Boolean);
  const uniqueStatuses = Array.from(new Set(users.map(user => user.status))).filter(Boolean);

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          user.email.toLowerCase().includes(searchTerm.toLowerCase());
    
    // Strict equality for dynamic matching
    const matchesRole = roleFilter === 'all' || (user.role_name && user.role_name.toLowerCase() === roleFilter);
    const matchesStatus = statusFilter === 'all' || user.status.toLowerCase() === statusFilter;
    
    return matchesSearch && matchesRole && matchesStatus;
  });

  const getRoleBadgeColor = (roleName: string | null) => {
    if (!roleName) return 'bg-gray-50 text-gray-700';
    if (roleName.toLowerCase().includes('admin')) return 'bg-purple-50 text-purple-700';
    if (roleName.toLowerCase().includes('cashier')) return 'bg-blue-50 text-blue-700';
    return 'bg-gray-50 text-gray-700';
  };

  if (loading || error) {
    return (
      <Layout>
        <PageWrapper>
          <div className="min-h-screen bg-gray-50 flex items-center justify-center">
            {loading ? <Loader2 className="w-12 h-12 animate-spin text-purple-600" /> : <p className="text-red-600 font-bold">{error}</p>}
          </div>
        </PageWrapper>
      </Layout>
    );
  }

  return (
    <Layout>  
      <div className="min-h-screen bg-gray-50 p-6 md:p-8">
        <PageWrapper>
          <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center space-x-4">
              <div className="p-3 bg-purple-50 rounded-xl"><Users className="w-8 h-8 text-purple-600" /></div>
              <div>
                <h1 className="text-3xl font-semibold text-gray-800">Users</h1>
                <p className="text-base text-gray-500">Manage system users and permissions</p>
              </div>
            </div>
            <button onClick={handleAddUser} className="bg-black hover:bg-gray-800 text-white px-6 py-3 rounded-lg flex items-center transition-colors">
              <Plus className="w-5 h-5 mr-2" /> Add New User
            </button>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-8">
            <div className="bg-white rounded-xl border border-gray-200 p-5 md:p-6">
              <p className="text-sm md:text-base text-gray-500">Total Users</p>
              <p className="text-2xl md:text-3xl font-semibold text-gray-800 mt-1">{stats.total}</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-5 md:p-6">
              <p className="text-sm md:text-base text-gray-500">Active Users</p>
              <p className="text-2xl md:text-3xl font-semibold text-green-600 mt-1">{stats.active}</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-5 md:p-6">
              <p className="text-sm md:text-base text-gray-500">Inactive Users</p>
              <p className="text-2xl md:text-3xl font-semibold text-red-600 mt-1">{stats.inactive}</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-5 md:p-6">
              <p className="text-sm md:text-base text-gray-500">Admins</p>
              <p className="text-2xl md:text-3xl font-semibold text-purple-600 mt-1">{stats.admins}</p>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 mb-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search users..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-black"
                />
              </div>

              {/* Dynamic Role Filter */}
              <div>
                <select 
                  value={roleFilter} 
                  onChange={(e) => setRoleFilter(e.target.value)} 
                  className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-black"
                >
                  <option value="all">All Roles</option>
                  {uniqueRoles.map(role => (
                    <option key={role} value={role.toLowerCase()}>{role}</option>
                  ))}
                </select>
              </div>

              {/* Dynamic Status Filter */}
              <div>
                <select 
                  value={statusFilter} 
                  onChange={(e) => setStatusFilter(e.target.value)} 
                  className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-black"
                >
                  <option value="all">All Status</option>
                  {uniqueStatuses.map(status => (
                    <option key={status} value={status.toLowerCase()}>{status}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-medium text-gray-500 uppercase">User</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-gray-500 uppercase">Role</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-gray-500 uppercase">Tenant</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-gray-500 uppercase">Status</th>
                    <th className="px-6 py-4 text-left text-sm font-medium text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredUsers.length > 0 ? (
                    filteredUsers.map((user) => (
                      <tr key={user.user_id} className="hover:bg-gray-50">
                        <td className="px-6 py-5">
                          <p className="text-base font-medium text-gray-800">{user.name}</p>
                          <p className="text-sm text-gray-500">{user.email}</p>
                        </td>
                        <td className="px-6 py-5">
                          <span className={`inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium ${getRoleBadgeColor(user.role_name)}`}>
                            <Shield className="w-4 h-4 mr-1.5" />
                            {user.role_name || 'No Role Assigned'}
                          </span>
                        </td>
                        <td className="px-6 py-5 text-sm text-gray-600">
                          {user.tenant_name || 'System / Internal'}
                        </td>
                        <td className="px-6 py-5">
                          <span className={`inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium ${user.status === 'Active' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                            {user.status === 'Active' ? <UserCheck className="w-4 h-4 mr-1.5" /> : <UserX className="w-4 h-4 mr-1.5" />}
                            {user.status}
                          </span>
                        </td>
                        <td className="px-6 py-5">
                          <div className="flex items-center space-x-3">
                            <button onClick={() => handleEditUser(user)} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                              <Edit2 className="w-5 h-5 text-gray-500 hover:text-black" />
                            </button>
                            <button onClick={() => setConfirmToggle({isOpen: true, userId: user.user_id, userName: user.name, newStatus: user.status === 'Active' ? 'Inactive' : 'Active'})} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                              {user.status === 'Active' ? <ToggleLeft className="w-5 h-5 text-gray-500 hover:text-red-600" /> : <ToggleRight className="w-5 h-5 text-gray-500 hover:text-green-600" />}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                        <Users className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                        <p className="text-lg">No users found matching your filters</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            
            <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Showing {filteredUsers.length} of {stats.total} users
              </p>
            </div>
          </div>
        </PageWrapper>
      </div> 

      {/* Modals */}
      <UserModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onSave={handleSaveUser} user={selectedUser} loading={modalLoading} />
      <ConfirmModal isOpen={confirmToggle.isOpen} onClose={() => setConfirmToggle({ ...confirmToggle, isOpen: false })} onConfirm={handleConfirmToggle} title={confirmToggle.newStatus === 'Active' ? 'Activate User' : 'Deactivate User'} message={`Are you sure you want to ${confirmToggle.newStatus === 'Active' ? 'activate' : 'deactivate'} ${confirmToggle.userName}?`} loading={actionLoading} confirmText={confirmToggle.newStatus === 'Active' ? 'Activate' : 'Deactivate'} confirmColor={confirmToggle.newStatus === 'Active' ? 'green' : 'red'} />
      <NotificationModal isOpen={notification.isOpen} onClose={() => setNotification({ ...notification, isOpen: false })} title={notification.title} message={notification.message} type={notification.type} />
    </Layout>
  );
};

export default UsersPage;