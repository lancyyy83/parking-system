import { Link, useLocation } from 'react-router-dom'
import { Car, ArrowRight, ArrowLeft, MapPin, Clock, BarChart3, DollarSign } from 'lucide-react'

interface SidebarProps {
  isOpen: boolean
  onClose: () => void
}

const Sidebar = ({ isOpen, onClose }: SidebarProps) => {
  const location = useLocation()

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: Car },
    { path: '/check-in', label: 'Check In', icon: ArrowRight },
    { path: '/check-out', label: 'Check Out', icon: ArrowLeft },
    { path: '/parking-map', label: 'Parking Map', icon: MapPin },
    { path: '/rates', label: 'Rates', icon: DollarSign },
    { path: '/history', label: 'History', icon: Clock },
    { path: '/reports', label: 'Reports', icon: BarChart3 },
  ]

  const isActive = (path: string) => location.pathname === path

  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-black/40 z-40"
        />
      )}

      {/* Sidebar */}
      <div
        className={`fixed top-0 left-0 h-full w-64 bg-white shadow-lg z-50 transform transition-transform duration-300
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="p-6 border-b flex items-center gap-3">
          <div className="w-10 h-10 bg-gray-800 rounded flex items-center justify-center">
            <Car className="text-white" size={20} />
          </div>

          <div>
            <h1 className="font-bold text-gray-900">NKTIpark</h1>
            <p className="text-xs text-gray-500">Parking System</p>
          </div>
        </div>

        <nav className="p-4 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon

            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors
                ${
                  isActive(item.path)
                    ? 'bg-gray-900 text-white'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Icon size={18} />
                <span className="font-medium">{item.label}</span>
              </Link>
            )
          })}
        </nav>
      </div>
    </>
  )
}

export default Sidebar