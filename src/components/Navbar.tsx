import { User, Bell, Clock, CreditCard, AlertTriangle } from 'lucide-react';
import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';

type NotificationItem = {
  id: string;
  type: string;
  message: string;
  created_at: string;
  read: boolean;
  title?: string;
  description?: string;
  severity?: string;
};

const Navbar = () => {
  const userName = sessionStorage.getItem('userName') || 'Admin User';
  const userRole = sessionStorage.getItem('userRole') || 'Administrator';
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const fetchNotifications = async () => {
    try {
      const token = sessionStorage.getItem('token');
      const res = await fetch('/api/notifications', {
        headers: { Authorization: token ? `Bearer ${token}` : '' },
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
      }
    } catch (err) {
      console.error('Failed to fetch notifications', err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const onDocClick = (e: MouseEvent) => {
      if (open && dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, [open]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const formatTimeAgo = (iso: string) => {
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return new Date(iso).toLocaleString();
  };

  const iconFor = (type: string) => {
    if (type === 'RESERVATION') return <Clock size={20} />;
    if (type === 'PARKING_4_HOURS' || type === 'OVERNIGHT') return <AlertTriangle size={20} />;
    if (type === 'PAYMENT_MONTHLY') return <CreditCard size={20} />;
    return <Bell size={20} />;
  };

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

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 sticky top-0 z-30">
      <div className="flex items-center text-gray-400"></div>

      <div className="flex items-center gap-5">
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => { setOpen(!open); if (!open) fetchNotifications(); }}
            className="relative text-gray-400 hover:text-gray-600 transition-colors"
            aria-label="Notifications"
          >
            <Bell size={20} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-4 px-1 bg-red-500 text-white text-[11px] rounded-full flex items-center justify-center border-2 border-white">
                {unreadCount}
              </span>
            )}
          </button>

          {open && (
            <div className="absolute right-0 mt-3 w-200 bg-white border border-gray-200 shadow-2xl rounded-xl overflow-hidden z-50">
                <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                <h4 className="font-semibold text-gray-800">Notifications</h4>
                <button
                  className="text-xs text-gray-500 hover:text-gray-700"
                  onClick={async () => {
                    const prev = notifications;
                    if (prev.length === 0) return;
                    // optimistic local clear
                    setNotifications([]);
                    try {
                      const token = sessionStorage.getItem('token');
                      const ids = prev.map(n => n.id);
                      await fetch('/api/notifications/clear-all', {
                        method: 'POST',
                        headers: {
                          'Content-Type': 'application/json',
                          Authorization: token ? `Bearer ${token}` : '',
                        },
                        body: JSON.stringify({ ids }),
                      });
                    } catch (err) {
                      console.error('Failed to persist cleared notifications', err);
                      // revert UI on failure
                      setNotifications(prev);
                    }
                  }}
                >
                  Clear All
                </button>
              </div>
              <div className="max-h-80 overflow-y-auto bg-white">
                {notifications.length === 0 ? (
                  <div className="p-6 text-sm text-gray-500">You're all caught up</div>
                ) : (
                  notifications.map(n => (
                    <div key={String(n.id)} className={`flex items-start gap-3 p-3 border-b border-gray-100 hover:bg-gray-50 ${n.read ? 'opacity-80' : ''}`}>
                      <div className={`p-2 rounded-md ${n.severity === 'urgent' ? 'bg-red-100 text-red-600' : n.severity === 'warning' ? 'bg-amber-100 text-amber-600' : 'bg-blue-100 text-blue-600'}`}>
                        {iconFor(n.type)}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between gap-2">
                            <div className="text-base font-medium text-gray-800">{typeLabel(n)}</div>
                            <div className="flex items-center gap-2">
                              <div className="text-sm text-gray-400">{formatTimeAgo(n.created_at)}</div>
                              <button
                                aria-label="Dismiss notification"
                                className="text-sm text-gray-400 hover:text-gray-600"
                                onClick={async (e) => {
                                  e.stopPropagation();
                                  const prev = notifications;
                                  // optimistic remove
                                  setNotifications(prev.filter(item => item.id !== n.id));
                                  try {
                                    const token = sessionStorage.getItem('token');
                                    await fetch('/api/notifications/clear', {
                                      method: 'POST',
                                      headers: {
                                        'Content-Type': 'application/json',
                                        Authorization: token ? `Bearer ${token}` : '',
                                      },
                                      body: JSON.stringify({ id: n.id }),
                                    });
                                  } catch (err) {
                                    console.error('Failed to clear notification', err);
                                    // revert UI on failure
                                    setNotifications(prev);
                                  }
                                }}
                              >
                                Dismiss
                              </button>
                            </div>
                          </div>
                            <div className="text-sm text-gray-600 mt-1">{n.description || n.message}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
              {/* "View all" link removed per request */}
            </div>
          )}
        </div>

        <div className="h-8 w-[1px] bg-gray-200 mx-1"></div>

        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-bold text-gray-900 leading-none">{userName}</p>
            <p className="text-[11px] text-gray-500 mt-1 uppercase font-medium">{userRole}</p>
          </div>
          <div className="w-10 h-10 bg-gray-100 border border-gray-200 rounded-full flex items-center justify-center text-gray-600 shadow-sm">
            <User size={20} />
          </div>
        </div>
      </div>
    </header>
    
    
  );
};

export default Navbar;