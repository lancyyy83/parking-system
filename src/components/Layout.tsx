import { useState, type ReactNode } from 'react';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import Footer from './Footer';

interface LayoutProps { children: ReactNode }

const Layout = ({ children }: LayoutProps) => {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    // We use bg-white here so the Sidebar border-r looks like a clean cut
    <div className="flex h-screen w-full bg-white overflow-hidden font-sans">
      
      {/* Sidebar - State managed only here */}
      <Sidebar isCollapsed={isCollapsed} setIsCollapsed={setIsCollapsed} />

      <div className="flex-1 flex flex-col min-w-0 bg-[#F8FAFC]"> 
        {/* Navbar and Sidebar Header must share the same height (e.g., h-16) */}
        <Navbar />
        
        <main className="flex-1 overflow-y-auto">
          <div className="p-10 w-full min-h-full flex flex-col">
            <div className="flex-1">
              {children}
            </div>
            <Footer />
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;