import { useState, useEffect, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { LayoutDashboard, LogIn, LogOut, ClipboardClock, MapPin, Settings, Ticket, Building2, BadgeCent, BanknoteArrowUp, ChartColumnStacked, HelpCircle } from 'lucide-react';

import Sidebar from './Sidebar';
import Navbar from './Navbar';
import Footer from './Footer';
import DynamicBreadcrumb from './DynamicBreadcrumb';
import { PageHeader } from './PageHeader';

interface LayoutProps { children: ReactNode }

const headerConfig: Record<string, any> = {
  '/dashboard': { title: 'Dashboard', desc: 'Hospital parking overview.', icon: LayoutDashboard, color: 'from-blue-500 to-blue-600' },
  '/check-in': { title: 'Vehicle Check-In', desc: 'Register a new entry.', icon: LogIn, color: 'from-emerald-500 to-green-600' },
  '/check-out': { title: 'Vehicle Check-Out', desc: 'Process exit and payment.', icon: LogOut, color: 'from-rose-500 to-red-600' },
  '/parking-map': { title: 'Parking Map', desc: 'Real-time floor visibility.', icon: MapPin, color: 'from-purple-500 to-indigo-600' },
  '/history': { title: 'Parking History', desc: 'View completed sessions.', icon: ClipboardClock, color: 'from-orange-500 to-yellow-600' },
  '/settings': { title: 'Settings', desc: 'System and user configuration.', icon: Settings, color: 'from-gray-600 to-gray-800' },
  '/booking': { title: 'Advance Booking', desc: 'Schedule and reserve parking spaces ahead of time.', icon: ClipboardClock, color: 'from-teal-500 to-cyan-600' },
  '/validations': { title: 'Parking Validation', desc: 'Apply hospital discounts and waivers to active parking sessions.', icon: Ticket, color: 'from-purple-600 to-indigo-600' },
  '/staff-tenants': { title: 'Organization Hub', desc: 'Manage hospital departments, staff permits, and lease agreements.', icon: Building2, color: 'from-green-600 to-emerald-600' },
  '/financials': { title: 'Financial Control', desc: 'Revenue tracking, tenant billing, and payment auditing.', icon: BadgeCent, color: 'from-fuchsia-500 to-pink-600' },
  '/rates': { title: 'Parking Rates', desc: 'Subject to change without prior notice.', icon: BanknoteArrowUp, color: 'from-sky-500 to-blue-600' },
  '/reports': { title: 'Reports & Analytics', desc: 'Comprehensive parking operation insights', icon: ChartColumnStacked, color: 'from-purple-500 to-indigo-600' },
  '/help': { title: 'Help Center', desc: 'User manual for each module in the system.', icon: HelpCircle, color: 'from-teal-500 to-cyan-600' },
  '/settings/vehicle-types/add': { title: 'Vehicle Management', desc: 'Manage vehicle information and permits.', icon: MapPin, color: 'from-green-500 to-emerald-600' },
};

const Layout = ({ children }: LayoutProps) => {
  const location = useLocation();

  // ✅ Persist sidebar state (FROM OLD LAYOUT)
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    const saved = sessionStorage.getItem('sidebarCollapsed');
    return saved !== null ? JSON.parse(saved) : false;
  });

  useEffect(() => {
    sessionStorage.setItem('sidebarCollapsed', JSON.stringify(isCollapsed));
  }, [isCollapsed]);

  // ✅ Dynamic header (FROM NEW LAYOUT)
  const activeHeader = headerConfig[location.pathname];

  return (
    <div className="flex h-screen w-full bg-white overflow-hidden font-sans">
      <Sidebar isCollapsed={isCollapsed} setIsCollapsed={setIsCollapsed} />

      <div className="flex-1 flex flex-col min-w-0 bg-[#F8FAFC]">
        <Navbar />

        <main className="flex-1 overflow-y-auto custom-scroll">
          {/* ✅ OLD SPACING + STRUCTURE */}
          <div className="p-10 w-full min-h-full flex flex-col">

            {/* ✅ Breadcrumb */}
            <DynamicBreadcrumb />

            {/* ✅ Dynamic Header */}
            {activeHeader && (
              <PageHeader
                title={activeHeader.title}
                description={activeHeader.desc}
                icon={activeHeader.icon}
                iconColor={activeHeader.color}
              />
            )}

            {/* ✅ CONTENT AREA */}
            <div className="flex-1">
              {children}
            </div>

            {/* ✅ Footer (FROM OLD LAYOUT) */}
            <Footer />
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;