import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Car,
  ArrowRight,
  ArrowLeft,
  MapPin,
  Clock,
  BarChart3,
  DollarSign,
  LogOut,
  Settings,
  ShieldCheck,
  Users,
  Landmark,
  HelpCircle,
  CalendarPlus,
} from "lucide-react";

interface SidebarProps {
  isCollapsed: boolean;
  setIsCollapsed: (val: boolean) => void;
}

const Sidebar = ({ isCollapsed, setIsCollapsed }: SidebarProps) => {
  const location = useLocation();
  const navigate = useNavigate();

  // 1. Grab the role and permissions array from sessionStorage
  const userRole = sessionStorage.getItem("userRole");
  const storedPerms = sessionStorage.getItem("permissions");
  const userPermissions: string[] = storedPerms ? JSON.parse(storedPerms) : [];

  // 2. Helper function to check permissions (SystemAdmins automatically see everything)
  const hasPermission = (requiredPermission: string) => {
    if (userRole === "SystemAdmin") return true;
    return userPermissions.includes(requiredPermission);
  };

  // 3. Define Navigation based purely on the Database Permissions
  const allNavItems = [
    {
      path: "/dashboard",
      label: "Dashboard",
      icon: BarChart3,
      show: hasPermission("view_dashboard"),
    },
    {
      path: "/parking-map",
      label: "Parking Map",
      icon: MapPin,
      show: hasPermission("show_nav_map"),
    },

    // Gate Operations
    {
      path: "/check-in",
      label: "Check In",
      icon: ArrowRight,
      show: hasPermission("show_nav_checkin"),
    },
    {
      path: "/check-out",
      label: "Check Out",
      icon: ArrowLeft,
      show: hasPermission("show_nav_checkin"),
    },
    {
      path: "/booking",
      label: "Booking",
      icon: CalendarPlus,
      show: hasPermission("show_nav_checkin"),
    },

    // Admin & Management Tabs
    {
      path: "/staff-tenants",
      label: "Staff & Tenants",
      icon: Users,
      show: hasPermission("show_nav_staff"),
    },
    {
      path: "/financials",
      label: "Financials",
      icon: Landmark,
      show: hasPermission("show_nav_financials"),
    },
    {
      path: "/rates",
      label: "Rates",
      icon: DollarSign,
      show: hasPermission("show_nav_rates"),
    },
    {
      path: "/history",
      label: "History",
      icon: Clock,
      show: hasPermission("show_nav_history"),
    },
    {
      path: "/reports",
      label: "Reports",
      icon: BarChart3,
      show: hasPermission("show_nav_reports"),
    },
  ];

  // 4. Filter out any item the user does not have permission to see
  const navItems = allNavItems.filter((item) => item.show);

  const isActive = (path: string) => location.pathname === path;

  const handleLogout = () => {
    sessionStorage.clear();
    navigate("/login");
  };

  return (
    <aside
      className={`relative flex flex-col bg-white border-r border-gray-200 transition-all duration-300 ease-in-out z-40 ${isCollapsed ? "w-20" : "w-64"}`}
    >
      {/* LOGO SECTION */}
      <div
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="h-16 flex items-center px-5 border-b border-gray-200 cursor-pointer hover:bg-gray-50 transition-colors"
      >
        <div className="min-w-[40px] h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-100">
          <Car className="text-white" size={22} />
        </div>
        {!isCollapsed && (
          <div className="ml-3 animate-in fade-in slide-in-from-left-2 duration-300">
            <h1 className="font-bold text-gray-900 leading-none tracking-tight text-lg">
              NKTIpark
            </h1>
            <p className="text-[9px] text-blue-600 uppercase tracking-[0.15em] mt-1 font-extrabold">
              {userRole?.replace("SystemAdmin", "Admin") || "User"} Portal
            </p>
          </div>
        )}
      </div>

      {/* DYNAMIC NAVIGATION LINKS */}
      <nav className="flex-1 px-3 pt-6 pb-6 space-y-1 overflow-y-auto custom-scrollbar">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-4 px-3 py-3 rounded-xl transition-all group ${
                active
                  ? "bg-blue-50 text-blue-700"
                  : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
              }`}
            >
              <Icon
                size={20}
                className={`min-w-[20px] ${active ? "text-blue-700" : "group-hover:text-gray-900"}`}
              />
              {!isCollapsed && (
                <span className="font-bold text-[13px] truncate">
                  {item.label}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* FOOTER SECTION */}
      <div className="p-4 border-t border-gray-100 space-y-1">
        {/* Settings Tab - Only visible to those who can manage permissions */}
        {hasPermission("manage_permissions") && (
          <>
            <Link
              to="/settings"
              className={`flex items-center gap-4 px-3 py-3 rounded-xl transition-all group ${isActive("/settings") ? "bg-blue-50 text-blue-700" : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"}`}
            >
              <Settings
                size={20}
                className={`min-w-[20px] ${isActive("/settings") ? "text-blue-700" : "group-hover:text-gray-900"}`}
              />
              {!isCollapsed && (
                <span className="text-[13px] font-bold">Settings</span>
              )}
            </Link>

            <Link
              to="/help"
              className={`flex items-center gap-4 px-3 py-3 rounded-xl transition-all group ${isActive("/help") ? "bg-blue-50 text-blue-700" : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"}`}
            >
              <HelpCircle
                size={20}
                className={`min-w-[20px] ${isActive("/help") ? "text-blue-700" : "group-hover:text-gray-900"}`}
              />
              {!isCollapsed && (
                <span className="text-[13px] font-bold">Help</span>
              )}
            </Link>
          </>
        )}

        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-4 px-3 py-3 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
        >
          <LogOut size={20} className="min-w-[20px]" />
          {!isCollapsed && (
            <span className="text-[13px] font-bold">Sign Out</span>
          )}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
