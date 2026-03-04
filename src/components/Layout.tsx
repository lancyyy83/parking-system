import { type ReactNode } from 'react';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
// We don't even need useSidebar here anymore since Flexbox handles the layout automatically!

interface LayoutProps {
  children: ReactNode;
}

const Layout = ({ children }: LayoutProps) => {
  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar />
        <main className="p-6 overflow-y-auto flex-1">
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;