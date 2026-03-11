import React, { useState } from 'react';
import { useAccessibility } from '../context/AccessibilityContext';

// SVG Icons
const Icons = {
  accessibility: (
    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
    </svg>
  ),
  close: (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
    </svg>
  ),
  textSize: (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h8m-8 6h16" />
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
  settings: (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ),
  motion: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  keyboard: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
    </svg>
  ),
  speaker: (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
    </svg>
  ),
  check: (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
    </svg>
  ),
};

const AccessibilityPanel = ({ isOpen, onClose }) => {
  const {
    settings,
    updateSetting,
    resetSettings,
  } = useAccessibility();

  const [localSettings, setLocalSettings] = useState(settings);

  const handleChange = (key, value) => {
    setLocalSettings(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = () => {
    Object.entries(localSettings).forEach(([key, value]) => {
      if (settings[key] !== value) {
        updateSetting(key, value);
      }
    });
    onClose();
  };

  const handleReset = () => {
    resetSettings();
    setLocalSettings({
      fontSize: 'normal',
      highContrast: false,
      reduceMotion: false,
      screenReaderMode: false,
      keyboardNavigation: true,
      colorScheme: 'default',
    });
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="accessibility-title"
    >
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-emerald-600" aria-hidden="true">{Icons.accessibility}</span>
              <h2 id="accessibility-title" className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">
                Accessibility Settings
              </h2>
            </div>
            <button
              onClick={onClose}
              className="p-3 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors min-w-[48px] min-h-[48px] flex items-center justify-center"
              aria-label="Close accessibility settings"
            >
              {Icons.close}
            </button>
          </div>
          <p className="mt-2 text-lg text-gray-600 dark:text-gray-300">
            Customize your experience for better accessibility
          </p>
        </div>

        {/* Settings */}
        <div className="p-6 space-y-8">
          {/* Font Size */}
          <fieldset className="border-2 border-gray-200 dark:border-gray-600 rounded-xl p-6">
            <legend className="text-xl font-bold text-gray-900 dark:text-white px-2 flex items-center gap-2">
              <span className="text-emerald-600">{Icons.textSize}</span> Text Size
            </legend>
            <p className="text-lg text-gray-600 dark:text-gray-300 mb-4">
              Choose a comfortable text size for reading
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { value: 'normal', label: 'Normal', desc: 'Standard text size', sample: 'text-base' },
                { value: 'large', label: 'Large', desc: 'Larger, easier to read', sample: 'text-xl' },
                { value: 'extra-large', label: 'Extra Large', desc: 'Maximum size for visibility', sample: 'text-2xl' },
              ].map((option) => (
                <label
                  key={option.value}
                  className={`
                    relative flex flex-col p-4 rounded-xl cursor-pointer transition-all
                    border-3 min-h-[120px]
                    ${localSettings.fontSize === option.value
                      ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-900'
                      : 'border-gray-200 dark:border-gray-600 hover:border-gray-300'
                    }
                    focus-within:ring-4 focus-within:ring-emerald-200
                  `}
                >
                  <input
                    type="radio"
                    name="fontSize"
                    value={option.value}
                    checked={localSettings.fontSize === option.value}
                    onChange={(e) => handleChange('fontSize', e.target.value)}
                    className="sr-only"
                  />
                  <span className={`font-bold ${option.sample} text-gray-900 dark:text-white`}>
                    {option.label}
                  </span>
                  <span className="text-base text-gray-600 dark:text-gray-300 mt-1">
                    {option.desc}
                  </span>
                  {localSettings.fontSize === option.value && (
                    <span className="absolute top-3 right-3 text-emerald-600">{Icons.check}</span>
                  )}
                </label>
              ))}
            </div>
          </fieldset>

          {/* Color Scheme */}
          <fieldset className="border-2 border-gray-200 dark:border-gray-600 rounded-xl p-6">
            <legend className="text-xl font-bold text-gray-900 dark:text-white px-2 flex items-center gap-2">
              <span className="text-emerald-600">{Icons.sun}</span> Color Theme
            </legend>
            <p className="text-lg text-gray-600 dark:text-gray-300 mb-4">
              Choose colors that are comfortable for your eyes
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { value: 'default', label: 'Light', desc: 'Standard light theme', icon: Icons.sun },
                { value: 'dark', label: 'Dark', desc: 'Easier on eyes in low light', icon: Icons.moon },
                { value: 'high-contrast', label: 'High Contrast', desc: 'Maximum visibility', icon: Icons.contrast },
              ].map((option) => (
                <label
                  key={option.value}
                  className={`
                    relative flex flex-col p-4 rounded-xl cursor-pointer transition-all
                    border-3 min-h-[100px]
                    ${localSettings.colorScheme === option.value
                      ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-900'
                      : 'border-gray-200 dark:border-gray-600 hover:border-gray-300'
                    }
                    focus-within:ring-4 focus-within:ring-emerald-200
                  `}
                >
                  <input
                    type="radio"
                    name="colorScheme"
                    value={option.value}
                    checked={localSettings.colorScheme === option.value}
                    onChange={(e) => handleChange('colorScheme', e.target.value)}
                    className="sr-only"
                  />
                  <span className="flex items-center gap-2 text-xl font-bold text-gray-900 dark:text-white">
                    <span className="text-emerald-600" aria-hidden="true">{option.icon}</span>
                    {option.label}
                  </span>
                  <span className="text-base text-gray-600 dark:text-gray-300 mt-1">
                    {option.desc}
                  </span>
                  {localSettings.colorScheme === option.value && (
                    <span className="absolute top-3 right-3 text-emerald-600">{Icons.check}</span>
                  )}
                </label>
              ))}
            </div>
          </fieldset>

          {/* Toggle Options */}
          <fieldset className="border-2 border-gray-200 dark:border-gray-600 rounded-xl p-6">
            <legend className="text-xl font-bold text-gray-900 dark:text-white px-2 flex items-center gap-2">
              <span className="text-emerald-600">{Icons.settings}</span> Additional Options
            </legend>
            <div className="space-y-4 mt-4">
              {[
                {
                  key: 'reduceMotion',
                  label: 'Reduce Motion',
                  desc: 'Minimize animations and transitions',
                  icon: Icons.motion,
                },
                {
                  key: 'highContrast',
                  label: 'High Contrast Mode',
                  desc: 'Increase contrast between elements',
                  icon: Icons.contrast,
                },
                {
                  key: 'keyboardNavigation',
                  label: 'Enhanced Keyboard Navigation',
                  desc: 'Show clear focus indicators when using keyboard',
                  icon: Icons.keyboard,
                },
                {
                  key: 'screenReaderMode',
                  label: 'Screen Reader Optimizations',
                  desc: 'Add extra context for screen readers',
                  icon: Icons.speaker,
                },
              ].map((option) => (
                <label
                  key={option.key}
                  className={`
                    flex items-center justify-between p-4 rounded-xl cursor-pointer transition-all
                    border-2 hover:bg-gray-50 dark:hover:bg-gray-700
                    ${localSettings[option.key] 
                      ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-900' 
                      : 'border-gray-200 dark:border-gray-600'
                    }
                    focus-within:ring-4 focus-within:ring-emerald-200
                  `}
                >
                  <div className="flex items-start gap-3">
                    <span className="text-emerald-600" aria-hidden="true">{option.icon}</span>
                    <div>
                      <span className="text-lg font-semibold text-gray-900 dark:text-white block">
                        {option.label}
                      </span>
                      <span className="text-base text-gray-600 dark:text-gray-300">
                        {option.desc}
                      </span>
                    </div>
                  </div>
                  <div className="flex-shrink-0 ml-4">
                    <input
                      type="checkbox"
                      checked={localSettings[option.key]}
                      onChange={(e) => handleChange(option.key, e.target.checked)}
                      className="sr-only"
                    />
                    <div className={`
                      w-14 h-8 rounded-full transition-colors flex items-center px-1
                      ${localSettings[option.key] ? 'bg-emerald-600' : 'bg-gray-300 dark:bg-gray-600'}
                    `}>
                      <div className={`
                        w-6 h-6 rounded-full bg-white shadow transition-transform
                        ${localSettings[option.key] ? 'translate-x-6' : 'translate-x-0'}
                      `} />
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 p-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <button
              onClick={handleReset}
              className="flex-1 px-6 py-4 text-lg font-semibold text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-xl transition-colors min-h-[56px] focus:outline-none focus:ring-4 focus:ring-gray-300"
            >
              Reset to Defaults
            </button>
            <button
              onClick={onClose}
              className="flex-1 px-6 py-4 text-lg font-semibold text-gray-700 dark:text-gray-200 border-2 border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-xl transition-colors min-h-[56px] focus:outline-none focus:ring-4 focus:ring-gray-300"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="flex-1 px-6 py-4 text-lg font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors min-h-[56px] focus:outline-none focus:ring-4 focus:ring-emerald-300"
            >
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AccessibilityPanel;
