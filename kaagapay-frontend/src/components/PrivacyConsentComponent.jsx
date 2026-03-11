import { useState, useEffect } from 'react';
import api from '../services/api';

/**
 * Privacy Consent Component
 * Implements RA 10173 (Data Privacy Act of 2012) compliance
 * 
 * Features:
 * - Display privacy notice
 * - Manage consent for different data processing purposes
 * - View consent history
 * - Revoke consent
 */

const CONSENT_TYPES = [
  {
    type: 'data_collection',
    label: 'Data Collection & Processing',
    description: 'Allow collection and processing of personal and health information for healthcare services.',
    required: true
  },
  {
    type: 'data_sharing',
    label: 'Data Sharing with Healthcare Providers',
    description: 'Allow sharing of your health records with authorized healthcare providers within the RHU network.',
    required: false
  },
  {
    type: 'sms_notifications',
    label: 'SMS Notifications',
    description: 'Receive appointment reminders, queue updates, and health alerts via SMS.',
    required: false
  },
  {
    type: 'research',
    label: 'Research & Statistics',
    description: 'Allow anonymized data to be used for public health research and statistics.',
    required: false
  },
  {
    type: 'telemedicine',
    label: 'Telemedicine Services',
    description: 'Allow video consultations and remote healthcare services.',
    required: false
  }
];

