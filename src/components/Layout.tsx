// src/components/Layout.tsx
import { type ReactNode } from 'react';
import Navbar from './Navbar';
import Footer from './Footer';

interface LayoutProps {
  children: ReactNode;
}

const Layout = ({ children }: LayoutProps) => {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />
      
      {/* Main scrollable area */}
      <main className="flex-1 flex flex-col">
        {/* This div grows to push the footer down */}
        <div className="flex-1 p-8">
          {children}
        </div>
        
        {/* Footer sits at the bottom */}
        <Footer />
      </main>
    </div>
  );
};

export default Layout;