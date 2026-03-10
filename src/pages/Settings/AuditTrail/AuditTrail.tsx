import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../../components/Layout';
import PageWrapper from '@/components/PageWrapper';
import { 
  History, 
  Download, 
  Search,
  User,
  Eye,
  Clock,
  LogIn,
  LogOut,
  CreditCard,
  FileText,
  AlertCircle
} from 'lucide-react';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"

const AuditTrails = () => {
  const navigate = useNavigate();
  const [dateRange, setDateRange] = useState('today');
  const [searchTerm, setSearchTerm] = useState('');

  // Sample parking account trail data
  const accountTrails = [
    { 
      id: 1, 
      user: 'John Doe', 
      action: 'Check-In', 
      plateNumber: 'ABC-1234',
      vehicleType: 'Car',
      timestamp: '2024-03-10 09:30 AM', 
      duration: '2 hrs',
      amount: '₱60',
      status: 'Completed'
    },
    { 
      id: 2, 
      user: 'Jane Smith', 
      action: 'Check-Out', 
      plateNumber: 'XYZ-5678',
      vehicleType: 'Motorcycle',
      timestamp: '2024-03-10 10:15 AM', 
      duration: '3 hrs',
      amount: '₱45',
      status: 'Completed'
    },
    { 
      id: 3, 
      user: 'Mike Johnson', 
      action: 'Payment', 
      plateNumber: 'DEF-9012',
      vehicleType: 'SUV',
      timestamp: '2024-03-10 11:20 AM', 
      duration: '1.5 hrs',
      amount: '₱60',
      status: 'Paid'
    },
    { 
      id: 4, 
      user: 'Sarah Wilson', 
      action: 'Extension', 
      plateNumber: 'GHI-3456',
      vehicleType: 'Car',
      timestamp: '2024-03-10 12:45 PM', 
      duration: '+1 hr',
      amount: '₱30',
      status: 'Extended'
    },
    { 
      id: 5, 
      user: 'John Doe', 
      action: 'Monthly Pass', 
      plateNumber: 'JKL-7890',
      vehicleType: 'Car',
      timestamp: '2024-03-10 02:30 PM', 
      duration: '30 days',
      amount: '₱1,500',
      status: 'Active'
    },
    { 
      id: 6, 
      user: 'System', 
      action: 'Lost Ticket', 
      plateNumber: 'MNO-1234',
      vehicleType: 'Motorcycle',
      timestamp: '2024-03-10 03:15 PM', 
      duration: 'N/A',
      amount: '₱200',
      status: 'Penalty'
    },
    { 
      id: 7, 
      user: 'Jane Smith', 
      action: 'Reservation', 
      plateNumber: 'PQR-5678',
      vehicleType: 'Car',
      timestamp: '2024-03-10 04:00 PM', 
      duration: 'Tomorrow 10am',
      amount: '₱100',
      status: 'Confirmed'
    },
  ];

  const getActionIcon = (action: string) => {
    switch(action) {
      case 'Check-In': return <LogIn className="w-3 h-3 mr-1" />;
      case 'Check-Out': return <LogOut className="w-3 h-3 mr-1" />;
      case 'Payment': return <CreditCard className="w-3 h-3 mr-1" />;
      case 'Extension': return <Clock className="w-3 h-3 mr-1" />;
      case 'Monthly Pass': return <FileText className="w-3 h-3 mr-1" />;
      case 'Lost Ticket': return <AlertCircle className="w-3 h-3 mr-1" />;
      case 'Reservation': return <Clock className="w-3 h-3 mr-1" />;
      default: return <Clock className="w-3 h-3 mr-1" />;
    }
  };

  const getActionColor = (action: string) => {
    switch(action) {
      case 'Check-In': return 'text-green-600 bg-green-50';
      case 'Check-Out': return 'text-blue-600 bg-blue-50';
      case 'Payment': return 'text-purple-600 bg-purple-50';
      case 'Extension': return 'text-yellow-600 bg-yellow-50';
      case 'Monthly Pass': return 'text-indigo-600 bg-indigo-50';
      case 'Lost Ticket': return 'text-red-600 bg-red-50';
      case 'Reservation': return 'text-orange-600 bg-orange-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'Completed':
      case 'Paid':
      case 'Active':
      case 'Confirmed': return 'text-green-600 bg-green-50';
      case 'Extended': return 'text-blue-600 bg-blue-50';
      case 'Penalty': return 'text-red-600 bg-red-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  return (
    <Layout>
      {/* Breadcrumb with navigation */}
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
              Audit Trails
            </BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <PageWrapper>
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-50 rounded-lg">
              <History className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold text-gray-800">Audit Trails</h1>
              <p className="text-sm text-gray-500">Track all parking transactions and account activities</p>
            </div>
          </div>
          <button 
            onClick={() => {
              // Handle export functionality
              console.log('Exporting report...');
              // You can implement actual export logic here
            }}
            className="bg-black hover:bg-gray-800 text-white px-4 py-2 rounded-md text-sm font-medium inline-flex items-center"
          >
            <Download className="w-4 h-4 mr-2" />
            Export Report
          </button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-500">Today's Transactions</p>
            <p className="text-2xl font-semibold text-gray-800">156</p>
            <p className="text-xs text-green-600 mt-1">↑ 12% from yesterday</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-500">Revenue Today</p>
            <p className="text-2xl font-semibold text-gray-800">₱4,680</p>
            <p className="text-xs text-green-600 mt-1">↑ 8% from yesterday</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-500">Active Vehicles</p>
            <p className="text-2xl font-semibold text-gray-800">42</p>
            <p className="text-xs text-blue-600 mt-1">Currently parked</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-500">Pending Payments</p>
            <p className="text-2xl font-semibold text-gray-800">8</p>
            <p className="text-xs text-yellow-600 mt-1">Requires attention</p>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Date Range Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Date Range</label>
              <select 
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-black"
              >
                <option value="today">Today</option>
                <option value="yesterday">Yesterday</option>
                <option value="last7days">Last 7 Days</option>
                <option value="last30days">Last 30 Days</option>
                <option value="thisMonth">This Month</option>
                <option value="custom">Custom Range</option>
              </select>
            </div>

            {/* Vehicle Type Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Vehicle Type</label>
              <select className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-black">
                <option value="all">All Vehicles</option>
                <option value="car">Car</option>
                <option value="suv">SUV</option>
                <option value="motorcycle">Motorcycle</option>
                <option value="truck">Truck</option>
              </select>
            </div>

            {/* Action Type Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Action Type</label>
              <select className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-black">
                <option value="all">All Actions</option>
                <option value="checkin">Check-In</option>
                <option value="checkout">Check-Out</option>
                <option value="payment">Payment</option>
                <option value="extension">Extension</option>
                <option value="monthly">Monthly Pass</option>
                <option value="reservation">Reservation</option>
                <option value="lost">Lost Ticket</option>
              </select>
            </div>

            {/* Status Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-black">
                <option value="all">All Status</option>
                <option value="completed">Completed</option>
                <option value="active">Active</option>
                <option value="paid">Paid</option>
                <option value="pending">Pending</option>
                <option value="penalty">Penalty</option>
              </select>
            </div>
          </div>

          {/* Search Bar */}
          <div className="mt-4 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by plate number, user, or reference number..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-black"
            />
          </div>
        </div>

        {/* Account Trails Table */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Timestamp</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Plate Number</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Vehicle Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Duration</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {accountTrails.map((trail) => (
                  <tr key={trail.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm text-gray-600">{trail.timestamp}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <User className="w-4 h-4 text-gray-400 mr-2" />
                        <span className="text-sm text-gray-800">{trail.user}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getActionColor(trail.action)}`}>
                        {getActionIcon(trail.action)}
                        {trail.action}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm font-mono text-gray-800">{trail.plateNumber}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{trail.vehicleType}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{trail.duration}</td>
                    <td className="px-6 py-4 text-sm font-medium text-gray-800">{trail.amount}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(trail.status)}`}>
                        {trail.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <button 
                        onClick={() => {
                          // Handle view details
                          console.log('Viewing details for:', trail.id);
                          // You can navigate to a details page or open a modal
                          // navigate(`/settings/account-trails/${trail.id}`);
                        }}
                        className="text-gray-400 hover:text-black transition-colors" 
                        title="View Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
            <p className="text-sm text-gray-500">Showing 1 to 7 of 156 entries</p>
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
              <button className="px-3 py-1 border border-gray-300 rounded-md text-sm text-gray-500 hover:bg-gray-50">4</button>
              <button 
                onClick={() => console.log('Next page')}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm text-gray-500 hover:bg-gray-50"
              >
                Next
              </button>
            </div>
          </div>
        </div>

        {/* Recent Alerts */}
        <div className="mt-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-start">
            <div className="flex-shrink-0">
              <AlertCircle className="w-5 h-5 text-yellow-600" />
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-yellow-800">Attention Needed</h3>
              <p className="text-sm text-yellow-700 mt-1">
                3 vehicles have exceeded their parking time. Please check the parking map.
              </p>
            </div>
            <button 
              onClick={() => navigate('/parking-map')}
              className="ml-auto bg-yellow-100 hover:bg-yellow-200 text-yellow-800 px-3 py-1 rounded-md text-xs font-medium"
            >
              View
            </button>
          </div>
        </div>
      </div>
      </PageWrapper>
    </Layout>
  );
};

export default AuditTrails;