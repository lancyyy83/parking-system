import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../../components/Layout';
import PageWrapper from '@/components/PageWrapper';
import Modal from '../../../components/Modal'; 
import { 
  History, 
  Download, 
  Search,
  User,
  Eye,
  Plus,
  Edit2,
  Trash2,
  Database,
  Shield,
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

// Match this to your PostgreSQL View!
interface AuditLog {
  audit_id: number;
  changed_at: string;
  module: string;
  operation: string;
  changed_by_name: string;
  user_role: string;
  changed_from: any;
  changed_to: any;
}

const AuditTrails = () => {
  const navigate = useNavigate();
  
  // --- FILTER STATES ---
  const [dateRange, setDateRange] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [operationFilter, setOperationFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const fetchAuditLogs = useCallback(async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      const response = await fetch('http://localhost:5000/api/audit/logs', {
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setAuditLogs(data);
      }
    } catch (error) {
      console.error("Error fetching audit logs:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAuditLogs();
  }, [fetchAuditLogs]);

  // --- DYNAMIC DROPDOWN OPTIONS ---
  const uniqueModules = [...new Set(auditLogs.map(log => log.module))].filter(Boolean).sort();
  const uniqueOperations = [...new Set(auditLogs.map(log => log.operation))].filter(Boolean).sort();
  const uniqueRoles = [...new Set(auditLogs.map(log => log.user_role))].filter(Boolean).sort();

  // --- MASTER FILTER LOGIC ---
  const filteredLogs = auditLogs.filter(log => {
    const matchesSearch = 
      log.changed_by_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.module?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.operation?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesModule = moduleFilter === 'all' || log.module === moduleFilter;
    const matchesOperation = operationFilter === 'all' || log.operation === operationFilter;
    const matchesRole = roleFilter === 'all' || log.user_role === roleFilter;

    let matchesDate = true;
    if (dateRange !== 'all') {
      const logDate = new Date(log.changed_at);
      const today = new Date();
      
      if (dateRange === 'today') {
        matchesDate = logDate.toDateString() === today.toDateString();
      } else if (dateRange === 'last7days') {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(today.getDate() - 7);
        matchesDate = logDate >= sevenDaysAgo;
      }
    }

    return matchesSearch && matchesModule && matchesOperation && matchesRole && matchesDate;
  });

  // Pagination Logic
  const totalPages = Math.ceil(filteredLogs.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredLogs.slice(indexOfFirstItem, indexOfLastItem);

  const handlePageChange = (pageNumber: number) => {
    setCurrentPage(pageNumber);
  };

  // UI Helpers (Styled to match original)
  const getActionIcon = (operation: string) => {
    switch(operation?.toUpperCase()) {
      case 'INSERT': return <Plus className="w-3 h-3 mr-1" />;
      case 'UPDATE': return <Edit2 className="w-3 h-3 mr-1" />;
      case 'DELETE': return <Trash2 className="w-3 h-3 mr-1" />;
      default: return <Database className="w-3 h-3 mr-1" />;
    }
  };

  const getActionColor = (operation: string) => {
    switch(operation?.toUpperCase()) {
      case 'INSERT': return 'text-green-600 bg-green-50';
      case 'UPDATE': return 'text-blue-600 bg-blue-50';
      case 'DELETE': return 'text-red-600 bg-red-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const getRoleColor = (role: string) => {
    switch(role?.toUpperCase()) {
      case 'ADMIN': return 'text-purple-600 bg-purple-50';
      case 'CASHIER': return 'text-indigo-600 bg-indigo-50';
      case 'AUTOMATED': return 'text-orange-600 bg-orange-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const formatDateTime = (dateString: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
  };

  const getChangesSummary = (log: AuditLog) => {
    if (log.operation === 'DELETE') return 'Record Removed';
    if (log.operation === 'INSERT') return 'New Record Created';
    if (!log.changed_to || typeof log.changed_to !== 'object') return 'No changes detected';
    
    const changedKeys = Object.keys(log.changed_to);
    if (changedKeys.length === 0) return 'No visible changes';
    
    return `Updated: ${changedKeys.join(', ')}`;
  };

  return (
    <Layout>
      <Breadcrumb className="mb-4">
        <BreadcrumbList className="text-sm">
          <BreadcrumbItem>
            <BreadcrumbLink href="/dashboard" className="text-blue-500/80 hover:text-blue-600 transition-colors">
              Dashboard
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator className="text-blue-600" />
          <BreadcrumbItem>
            <BreadcrumbLink href="/settings" className="text-blue-500/80 hover:text-blue-600 transition-colors">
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
            onClick={() => console.log('Exporting report...')}
            className="bg-black hover:bg-gray-800 text-white px-4 py-2 rounded-md text-sm font-medium inline-flex items-center"
          >
            <Download className="w-4 h-4 mr-2" />
            Export Report
          </button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-500">Total Events Logged</p>
            <p className="text-2xl font-semibold text-gray-800">{auditLogs.length}</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-500">Data Inserts</p>
            <p className="text-2xl font-semibold text-gray-800">
              {auditLogs.filter(l => l.operation === 'INSERT').length}
            </p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-500">Data Updates</p>
            <p className="text-2xl font-semibold text-gray-800">
              {auditLogs.filter(l => l.operation === 'UPDATE').length}
            </p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-500">Data Deletions</p>
            <p className="text-2xl font-semibold text-gray-800">
              {auditLogs.filter(l => l.operation === 'DELETE').length}
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Timeframe Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Timeframe</label>
              <select 
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-black"
              >
                <option value="all">All Time</option>
                <option value="today">Today</option>
                <option value="last7days">Last 7 Days</option>
              </select>
            </div>

            {/* Module Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Module</label>
              <select 
                value={moduleFilter}
                onChange={(e) => setModuleFilter(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-black"
              >
                <option value="all">All Modules</option>
                {uniqueModules.map(mod => (
                  <option key={mod} value={mod}>{mod}</option>
                ))}
              </select>
            </div>

            {/* Action Type Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Action Type</label>
              <select 
                value={operationFilter}
                onChange={(e) => setOperationFilter(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-black"
              >
                <option value="all">All Actions</option>
                {uniqueOperations.map(op => (
                  <option key={op} value={op}>{op}</option>
                ))}
              </select>
            </div>

            {/* Role Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">User Role</label>
              <select 
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-black"
              >
                <option value="all">All Roles</option>
                {uniqueRoles.map(role => (
                  <option key={role} value={role}>{role}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Search Bar */}
          <div className="mt-4 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by User Name, Module, or Action..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-black"
            />
          </div>
        </div>

        {/* Audit Trails Table */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Timestamp</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Module</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Changes</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-8 text-center text-gray-500">Loading audit logs...</td>
                  </tr>
                ) : currentItems.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-8 text-center text-gray-500">No matching audit logs found.</td>
                  </tr>
                ) : (
                  currentItems.map((log) => (
                    <tr key={log.audit_id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 text-sm text-gray-600">{formatDateTime(log.changed_at)}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <User className="w-4 h-4 text-gray-400 mr-2" />
                          <span className="text-sm text-gray-800">{log.changed_by_name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getRoleColor(log.user_role)}`}>
                          {log.user_role}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">{log.module}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getActionColor(log.operation)}`}>
                          {getActionIcon(log.operation)}
                          {log.operation}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600 truncate max-w-xs">{getChangesSummary(log)}</td>
                      <td className="px-6 py-4">
                        <button 
                          onClick={() => setSelectedLog(log)}
                          className="text-gray-400 hover:text-black transition-colors" 
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {!loading && filteredLogs.length > 0 && (
            <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Showing {indexOfFirstItem + 1} to {Math.min(indexOfLastItem, filteredLogs.length)} of {filteredLogs.length} entries
              </p>
              <div className="flex items-center space-x-2">
                <button 
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="px-3 py-1 border border-gray-300 rounded-md text-sm text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter(page => Math.abs(currentPage - page) <= 1 || page === 1 || page === totalPages)
                  .map((page, index, array) => (
                    <React.Fragment key={page}>
                      {index > 0 && array[index - 1] !== page - 1 && (
                        <span className="px-2 text-gray-400">...</span>
                      )}
                      <button 
                        onClick={() => handlePageChange(page)}
                        className={`px-3 py-1 rounded-md text-sm ${
                          currentPage === page 
                            ? 'bg-black text-white' 
                            : 'border border-gray-300 text-gray-500 hover:bg-gray-50'
                        }`}
                      >
                        {page}
                      </button>
                    </React.Fragment>
                  ))}

                <button 
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="px-3 py-1 border border-gray-300 rounded-md text-sm text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Recent Alerts (Commented out for now)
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
        */}
      </div>
      </PageWrapper>

      {/* JSON Diff Modal */}
      <Modal isOpen={!!selectedLog} onClose={() => setSelectedLog(null)}>
        {selectedLog && (
          <div className="text-left w-full max-w-2xl">
            <div className="flex items-center justify-between border-b pb-4 mb-4">
              <div>
                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <Database className="text-blue-600" /> Audit Record Details
                </h2>
                <p className="text-sm text-gray-500 mt-1">
                  ID: {selectedLog.audit_id} • {formatDateTime(selectedLog.changed_at)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
              <div className="bg-gray-50 p-3 rounded-lg border">
                <span className="block text-gray-500 text-xs font-bold uppercase mb-1">Performed By</span>
                <span className="font-bold">{selectedLog.changed_by_name} ({selectedLog.user_role})</span>
              </div>
              <div className="bg-gray-50 p-3 rounded-lg border">
                <span className="block text-gray-500 text-xs font-bold uppercase mb-1">Action</span>
                <span className="font-bold">{selectedLog.operation} on {selectedLog.module}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Old Data Box */}
              <div className="bg-red-50 rounded-xl border border-red-100 overflow-hidden">
                <div className="bg-red-100/50 px-4 py-2 border-b border-red-100">
                  <span className="text-xs font-bold text-red-800 uppercase tracking-wider">Old Values</span>
                </div>
                <div className="p-4">
                  <pre className="text-xs text-red-900 font-mono whitespace-pre-wrap break-all">
                    {selectedLog.changed_from 
                      ? JSON.stringify(selectedLog.changed_from, null, 2) 
                      : 'None'}
                  </pre>
                </div>
              </div>

              {/* New Data Box */}
              <div className="bg-green-50 rounded-xl border border-green-100 overflow-hidden">
                <div className="bg-green-100/50 px-4 py-2 border-b border-green-100">
                  <span className="text-xs font-bold text-green-800 uppercase tracking-wider">New Values</span>
                </div>
                <div className="p-4">
                  <pre className="text-xs text-green-900 font-mono whitespace-pre-wrap break-all">
                    {selectedLog.changed_to 
                      ? JSON.stringify(selectedLog.changed_to, null, 2) 
                      : 'None'}
                  </pre>
                </div>
              </div>
            </div>

            <button 
              onClick={() => setSelectedLog(null)} 
              className="w-full mt-6 py-3 bg-gray-900 text-white rounded-xl font-bold hover:bg-black transition-all"
            >
              Close Details
            </button>
          </div>
        )}
      </Modal>

    </Layout>
  );
};

export default AuditTrails;