export default function PrivacyConsentComponent({ 
  mode = 'manage', // 'registration', 'manage', 'notice'
  onConsentsUpdated,
  initialConsents = {} 
}) {
  const [privacyNotice, setPrivacyNotice] = useState(null);
  const [consents, setConsents] = useState({});
  const [consentHistory, setConsentHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showNotice, setShowNotice] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchPrivacyNotice();
    if (mode === 'manage') {
      fetchMyConsents();
    } else if (mode === 'registration') {
      // Initialize with required consents checked
      const initial = {};
      CONSENT_TYPES.forEach(consent => {
        initial[consent.type] = consent.required || initialConsents[consent.type] || false;
      });
      setConsents(initial);
      setLoading(false);
    }
  }, [mode]);

  const fetchPrivacyNotice = async () => {
    try {
      const response = await api.get('/privacy/notice');
      setPrivacyNotice(response.data);
    } catch (err) {
      console.error('Failed to fetch privacy notice:', err);
    }
  };

  const fetchMyConsents = async () => {
    try {
      setLoading(true);
      const response = await api.get('/privacy/my-consents');
      const consentMap = {};
      response.data.consents.forEach(consent => {
        if (consent.is_granted) {
          consentMap[consent.consent_type] = true;
        }
      });
      setConsents(consentMap);
      setConsentHistory(response.data.consents);
      setLoading(false);
    } catch (err) {
      setError('Failed to load consent preferences');
      setLoading(false);
    }
  };

  const handleConsentChange = async (type, checked) => {
    if (mode === 'registration') {
      // In registration mode, just update local state
      const updated = { ...consents, [type]: checked };
      setConsents(updated);
      if (onConsentsUpdated) {
        onConsentsUpdated(updated);
      }
    } else {
      // In manage mode, save to server immediately
      try {
        setSaving(true);
        if (checked) {
          await api.post('/privacy/consent', { consent_type: type });
        } else {
          await api.post('/privacy/revoke-consent', { consent_type: type });
        }
        setConsents(prev => ({ ...prev, [type]: checked }));
        fetchMyConsents(); // Refresh history
      } catch (err) {
        setError('Failed to update consent preference');
      } finally {
        setSaving(false);
      }
    }
  };

  const getConsentStatus = (type) => {
    const history = consentHistory.filter(c => c.consent_type === type);
    if (history.length === 0) return null;
    const latest = history[0];
    return {
      granted: latest.is_granted,
      date: new Date(latest.created_at).toLocaleDateString('en-PH', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      })
    };
  };

  if (mode === 'notice') {
    return (
      <div className="bg-white rounded-lg shadow-md p-6 dark:bg-gray-800">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
          Privacy Notice
        </h2>
        {privacyNotice ? (
          <div className="prose dark:prose-invert max-w-none">
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
              Version {privacyNotice.version} | Effective: {new Date(privacyNotice.effective_date).toLocaleDateString('en-PH')}
            </p>
            <div className="whitespace-pre-wrap text-gray-700 dark:text-gray-200">
              {privacyNotice.content}
            </div>
          </div>
        ) : (
          <p className="text-gray-500">Loading privacy notice...</p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Privacy Notice Section */}
      <div className="bg-white rounded-lg shadow-md dark:bg-gray-800">
        <div 
          className="p-4 border-b border-gray-200 dark:border-gray-700 cursor-pointer flex justify-between items-center"
          onClick={() => setShowNotice(!showNotice)}
        >
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Data Privacy Notice (RA 10173)
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Click to {showNotice ? 'hide' : 'read'} the full privacy notice
            </p>
          </div>
          <svg 
            className={`w-5 h-5 text-gray-500 transition-transform ${showNotice ? 'rotate-180' : ''}`}
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
        
        {showNotice && (
          <div className="p-4 bg-gray-50 dark:bg-gray-900 max-h-96 overflow-y-auto">
            {privacyNotice ? (
              <div className="prose prose-sm dark:prose-invert max-w-none">
                <p className="text-xs text-gray-500 mb-2">
                  Version {privacyNotice.version} | Effective: {new Date(privacyNotice.effective_date).toLocaleDateString('en-PH')}
                </p>
                <div className="whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-300">
                  {privacyNotice.content}
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-500">Loading privacy notice...</p>
            )}
          </div>
        )}
      </div>

      {/* Consent Options */}
      <div className="bg-white rounded-lg shadow-md p-6 dark:bg-gray-800">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          {mode === 'registration' ? 'Consent Preferences' : 'Manage Your Consents'}
        </h3>
        
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
          </div>
        ) : (
          <div className="space-y-4">
            {CONSENT_TYPES.map((consentType) => {
              const status = mode === 'manage' ? getConsentStatus(consentType.type) : null;
              
              return (
                <div 
                  key={consentType.type}
                  className="flex items-start p-4 border border-gray-200 rounded-lg dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-750"
                >
                  <div className="flex items-center h-5 mt-1">
                    <input
                      id={consentType.type}
                      type="checkbox"
                      checked={consents[consentType.type] || false}
                      onChange={(e) => handleConsentChange(consentType.type, e.target.checked)}
                      disabled={consentType.required || saving}
                      className="w-4 h-4 text-primary-600 bg-gray-100 border-gray-300 rounded focus:ring-primary-500 dark:bg-gray-700 dark:border-gray-600 disabled:opacity-50"
                    />
                  </div>
                  <div className="ml-3 flex-1">
                    <label 
                      htmlFor={consentType.type}
                      className="text-sm font-medium text-gray-900 dark:text-white cursor-pointer"
                    >
                      {consentType.label}
                      {consentType.required && (
                        <span className="ml-2 text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded dark:bg-red-900 dark:text-red-300">
                          Required
                        </span>
                      )}
                    </label>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                      {consentType.description}
                    </p>
                    {status && (
                      <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">
                        {status.granted ? 'Granted' : 'Revoked'} on {status.date}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {mode === 'registration' && (
          <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
            By proceeding with registration, you acknowledge that you have read and understood the Privacy Notice 
            and agree to the processing of your personal data as described above. You can manage your consent 
            preferences at any time from your account settings.
          </p>
        )}
      </div>

      {/* Consent History (Manage mode only) */}
      {mode === 'manage' && consentHistory.length > 0 && (
        <div className="bg-white rounded-lg shadow-md p-6 dark:bg-gray-800">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Consent History
          </h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Action
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200 dark:bg-gray-800 dark:divide-gray-700">
                {consentHistory.map((record, index) => (
                  <tr key={index}>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {CONSENT_TYPES.find(c => c.type === record.consent_type)?.label || record.consent_type}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        record.is_granted 
                          ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
                          : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
                      }`}>
                        {record.is_granted ? 'Granted' : 'Revoked'}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {new Date(record.created_at).toLocaleString('en-PH')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Registration Consent Checkbox Component
 * A simplified version for use in registration forms
 */
export function RegistrationConsentCheckbox({ onConsentChange, error }) {
  const [agreed, setAgreed] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  const handleChange = (e) => {
    setAgreed(e.target.checked);
    onConsentChange(e.target.checked);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-start">
        <div className="flex items-center h-5">
          <input
            id="privacy-consent"
            type="checkbox"
            checked={agreed}
            onChange={handleChange}
            className={`w-4 h-4 text-primary-600 bg-gray-100 border-gray-300 rounded focus:ring-primary-500 ${
              error ? 'border-red-500' : ''
            }`}
          />
        </div>
        <div className="ml-3">
          <label htmlFor="privacy-consent" className="text-sm text-gray-700 dark:text-gray-300">
            I have read and agree to the{' '}
            <button
              type="button"
              onClick={() => setShowDetails(!showDetails)}
              className="text-primary-600 hover:underline font-medium"
            >
              Data Privacy Notice and Terms
            </button>
            {' '}in accordance with Republic Act No. 10173 (Data Privacy Act of 2012).
          </label>
        </div>
      </div>
      
      {error && (
        <p className="text-sm text-red-600 ml-7">{error}</p>
      )}

      {showDetails && (
        <div className="ml-7 mt-2 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
          <PrivacyConsentComponent mode="notice" />
        </div>
      )}
    </div>
  );
}
