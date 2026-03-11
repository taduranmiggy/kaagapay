import React, { useState, useEffect } from 'react';
import Sidebar from './Sidebar';
import Header from './Header';
import { useAccessibility } from '../context/AccessibilityContext';

export const MainLayout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const { settings, getFontSizeClass } = useAccessibility();
  const [announcement, setAnnouncement] = useState('');

  // Apply accessibility classes to the root element
  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;
    
    // Font size
    root.classList.remove('font-size-normal', 'font-size-large', 'font-size-extra-large');
    root.classList.add(`font-size-${settings.fontSize}`);
    
    // Color scheme
    root.classList.remove('dark', 'high-contrast');
    if (settings.colorScheme === 'dark') {
      root.classList.add('dark');
    } else if (settings.colorScheme === 'high-contrast') {
      root.classList.add('high-contrast');
    }
    
    // Other accessibility settings
    if (settings.reduceMotion) {
      root.classList.add('reduce-motion');
    } else {
      root.classList.remove('reduce-motion');
    }
    
    if (settings.highContrast && settings.colorScheme !== 'high-contrast') {
      root.classList.add('high-contrast');
    }
    
    if (settings.keyboardNavigation) {
      root.classList.add('keyboard-navigation');
    } else {
      root.classList.remove('keyboard-navigation');
    }
    
  }, [settings]);

  // Announce page changes to screen readers
  useEffect(() => {
    if (settings.screenReaderMode) {
      setAnnouncement('Page content loaded');
      const timer = setTimeout(() => setAnnouncement(''), 1000);
      return () => clearTimeout(timer);
    }
  }, [children, settings.screenReaderMode]);

  const getBackgroundClass = () => {
    if (settings.colorScheme === 'dark') {
      return 'bg-gray-900';
    }
    if (settings.colorScheme === 'high-contrast') {
      return 'bg-white';
    }
    return 'bg-gray-50';
  };

  return (
    <div className={`flex h-screen ${getBackgroundClass()}`}>
      {/* Skip Links for Keyboard Navigation */}
      <a 
        href="#main-content" 
        className="skip-link sr-only-focusable"
        onFocus={(e) => e.target.classList.remove('sr-only-focusable')}
        onBlur={(e) => e.target.classList.add('sr-only-focusable')}
      >
        Skip to main content
      </a>
      <a 
        href="#main-navigation" 
        className="skip-link sr-only-focusable"
        style={{ left: '150px' }}
        onFocus={(e) => e.target.classList.remove('sr-only-focusable')}
        onBlur={(e) => e.target.classList.add('sr-only-focusable')}
      >
        Skip to navigation
      </a>

      {/* Screen Reader Live Region */}
      <div 
        role="status" 
        aria-live="polite" 
        aria-atomic="true" 
        className="aria-live-region"
      >
        {announcement}
      </div>

      {/* Sidebar */}
      <Sidebar 
        isOpen={sidebarOpen} 
        onToggle={() => setSidebarOpen(!sidebarOpen)} 
      />

      {/* Main Content */}
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Header */}
        <Header onMenuToggle={() => setSidebarOpen(!sidebarOpen)} />

        {/* Content Area */}
        <main 
          id="main-content"
          className="flex-1 overflow-y-auto"
          role="main"
          tabIndex="-1"
        >
          <div className={`p-6 lg:p-8 max-w-7xl mx-auto ${getFontSizeClass()}`}>
            {children}
          </div>
        </main>

        {/* Footer */}
        <footer 
          className={`
            px-6 py-4 border-t text-center text-sm
            ${settings.colorScheme === 'dark' 
              ? 'bg-gray-800 border-gray-700 text-gray-400' 
              : 'bg-white border-gray-200 text-gray-600'
            }
          `}
          role="contentinfo"
        >
          <p>Ka-Agapay Health Service Hub &mdash; RHU 1 &amp; 2 Malasiqui, Pangasinan &copy; {new Date().getFullYear()}</p>
        </footer>
      </div>
    </div>
  );
};

export default MainLayout;
