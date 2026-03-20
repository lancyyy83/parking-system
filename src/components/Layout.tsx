import { useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { LayoutDashboard, LogIn, LogOut, ClipboardClock, MapPin, Settings } from 'lucide-react';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import DynamicBreadcrumb from './DynamicBreadcrumb';
import { PageHeader } from './PageHeader';

const headerConfig: Record<string, any> = {
  '/dashboard': { title: 'Dashboard', desc: 'Hospital parking overview.', icon: LayoutDashboard, color: 'from-blue-500 to-blue-600' },
  '/check-in': { title: 'Vehicle Check-In', desc: 'Register a new entry.', icon: LogIn, color: 'from-emerald-500 to-green-600' },
  '/check-out': { title: 'Vehicle Check-Out', desc: 'Process exit and payment.', icon: LogOut, color: 'from-rose-500 to-red-600' },
  '/parking-map': { title: 'Parking Map', desc: 'Real-time floor visibility.', icon: MapPin, color: 'from-purple-500 to-indigo-600' },
  '/history': { title: 'Parking History', desc: 'View completed sessions.', icon: ClipboardClock, color: 'from-orange-500 to-yellow-600' },
  '/settings': { title: 'Settings', desc: 'System and user configuration.', icon: Settings, color: 'from-gray-600 to-gray-800' },
};

const Layout = ({ children }: { children: ReactNode }) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const location = useLocation();
  const activeHeader = headerConfig[location.pathname];

  return (
    <div className="flex h-screen w-full bg-white overflow-hidden font-sans">
      <Sidebar isCollapsed={isCollapsed} setIsCollapsed={setIsCollapsed} />
      <div className="flex-1 flex flex-col min-w-0 bg-[#F8FAFC]">
        <Navbar />
        <main className="flex-1 overflow-y-auto custom-scroll">
          <div className="p-4 lg:p-6 w-full min-h-full flex flex-col">
            <DynamicBreadcrumb />
            {activeHeader && (
              <PageHeader 
                title={activeHeader.title} 
                description={activeHeader.desc} 
                icon={activeHeader.icon} 
                iconColor={activeHeader.color} 
              />
            )}
            <div className="flex-1">{children}</div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;