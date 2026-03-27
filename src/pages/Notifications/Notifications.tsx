import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, CreditCard, AlertTriangle, Bell, ArrowLeft } from 'lucide-react';
import Modal from '../../components/Modal';

type NotificationItem = {
  id: string | number;
  type: string;
  message: string;
  created_at: string;
  read?: boolean;
  severity?: string;
  title?: string;
  description?: string;
};

const iconFor = (type: string) => {
  if (type === 'RESERVATION') return <Clock size={18} />;
  if (type === 'PARKING_4_HOURS' || type === 'OVERNIGHT') return <AlertTriangle size={18} />;
  if (type === 'PAYMENT_MONTHLY') return <CreditCard size={18} />;
  if (type === 'CONTRACT_START') return <Clock size={18} />;
  if (type === 'CONTRACT_END') return <AlertTriangle size={18} />;
  return <Bell size={18} />;
};

const formatTimeAgo = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(iso).toLocaleString();
};

export default function NotificationsPage() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [selected, setSelected] = useState<NotificationItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const typeLabel = (n: NotificationItem) => {
    if (n.title) return n.title;
    const map: Record<string, string> = {
      RESERVATION: 'Upcoming Reservation',
      PARKING_4_HOURS: 'Extended Parking Duration',
      PAYMENT_MONTHLY: 'Outstanding Invoice',
      OVERNIGHT: 'Overnight Parking Alert',
      CONTRACT_START: 'Contract Starting Soon',
      CONTRACT_END: 'Contract Status Alert'
    };
    return map[n.type] || n.type.replace(/_/g, ' ');
  };

  const fetchNotifications = async () => {
    try {
      const token = sessionStorage.getItem('token');
      const res = await fetch('/api/notifications', { headers: { Authorization: token ? `Bearer ${token}` : '' } });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
      }
    } catch (err) {
      console.error('Failed to fetch notifications', err);
    }
  };

  useEffect(() => { fetchNotifications(); }, []);

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="p-2 rounded-md bg-white shadow-md hover:shadow-lg border border-gray-200 transition-transform transform hover:-translate-x-0.5 inline-flex items-center">
            <ArrowLeft size={16} />
          </button>
          <h2 className="text-2xl font-semibold">Notifications</h2>
        </div>
        <div className="text-sm text-gray-500">{notifications.length} total</div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {notifications.length === 0 && (
          <div className="p-6 bg-white border rounded-lg text-gray-500">No notifications available.</div>
        )}

        {notifications.map(n => (
          <div
            key={String(n.id)}
            role="button"
            onClick={() => { setSelected(n); setIsModalOpen(true); }}
            className={`p-4 border rounded-xl flex items-start gap-4 transform transition hover:-translate-y-1 hover:scale-[1.005] cursor-pointer ${n.read ? 'bg-gradient-to-br from-white via-slate-50 to-slate-100 border-gray-200 shadow-2xl' : 'bg-white border-l-4 border-indigo-500 shadow-[0_8px_30px_rgba(15,23,42,0.06)]'}`}
          >
            <div className={`p-3 rounded-full shadow-lg bg-gradient-to-br ${n.severity === 'urgent' ? 'from-red-50 to-red-100 text-red-700' : n.severity === 'warning' ? 'from-amber-50 to-amber-100 text-amber-700' : 'from-indigo-50 to-indigo-100 text-indigo-700'}`}>
              {iconFor(n.type)}
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`text-sm font-semibold ${n.read ? 'text-gray-800 opacity-80' : 'text-gray-900'}`}>{typeLabel(n)}</div>
                  {!n.read && <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-600 text-white">New</span>}
                </div>
                <div className="text-xs text-gray-400">{formatTimeAgo(n.created_at)}</div>
              </div>
              <div className={`text-sm mt-2 ${n.read ? 'text-gray-700' : 'text-gray-800 font-medium'}`}>{n.description || n.message}</div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  // optimistic UI update
                  setNotifications(prev => prev.map(p => p.id === n.id ? { ...p, read: true } : p));
                  // attempt server update (best-effort)
                  (async () => {
                    try {
                      const token = sessionStorage.getItem('token');
                      await fetch(`/api/notifications/${n.id}/mark-read`, { method: 'POST', headers: { Authorization: token ? `Bearer ${token}` : '' } });
                    } catch (err) {
                      console.warn('mark-read failed', err);
                    }
                  })();
                }}
                className={`${n.read ? 'text-xs px-3 py-1 bg-gradient-to-r from-slate-100 to-white rounded-full text-gray-700 hover:from-slate-50 border border-gray-200 shadow-sm' : 'text-xs px-3 py-1 rounded-full text-white bg-indigo-600 hover:bg-indigo-700 shadow-md'}`}
              >
                Mark read
              </button>
            </div>
          </div>
        ))}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} size="md">
        {selected && (
          <div className="p-6">
            <div className="flex items-start gap-4">
              <div className={`p-3 rounded-lg shadow-md ${selected.severity === 'urgent' ? 'bg-red-50 text-red-600' : selected.severity === 'warning' ? 'bg-amber-50 text-amber-600' : 'bg-blue-50 text-blue-600'}`}>
                {iconFor(selected.type)}
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold mb-1">{typeLabel(selected)}</h3>
                <div className="text-xs text-gray-400 mb-3">{formatTimeAgo(selected.created_at)}</div>
                <div className="text-sm text-gray-700 whitespace-pre-wrap">{selected.description || selected.message}</div>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded-md bg-slate-100 hover:bg-slate-200 text-sm text-gray-700"
              >
                Close
              </button>
              <button
                onClick={() => {
                  if (!selected) return;
                  // mark read locally
                  setNotifications(prev => prev.map(p => p.id === selected.id ? { ...p, read: true } : p));
                  // try server update
                  (async () => {
                    try {
                      const token = sessionStorage.getItem('token');
                      await fetch(`/api/notifications/${selected.id}/mark-read`, { method: 'POST', headers: { Authorization: token ? `Bearer ${token}` : '' } });
                    } catch (err) {
                      console.warn('mark-read failed', err);
                    }
                  })();
                  setIsModalOpen(false);
                }}
                className="px-4 py-2 rounded-md bg-gradient-to-r from-indigo-600 to-indigo-500 text-white text-sm shadow-lg"
              >
                Mark read
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
