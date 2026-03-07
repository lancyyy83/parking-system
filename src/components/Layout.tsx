import { type ReactNode, useState } from 'react'
import { Car } from 'lucide-react'
import Footer from './Footer'
import Sidebar from './Sidebar'

interface LayoutProps {
  children: ReactNode
}

const Layout = ({ children }: LayoutProps) => {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">

      {/* Top bar */}
      <header className="h-20 bg-white flex items-center px-8">

        {/* Car icon toggle */}
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="w-10 h-10 bg-gray-800 rounded flex items-center justify-center"
        >
          <Car className="text-white" size={20} />
        </button>

        <div className="ml-4">
          <h1 className="text-xl font-bold text-gray-900">NKTIpark</h1>
          <p className="text-xs text-gray-500">Parking Management System</p>
        </div>
      </header>

      {/* LEFT CLICK ZONE */}
      {!sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(true)}
          className="fixed left-0 top-0 h-full w-30 z-40 cursor-pointer"
        />
      )}

      {/* Sidebar */}
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Edge trigger area (open sidebar) */}
      <div
        onMouseEnter={() => setSidebarOpen(true)}
        className="fixed left-0 top-0 h-full w-2 z-30"
      />

      {/* Main content */}
      <main className="flex-1 flex flex-col overflow-y-auto">
          <div className="flex-1 p-8">
          {children}
        </div>

        <Footer />
      </main>
    </div>
  )
}

export default Layout