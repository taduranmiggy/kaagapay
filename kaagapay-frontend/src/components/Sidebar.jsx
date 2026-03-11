import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '../context/authStore';
import { useAccessibility } from '../context/AccessibilityContext';
import AccessibilityPanel from './AccessibilityPanel';

// SVG Icon Components
const Icons = {
  dashboard: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
    </svg>
  ),
  appointments: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  ),
  events: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
    </svg>
  ),
  eventsManage: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
    </svg>
  ),
  records: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  ),
  queue: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
    </svg>
  ),
  activityLog: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  users: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ),
  admin: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
    </svg>
  ),
  profile: (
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
  accessibility: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
    </svg>
  ),
  logout: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
    </svg>
  ),
  medicine: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
    </svg>
  ),
  vitalSigns: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    </svg>
  ),
  immunization: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
    </svg>
  ),
  maternal: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
    </svg>
  ),
  familyPlanning: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
    </svg>
  ),
  referral: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
    </svg>
  ),
  certificate: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
    </svg>
  ),
  reports: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  ),
  heart: (
    <svg className="w-7 h-7" fill="currentColor" viewBox="0 0 24 24">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
  ),
  chevronRight: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
    </svg>
  ),
};

// Role hierarchy levels
const ROLE_LEVELS = {
  user: 1,
  staff: 2,
  admin: 3,
  super_admin: 4,
};

const hasMinimumRole = (userRole, requiredRole) => {
  return (ROLE_LEVELS[userRole] || 0) >= (ROLE_LEVELS[requiredRole] || 0);
};

