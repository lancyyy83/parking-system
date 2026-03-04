// src/components/Layout.tsx
import { type ReactNode } from 'react';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import Footer from './Footer';

interface LayoutProps {
  children: ReactNode;
}

const Layout = ({ children }: LayoutProps) => {
  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden">
      {/* Sidebar stays fixed on the left */}
      <Sidebar />

      {/* This wrapper takes up the remaining width */}
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar />
        
        {/* Main scrollable area */}
        <main className="flex-1 overflow-y-auto flex flex-col">
          {/* This div grows to push the footer down */}
          <div className="flex-1 p-6">
            {children}
          </div>
          
          {/* Footer sits at the bottom of the scrollable area */}
          <Footer />
        </main>
      </div>
    </div>
  );
};

export default Layout;