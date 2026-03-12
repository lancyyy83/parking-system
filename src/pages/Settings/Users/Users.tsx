import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../../components/Layout';
import PageWrapper from '@/components/PageWrapper';
import { Users, Plus, Search, MoreVertical, Edit2, UserCheck, UserX, Shield, X, Save, Loader2, CheckCircle, AlertCircle, ToggleLeft, ToggleRight } from 'lucide-react';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"

// User type definition
interface User {
  user_id: number;
  name: string;
  email: string;
  phone: string | null;
  user_type: 'Admin' | 'Cashier';
  status: 'Active' | 'Inactive';
}

// Modal props interface
interface UserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (userData: any) => void;
  user?: User | null;
  loading: boolean;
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

// Add/Edit User Modal Component
const UserModal: React.FC<UserModalProps> = ({ isOpen, onClose, onSave, user, loading }) => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    user_type: 'Cashier',
    password: '',
    confirmPassword: '',
    status: 'Active'
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Reset form when user changes
  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
        user_type: user.user_type || 'Cashier',
        password: '',
        confirmPassword: '',
        status: user.status || 'Active'
      });
    } else {
      setFormData({
        name: '',
        email: '',
        phone: '',
        user_type: 'Cashier',
        password: '',
        confirmPassword: '',
        status: 'Active'
      });
    }
    setErrors({});
  }, [user, isOpen]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }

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

    // Phone validation (optional, but if provided must be numbers only)
    if (formData.phone && !/^\d*$/.test(formData.phone)) {
      newErrors.phone = 'Phone number must contain only numbers';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validateForm()) {
      const submitData = { ...formData };
      if (!submitData.password) {
        delete submitData.password;
      }
      delete submitData.confirmPassword;
      onSave(submitData);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl p-8 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-semibold text-gray-800">
            {user ? 'Edit User' : 'Add New User'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-6 h-6 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Name Field */}
          <div>
            <label className="block text-base font-medium text-gray-700 mb-2">
              Full Name *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              className={`w-full px-4 py-3 border rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-black ${
                errors.name ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Enter full name"
            />
            {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name}</p>}
          </div>

          {/* Email Field */}
          <div>
            <label className="block text-base font-medium text-gray-700 mb-2">
              Email Address *
            </label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})}
              className={`w-full px-4 py-3 border rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-black ${
                errors.email ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Enter email address"
            />
            {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email}</p>}
          </div>

          {/* Phone Field */}
          <div>
            <label className="block text-base font-medium text-gray-700 mb-2">
              Phone Number
            </label>
            <input
              type="tel"
              value={formData.phone}
              onChange={(e) => {
                const value = e.target.value.replace(/[^0-9]/g, '');
                setFormData({...formData, phone: value});
              }}
              maxLength={11}
              className={`w-full px-4 py-3 border rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-black ${
                errors.phone ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Enter 11-digit phone number"
            />
            {errors.phone && <p className="text-red-500 text-sm mt-1">{errors.phone}</p>}
          </div>

          {/* User Type Field */}
          <div>
            <label className="block text-base font-medium text-gray-700 mb-2">
              User Type *
            </label>
            <select
              value={formData.user_type}
              onChange={(e) => setFormData({...formData, user_type: e.target.value})}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-black"
            >
              <option value="Cashier">Cashier</option>
              <option value="Admin">Admin</option>
            </select>
          </div>

          {/* Status Field (only for edit) */}
          {user && (
            <div>
              <label className="block text-base font-medium text-gray-700 mb-2">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({...formData, status: e.target.value})}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-black"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          )}

          {/* Password Field */}
          <div>
            <label className="block text-base font-medium text-gray-700 mb-2">
              {user ? 'New Password (leave blank to keep current)' : 'Password *'}
            </label>
            <input
              type="password"
              value={formData.password}
              onChange={(e) => setFormData({...formData, password: e.target.value})}
              className={`w-full px-4 py-3 border rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-black ${
                errors.password ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder={user ? 'Enter new password' : 'Enter password'}
            />
            {errors.password && <p className="text-red-500 text-sm mt-1">{errors.password}</p>}
          </div>

          {/* Confirm Password Field */}
          <div>
            <label className="block text-base font-medium text-gray-700 mb-2">
              Confirm Password {!user && '*'}
            </label>
            <input
              type="password"
              value={formData.confirmPassword}
              onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})}
              className={`w-full px-4 py-3 border rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-black ${
                errors.confirmPassword ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Confirm password"
            />
            {errors.confirmPassword && <p className="text-red-500 text-sm mt-1">{errors.confirmPassword}</p>}
          </div>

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
                  {user ? 'Update User' : 'Create User'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const UsersPage = () => {
  const navigate = useNavigate();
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
 
  // Notification states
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

  // Toggle status confirmation modal
  const [confirmToggle, setConfirmToggle] = useState<{
    isOpen: boolean;
    userId: number | null;
    userName: string;
    newStatus: 'Active' | 'Inactive';
  }>({
    isOpen: false,
    userId: null,
    userName: '',
    newStatus: 'Active'
  });

  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    admins: 0
  });

  // Fetch users from API
  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
     
      const response = await fetch('http://localhost:5000/api/user', {
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
          'Content-Type': 'application/json'
        }
      });
     
      if (!response.ok) {
        throw new Error('Failed to fetch users');
      }
     
      const data = await response.json();
     
      if (data.success) {
        setUsers(data.data);
        calculateStats(data.data);
      } else {
        throw new Error(data.message || 'Failed to fetch users');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      console.error('Error fetching users:', err);
    } finally {
      setLoading(false);
    }
  };

  // Calculate statistics from users data
  const calculateStats = (userData: User[]) => {
    const total = userData.length;
    const active = userData.filter(u => u.status === 'Active').length;
    const inactive = userData.filter(u => u.status === 'Inactive').length;
    const admins = userData.filter(u => u.user_type === 'Admin').length;
   
    setStats({ total, active, inactive, admins });
  };

  // Handle Add User
  const handleAddUser = () => {
    setSelectedUser(null);
    setIsModalOpen(true);
  };

  // Handle Edit User
  const handleEditUser = (user: User) => {
    setSelectedUser(user);
    setIsModalOpen(true);
  };

  // Handle Save User (Create or Update)
  const handleSaveUser = async (userData: any) => {
    try {
      setModalLoading(true);
      const token = localStorage.getItem('token');
      const url = selectedUser
        ? `http://localhost:5000/api/user/${selectedUser.user_id}`
        : 'http://localhost:5000/api/user';
     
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
        setSelectedUser(null);
        // Show success notification
        setNotification({
          isOpen: true,
          title: selectedUser ? 'User Updated' : 'User Created',
          message: selectedUser
            ? 'User has been updated successfully.'
            : 'New user has been created successfully.',
          type: 'success'
        });
      } else {
        // Show error notification
        setNotification({
          isOpen: true,
          title: 'Error',
          message: data.message || 'Failed to save user',
          type: 'error'
        });
      }
    } catch (err) {
      console.error('Error saving user:', err);
      setNotification({
        isOpen: true,
        title: 'Error',
        message: 'An error occurred while saving the user',
        type: 'error'
      });
    } finally {
      setModalLoading(false);
    }
  };

  // Handle Toggle Status (for toggling between Active/Inactive)
  const handleToggleClick = (user: User) => {
    const newStatus = user.status === 'Active' ? 'Inactive' : 'Active';
    setConfirmToggle({
      isOpen: true,
      userId: user.user_id,
      userName: user.name,
      newStatus: newStatus
    });
  };

  const handleConfirmToggle = async () => {
    if (!confirmToggle.userId) return;

    try {
      setActionLoading(true);
      const token = localStorage.getItem('token');
     
      const response = await fetch(`http://localhost:5000/api/user/${confirmToggle.userId}/toggle-status`, {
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
        setNotification({
          isOpen: true,
          title: 'Status Updated',
          message: `${confirmToggle.userName} has been ${confirmToggle.newStatus === 'Active' ? 'activated' : 'deactivated'} successfully.`,
          type: 'success'
        });
      } else {
        setNotification({
          isOpen: true,
          title: 'Error',
          message: data.message || 'Failed to update user status',
          type: 'error'
        });
      }
    } catch (err) {
      console.error('Error toggling user status:', err);
      setNotification({
        isOpen: true,
        title: 'Error',
        message: 'An error occurred while updating user status',
        type: 'error'
      });
    } finally {
      setActionLoading(false);
    }
  };

  // Filter users based on search, role, and status
  const filteredUsers = users.filter(user => {
    const matchesSearch =
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (user.phone && user.phone.includes(searchTerm));
   
    const matchesRole = roleFilter === 'all' || user.user_type.toLowerCase() === roleFilter;
    const matchesStatus = statusFilter === 'all' || user.status.toLowerCase() === statusFilter;
   
    return matchesSearch && matchesRole && matchesStatus;
  });

  const getRoleBadgeColor = (role: string) => {
    switch(role) {
      case 'Admin': return 'bg-purple-50 text-purple-700';
      case 'Cashier': return 'bg-blue-50 text-blue-700';
      default: return 'bg-gray-50 text-gray-700';
    }
  };

  const getStatusBadgeColor = (status: string) => {
    return status === 'Active'
      ? 'bg-green-50 text-green-700'
      : 'bg-red-50 text-red-700';
  };

  if (loading) {
    return (
      <Layout>
        <PageWrapper>
          <div className="min-h-screen bg-gray-50 flex items-center justify-center">
            <div className="text-center">
              <Loader2 className="w-12 h-12 animate-spin text-purple-600 mx-auto mb-4" />
              <p className="text-lg text-gray-600">Loading users...</p>
            </div>
          </div>
        </PageWrapper>
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout>
        <PageWrapper>
          <div className="min-h-screen bg-gray-50 flex items-center justify-center">
            <div className="text-center">
              <div className="bg-red-50 text-red-600 p-6 rounded-lg">
                <p className="text-lg font-medium">Error loading users</p>
                <p className="text-base mt-2">{error}</p>
                <button
                  onClick={fetchUsers}
                  className="mt-4 bg-red-600 text-white px-6 py-3 rounded-md text-base hover:bg-red-700 transition-colors"
                >
                  Try Again
                </button>
              </div>
            </div>
          </div>
        </PageWrapper>
      </Layout>
    );
  }

  return (
    <Layout>
      <PageWrapper>
        <div className="min-h-screen bg-gray-50 p-6 md:p-8">
          {/* Breadcrumb - Aligned with Settings page */}
          <Breadcrumb className="mb-4">
            <BreadcrumbList className="text-sm">
              <BreadcrumbItem>
                <BreadcrumbLink 
                  href="/dashboard"
                  className="text-blue-500/80 hover:text-blue-600 transition-colors"
                >
                  Dashboard
                </BreadcrumbLink>
              </BreadcrumbItem>

              <BreadcrumbSeparator className="text-blue-600" />

              <BreadcrumbItem>
                <BreadcrumbLink 
                  href="/settings"
                  className="text-blue-500/80 hover:text-blue-600 transition-colors"
                >
                  Settings
                </BreadcrumbLink>
              </BreadcrumbItem>

              <BreadcrumbSeparator className="text-blue-600" />

              <BreadcrumbItem>
                <BreadcrumbPage className="font-medium text-blue-600">
                  Users
                </BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>

          {/* Header */}
          <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center space-x-4">
              <div className="p-3 bg-purple-50 rounded-xl">
                <Users className="w-8 h-8 text-purple-600" />
              </div>
              <div>
                <h1 className="text-3xl font-semibold text-gray-800">Users</h1>
                <p className="text-base text-gray-500">Manage system users and permissions</p>
              </div>
            </div>
            <button
              onClick={handleAddUser}
              className="bg-black hover:bg-gray-800 text-white px-6 py-3 rounded-lg text-base font-medium inline-flex items-center justify-center sm:w-auto w-full transition-colors"
            >
              <Plus className="w-5 h-5 mr-2" />
              Add New User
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

          {/* Filters */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 mb-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search users..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-black"
                />
              </div>

              {/* Role Filter */}
              <div>
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-black"
                >
                  <option value="all">All Roles</option>
                  <option value="admin">Admin</option>
                  <option value="cashier">Cashier</option>
                </select>
              </div>

              {/* Status Filter */}
              <div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-black"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>
          </div>

          {/* Users Table - Full width */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 md:px-8 py-4 text-left text-sm font-medium text-gray-500 uppercase tracking-wider w-2/5">User</th>
                    <th className="px-6 md:px-8 py-4 text-left text-sm font-medium text-gray-500 uppercase tracking-wider w-1/5">Role</th>
                    <th className="px-6 md:px-8 py-4 text-left text-sm font-medium text-gray-500 uppercase tracking-wider w-1/5">Phone</th>
                    <th className="px-6 md:px-8 py-4 text-left text-sm font-medium text-gray-500 uppercase tracking-wider w-1/5">Status</th>
                    <th className="px-6 md:px-8 py-4 text-left text-sm font-medium text-gray-500 uppercase tracking-wider w-1/5">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredUsers.length > 0 ? (
                    filteredUsers.map((user) => (
                      <tr key={user.user_id} className="hover:bg-gray-50">
                        <td className="px-6 md:px-8 py-5">
                          <div className="min-w-0">
                            <p className="text-base font-medium text-gray-800 truncate">{user.name}</p>
                            <p className="text-sm text-gray-500 truncate">{user.email}</p>
                          </div>
                        </td>
                        <td className="px-6 md:px-8 py-5">
                          <span className={`inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap ${getRoleBadgeColor(user.user_type)}`}>
                            <Shield className="w-4 h-4 mr-1.5 flex-shrink-0" />
                            {user.user_type}
                          </span>
                        </td>
                        <td className="px-6 md:px-8 py-5 text-base text-gray-600 truncate">
                          {user.phone || 'N/A'}
                        </td>
                        <td className="px-6 md:px-8 py-5">
                          <span className={`inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap ${getStatusBadgeColor(user.status)}`}>
                            {user.status === 'Active' ? <UserCheck className="w-4 h-4 mr-1.5 flex-shrink-0" /> : <UserX className="w-4 h-4 mr-1.5 flex-shrink-0" />}
                            {user.status}
                          </span>
                        </td>
                        <td className="px-6 md:px-8 py-5">
                          <div className="flex items-center space-x-3">
                            <button
                              onClick={() => handleEditUser(user)}
                              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                              title="Edit user"
                            >
                              <Edit2 className="w-5 h-5 text-gray-500 hover:text-black" />
                            </button>
                            <button
                              onClick={() => handleToggleClick(user)}
                              className={`p-2 hover:bg-gray-100 rounded-lg transition-colors`}
                              title={user.status === 'Active' ? 'Deactivate user' : 'Activate user'}
                            >
                              {user.status === 'Active' ? (
                                <ToggleLeft className="w-5 h-5 text-gray-500 hover:text-red-600" />
                              ) : (
                                <ToggleRight className="w-5 h-5 text-gray-500 hover:text-green-600" />
                              )}
                            </button>
                            <button
                              onClick={() => console.log('More options for user:', user.user_id)}
                              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                              title="More options"
                            >
                              <MoreVertical className="w-5 h-5 text-gray-500" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="px-8 py-12 text-center text-gray-500">
                        <Users className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                        <p className="text-lg">No users found</p>
                        {searchTerm || roleFilter !== 'all' || statusFilter !== 'all' ? (
                          <p className="text-base mt-2">Try adjusting your filters</p>
                        ) : (
                          <button
                            onClick={handleAddUser}
                            className="mt-4 bg-black text-white px-6 py-3 rounded-lg text-base inline-flex items-center transition-colors hover:bg-gray-800"
                          >
                            <Plus className="w-5 h-5 mr-2" />
                            Add your first user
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
                Showing {filteredUsers.length} of {stats.total} users
              </p>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            <button
              onClick={() => console.log('Bulk import clicked')}
              className="bg-white border border-gray-200 rounded-xl p-6 text-left hover:shadow-lg transition-shadow"
            >
              <h3 className="text-base font-medium text-gray-800 mb-2">Bulk Import Users</h3>
              <p className="text-sm text-gray-500">Import multiple users from CSV file</p>
            </button>
            <button
              onClick={() => console.log('Export list clicked')}
              className="bg-white border border-gray-200 rounded-xl p-6 text-left hover:shadow-lg transition-shadow"
            >
              <h3 className="text-base font-medium text-gray-800 mb-2">Export User List</h3>
              <p className="text-sm text-gray-500">Download all users as CSV or Excel</p>
            </button>
            <button
              onClick={() => console.log('Role permissions clicked')}
              className="bg-white border border-gray-200 rounded-xl p-6 text-left hover:shadow-lg transition-shadow"
            >
              <h3 className="text-base font-medium text-gray-800 mb-2">Role Permissions</h3>
              <p className="text-sm text-gray-500">Manage role-based access control</p>
            </button>
          </div>
        </div>

        {/* Add/Edit User Modal */}
        <UserModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedUser(null);
          }}
          onSave={handleSaveUser}
          user={selectedUser}
          loading={modalLoading}
        />

        {/* Toggle Status Confirmation Modal */}
        <ConfirmModal
          isOpen={confirmToggle.isOpen}
          onClose={() => setConfirmToggle({ isOpen: false, userId: null, userName: '', newStatus: 'Active' })}
          onConfirm={handleConfirmToggle}
          title={confirmToggle.newStatus === 'Active' ? 'Activate User' : 'Deactivate User'}
          message={`Are you sure you want to ${confirmToggle.newStatus === 'Active' ? 'activate' : 'deactivate'} ${confirmToggle.userName}?`}
          loading={actionLoading}
          confirmText={confirmToggle.newStatus === 'Active' ? 'Activate' : 'Deactivate'}
          confirmColor={confirmToggle.newStatus === 'Active' ? 'green' : 'red'}
        />

        {/* Success/Error Notification Modal */}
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

export default UsersPage;