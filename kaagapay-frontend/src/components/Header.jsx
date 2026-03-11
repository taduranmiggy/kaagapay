import React, { useState, useRef, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { useAuthStore } from '../context/authStore';
import { useAccessibility } from '../context/AccessibilityContext';
import NotificationBell from './NotificationBell';

// SVG Icons
const Icons = {
  accessibility: (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
    </svg>
  ),
  user: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
    </svg>
  ),
  settings: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ),
  menu: (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  ),
  moon: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
    </svg>
  ),
  contrast: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
    </svg>
  ),
};

const Header = ({ onMenuToggle }) => {
  const location = useLocation();
  const { user } = useAuthStore();
  const { settings, updateSetting, getFontSizeClass } = useAccessibility();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showAccessibilityMenu, setShowAccessibilityMenu] = useState(false);
  const userMenuRef = useRef(null);
  const accessibilityMenuRef = useRef(null);

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setShowUserMenu(false);
      }
      if (accessibilityMenuRef.current && !accessibilityMenuRef.current.contains(event.target)) {
        setShowAccessibilityMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close menus with Escape key
  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setShowUserMenu(false);
        setShowAccessibilityMenu(false);
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, []);

  // Get page title from route
  const getPageTitle = () => {
    const pathMap = {
      '/dashboard': 'Dashboard',
      '/appointments': 'Appointments',
      '/records': 'Records',
      '/users': 'Users',
      '/activity-log': 'Activity Log',
      '/profile': 'Profile',
      '/settings': 'Settings',
      '/notifications': 'Notifications',
      '/admin': 'Admin Panel',
    };
    return pathMap[location.pathname] || 'Page';
  };

  // Get breadcrumb items from route
  const getBreadcrumbs = () => {
    const pathMap = {
      '/dashboard': [{ label: 'Home', path: '/dashboard' }],
      '/appointments': [
        { label: 'Home', path: '/dashboard' },
        { label: 'Appointments' },
      ],
      '/records': [
        { label: 'Home', path: '/dashboard' },
        { label: 'Records' },
      ],
      '/users': [
        { label: 'Home', path: '/dashboard' },
        { label: 'Users' },
      ],
      '/activity-log': [
        { label: 'Home', path: '/dashboard' },
        { label: 'Activity Log' },
      ],
      '/profile': [
        { label: 'Home', path: '/dashboard' },
        { label: 'Profile' },
      ],
      '/settings': [
        { label: 'Home', path: '/dashboard' },
        { label: 'Settings' },
      ],
      '/notifications': [
        { label: 'Home', path: '/dashboard' },
        { label: 'Notifications' },
      ],
      '/admin': [
        { label: 'Home', path: '/dashboard' },
        { label: 'Admin Panel' },
      ],
    };
    return pathMap[location.pathname] || [];
  };

  const breadcrumbs = getBreadcrumbs();

  const getHeaderBgClass = () => {
    if (settings.colorScheme === 'dark') {
      return 'bg-gray-800 border-gray-700';
    }
    if (settings.colorScheme === 'high-contrast') {
      return 'bg-white border-black border-2';
    }
    return 'bg-white border-gray-200';
  };

  const getTextClass = () => {
    if (settings.colorScheme === 'dark') {
      return 'text-gray-100';
    }
    return 'text-gray-900';
  };

  return (
    <header 
      className={`${getHeaderBgClass()} border-b shadow-sm ${getFontSizeClass()}`}
      role="banner"
    >
      <div className="px-6 lg:px-8 py-4 lg:py-6">
        {/* Top Row: Breadcrumbs and Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          {/* Breadcrumbs */}
          <nav
            className="flex items-center gap-2"
            aria-label="Breadcrumb"
          >
            <ol className="flex items-center gap-2 list-none">
              {breadcrumbs.map((crumb, index) => (
                <li key={index} className="flex items-center gap-2">
                  {index > 0 && (
                    <span aria-hidden="true" className="text-gray-400 text-lg">/</span>
                  )}
                  {crumb.path ? (
                    <Link
                      to={crumb.path}
                      className="text-emerald-600 hover:text-emerald-700 focus:outline-none focus:ring-4 focus:ring-emerald-300 rounded px-2 py-1 min-h-[44px] flex items-center"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className={`${settings.colorScheme === 'dark' ? 'text-gray-300' : 'text-gray-600'} px-2 py-1`} aria-current="page">
                      {crumb.label}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </nav>

          {/* Quick Actions */}
          <div className="flex items-center gap-3">
            {/* Notifications Bell */}
            <NotificationBell />

            {/* Accessibility Quick Toggle */}
            <div className="relative" ref={accessibilityMenuRef}>
              <button
                onClick={() => setShowAccessibilityMenu(!showAccessibilityMenu)}
                className={`
                  p-3 rounded-xl min-h-[48px] min-w-[48px]
                  ${settings.colorScheme === 'dark' 
                    ? 'bg-gray-700 hover:bg-gray-600 text-white' 
                    : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                  }
                  focus:outline-none focus:ring-4 focus:ring-emerald-300
                  transition-colors
                `}
                aria-label="Accessibility options"
                aria-expanded={showAccessibilityMenu}
                aria-haspopup="true"
              >
                {Icons.accessibility}
              </button>

              {/* Accessibility Dropdown */}
              {showAccessibilityMenu && (
                <div 
                  className={`
                    absolute right-0 mt-2 w-72 rounded-xl shadow-xl z-50 p-4
                    ${settings.colorScheme === 'dark' 
                      ? 'bg-gray-800 border border-gray-700' 
                      : 'bg-white border border-gray-200'
                    }
                  `}
                  role="menu"
                  aria-label="Accessibility settings"
                >
                  <h3 className={`text-lg font-bold mb-4 ${getTextClass()}`}>Quick Settings</h3>
                  
                  {/* Font Size */}
                  <div className="mb-4">
                    <label className={`block text-sm font-semibold mb-2 ${getTextClass()}`}>
                      Text Size
                    </label>
                    <div className="flex gap-2">
                      {['normal', 'large', 'extra-large'].map((size) => (
                        <button
                          key={size}
                          onClick={() => updateSetting('fontSize', size)}
                          className={`
                            flex-1 px-3 py-2 rounded-lg font-semibold min-h-[44px]
                            ${settings.fontSize === size 
                              ? 'bg-emerald-600 text-white' 
                              : settings.colorScheme === 'dark'
                                ? 'bg-gray-700 text-gray-200 hover:bg-gray-600'
                                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                            }
                          `}
                          role="menuitemradio"
                          aria-checked={settings.fontSize === size}
                        >
                          {size === 'normal' ? 'A' : size === 'large' ? 'A+' : 'A++'}
                        </button>
                      ))}
                    </div>
                  </div>
                  
                  {/* Dark Mode Toggle */}
                  <button
                    onClick={() => updateSetting('colorScheme', settings.colorScheme === 'dark' ? 'default' : 'dark')}
                    className={`
                      w-full flex items-center justify-between px-4 py-3 rounded-lg mb-3 min-h-[48px]
                      ${settings.colorScheme === 'dark'
                        ? 'bg-gray-700 text-white'
                        : 'bg-gray-100 text-gray-700'
                      }
                      hover:opacity-90 transition-opacity
                    `}
                    role="menuitemcheckbox"
                    aria-checked={settings.colorScheme === 'dark'}
                  >
                    <span className="flex items-center gap-2">
                      {Icons.moon}
                      Dark Mode
                    </span>
                    <span className={`
                      w-12 h-6 rounded-full flex items-center px-1
                      ${settings.colorScheme === 'dark' ? 'bg-emerald-600' : 'bg-gray-300'}
                    `}>
                      <span className={`
                        w-4 h-4 rounded-full bg-white transition-transform
                        ${settings.colorScheme === 'dark' ? 'translate-x-6' : ''}
                      `} />
                    </span>
                  </button>

                  {/* High Contrast Toggle */}
                  <button
                    onClick={() => updateSetting('highContrast', !settings.highContrast)}
                    className={`
                      w-full flex items-center justify-between px-4 py-3 rounded-lg mb-3 min-h-[48px]
                      ${settings.colorScheme === 'dark'
                        ? 'bg-gray-700 text-white'
                        : 'bg-gray-100 text-gray-700'
                      }
                      hover:opacity-90 transition-opacity
                    `}
                    role="menuitemcheckbox"
                    aria-checked={settings.highContrast}
                  >
                    <span className="flex items-center gap-2">
                      {Icons.contrast}
                      High Contrast
                    </span>
                    <span className={`
                      w-12 h-6 rounded-full flex items-center px-1
                      ${settings.highContrast ? 'bg-emerald-600' : 'bg-gray-300'}
                    `}>
                      <span className={`
                        w-4 h-4 rounded-full bg-white transition-transform
                        ${settings.highContrast ? 'translate-x-6' : ''}
                      `} />
                    </span>
                  </button>
                  
                  <Link
                    to="/settings"
                    className="block text-center text-emerald-600 hover:text-emerald-700 font-semibold py-2"
                    onClick={() => setShowAccessibilityMenu(false)}
                  >
                    All Settings
                  </Link>
                </div>
              )}
            </div>

            {/* User Menu */}
            <div className="relative" ref={userMenuRef}>
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className={`
                  flex items-center gap-3 px-4 py-2 rounded-xl min-h-[48px]
                  ${settings.colorScheme === 'dark' 
                    ? 'bg-gray-700 hover:bg-gray-600 text-white' 
                    : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                  }
                  focus:outline-none focus:ring-4 focus:ring-emerald-300
                  transition-colors
                `}
                aria-label="User menu"
                aria-expanded={showUserMenu}
                aria-haspopup="true"
              >
                {Icons.user}
                <span className="hidden sm:inline font-semibold">{user?.name}</span>
              </button>

              {/* User Dropdown */}
              {showUserMenu && (
                <div 
                  className={`
                    absolute right-0 mt-2 w-56 rounded-xl shadow-xl z-50 overflow-hidden
                    ${settings.colorScheme === 'dark' 
                      ? 'bg-gray-800 border border-gray-700' 
                      : 'bg-white border border-gray-200'
                    }
                  `}
                  role="menu"
                  aria-label="User menu"
                >
                  <div className={`px-4 py-3 border-b ${settings.colorScheme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}>
                    <p className={`font-semibold ${getTextClass()}`}>{user?.name}</p>
                    <p className={`text-sm ${settings.colorScheme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                      {user?.role?.replace('_', ' ')}
                    </p>
                  </div>
                  <Link
                    to="/profile"
                    className={`
                      block px-4 py-3 min-h-[48px] flex items-center
                      ${settings.colorScheme === 'dark' 
                        ? 'hover:bg-gray-700 text-gray-200' 
                        : 'hover:bg-gray-50 text-gray-700'
                      }
                    `}
                    onClick={() => setShowUserMenu(false)}
                    role="menuitem"
                  >
                    <span className="flex items-center gap-2">{Icons.user} Profile</span>
                  </Link>
                  <Link
                    to="/settings"
                    className={`
                      block px-4 py-3 min-h-[48px] flex items-center
                      ${settings.colorScheme === 'dark' 
                        ? 'hover:bg-gray-700 text-gray-200' 
                        : 'hover:bg-gray-50 text-gray-700'
                      }
                    `}
                    onClick={() => setShowUserMenu(false)}
                    role="menuitem"
                  >
                    <span className="flex items-center gap-2">{Icons.settings} Settings</span>
                  </Link>
                </div>
              )}
            </div>

            {/* Mobile Menu Button */}
            <button
              onClick={onMenuToggle}
              className={`
                lg:hidden p-3 rounded-xl min-h-[48px] min-w-[48px]
                ${settings.colorScheme === 'dark' 
                  ? 'bg-gray-700 hover:bg-gray-600 text-white' 
                  : 'bg-gray-100 hover:bg-gray-200 text-gray-600'
                }
                focus:outline-none focus:ring-4 focus:ring-emerald-300
              `}
              aria-label="Toggle navigation menu"
            >
              {Icons.menu}
            </button>
          </div>
        </div>

        {/* Page Title */}
        <h1 className={`text-2xl lg:text-4xl font-bold ${getTextClass()}`}>
          {getPageTitle()}
        </h1>
      </div>
    </header>
  );
};

export default Header;
