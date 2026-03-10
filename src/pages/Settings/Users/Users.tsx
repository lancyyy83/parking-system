import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../../components/Layout';
import PageWrapper from '@/components/PageWrapper';
import { Users, Plus, Search, Filter, MoreVertical, Edit2, Trash2, UserCheck, UserX, Shield, Mail, Phone, Calendar } from 'lucide-react';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"

const UsersPage = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Sample user data
  const users = [
    { 
      id: 1, 
      name: 'John Doe', 
      email: 'john.doe@email.com', 
      role: 'Admin', 
      status: 'Active',
      lastActive: '2024-03-10',
      department: 'IT',
      phone: '+63 912 345 6789'
    },
    { 
      id: 2, 
      name: 'Jane Smith', 
      email: 'jane.smith@email.com', 
      role: 'Manager', 
      status: 'Active',
      lastActive: '2024-03-10',
      department: 'Finance',
      phone: '+63 923 456 7890'
    },
    { 
      id: 3, 
      name: 'Mike Johnson', 
      email: 'mike.johnson@email.com', 
      role: 'User', 
      status: 'Inactive',
      lastActive: '2024-03-08',
      department: 'Operations',
      phone: '+63 934 567 8901'
    },
    { 
      id: 4, 
      name: 'Sarah Wilson', 
      email: 'sarah.wilson@email.com', 
      role: 'User', 
      status: 'Active',
      lastActive: '2024-03-09',
      department: 'HR',
      phone: '+63 945 678 9012'
    },
    { 
      id: 5, 
      name: 'David Brown', 
      email: 'david.brown@email.com', 
      role: 'Manager', 
      status: 'Active',
      lastActive: '2024-03-10',
      department: 'Sales',
      phone: '+63 956 789 0123'
    },
  ];

  const getRoleBadgeColor = (role: string) => {
    switch(role) {
      case 'Admin': return 'bg-purple-50 text-purple-700';
      case 'Manager': return 'bg-blue-50 text-blue-700';
      default: return 'bg-gray-50 text-gray-700';
    }
  };

  const getStatusBadgeColor = (status: string) => {
    return status === 'Active' 
      ? 'bg-green-50 text-green-700' 
      : 'bg-red-50 text-red-700';
  };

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
              // Handle add new user
              console.log('Add new user clicked');
              // navigate('/settings/users/new');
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
            <p className="text-2xl font-semibold text-gray-800">24</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-500">Active Users</p>
            <p className="text-2xl font-semibold text-green-600">18</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-500">Inactive Users</p>
            <p className="text-2xl font-semibold text-red-600">6</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-500">Admins</p>
            <p className="text-2xl font-semibold text-purple-600">4</p>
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
                <option value="manager">Manager</option>
                <option value="user">User</option>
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
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Department</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Last Active</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div>
                        <p className="text-sm font-medium text-gray-800">{user.name}</p>
                        <p className="text-xs text-gray-500">{user.email}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getRoleBadgeColor(user.role)}`}>
                        <Shield className="w-3 h-3 mr-1" />
                        {user.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">{user.department}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusBadgeColor(user.status)}`}>
                        {user.status === 'Active' ? <UserCheck className="w-3 h-3 mr-1" /> : <UserX className="w-3 h-3 mr-1" />}
                        {user.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">{user.lastActive}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <button 
                          onClick={() => {
                            // Handle edit user
                            console.log('Edit user:', user.id);
                            // navigate(`/settings/users/edit/${user.id}`);
                          }}
                          className="p-1 hover:bg-gray-100 rounded-md transition-colors"
                        >
                          <Edit2 className="w-4 h-4 text-gray-500 hover:text-black" />
                        </button>
                        <button 
                          onClick={() => {
                            // Handle delete user
                            console.log('Delete user:', user.id);
                            // Add confirmation modal logic here
                          }}
                          className="p-1 hover:bg-gray-100 rounded-md transition-colors"
                        >
                          <Trash2 className="w-4 h-4 text-gray-500 hover:text-red-600" />
                        </button>
                        <button 
                          onClick={() => {
                            // Handle more options
                            console.log('More options for user:', user.id);
                          }}
                          className="p-1 hover:bg-gray-100 rounded-md transition-colors"
                        >
                          <MoreVertical className="w-4 h-4 text-gray-500" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
            <p className="text-sm text-gray-500">Showing 1 to 5 of 24 entries</p>
            <div className="flex items-center space-x-2">
              <button 
                onClick={() => console.log('Previous page')}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm text-gray-500 hover:bg-gray-50"
              >
                Previous
              </button>
              <button className="px-3 py-1 bg-black text-white rounded-md text-sm">1</button>
              <button className="px-3 py-1 border border-gray-300 rounded-md text-sm text-gray-500 hover:bg-gray-50">2</button>
              <button className="px-3 py-1 border border-gray-300 rounded-md text-sm text-gray-500 hover:bg-gray-50">3</button>
              <button 
                onClick={() => console.log('Next page')}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm text-gray-500 hover:bg-gray-50"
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
            onClick={() => console.log('Export list clicked')}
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