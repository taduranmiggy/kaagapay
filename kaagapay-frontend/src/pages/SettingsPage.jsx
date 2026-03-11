import { useState } from 'react';
import { useAccessibility } from '../context/AccessibilityContext';
import { useAuth } from '../context/AuthContext';
import AccessibilityPanel from '../components/AccessibilityPanel';

// SVG Icons
const Icons = {
  settings: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ),
  accessibility: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
    </svg>
  ),
  bell: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
    </svg>
  ),
  shield: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
    </svg>
  ),
  info: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  feedback: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
    </svg>
  ),
  sun: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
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
  motion: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  user: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
    </svg>
  ),
  edit: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
    </svg>
  ),
  help: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  book: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
    </svg>
  ),
  phone: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
    </svg>
  ),
  lock: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
    </svg>
  ),
  document: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  ),
  refresh: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
    </svg>
  ),
  trash: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
    </svg>
  ),
  download: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
    </svg>
  ),
  key: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
    </svg>
  ),
  logout: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
    </svg>
  ),
  check: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
    </svg>
  ),
};

// Tab definitions
const tabs = [
  { id: 'general', label: 'General', icon: Icons.settings },
  { id: 'accessibility', label: 'Accessibility', icon: Icons.accessibility },
  { id: 'notifications', label: 'Notifications', icon: Icons.bell },
  { id: 'security', label: 'Security', icon: Icons.shield },
  { id: 'help', label: 'Help', icon: Icons.help },
];

