import React from 'react';
import { useLanguage } from '../LanguageContext';
import { Languages } from 'lucide-react';

export default function Header() {
  const { t, toggleLanguage, language, dir } = useLanguage();

  return (
    <header className="bg-white border-b shadow-sm">
      <div className="px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex flex-col items-center justify-center text-center space-y-2">
          <div className="w-full flex justify-end mb-2">
            <button
              onClick={toggleLanguage}
              className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-emerald-700 hover:bg-emerald-50 rounded-full transition-all border-2 border-emerald-200 shadow-sm"
            >
              <Languages className="h-4 w-4" />
              {language === 'ar' ? 'Français' : 'العربية'}
            </button>
          </div>
          
          <h1 className="text-lg sm:text-xl font-extrabold text-gray-900 tracking-wide uppercase">
            {t('headerTitle1')}
          </h1>
          <h2 className="text-base sm:text-lg font-bold text-emerald-800">
            {t('headerTitle2')}
          </h2>
          <h3 className="text-sm sm:text-base font-semibold text-gray-700">
            {t('headerTitle3')}
          </h3>
        </div>
      </div>
    </header>
  );
}
