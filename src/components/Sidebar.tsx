import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '../LanguageContext';
import { 
  Home, 
  ClipboardList, 
  Star, 
  MessageCircle, 
  Award, 
  FileSpreadsheet,
  ChevronRight,
  ChevronLeft
} from 'lucide-react';

interface NavItem {
  path: string;
  labelKey: string;
  icon: React.ReactNode;
}

const navItems: NavItem[] = [
  { path: '/', labelKey: 'dashboard', icon: <Home className="h-5 w-5" /> },
  { path: '/assessments', labelKey: 'assessments', icon: <ClipboardList className="h-5 w-5" /> },
  { path: '/ratings', labelKey: 'ratings', icon: <Star className="h-5 w-5" /> },
  { path: '/whatsapp', labelKey: 'whatsapp', icon: <MessageCircle className="h-5 w-5" /> },
  { path: '/certificates', labelKey: 'certificates', icon: <Award className="h-5 w-5" /> },
  { path: '/import-export', labelKey: 'importExport', icon: <FileSpreadsheet className="h-5 w-5" /> },
];

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export default function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const location = useLocation();
  const { t, dir } = useLanguage();

  return (
    <aside 
      className={`fixed top-0 ${dir === 'rtl' ? 'right-0' : 'left-0'} h-full bg-white border-${dir === 'rtl' ? 'l' : 'r'} border-gray-200 shadow-sm transition-all duration-300 z-40 ${
        collapsed ? 'w-16' : 'w-64'
      }`}
    >
      <div className="flex flex-col h-full">
        {/* Logo/Header */}
        <div className="p-4 border-b border-gray-200">
          <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between'}`}>
            {!collapsed && (
              <div className="text-emerald-700 font-bold text-sm">
                {t('appTitle')}
              </div>
            )}
            <button
              onClick={onToggle}
              className="p-1 rounded-md hover:bg-gray-100 text-gray-500"
            >
              {dir === 'rtl' 
                ? (collapsed ? <ChevronLeft className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />)
                : (collapsed ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />)
              }
            </button>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4 overflow-y-auto">
          <ul className="space-y-1 px-2">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path || 
                (item.path !== '/' && location.pathname.startsWith(item.path));
              
              return (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-700 font-medium'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    } ${collapsed ? 'justify-center' : ''}`}
                    title={collapsed ? t(item.labelKey as any) : undefined}
                  >
                    <span className={isActive ? 'text-emerald-600' : 'text-gray-400'}>
                      {item.icon}
                    </span>
                    {!collapsed && (
                      <span className="text-sm">{t(item.labelKey as any)}</span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Footer */}
        {!collapsed && (
          <div className="p-4 border-t border-gray-200">
            <p className="text-xs text-gray-400 text-center">
              PNES v1.0
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}