const SettingsPage = () => {
  const { user } = useAuth();
  const { settings, updateSetting, resetSettings } = useAccessibility();
  const [showAccessibilityPanel, setShowAccessibilityPanel] = useState(false);
  const [activeTab, setActiveTab] = useState('general');
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);
  
  // Notification preferences state
  const [notifications, setNotifications] = useState({
    smsAppointments: true,
    smsQueue: true,
    emailUpdates: false,
    pushNotifications: true,
    quietHours: false,
    quietStart: '22:00',
    quietEnd: '07:00',
  });

  // Security settings state
  const [autoLogout, setAutoLogout] = useState('30');

  const handleFeedbackSubmit = () => {
    // Simulate feedback submission
    setFeedbackSubmitted(true);
    setTimeout(() => {
      setShowFeedbackModal(false);
      setFeedbackText('');
      setFeedbackSubmitted(false);
    }, 2000);
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'general':
        return <GeneralTab user={user} />;
      case 'accessibility':
        return (
          <AccessibilityTab
            settings={settings}
            updateSetting={updateSetting}
            resetSettings={resetSettings}
            onOpenFullPanel={() => setShowAccessibilityPanel(true)}
          />
        );
      case 'notifications':
        return (
          <NotificationsTab
            notifications={notifications}
            setNotifications={setNotifications}
          />
        );
      case 'security':
        return (
          <SecurityTab
            autoLogout={autoLogout}
            setAutoLogout={setAutoLogout}
          />
        );
      case 'help':
        return <HelpTab />;
      default:
        return <GeneralTab user={user} />;
    }
  };

  return (
    <div id="main-content" className="p-4 max-w-5xl mx-auto">
      {/* Header with Feedback Button */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl lg:text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <span className="text-emerald-600">{Icons.settings}</span> Settings
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            Customize your experience and preferences
          </p>
        </div>
        <button
          onClick={() => setShowFeedbackModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors shadow-sm"
        >
          {Icons.feedback}
          <span className="hidden sm:inline">Send Feedback</span>
        </button>
      </div>

      <div className="flex flex-col lg:flex-row gap-4">
        {/* Sticky Sidebar (Desktop) */}
        <aside className="hidden lg:block w-48 flex-shrink-0">
          <nav className="sticky top-4 space-y-1 bg-white dark:bg-gray-800 rounded-xl shadow-md p-3">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                  activeTab === tab.id
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300'
                    : 'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700'
                }`}
              >
                <span className={activeTab === tab.id ? 'text-emerald-600' : 'text-gray-500 dark:text-gray-400'}>
                  {tab.icon}
                </span>
                {tab.label}
              </button>
            ))}
          </nav>
        </aside>

        {/* Main Content */}
        <div className="flex-1 min-w-0">
          {/* Tab Navigation (Mobile/Tablet) */}
          <div className="lg:hidden mb-4 overflow-x-auto">
            <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl min-w-max">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'bg-white text-emerald-700 shadow-sm dark:bg-gray-700 dark:text-emerald-400'
                      : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
                  }`}
                >
                  {tab.icon}
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Tab Content */}
          <div className="space-y-4">
            {renderTabContent()}
            
            {/* App Information Section (always visible at bottom) */}
            <AppInfoSection />
          </div>
        </div>
      </div>

      {/* Full Accessibility Panel */}
      <AccessibilityPanel 
        isOpen={showAccessibilityPanel} 
        onClose={() => setShowAccessibilityPanel(false)} 
      />

      {/* Feedback Modal */}
      {showFeedbackModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full p-5">
            {feedbackSubmitted ? (
              <div className="text-center py-6">
                <div className="w-14 h-14 bg-emerald-100 dark:bg-emerald-900 rounded-full flex items-center justify-center mx-auto mb-3">
                  <span className="text-emerald-600">{Icons.check}</span>
                </div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">Thank You!</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">Your feedback has been submitted.</p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    {Icons.feedback} Send Feedback
                  </h3>
                  <button
                    onClick={() => setShowFeedbackModal(false)}
                    className="p-1 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
                  Help us improve Ka-Agapay! Report issues or suggest features.
                </p>
                <textarea
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="Describe your feedback or issue..."
                  className="w-full h-28 px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 focus:ring-2 focus:ring-emerald-500 focus:border-transparent resize-none"
                />
                <div className="flex gap-2 mt-4">
                  <button
                    onClick={() => setShowFeedbackModal(false)}
                    className="flex-1 px-4 py-2 text-sm font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleFeedbackSubmit}
                    disabled={!feedbackText.trim()}
                    className="flex-1 px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-400 disabled:cursor-not-allowed rounded-lg transition-colors"
                  >
                    Submit
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// ============ TAB COMPONENTS ============

// General Tab - Account Info
const GeneralTab = ({ user }) => (
  <div className="space-y-4">
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md overflow-hidden">
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <span className="text-emerald-600" aria-hidden="true">{Icons.user}</span>
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Account Information</h2>
            <p className="text-xs text-gray-600 dark:text-gray-300">Your personal details</p>
          </div>
        </div>
      </div>
      <div className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <p className="text-xs text-gray-500 dark:text-gray-400">Name</p>
            <p className="text-sm font-semibold text-gray-900 dark:text-white">{user?.name || 'N/A'}</p>
          </div>
          <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <p className="text-xs text-gray-500 dark:text-gray-400">Email</p>
            <p className="text-sm font-semibold text-gray-900 dark:text-white">{user?.email || 'N/A'}</p>
          </div>
          <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <p className="text-xs text-gray-500 dark:text-gray-400">Role</p>
            <p className="text-sm font-semibold text-gray-900 dark:text-white capitalize">{user?.role?.replace('_', ' ') || 'N/A'}</p>
          </div>
          <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <p className="text-xs text-gray-500 dark:text-gray-400">RHU Assigned</p>
            <p className="text-sm font-semibold text-gray-900 dark:text-white">{user?.rhu_assigned || 'N/A'}</p>
          </div>
        </div>
        <div className="mt-4">
          <a
            href="/profile"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-emerald-600 hover:text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors"
          >
            {Icons.edit} Edit Profile
          </a>
        </div>
      </div>
    </div>
  </div>
);

// Accessibility Tab
const AccessibilityTab = ({ settings, updateSetting, resetSettings, onOpenFullPanel }) => (
  <div className="space-y-4">
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md overflow-hidden">
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-emerald-600" aria-hidden="true">{Icons.accessibility}</span>
            <div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Accessibility Settings</h2>
              <p className="text-xs text-gray-600 dark:text-gray-300">Make the app easier to use</p>
            </div>
          </div>
          <button
            onClick={onOpenFullPanel}
            className="px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors"
          >
            Advanced Settings
          </button>
        </div>
      </div>
      <div className="p-4 space-y-4">
        {/* Text Size */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <div>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Text Size</h3>
            <p className="text-xs text-gray-600 dark:text-gray-300">Current: {settings.fontSize}</p>
          </div>
          <div className="flex gap-1">
            {['normal', 'large', 'extra-large'].map((size) => (
              <button
                key={size}
                onClick={() => updateSetting('fontSize', size)}
                className={`px-3 py-1.5 text-sm font-semibold rounded-lg transition-colors ${
                  settings.fontSize === size
                    ? 'bg-emerald-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-200'
                }`}
              >
                {size === 'normal' ? 'A' : size === 'large' ? 'A+' : 'A++'}
              </button>
            ))}
          </div>
        </div>

        {/* Color Theme */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <div>
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Color Theme</h3>
            <p className="text-xs text-gray-600 dark:text-gray-300">Current: {settings.colorScheme}</p>
          </div>
          <div className="flex gap-1">
            {[
              { value: 'default', icon: Icons.sun, title: 'Light' },
              { value: 'dark', icon: Icons.moon, title: 'Dark' },
              { value: 'high-contrast', icon: Icons.contrast, title: 'High Contrast' },
            ].map((theme) => (
              <button
                key={theme.value}
                onClick={() => updateSetting('colorScheme', theme.value)}
                title={theme.title}
                className={`p-2 rounded-lg transition-colors flex items-center justify-center ${
                  settings.colorScheme === theme.value
                    ? 'bg-emerald-600 text-white ring-2 ring-emerald-300'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300 dark:bg-gray-600 dark:text-white'
                }`}
                aria-label={theme.title}
              >
                {theme.icon}
              </button>
            ))}
          </div>
        </div>

        {/* Toggle Options */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <ToggleSwitch
            label="Reduce Motion"
            description="Minimize animations"
            icon={Icons.motion}
            checked={settings.reduceMotion}
            onChange={(value) => updateSetting('reduceMotion', value)}
          />
          <ToggleSwitch
            label="High Contrast"
            description="Increase visibility"
            icon={Icons.contrast}
            checked={settings.highContrast}
            onChange={(value) => updateSetting('highContrast', value)}
          />
        </div>
      </div>
    </div>

    {/* Reset Settings */}
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Reset Accessibility Settings</h3>
          <p className="text-xs text-gray-600 dark:text-gray-300">Restore all settings to defaults</p>
        </div>
        <button
          onClick={() => {
            if (confirm('Are you sure you want to reset all accessibility settings?')) {
              resetSettings();
            }
          }}
          className="px-4 py-2 text-sm font-semibold text-red-700 bg-red-100 hover:bg-red-200 rounded-lg transition-colors"
        >
          Reset to Defaults
        </button>
      </div>
    </div>
  </div>
);

// Notifications Tab
const NotificationsTab = ({ notifications, setNotifications }) => {
  const updateNotification = (key, value) => {
    setNotifications(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md overflow-hidden">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-2">
            <span className="text-emerald-600" aria-hidden="true">{Icons.bell}</span>
            <div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Notification Preferences</h2>
              <p className="text-xs text-gray-600 dark:text-gray-300">Control how you receive updates</p>
            </div>
          </div>
        </div>
        <div className="p-4 space-y-3">
          <ToggleSwitch
            label="SMS - Appointments"
            description="Receive appointment reminders via SMS"
            icon={Icons.phone}
            checked={notifications.smsAppointments}
            onChange={(value) => updateNotification('smsAppointments', value)}
          />
          <ToggleSwitch
            label="SMS - Queue Updates"
            description="Get notified about your queue status"
            icon={Icons.phone}
            checked={notifications.smsQueue}
            onChange={(value) => updateNotification('smsQueue', value)}
          />
          <ToggleSwitch
            label="Email Updates"
            description="Receive health updates via email"
            icon={Icons.document}
            checked={notifications.emailUpdates}
            onChange={(value) => updateNotification('emailUpdates', value)}
          />
          <ToggleSwitch
            label="Push Notifications"
            description="App notifications on your device"
            icon={Icons.bell}
            checked={notifications.pushNotifications}
            onChange={(value) => updateNotification('pushNotifications', value)}
          />
        </div>
      </div>

      {/* Quiet Hours */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md overflow-hidden">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-emerald-600" aria-hidden="true">{Icons.moon}</span>
              <div>
                <h3 className="text-sm font-bold text-gray-900 dark:text-white">Quiet Hours</h3>
                <p className="text-xs text-gray-600 dark:text-gray-300">Pause notifications during specific times</p>
              </div>
            </div>
            <ToggleSwitch
              checked={notifications.quietHours}
              onChange={(value) => updateNotification('quietHours', value)}
              compact
            />
          </div>
        </div>
        {notifications.quietHours && (
          <div className="p-4 bg-gray-50 dark:bg-gray-700/50 flex flex-wrap gap-4">
            <div className="flex-1 min-w-[120px]">
              <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">Start Time</label>
              <input
                type="time"
                value={notifications.quietStart}
                onChange={(e) => updateNotification('quietStart', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            <div className="flex-1 min-w-[120px]">
              <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">End Time</label>
              <input
                type="time"
                value={notifications.quietEnd}
                onChange={(e) => updateNotification('quietEnd', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Security Tab
const SecurityTab = ({ autoLogout, setAutoLogout }) => (
  <div className="space-y-4">
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md overflow-hidden">
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <span className="text-emerald-600" aria-hidden="true">{Icons.shield}</span>
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Security Settings</h2>
            <p className="text-xs text-gray-600 dark:text-gray-300">Protect your account</p>
          </div>
        </div>
      </div>
      <div className="p-4 space-y-4">
        {/* Change Password */}
        <a
          href="/profile"
          className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
        >
          <div className="flex items-center gap-3">
            <span className="text-emerald-600">{Icons.key}</span>
            <div>
              <p className="text-sm font-semibold text-gray-900 dark:text-white">Change Password</p>
              <p className="text-xs text-gray-600 dark:text-gray-300">Update your account password</p>
            </div>
          </div>
          <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </a>

        {/* Auto-Logout Timer */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <div className="flex items-center gap-3">
            <span className="text-emerald-600">{Icons.logout}</span>
            <div>
              <p className="text-sm font-semibold text-gray-900 dark:text-white">Auto-Logout Timer</p>
              <p className="text-xs text-gray-600 dark:text-gray-300">Automatically sign out after inactivity</p>
            </div>
          </div>
          <select
            value={autoLogout}
            onChange={(e) => setAutoLogout(e.target.value)}
            className="px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-600 text-gray-900 dark:text-white"
          >
            <option value="15">15 minutes</option>
            <option value="30">30 minutes</option>
            <option value="60">1 hour</option>
            <option value="never">Never</option>
          </select>
        </div>

        {/* Active Sessions */}
        <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <div className="flex items-center gap-3 mb-3">
            <span className="text-emerald-600">{Icons.user}</span>
            <div>
              <p className="text-sm font-semibold text-gray-900 dark:text-white">Active Sessions</p>
              <p className="text-xs text-gray-600 dark:text-gray-300">Devices currently logged in</p>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-lg p-3 border border-gray-200 dark:border-gray-600">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                <span className="text-sm text-gray-900 dark:text-white">Current Device</span>
              </div>
              <span className="text-xs text-gray-500 dark:text-gray-400">Active now</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    {/* Privacy */}
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-4">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-emerald-600">{Icons.lock}</span>
        <h3 className="text-sm font-bold text-gray-900 dark:text-white">Privacy</h3>
      </div>
      <div className="space-y-2">
        <a href="#" className="block text-sm text-emerald-600 hover:text-emerald-700 hover:underline">Privacy Policy</a>
        <a href="#" className="block text-sm text-emerald-600 hover:text-emerald-700 hover:underline">Data Management</a>
        <a href="#" className="block text-sm text-emerald-600 hover:text-emerald-700 hover:underline">Download My Data</a>
      </div>
    </div>
  </div>
);

// Help Tab
const HelpTab = () => (
  <div className="space-y-4">
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md overflow-hidden">
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <span className="text-emerald-600" aria-hidden="true">{Icons.help}</span>
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Help & Support</h2>
            <p className="text-xs text-gray-600 dark:text-gray-300">Get assistance with the app</p>
          </div>
        </div>
      </div>
      <div className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <a href="#" className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors">
            <span className="text-emerald-600">{Icons.book}</span>
            <div>
              <p className="text-sm font-semibold text-gray-900 dark:text-white">User Guide</p>
              <p className="text-xs text-gray-600 dark:text-gray-300">Learn how to use the app</p>
            </div>
          </a>
          <a href="#" className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors">
            <span className="text-emerald-600">{Icons.phone}</span>
            <div>
              <p className="text-sm font-semibold text-gray-900 dark:text-white">Contact Support</p>
              <p className="text-xs text-gray-600 dark:text-gray-300">Get help from our team</p>
            </div>
          </a>
          <a href="#" className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors">
            <span className="text-emerald-600">{Icons.lock}</span>
            <div>
              <p className="text-sm font-semibold text-gray-900 dark:text-white">Privacy Policy</p>
              <p className="text-xs text-gray-600 dark:text-gray-300">How we protect your data</p>
            </div>
          </a>
          <a href="#" className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors">
            <span className="text-emerald-600">{Icons.document}</span>
            <div>
              <p className="text-sm font-semibold text-gray-900 dark:text-white">Terms of Service</p>
              <p className="text-xs text-gray-600 dark:text-gray-300">Our terms and conditions</p>
            </div>
          </a>
        </div>
      </div>
    </div>

    {/* FAQ Section */}
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-4">
      <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
        {Icons.help} Frequently Asked Questions
      </h3>
      <div className="space-y-2">
        <details className="group">
          <summary className="cursor-pointer text-sm text-gray-700 dark:text-gray-300 hover:text-emerald-600 font-medium">
            How do I schedule an appointment?
          </summary>
          <p className="mt-2 text-xs text-gray-600 dark:text-gray-400 pl-4">
            Go to the Appointments page and click the "New Appointment" button. Select your preferred date, time, and healthcare provider.
          </p>
        </details>
        <details className="group">
          <summary className="cursor-pointer text-sm text-gray-700 dark:text-gray-300 hover:text-emerald-600 font-medium">
            How do I check my queue status?
          </summary>
          <p className="mt-2 text-xs text-gray-600 dark:text-gray-400 pl-4">
            Your queue status is displayed on the Dashboard. You can also receive SMS notifications when it's almost your turn.
          </p>
        </details>
        <details className="group">
          <summary className="cursor-pointer text-sm text-gray-700 dark:text-gray-300 hover:text-emerald-600 font-medium">
            How do I access telemedicine?
          </summary>
          <p className="mt-2 text-xs text-gray-600 dark:text-gray-400 pl-4">
            Navigate to the Telemedicine section from the Dashboard. You'll need a scheduled telemedicine appointment to start a video consultation.
          </p>
        </details>
      </div>
    </div>
  </div>
);

// App Information Section
const AppInfoSection = () => {
  const [lastSync] = useState(new Date().toLocaleString());
  
  const handleClearCache = () => {
    if (confirm('Clear cached data? This will not affect your account.')) {
      localStorage.removeItem('kaagapay_cache');
      alert('Cache cleared successfully!');
    }
  };

  const handleCheckUpdates = () => {
    alert('You are running the latest version!');
  };

  return (
    <div className="bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 rounded-xl shadow-md p-4">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-emerald-600">{Icons.info}</span>
        <h3 className="text-sm font-bold text-gray-900 dark:text-white">App Information</h3>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg p-3 text-center">
          <p className="text-xs text-gray-500 dark:text-gray-400">Version</p>
          <p className="text-sm font-bold text-gray-900 dark:text-white">1.0.0</p>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg p-3 text-center">
          <p className="text-xs text-gray-500 dark:text-gray-400">Last Sync</p>
          <p className="text-xs font-semibold text-gray-900 dark:text-white">{lastSync}</p>
        </div>
        <button
          onClick={handleClearCache}
          className="bg-white dark:bg-gray-800 rounded-lg p-3 text-center hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
        >
          <span className="text-emerald-600 flex justify-center mb-1">{Icons.trash}</span>
          <p className="text-xs font-semibold text-gray-900 dark:text-white">Clear Cache</p>
        </button>
        <button
          onClick={handleCheckUpdates}
          className="bg-white dark:bg-gray-800 rounded-lg p-3 text-center hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
        >
          <span className="text-emerald-600 flex justify-center mb-1">{Icons.refresh}</span>
          <p className="text-xs font-semibold text-gray-900 dark:text-white">Check Updates</p>
        </button>
      </div>
      <p className="text-xs text-center text-gray-500 dark:text-gray-400">
        Ka-Agapay Health Service Hub - RHU 1 & 2 Malasiqui, Pangasinan
      </p>
    </div>
  );
};

// Reusable Toggle Switch Component
const ToggleSwitch = ({ label, description, icon, checked, onChange, compact = false }) => {
  if (compact) {
    return (
      <button
        onClick={() => onChange(!checked)}
        className={`relative w-10 h-5 rounded-full transition-colors ${
          checked ? 'bg-emerald-600' : 'bg-gray-300 dark:bg-gray-500'
        }`}
      >
        <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${
          checked ? 'left-5' : 'left-0.5'
        }`} />
      </button>
    );
  }

  return (
    <label className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-all border hover:bg-gray-50 dark:hover:bg-gray-600/50 ${
      checked 
        ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-900/30' 
        : 'border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700'
    }`}>
      <div className="flex items-center gap-2">
        {icon && <span className="text-emerald-600" aria-hidden="true">{icon}</span>}
        <div>
          <span className="text-sm font-semibold text-gray-900 dark:text-white block">{label}</span>
          {description && <span className="text-xs text-gray-600 dark:text-gray-300">{description}</span>}
        </div>
      </div>
      <div className="flex-shrink-0 ml-3">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="sr-only"
        />
        <div className={`w-10 h-5 rounded-full transition-colors flex items-center px-0.5 ${
          checked ? 'bg-emerald-600' : 'bg-gray-300 dark:bg-gray-500'
        }`}>
          <div className={`w-4 h-4 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`} />
        </div>
      </div>
    </label>
  );
};

export default SettingsPage;