const Sidebar = ({ isOpen, onToggle }) => {
  const { user, logout } = useAuthStore();
  const { settings } = useAccessibility();
  const location = useLocation();
  const [showAccessibilityPanel, setShowAccessibilityPanel] = useState(false);

  const menuItems = [
    { label: 'Dashboard', path: '/dashboard', icon: 'dashboard', minRole: 'user' },
    { label: 'Appointments', path: '/appointments', icon: 'appointments', minRole: 'user' },
    { label: 'Queue', path: '/queue', icon: 'queue', minRole: 'user' },
    { label: 'Events', path: '/events', icon: 'events', minRole: 'user' },
    { label: 'Records', path: '/records', icon: 'records', minRole: 'user' },
    { label: 'Manage Events', path: '/events/manage', icon: 'eventsManage', minRole: 'staff' },
    { label: 'Activity Log', path: '/activity-log', icon: 'activityLog', minRole: 'staff' },
    { label: 'Medicine', path: '/medicines', icon: 'medicine', minRole: 'staff' },
    { label: 'Vital Signs', path: '/vital-signs', icon: 'vitalSigns', minRole: 'staff' },
    { label: 'Immunization', path: '/immunizations', icon: 'immunization', minRole: 'staff' },
    { label: 'Maternal', path: '/maternal-health', icon: 'maternal', minRole: 'staff' },
    { label: 'Family Planning', path: '/family-planning', icon: 'familyPlanning', minRole: 'staff' },
    { label: 'Referrals', path: '/referrals', icon: 'referral', minRole: 'staff' },
    { label: 'Certificates', path: '/medical-certificates', icon: 'certificate', minRole: 'staff' },
    { label: 'Reports', path: '/reports', icon: 'reports', minRole: 'staff' },
    { label: 'Users', path: '/users', icon: 'users', minRole: 'admin' },
    { label: 'Admin Panel', path: '/admin', icon: 'admin', minRole: 'admin' },
    { label: 'MHO Approvals', path: '/mho-approvals', icon: 'admin', minRole: 'super_admin' },
  ];

  const bottomMenuItems = [
    { label: 'Profile', path: '/profile', icon: 'profile', minRole: 'user' },
    { label: 'Settings', path: '/settings', icon: 'settings', minRole: 'user' },
  ];

  const filteredItems = menuItems.filter((item) =>
    hasMinimumRole(user?.role || 'user', item.minRole)
  );

  const filteredBottomItems = bottomMenuItems.filter((item) =>
    hasMinimumRole(user?.role || 'user', item.minRole)
  );

  const getFontSize = () => {
    switch (settings.fontSize) {
      case 'extra-large': return 'text-lg';
      case 'large': return 'text-base';
      default: return 'text-sm';
    }
  };

  const isActive = (path) => location.pathname === path;

  const getRoleBadgeClass = (role) => {
    switch (role) {
      case 'super_admin': return 'bg-gradient-to-r from-purple-500 to-purple-600';
      case 'admin': return 'bg-gradient-to-r from-primary-500 to-primary-600';
      case 'staff': return 'bg-gradient-to-r from-secondary-500 to-secondary-600';
      default: return 'bg-gradient-to-r from-gray-500 to-gray-600';
    }
  };

  // Dark mode classes
  const isDark = settings.colorScheme === 'dark';
  
  const getSidebarClasses = () => {
    if (isDark) {
      return 'bg-gradient-to-b from-gray-900 via-gray-900 to-gray-950 text-gray-200 border-gray-700';
    }
    return 'bg-gradient-to-b from-slate-50 via-slate-50 to-slate-100 text-gray-700 border-slate-200';
  };

  const getMenuItemClasses = (isActiveItem) => {
    if (isActiveItem) {
      return 'bg-gradient-to-r from-primary-600 to-primary-500 text-white shadow-lg shadow-primary-500/25';
    }
    if (isDark) {
      return 'text-gray-300 hover:bg-gray-800 hover:text-white';
    }
    return 'text-gray-600 hover:bg-slate-200 hover:text-gray-900';
  };

  const getUserSectionClasses = () => {
    if (isDark) {
      return 'border-gray-700 bg-gray-800/50';
    }
    return 'border-slate-200 bg-slate-100/50';
  };

  const getUserCardClasses = () => {
    if (isDark) {
      return 'bg-gray-800 shadow-sm';
    }
    return 'bg-white/80 shadow-sm';
  };

  return (
    <>
      {/* Overlay for mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden animate-fade-in"
          onClick={onToggle}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <nav
        className={`
          fixed left-0 top-0 h-full z-50 lg:static lg:z-0
          w-72 shadow-2xl border-r
          transform transition-all duration-300 ease-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          flex flex-col
          ${getSidebarClasses()}
        `}
        aria-label="Main navigation"
      >
        {/* Decorative gradient line at top */}
        <div className="h-1 bg-gradient-to-r from-primary-500 via-secondary-500 to-accent-500" />

        {/* Header */}
        <div className={`p-5 border-b ${isDark ? 'border-gray-700' : 'border-slate-200'}`}>
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-11 h-11 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-xl flex items-center justify-center text-white shadow-lg shadow-primary-500/25">
                {Icons.heart}
              </div>
              <span className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 ${isDark ? 'border-gray-900' : 'border-white'}`} />
            </div>
            <div>
              <h1 className={`text-xl font-bold bg-gradient-to-r ${isDark ? 'from-white to-gray-300' : 'from-gray-800 to-gray-600'} bg-clip-text text-transparent`}>
                Ka-Agapay
              </h1>
              <p className={`text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>RHU 1 &amp; 2 Malasiqui</p>
            </div>
          </div>
        </div>

        {/* Navigation Label */}
        <div className="px-5 py-3">
          <p className={`text-[10px] uppercase tracking-widest font-semibold ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Main Menu</p>
        </div>

        {/* Menu Items */}
        <div className="flex-1 overflow-y-auto px-3 pb-4">
          <ul className="space-y-1" role="list">
            {filteredItems.map((item) => (
              <li key={item.path}>
                <Link
                  to={item.path}
                  onClick={() => {
                    if (window.innerWidth < 1024) onToggle();
                  }}
                  className={`
                    group flex items-center gap-3 px-4 py-3 rounded-xl
                    ${getFontSize()} font-medium transition-all duration-200
                    ${getMenuItemClasses(isActive(item.path))}
                    focus:outline-none focus:ring-2 focus:ring-primary-400 focus:ring-offset-2 ${isDark ? 'focus:ring-offset-gray-900' : 'focus:ring-offset-slate-50'}
                  `}
                  aria-current={isActive(item.path) ? 'page' : undefined}
                >
                  <span className={`flex-shrink-0 transition-transform group-hover:scale-110 ${isActive(item.path) ? 'text-white' : ''}`} aria-hidden="true">
                    {Icons[item.icon]}
                  </span>
                  <span className="flex-1">{item.label}</span>
                  {isActive(item.path) && (
                    <span className="text-white/70">
                      {Icons.chevronRight}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>

          {/* Divider with label */}
          <div className="my-4 flex items-center gap-3">
            <div className={`flex-1 h-px bg-gradient-to-r from-transparent ${isDark ? 'via-gray-600' : 'via-slate-300'} to-transparent`} />
            <span className={`text-[10px] uppercase tracking-widest font-semibold ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>Settings</span>
            <div className={`flex-1 h-px bg-gradient-to-r from-transparent ${isDark ? 'via-gray-600' : 'via-slate-300'} to-transparent`} />
          </div>

          <ul className="space-y-1" role="list">
            {filteredBottomItems.map((item) => (
              <li key={item.path}>
                <Link
                  to={item.path}
                  onClick={() => {
                    if (window.innerWidth < 1024) onToggle();
                  }}
                  className={`
                    group flex items-center gap-3 px-4 py-3 rounded-xl
                    ${getFontSize()} font-medium transition-all duration-200
                    ${getMenuItemClasses(isActive(item.path))}
                    focus:outline-none focus:ring-2 focus:ring-primary-400 focus:ring-offset-2 ${isDark ? 'focus:ring-offset-gray-900' : 'focus:ring-offset-slate-50'}
                  `}
                  aria-current={isActive(item.path) ? 'page' : undefined}
                >
                  <span className={`flex-shrink-0 transition-transform group-hover:scale-110 ${isActive(item.path) ? 'text-white' : ''}`} aria-hidden="true">
                    {Icons[item.icon]}
                  </span>
                  <span>{item.label}</span>
                </Link>
              </li>
            ))}
            
            <li>
              <button
                onClick={() => setShowAccessibilityPanel(true)}
                className={`
                  w-full group flex items-center gap-3 px-4 py-3 rounded-xl
                  ${getFontSize()} font-medium transition-all duration-200
                  ${isDark ? 'text-gray-300 hover:bg-gray-800 hover:text-white' : 'text-gray-600 hover:bg-slate-200 hover:text-gray-900'}
                  focus:outline-none focus:ring-2 focus:ring-primary-400 focus:ring-offset-2 ${isDark ? 'focus:ring-offset-gray-900' : 'focus:ring-offset-slate-50'}
                `}
              >
                <span className="flex-shrink-0 transition-transform group-hover:scale-110" aria-hidden="true">
                  {Icons.accessibility}
                </span>
                <span>Accessibility</span>
              </button>
            </li>
          </ul>
        </div>

        {/* User Section */}
        {user && (
          <div className={`border-t p-4 ${getUserSectionClasses()}`}>
            <div className={`flex items-center gap-3 mb-4 p-3 rounded-xl ${getUserCardClasses()}`}>
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center text-white font-bold text-sm shadow-lg">
                {user.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-semibold truncate ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>{user.name}</p>
                <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider text-white ${getRoleBadgeClass(user.role)}`}>
                  {user.role?.replace('_', ' ')}
                </span>
              </div>
            </div>
            <button
              onClick={() => {
                logout();
                if (window.innerWidth < 1024) onToggle();
              }}
              className={`
                w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl 
                ${getFontSize()} font-semibold
                bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-white
                border border-red-500/30 hover:border-red-500
                transition-all duration-200
                focus:outline-none focus:ring-2 focus:ring-red-400 focus:ring-offset-2 ${isDark ? 'focus:ring-offset-gray-900' : 'focus:ring-offset-slate-50'}
              `}
            >
              {Icons.logout}
              <span>Logout</span>
            </button>
          </div>
        )}
      </nav>

      <AccessibilityPanel 
        isOpen={showAccessibilityPanel} 
        onClose={() => setShowAccessibilityPanel(false)} 
      />
    </>
  );
};

export default Sidebar;
