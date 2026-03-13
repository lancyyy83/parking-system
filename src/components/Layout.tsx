import { useState, useEffect, type ReactNode } from 'react';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import Footer from './Footer';


interface LayoutProps { children: ReactNode }


const Layout = ({ children }: LayoutProps) => {
  // Load saved state from sessionStorage (fallback to expanded = false)
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    const saved = sessionStorage.getItem('sidebarCollapsed');
    return saved !== null ? JSON.parse(saved) : false;
  });


  // Save every time it changes — this survives route changes + refresh
  useEffect(() => {
    sessionStorage.setItem('sidebarCollapsed', JSON.stringify(isCollapsed));
  }, [isCollapsed]);


  return (
    <div className="flex h-screen w-full bg-white overflow-hidden font-sans">
      <Sidebar isCollapsed={isCollapsed} setIsCollapsed={setIsCollapsed} />


      <div className="flex-1 flex flex-col min-w-0 bg-[#F8FAFC]">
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