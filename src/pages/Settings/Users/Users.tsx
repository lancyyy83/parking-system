import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../../components/Layout';
import PageWrapper from '@/components/PageWrapper';
import { Users, Plus, Search, Filter, MoreVertical, Edit2, Trash2, UserCheck, UserX, Shield, Mail, Phone, Calendar, Loader2 } from 'lucide-react';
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
  created_at: string;
  updated_at: string;
}

const UsersPage = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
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
      const response = await fetch('/api/users', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}` // If using JWT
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

  const handleDeleteUser = async (userId: number) => {
    if (!window.confirm('Are you sure you want to delete this user?')) {
      return;
    }

    try {
      const response = await fetch(`/api/users/${userId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      const data = await response.json();

      if (data.success) {
        // Refresh users list
        fetchUsers();
      } else {
        alert('Failed to delete user: ' + data.message);
      }
    } catch (err) {
      console.error('Error deleting user:', err);
      alert('An error occurred while deleting the user');
    }
  };

  const handleToggleStatus = async (userId: number) => {
    try {
      const response = await fetch(`/api/users/${userId}/toggle-status`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (data.success) {
        // Refresh users list
        fetchUsers();
      } else {
        alert('Failed to update user status: ' + data.message);
      }
    } catch (err) {
      console.error('Error toggling user status:', err);
      alert('An error occurred while updating user status');
    }
  };

  if (loading) {
    return (
      <Layout>
        <PageWrapper>
          <div className="min-h-screen bg-gray-50 flex items-center justify-center">
            <div className="text-center">
              <Loader2 className="w-10 h-10 animate-spin text-blue-600 mx-auto mb-4" />
              <p className="text-gray-600">Loading users...</p>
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
              <div className="bg-red-50 text-red-600 p-4 rounded-lg">
                <p className="font-medium">Error loading users</p>
                <p className="text-sm mt-1">{error}</p>
                <button 
                  onClick={fetchUsers}
                  className="mt-4 bg-red-600 text-white px-4 py-2 rounded-md text-sm hover:bg-red-700"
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
      <PageWrapper>
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-purple-50 rounded-lg">
              <Users className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold text-gray-800">Users</h1>
              <p className="text-sm text-gray-500">Manage system users and permissions</p>
            </div>
          </div>
          <button 
            onClick={() => {
              navigate('/settings/users/new');
            }}
            className="bg-black hover:bg-gray-800 text-white px-4 py-2 rounded-md text-sm font-medium inline-flex items-center"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add New User
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-500">Total Users</p>
            <p className="text-2xl font-semibold text-gray-800">{stats.total}</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-500">Active Users</p>
            <p className="text-2xl font-semibold text-green-600">{stats.active}</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-500">Inactive Users</p>
            <p className="text-2xl font-semibold text-red-600">{stats.inactive}</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-500">Admins</p>
            <p className="text-2xl font-semibold text-purple-600">{stats.admins}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-black"
              />
            </div>

            {/* Role Filter */}
            <div>
              <select 
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-black"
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
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-black"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>
        </div>

        {/* Users Table */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Phone</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredUsers.length > 0 ? (
                  filteredUsers.map((user) => (
                    <tr key={user.user_id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div>
                          <p className="text-sm font-medium text-gray-800">{user.name}</p>
                          <p className="text-xs text-gray-500">{user.email}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getRoleBadgeColor(user.user_type)}`}>
                          <Shield className="w-3 h-3 mr-1" />
                          {user.user_type}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {user.phone || 'N/A'}
                      </td>
                      <td className="px-6 py-4">
                        <button
                          onClick={() => handleToggleStatus(user.user_id)}
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusBadgeColor(user.status)}`}
                        >
                          {user.status === 'Active' ? <UserCheck className="w-3 h-3 mr-1" /> : <UserX className="w-3 h-3 mr-1" />}
                          {user.status}
                        </button>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {new Date(user.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-2">
                          <button 
                            onClick={() => {
                              navigate(`/settings/users/edit/${user.user_id}`);
                            }}
                            className="p-1 hover:bg-gray-100 rounded-md transition-colors"
                            title="Edit user"
                          >
                            <Edit2 className="w-4 h-4 text-gray-500 hover:text-black" />
                          </button>
                          <button 
                            onClick={() => handleDeleteUser(user.user_id)}
                            className="p-1 hover:bg-gray-100 rounded-md transition-colors"
                            title="Delete user"
                          >
                            <Trash2 className="w-4 h-4 text-gray-500 hover:text-red-600" />
                          </button>
                          <button 
                            onClick={() => {
                              console.log('More options for user:', user.user_id);
                            }}
                            className="p-1 hover:bg-gray-100 rounded-md transition-colors"
                            title="More options"
                          >
                            <MoreVertical className="w-4 h-4 text-gray-500" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                      <Users className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                      <p className="text-sm">No users found</p>
                      {searchTerm || roleFilter !== 'all' || statusFilter !== 'all' ? (
                        <p className="text-xs mt-1">Try adjusting your filters</p>
                      ) : (
                        <button 
                          onClick={() => navigate('/settings/users/new')}
                          className="mt-3 bg-black text-white px-4 py-2 rounded-md text-sm inline-flex items-center"
                        >
                          <Plus className="w-4 h-4 mr-2" />
                          Add your first user
                        </button>
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination - You'll need to implement pagination on the backend */}
          <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
            <p className="text-sm text-gray-500">
              Showing {filteredUsers.length} of {stats.total} users
            </p>
            <div className="flex items-center space-x-2">
              <button 
                onClick={() => console.log('Previous page')}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                disabled={true} // Disable until pagination is implemented
              >
                Previous
              </button>
              <button className="px-3 py-1 bg-black text-white rounded-md text-sm">1</button>
              <button 
                onClick={() => console.log('Next page')}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                disabled={true} // Disable until pagination is implemented
              >
                Next
              </button>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <button 
            onClick={() => console.log('Bulk import clicked')}
            className="bg-white border border-gray-200 rounded-lg p-4 text-left hover:shadow-md transition-shadow"
          >
            <h3 className="font-medium text-gray-800 mb-1">Bulk Import Users</h3>
            <p className="text-sm text-gray-500">Import multiple users from CSV file</p>
          </button>
          <button 
            onClick={() => {
              // Implement export functionality
              console.log('Export list clicked');
            }}
            className="bg-white border border-gray-200 rounded-lg p-4 text-left hover:shadow-md transition-shadow"
          >
            <h3 className="font-medium text-gray-800 mb-1">Export User List</h3>
            <p className="text-sm text-gray-500">Download all users as CSV or Excel</p>
          </button>
          <button 
            onClick={() => console.log('Role permissions clicked')}
            className="bg-white border border-gray-200 rounded-lg p-4 text-left hover:shadow-md transition-shadow"
          >
            <h3 className="font-medium text-gray-800 mb-1">Role Permissions</h3>
            <p className="text-sm text-gray-500">Manage role-based access control</p>
          </button>
        </div>
      </div>
      </PageWrapper>
    </Layout>
  );
};

export default UsersPage;