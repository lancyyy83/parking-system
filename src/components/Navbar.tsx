import { Link, useLocation } from 'react-router-dom';
import { Car, ArrowRight, ArrowLeft, MapPin, Clock, BarChart3, DollarSign } from 'lucide-react';

const Navbar = () => {
  const location = useLocation();

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: Car },
    { path: '/check-in', label: 'Check In', icon: ArrowRight },
    { path: '/check-out', label: 'Check Out', icon: ArrowLeft },
    { path: '/parking-map', label: 'Parking Map', icon: MapPin },
    { path: '/rates', label: 'Rates', icon: DollarSign },
    { path: '/history', label: 'History', icon: Clock },
    { path: '/reports', label: 'Reports', icon: BarChart3 },
  ];

  const isActive = (path: string) => location.pathname === path;

  return (
    <header className="h-20 border-b bg-white flex items-center justify-between px-8">
      {/* Logo */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-gray-800 rounded flex items-center justify-center">
          <Car className="text-white" size={20} />
        </div>
        <div>
          <h1 className="text-xl font-bold text-gray-900">NKTIpark</h1>
          <p className="text-xs text-gray-500">Parking Management System</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex items-center gap-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                isActive(item.path)
                  ? 'bg-gray-900 text-white'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Icon size={18} />
              <span className="font-medium">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </header>
  );
};

export default Navbar;