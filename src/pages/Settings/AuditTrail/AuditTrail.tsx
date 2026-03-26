import React, { useState, useEffect, useCallback } from 'react';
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
  ArrowRight
} from 'lucide-react';

// --- Interfaces Updated to match test.audit_trail ---
interface AuditLog {
  audit_id: number;
  changed_at: string;
  table_name: string; // Changed from 'module'
  operation: string;
  changed_by: number; // Changed from 'changed_by_name' // Optional until joined with a users table
  user_name?: string; 
  user_role?: string;
  old_data: Record<string, unknown> | null; // Changed from 'changed_from'
  new_data: Record<string, unknown> | null; // Changed from 'changed_to'
}

const AuditTrails = () => {
  const [dateRange, setDateRange] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [operationFilter, setOperationFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const fetchAuditLogs = useCallback(async () => {
    try {
      setLoading(true);
      const token = sessionStorage.getItem('token');
      const response = await fetch('/api/audit/logs', {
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
      console.error("Error:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAuditLogs();
  }, [fetchAuditLogs]);

  // Updated mappings
  const uniqueModules = [...new Set(auditLogs.map(log => log.table_name))].filter(Boolean).sort();
  const uniqueOperations = [...new Set(auditLogs.map(log => log.operation))].filter(Boolean).sort();
  // Provide a fallback 'System' role if the backend isn't sending roles yet
  const uniqueRoles = [...new Set(auditLogs.map(log => log.user_role || 'System'))].filter(Boolean).sort();

  const filteredLogs = auditLogs.filter(log => {
    const matchesSearch = 
      String(log.changed_by).includes(searchTerm) ||
      log.table_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.operation?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesModule = moduleFilter === 'all' || log.table_name === moduleFilter;
    const matchesOperation = operationFilter === 'all' || log.operation === operationFilter;
    const logRole = log.user_role || 'System';
    const matchesRole = roleFilter === 'all' || logRole === roleFilter;

    let matchesDate = true;
    if (dateRange !== 'all') {
      const logDate = new Date(log.changed_at);
      const today = new Date();
      if (dateRange === 'today') matchesDate = logDate.toDateString() === today.toDateString();
      else if (dateRange === 'last7days') {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(today.getDate() - 7);
        matchesDate = logDate >= sevenDaysAgo;
      }
    }
    return matchesSearch && matchesModule && matchesOperation && matchesRole && matchesDate;
  });

  const totalPages = Math.ceil(filteredLogs.length / itemsPerPage);
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredLogs.slice(indexOfFirstItem, indexOfLastItem);

  const handlePageChange = (pageNumber: number) => setCurrentPage(pageNumber);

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
      case 'SYSTEM': return 'text-orange-600 bg-orange-50';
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
    if (!log.new_data) return 'No changes detected';
    const changedKeys = Object.keys(log.new_data);
    return `Updated: ${changedKeys.join(', ')}`;
  };

  return (
    <Layout>      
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
              <p className="text-sm text-gray-500">Track all database modifications and user activities</p>
            </div>
          </div>
          <button className="bg-black hover:bg-gray-800 text-white px-4 py-2 rounded-md text-sm font-medium inline-flex items-center">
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
            <p className="text-2xl font-semibold text-gray-800">{auditLogs.filter(l => l.operation === 'INSERT').length}</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-500">Data Updates</p>
            <p className="text-2xl font-semibold text-gray-800">{auditLogs.filter(l => l.operation === 'UPDATE').length}</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-500">Data Deletions</p>
            <p className="text-2xl font-semibold text-gray-800">{auditLogs.filter(l => l.operation === 'DELETE').length}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Timeframe</label>
              <select value={dateRange} onChange={(e) => setDateRange(e.target.value)} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-black">
                <option value="all">All Time</option>
                <option value="today">Today</option>
                <option value="last7days">Last 7 Days</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Table</label>
              <select value={moduleFilter} onChange={(e) => setModuleFilter(e.target.value)} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-black">
                <option value="all">All Tables</option>
                {uniqueModules.map(mod => <option key={mod} value={mod}>{mod}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Action Type</label>
              <select value={operationFilter} onChange={(e) => setOperationFilter(e.target.value)} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-black">
                <option value="all">All Actions</option>
                {uniqueOperations.map(op => <option key={op} value={op}>{op}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">User Role</label>
              <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-black">
                <option value="all">All Roles</option>
                {uniqueRoles.map(role => <option key={role} value={role}>{role}</option>)}
              </select>
            </div>
          </div>
          <div className="mt-4 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by User ID, Table, or Action..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-black"
            />
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Timestamp</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Table</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Changes</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {loading ? (
                  <tr><td colSpan={7} className="px-6 py-8 text-center text-gray-500">Loading audit logs...</td></tr>
                ) : currentItems.length === 0 ? (
                  <tr><td colSpan={7} className="px-6 py-8 text-center text-gray-500">No matching audit logs found.</td></tr>
                ) : (
                  currentItems.map((log) => {
                    const logRole = log.user_role || 'System';
                    return (
                      <tr key={log.audit_id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 text-sm text-gray-600">{formatDateTime(log.changed_at)}</td>
                        {/* Fallback to User ID if Name isn't available */}
                        <td className="px-6 py-4">
                          <div className="flex items-center text-sm text-gray-800 font-medium">
                            <User className="w-4 h-4 text-gray-400 mr-2" />
                            {log.user_name || (log.changed_by ? `ID: ${log.changed_by}` : 'System')}
                          </div>
                        </td>
                        <td className="px-6 py-4"><span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getRoleColor(logRole)}`}>{logRole}</span></td>
                        <td className="px-6 py-4 text-sm text-gray-600">{log.table_name}</td>
                        <td className="px-6 py-4"><span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getActionColor(log.operation)}`}>{getActionIcon(log.operation)}{log.operation}</span></td>
                        <td className="px-6 py-4 text-sm text-gray-600 truncate max-w-xs">{getChangesSummary(log)}</td>
                        <td className="px-6 py-4"><button onClick={() => setSelectedLog(log)} className="text-gray-400 hover:text-black transition-colors"><Eye className="w-4 h-4" /></button></td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {!loading && filteredLogs.length > 0 && (
            <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
              <p className="text-sm text-gray-500">Showing {indexOfFirstItem + 1} to {Math.min(indexOfLastItem, filteredLogs.length)} of {filteredLogs.length} entries</p>
              <div className="flex items-center space-x-2">
                <button onClick={() => handlePageChange(currentPage - 1)} disabled={currentPage === 1} className="px-3 py-1 border border-gray-300 rounded-md text-sm text-gray-500 hover:bg-gray-50 disabled:opacity-50">Previous</button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                  <button key={page} onClick={() => handlePageChange(page)} className={`px-3 py-1 rounded-md text-sm ${currentPage === page ? 'bg-black text-white' : 'border border-gray-300 text-gray-500 hover:bg-gray-50'}`}>{page}</button>
                ))}
                <button onClick={() => handlePageChange(currentPage + 1)} disabled={currentPage === totalPages} className="px-3 py-1 border border-gray-300 rounded-md text-sm text-gray-500 hover:bg-gray-50 disabled:opacity-50">Next</button>
              </div>
            </div>
          )}
        </div>
      </div>
      </PageWrapper>

      {/* UPDATED USER-FRIENDLY MODAL */}
      <Modal isOpen={!!selectedLog} onClose={() => setSelectedLog(null)} size="lg">
        {selectedLog && (
          <div className="text-left w-full p-6 md:p-8">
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
                <span className="font-bold">{selectedLog.user_name ? selectedLog.user_name : (selectedLog.changed_by ? `User ID: ${selectedLog.changed_by}` : 'System')}</span>
              </div>
              <div className="bg-gray-50 p-3 rounded-lg border">
                <span className="block text-gray-500 text-xs font-bold uppercase mb-1">Action</span>
                <span className="font-bold">{selectedLog.operation} on {selectedLog.table_name}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Old Values Box */}
              <div className="bg-red-50/50 rounded-xl border border-red-100 overflow-hidden">
                <div className="bg-red-100/50 px-4 py-2 border-b border-red-100">
                  <span className="text-xs font-bold text-red-800 uppercase tracking-wider">Previous State</span>
                </div>
                <div className="p-4 max-h-64 overflow-y-auto">
                  {selectedLog.old_data ? (
                    <dl className="space-y-3">
                      {Object.entries(selectedLog.old_data).map(([key, value]) => (
                        <div key={key} className="border-b border-red-100/40 pb-2 last:border-0">
                          <dt className="text-[10px] uppercase font-bold text-red-800/60">{key.replace(/_/g, ' ')}</dt>
                          <dd className="text-sm text-red-900 font-medium break-all">{String(value || '—')}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <p className="text-sm text-red-400 italic py-4 text-center">No previous data (New Entry)</p>
                  )}
                </div>
              </div>

              {/* New Values Box */}
              <div className="bg-green-50/50 rounded-xl border border-green-100 overflow-hidden">
                <div className="bg-green-100/50 px-4 py-2 border-b border-green-100">
                  <span className="text-xs font-bold text-green-800 uppercase tracking-wider">Updated State</span>
                </div>
                <div className="p-4 max-h-64 overflow-y-auto">
                  {selectedLog.new_data ? (
                    <dl className="space-y-3">
                      {Object.entries(selectedLog.new_data).map(([key, value]) => {
                        const isChanged = selectedLog.old_data && selectedLog.old_data[key] !== value;
                        return (
                          <div key={key} className={`border-b border-green-100/40 pb-2 last:border-0 px-1 rounded transition-colors ${isChanged ? 'bg-yellow-100/40' : ''}`}>
                            <dt className="text-[10px] uppercase font-bold text-green-800/60 flex justify-between">
                              {key.replace(/_/g, ' ')}
                              {isChanged && <ArrowRight size={10} className="text-yellow-600" />}
                            </dt>
                            <dd className={`text-sm break-all font-bold ${isChanged ? 'text-yellow-700' : 'text-green-900'}`}>
                              {String(value || '—')}
                            </dd>
                          </div>
                        );
                      })}
                    </dl>
                  ) : (
                    <p className="text-sm text-green-400 italic py-4 text-center">Record Purged</p>
                  )}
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