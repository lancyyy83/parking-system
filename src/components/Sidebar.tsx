import { LayoutDashboard, Car, Calendar, Settings } from 'lucide-react';
import { useSidebar } from '../context/SidebarContext';
import { useNavigate } from 'react-router-dom';

const Sidebar = () => {
  const { isOpen } = useSidebar();
  const navigate = useNavigate();

  const menuItems = [
    { icon: <LayoutDashboard size={20} />, label: 'Dashboard', path: '/' },
    { icon: <Car size={20} />, label: 'Manage Spots', path: '/spots' },
    { icon: <Calendar size={20} />, label: 'Check In', path: '/CheckIn' },
    { icon: <Settings size={20} />, label: 'Settings', path: '/settings' },
  ];

  return (
    <aside 
      className={`h-screen bg-slate-900 text-white flex flex-col p-4 shadow-xl transition-all duration-300 ${
        isOpen ? 'w-64' : 'w-20'
      }`}
    >
      <div className="text-2xl font-bold mb-10 px-2 flex items-center gap-2 overflow-hidden whitespace-nowrap">
        <Car className="text-blue-400 min-w-[24px]" />
        {isOpen && <span>PARKsys</span>}
      </div>
      
      <nav className="flex-1">
        {menuItems.map((item, index) => (
          <button 
            key={index}
            title={item.label}
            onClick={() => navigate(item.path)}
            className="flex items-center gap-4 w-full p-3 mb-2 rounded-lg hover:bg-slate-800 transition-colors text-slate-300 hover:text-white overflow-hidden whitespace-nowrap"
          >
            <div className="min-w-[20px]">{item.icon}</div>
            {isOpen && <span className="font-medium">{item.label}</span>}
          </button>
        ))}
      </nav>
    </aside>
  );
};

export default Sidebar;