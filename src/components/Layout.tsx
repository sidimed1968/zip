import React, { useState } from 'react';
import Sidebar from './Sidebar';
import Header from './Header';
import { useLanguage } from '../LanguageContext';

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { dir } = useLanguage();

  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar 
        collapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} 
      />
      <div 
        className={`transition-all duration-300 ${
          dir === 'rtl' 
            ? (sidebarCollapsed ? 'mr-16' : 'mr-64')
            : (sidebarCollapsed ? 'ml-16' : 'ml-64')
        }`}
      >
        <Header />
        <main className="min-h-[calc(100vh-200px)]">
          {children}
        </main>
      </div>
    </div>
  );
}
