import { useEffect, useState } from 'react';
import { Clock, CreditCard, AlertTriangle, Bell } from 'lucide-react';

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
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const typeLabel = (n: NotificationItem) => {
    if (n.title) return n.title;
    const map: Record<string, string> = {
      RESERVATION: 'Upcoming Reservation',
      PARKING_4_HOURS: 'Extended Parking Duration',
      PAYMENT_MONTHLY: 'Outstanding Invoice',
      OVERNIGHT: 'Overnight Parking Alert'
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
        <h2 className="text-2xl font-semibold">Notifications</h2>
        <div className="text-sm text-gray-500">{notifications.length} total</div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {notifications.length === 0 && (
          <div className="p-6 bg-white border rounded-lg text-gray-500">No notifications available.</div>
        )}

        {notifications.map(n => (
          <div key={String(n.id)} className="p-4 bg-white border rounded-lg shadow-sm flex items-start gap-4">
            <div className={`p-2 rounded-md ${n.severity === 'urgent' ? 'bg-red-100 text-red-600' : n.severity === 'warning' ? 'bg-amber-100 text-amber-600' : 'bg-blue-100 text-blue-600'}`}>
              {iconFor(n.type)}
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <div className="text-sm font-medium text-gray-800">{typeLabel(n)}</div>
                <div className="text-xs text-gray-400">{formatTimeAgo(n.created_at)}</div>
              </div>
              <div className="text-sm text-gray-700 mt-2">{n.description || n.message}</div>
            </div>
            <div className="flex items-center gap-2">
              <button className="text-xs px-3 py-1 bg-gray-100 rounded-md text-gray-700 hover:bg-gray-200">Mark read</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
