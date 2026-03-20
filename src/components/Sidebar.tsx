import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Car, ArrowRight, ArrowLeft, MapPin, Clock, BarChart3, DollarSign, LogOut, Settings } from 'lucide-react';

interface SidebarProps {
  isCollapsed: boolean;
  setIsCollapsed: (val: boolean) => void;
}

const Sidebar = ({ isCollapsed, setIsCollapsed }: SidebarProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  

  // Force 'Admin' so all nav items (Rates, History, Reports) show up
  const userRole = sessionStorage.getItem('userRole') || 'Admin';
  // Get role from sessionStorage
  //const userRole = sessionStorage.getItem('userRole'); 

  // Define Navigation based on Role
  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: Car },
    { path: '/check-in', label: 'Check In', icon: ArrowRight },
    { path: '/check-out', label: 'Check Out', icon: ArrowLeft },
    { path: '/parking-map', label: 'Parking Map', icon: MapPin },
    
    // Only add these if the user is an Admin
    ...(userRole === 'Admin' ? [
      { path: '/rates', label: 'Rates', icon: DollarSign },
      { path: '/history', label: 'History', icon: Clock },
      { path: '/reports', label: 'Reports', icon: BarChart3 },
    ] : []),
  ];

  const isActive = (path: string) => location.pathname === path;

  const handleLogout = () => {
    sessionStorage.clear();
    navigate('/login');
  };

  return (
    <aside className={`relative flex flex-col bg-white border-r border-gray-200 transition-all duration-300 ease-in-out z-40 ${isCollapsed ? 'w-20' : 'w-64'}`}>
      
      {/* LOGO SECTION */}
      <div onClick={() => setIsCollapsed(!isCollapsed)} className="h-16 flex items-center px-5 border-b border-gray-200 cursor-pointer hover:bg-gray-50 transition-colors">
        <div className="min-w-[40px] h-10 bg-gray-900 rounded-xl flex items-center justify-center shadow-lg shadow-gray-200">
          <Car className="text-white" size={22} />
        </div>
        {!isCollapsed && (
          <div className="ml-3 animate-in fade-in slide-in-from-left-2 duration-300">
            <h1 className="font-bold text-gray-900 leading-none tracking-tight">NKTIpark</h1>
            <p className="text-[10px] text-blue-600 uppercase tracking-[0.2em] mt-1 font-bold">
              {userRole} Portal
            </p>
          </div>
        )}
      </div>

      {/* DYNAMIC NAVIGATION LINKS */}
      <nav className="flex-1 px-3 pt-12 pb-6 space-y-2 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-4 px-3 py-3 rounded-xl transition-all group ${
                active ? 'bg-blue-50 text-blue-700' : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <Icon size={22} className={`min-w-[22px] ${active ? 'text-blue-700' : 'group-hover:text-gray-900'}`} />
              {!isCollapsed && <span className="font-semibold text-[14px] truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* FOOTER SECTION */}
      <div className="p-4 border-t border-gray-100 space-y-2">
        {userRole === 'Admin' && (
          <Link
            to="/settings"
            className={`flex items-center gap-4 px-3 py-3 rounded-xl transition-all group ${isActive('/settings') ? 'bg-blue-50 text-blue-700' : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'}`}
          >
            <Settings size={22} className={`min-w-[22px] ${isActive('/settings') ? 'text-blue-700' : 'group-hover:text-gray-900'}`} />
            {!isCollapsed && <span className="text-sm font-bold">Settings</span>}
          </Link>
        )}

        <button onClick={handleLogout} className="w-full flex items-center gap-4 px-3 py-3 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all">
          <LogOut size={22} className="min-w-[22px]" />
          {!isCollapsed && <span className="text-sm font-bold">Sign Out</span>}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;