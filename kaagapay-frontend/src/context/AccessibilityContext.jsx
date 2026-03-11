import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authService } from '../services';

const AccessibilityContext = createContext();

// Default accessibility settings
const DEFAULT_SETTINGS = {
  fontSize: 'normal',        // normal | large | extra-large
  highContrast: false,
  reduceMotion: false,
  screenReaderMode: false,
  keyboardNavigation: true,
  colorScheme: 'default',    // default | dark | high-contrast
};

export const AccessibilityProvider = ({ children }) => {
  const [settings, setSettings] = useState(() => {
    // Load from localStorage on init
    const saved = localStorage.getItem('accessibility_settings');
    if (saved) {
      try {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
      } catch {
        return DEFAULT_SETTINGS;
      }
    }
    return DEFAULT_SETTINGS;
  });

  const [announcements, setAnnouncements] = useState([]);

  // Apply settings to document
  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;

    // Font size classes
    root.classList.remove('font-normal', 'font-large', 'font-extra-large');
    root.classList.add(`font-${settings.fontSize}`);

    // High contrast
    if (settings.highContrast || settings.colorScheme === 'high-contrast') {
      body.classList.add('high-contrast');
    } else {
      body.classList.remove('high-contrast');
    }

    // Dark mode
    if (settings.colorScheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    // Reduce motion
    if (settings.reduceMotion) {
      root.classList.add('reduce-motion');
    } else {
      root.classList.remove('reduce-motion');
    }

    // Screen reader mode - adds extra context
    if (settings.screenReaderMode) {
      body.setAttribute('data-screen-reader', 'true');
    } else {
      body.removeAttribute('data-screen-reader');
    }

    // Keyboard navigation - shows focus outlines
    if (settings.keyboardNavigation) {
      body.classList.add('keyboard-nav');
    } else {
      body.classList.remove('keyboard-nav');
    }

    // Save to localStorage
    localStorage.setItem('accessibility_settings', JSON.stringify(settings));
  }, [settings]);

  // Sync with backend when user is logged in
  const syncWithBackend = useCallback(async (newSettings) => {
    try {
      await authService.updateAccessibilitySettings(newSettings);
    } catch (error) {
      console.error('Failed to sync accessibility settings:', error);
    }
  }, []);

  const updateSetting = useCallback((key, value) => {
    setSettings(prev => {
      const newSettings = { ...prev, [key]: value };
      // Optionally sync with backend
      syncWithBackend({ [key]: value });
      return newSettings;
    });
  }, [syncWithBackend]);

  const updateMultipleSettings = useCallback((newSettings) => {
    setSettings(prev => {
      const merged = { ...prev, ...newSettings };
      syncWithBackend(newSettings);
      return merged;
    });
  }, [syncWithBackend]);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    localStorage.setItem('accessibility_settings', JSON.stringify(DEFAULT_SETTINGS));
    syncWithBackend(DEFAULT_SETTINGS);
  }, [syncWithBackend]);

  // Screen reader announcements
  const announce = useCallback((message, priority = 'polite') => {
    const id = Date.now();
    setAnnouncements(prev => [...prev, { id, message, priority }]);
    
    // Auto-remove after announcement
    setTimeout(() => {
      setAnnouncements(prev => prev.filter(a => a.id !== id));
    }, 1000);
  }, []);

  // Load settings from backend user data
  const loadFromUser = useCallback((userSettings) => {
    if (userSettings) {
      setSettings(prev => ({
        ...prev,
        fontSize: userSettings.font_size || prev.fontSize,
        highContrast: userSettings.high_contrast ?? prev.highContrast,
        reduceMotion: userSettings.reduce_motion ?? prev.reduceMotion,
        screenReaderMode: userSettings.screen_reader_mode ?? prev.screenReaderMode,
        keyboardNavigation: userSettings.keyboard_navigation ?? prev.keyboardNavigation,
        colorScheme: userSettings.color_scheme || prev.colorScheme,
      }));
    }
  }, []);

  // Font size helpers
  const getFontSizeClass = useCallback((base) => {
    const sizeMap = {
      normal: {
        sm: 'text-sm',
        base: 'text-base',
        lg: 'text-lg',
        xl: 'text-xl',
        '2xl': 'text-2xl',
        '3xl': 'text-3xl',
        '4xl': 'text-4xl',
      },
      large: {
        sm: 'text-base',
        base: 'text-lg',
        lg: 'text-xl',
        xl: 'text-2xl',
        '2xl': 'text-3xl',
        '3xl': 'text-4xl',
        '4xl': 'text-5xl',
      },
      'extra-large': {
        sm: 'text-lg',
        base: 'text-xl',
        lg: 'text-2xl',
        xl: 'text-3xl',
        '2xl': 'text-4xl',
        '3xl': 'text-5xl',
        '4xl': 'text-6xl',
      },
    };
    return sizeMap[settings.fontSize]?.[base] || sizeMap.normal[base];
  }, [settings.fontSize]);

  const value = {
    settings,
    updateSetting,
    updateMultipleSettings,
    resetSettings,
    announce,
    loadFromUser,
    getFontSizeClass,
  };

  return (
    <AccessibilityContext.Provider value={value}>
      {children}
      
      {/* Live region for screen reader announcements */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcements.filter(a => a.priority === 'polite').map(a => (
          <span key={a.id}>{a.message}</span>
        ))}
      </div>
      <div className="sr-only" aria-live="assertive" aria-atomic="true">
        {announcements.filter(a => a.priority === 'assertive').map(a => (
          <span key={a.id}>{a.message}</span>
        ))}
      </div>
    </AccessibilityContext.Provider>
  );
};

export const useAccessibility = () => {
  const context = useContext(AccessibilityContext);
  if (!context) {
    throw new Error('useAccessibility must be used within AccessibilityProvider');
  }
  return context;
};

export default AccessibilityContext;
