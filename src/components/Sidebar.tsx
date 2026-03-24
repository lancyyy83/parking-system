import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  Car, ArrowRight, ArrowLeft, MapPin, Clock, 
  BarChart3, DollarSign, LogOut, Settings, 
  ShieldCheck, Users, Landmark, HelpCircle,
  CalendarPlus
} from 'lucide-react';

interface SidebarProps {
  isCollapsed: boolean;
  setIsCollapsed: (val: boolean) => void;
}

const Sidebar = ({ isCollapsed, setIsCollapsed }: SidebarProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  

  // Force 'Admin' so all nav items (Rates, History, Reports) show up
  //const userRole = sessionStorage.getItem('userRole') || 'Admin';
  // Updated to match your new "SystemAdmin" logic
  // If you are bypassing auth, remember App.jsx hardcodes this to 'SystemAdmin'
  const userRole = sessionStorage.getItem('userRole'); 

  // Define Navigation based on the new Hospital Roles
  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: BarChart3 },
    { path: '/parking-map', label: 'Parking Map', icon: MapPin },
    
    // 1. GATE OPERATIONS: Only for SystemAdmin and Cashier
    ...(['SystemAdmin', 'Cashier'].includes(userRole || '') ? [
      { path: '/check-in', label: 'Check In', icon: ArrowRight },
      { path: '/check-out', label: 'Check Out', icon: ArrowLeft },
      { path: '/booking', label: 'Booking', icon: CalendarPlus },
    ] : []),

    // 2. CLINICAL VALIDATIONS: Only for SystemAdmin and FrontDeskNurse
    ...(['SystemAdmin', 'FrontDeskNurse'].includes(userRole || '') ? [
      { path: '/validations', label: 'Validations', icon: ShieldCheck },
    ] : []),

    // 3. B2B & ADMIN: Strictly for SystemAdmin
    ...(userRole === 'SystemAdmin' ? [
      { path: '/staff-tenants', label: 'Staff & Tenants', icon: Users },
      { path: '/financials', label: 'Financials', icon: Landmark },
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
        <div className="min-w-[40px] h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-100">
          <Car className="text-white" size={22} />
        </div>
        {!isCollapsed && (
          <div className="ml-3 animate-in fade-in slide-in-from-left-2 duration-300">
            <h1 className="font-bold text-gray-900 leading-none tracking-tight text-lg">NKTIpark</h1>
            <p className="text-[9px] text-blue-600 uppercase tracking-[0.15em] mt-1 font-extrabold">
              {userRole?.replace('SystemAdmin', 'Admin')} Portal
            </p>
          </div>
        )}
      </div>

      {/* DYNAMIC NAVIGATION LINKS */}
      <nav className="flex-1 px-3 pt-6 pb-6 space-y-1 overflow-y-auto">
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
              <Icon size={20} className={`min-w-[20px] ${active ? 'text-blue-700' : 'group-hover:text-gray-900'}`} />
              {!isCollapsed && <span className="font-bold text-[13px] truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* FOOTER SECTION */}
      <div className="p-4 border-t border-gray-100 space-y-1">
        {userRole === 'SystemAdmin' && (
          <>
            <Link
              to="/settings"
              className={`flex items-center gap-4 px-3 py-3 rounded-xl transition-all group ${isActive('/settings') ? 'bg-blue-50 text-blue-700' : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'}`}
            >
              <Settings size={20} className={`min-w-[20px] ${isActive('/settings') ? 'text-blue-700' : 'group-hover:text-gray-900'}`} />
              {!isCollapsed && <span className="text-[13px] font-bold">Settings</span>}
            </Link>

            <Link
              to="/help"
              className={`flex items-center gap-4 px-3 py-3 rounded-xl transition-all group ${isActive('/help') ? 'bg-blue-50 text-blue-700' : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'}`}
            >
              <HelpCircle size={20} className={`min-w-[20px] ${isActive('/help') ? 'text-blue-700' : 'group-hover:text-gray-900'}`} />
              {!isCollapsed && <span className="text-[13px] font-bold">Help</span>}
            </Link>
          </>
        )}

        <button onClick={handleLogout} className="w-full flex items-center gap-4 px-3 py-3 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all">
          <LogOut size={20} className="min-w-[20px]" />
          {!isCollapsed && <span className="text-[13px] font-bold">Sign Out</span>}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;