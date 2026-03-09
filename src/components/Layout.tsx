import { type ReactNode, useState } from 'react'
import { Car } from 'lucide-react'
import Footer from './Footer'
import Sidebar from './Sidebar'

interface LayoutProps { children: ReactNode }

const Layout = ({ children }: LayoutProps) => {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      {/* Condensed Top bar */}
      <header className="h-14 bg-white border-b flex items-center px-4">
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="w-8 h-8 bg-gray-800 rounded flex items-center justify-center"
        >
          <Car className="text-white" size={16} />
        </button>
        <div className="ml-3 leading-tight">
          <h1 className="text-lg font-bold text-gray-900">NKTIpark</h1>
          <p className="text-[10px] uppercase tracking-wider text-gray-500">Management</p>
        </div>
      </header>

      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <main className="flex-1 flex flex-col overflow-y-auto w-full">
        {/* Reduced padding from p-8 to p-4 */}
        <div className="w-full px-4 py-4">
          {children}
        </div>
        <Footer />
      </main>
    </div>
  )
}

export default Layout