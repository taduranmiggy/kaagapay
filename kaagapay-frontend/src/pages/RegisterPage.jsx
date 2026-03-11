import { useState } from 'react';
import { useForm } from '../hooks';
import { authService } from '../services';
import { useNavigate, Link } from 'react-router-dom';
import { RegistrationConsentCheckbox } from '../components/PrivacyConsentComponent';

const RegisterPage = () => {
  const navigate = useNavigate();
  const [apiError, setApiError] = useState(null);
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [consentError, setConsentError] = useState(null);

  const form = useForm(
    {
      name: '',
      email: '',
      phone_number: '',
      password: '',
      password_confirmation: '',
      rhu_assigned: 'RHU1',
    },
    async (values) => {
      try {
        setApiError(null);
        setConsentError(null);
        
        // Validate privacy consent
        if (!privacyConsent) {
          setConsentError('You must agree to the Data Privacy Notice to register.');
          return;
        }
        
        await authService.register(values);
        navigate('/login', { state: { message: 'Registration successful! Please login.' } });
      } catch (error) {
        setApiError(error.response?.data?.message || 'Registration failed. Please try again.');
      }
    }
  );

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-white via-teal-50 to-white p-6 py-12 relative overflow-hidden">
      {/* Top navigation */}
      <div className="absolute top-0 left-0 right-0 h-16 bg-white border-b border-gray-100 flex items-center justify-center z-50">
        <div className="flex items-center gap-2">
          <svg className="w-8 h-8 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
          </svg>
          <span className="text-xl font-bold text-gray-900">Ka-Agapay</span>
        </div>
      </div>
      
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-6 border border-gray-100 relative z-10 mt-16">
        {/* Header */}
        <div className="text-center mb-6">
          <h1 className="text-xl font-bold text-gray-900 mb-1">Create Account</h1>
          <p className="text-sm text-gray-600">Join our health service network</p>
        </div>

        {/* Error Alert */}
        {apiError && (
          <div
            className="bg-red-50 border-l-4 border-red-500 p-4 mb-6 rounded-lg"
            role="alert"
            aria-live="polite"
          >
            <p className="text-sm font-bold text-red-700">Error</p>
            <p className="text-sm text-red-600 mt-1">{apiError}</p>
          </div>
        )}

        {/* Registration Form */}
        <form onSubmit={form.handleSubmit} className="space-y-4">
          {/* Full Name */}
          <div>
            <label
              htmlFor="name"
              className="block text-sm font-semibold text-gray-900 mb-2"
            >
              Full Name
            </label>
            <input
              id="name"
              type="text"
              name="name"
              value={form.values.name}
              onChange={form.handleChange}
              onBlur={form.handleBlur}
              aria-required="true"
              aria-invalid={form.touched.name && !!form.errors?.name}
              className={`
                w-full px-4 py-2 text-sm border rounded-lg
                transition-all duration-300 bg-white
                ${
                  form.touched.name && form.errors?.name
                    ? 'border-red-500 bg-red-50'
                    : 'border-gray-300'
                }
                focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100
              `}
              placeholder="Juan Dela Cruz"
              required
            />
            {form.touched.name && form.errors?.name && (
              <p className="text-16px text-red-600 mt-2">{form.errors.name}</p>
            )}
          </div>

          {/* Email */}
          <div>
            <label
              htmlFor="email"
              className="block text-sm font-semibold text-gray-900 mb-2"
            >
              Email Address
            </label>
            <input
              id="email"
              type="email"
              name="email"
              value={form.values.email}
              onChange={form.handleChange}
              onBlur={form.handleBlur}
              aria-required="true"
              aria-invalid={form.touched.email && !!form.errors?.email}
              className={`
                w-full px-4 py-2 text-sm border rounded-lg
                transition-all duration-300 bg-white
                ${
                  form.touched.email && form.errors?.email
                    ? 'border-red-500 bg-red-50'
                    : 'border-gray-300'
                }
                focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100
              `}
              placeholder="juan@example.com"
              required
            />
            {form.touched.email && form.errors?.email && (
              <p className="text-16px text-red-600 mt-2">{form.errors.email}</p>
            )}
          </div>

          {/* Phone Number */}
          <div>
            <label
              htmlFor="phone"
              className="block text-sm font-semibold text-gray-900 mb-2"
            >
              Phone Number (Optional)
            </label>
            <input
              id="phone"
              type="tel"
              name="phone_number"
              value={form.values.phone_number}
              onChange={form.handleChange}
              onBlur={form.handleBlur}
              className={`
                w-full px-4 py-2 text-sm border rounded-lg
                transition-all duration-300 bg-white border-gray-300
                focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100
              `}
              placeholder="+63 912 345 6789"
            />
            <p className="text-xs text-gray-600 mt-1">
              Include country code (+63 for Philippines)
            </p>
          </div>

          {/* RHU Assignment */}
          <div>
            <label
              htmlFor="rhu"
              className="block text-sm font-semibold text-gray-900 mb-2"
            >
              Which RHU do you belong to? <span className="text-red-600" aria-label="required">*</span>
            </label>
            <select
              id="rhu"
              name="rhu_assigned"
              value={form.values.rhu_assigned}
              onChange={form.handleChange}
              onBlur={form.handleBlur}
              aria-required="true"
              className={`
                w-full px-4 py-2 text-sm border rounded-lg
                transition-all duration-300 bg-white border-gray-300
                focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100
              `}
              required
            >
              <option value="RHU1">RHU 1 - Rural Health Unit 1</option>
              <option value="RHU2">RHU 2 - Rural Health Unit 2</option>
            </select>
          </div>

          {/* Password */}
          <div>
            <label
              htmlFor="password"
              className="block text-sm font-semibold text-gray-900 mb-2"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              name="password"
              value={form.values.password}
              onChange={form.handleChange}
              onBlur={form.handleBlur}
              aria-required="true"
              aria-invalid={form.touched.password && !!form.errors?.password}
              className={`
                w-full px-4 py-2 text-sm border rounded-lg
                transition-all duration-300 bg-white
                ${
                  form.touched.password && form.errors?.password
                    ? 'border-red-500 bg-red-50'
                    : 'border-gray-300'
                }
                focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100
              `}
              placeholder="••••••••"
              required
            />
            <p className="text-xs text-gray-600 mt-1">
              Minimum 8 characters. Use uppercase, lowercase, and numbers.
            </p>
            {form.touched.password && form.errors?.password && (
              <p className="text-16px text-red-600 mt-2">{form.errors.password}</p>
            )}
          </div>

          {/* Confirm Password */}
          <div>
            <label
              htmlFor="confirm"
              className="block text-sm font-semibold text-gray-900 mb-2"
            >
              Confirm Password
            </label>
            <input
              id="confirm"
              type="password"
              name="password_confirmation"
              value={form.values.password_confirmation}
              onChange={form.handleChange}
              onBlur={form.handleBlur}
              aria-required="true"
              aria-invalid={
                form.touched.password_confirmation &&
                !!form.errors?.password_confirmation
              }
              className={`
                w-full px-4 py-2 text-sm border rounded-lg
                transition-all duration-300 bg-white
                ${
                  form.touched.password_confirmation &&
                  form.errors?.password_confirmation
                    ? 'border-red-500 bg-red-50'
                    : 'border-gray-300'
                }
                focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100
              `}
              placeholder="••••••••"
              required
            />
            {form.touched.password_confirmation &&
              form.errors?.password_confirmation && (
                <p className="text-16px text-red-600 mt-2">
                  {form.errors.password_confirmation}
                </p>
              )}
          </div>

          {/* Privacy Consent */}
          <div className="pt-2">
            <RegistrationConsentCheckbox 
              onConsentChange={setPrivacyConsent}
              error={consentError}
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={form.isSubmitting}
            className={`
              w-full px-6 py-3 text-base font-semibold rounded-lg
              transition-all duration-300 mt-6
              ${
                form.isSubmitting
                  ? 'bg-gray-200 text-gray-600 cursor-not-allowed'
                  : 'bg-teal-600 text-white hover:bg-teal-700'
              }
              focus:outline-none focus:ring-4 focus:ring-teal-200
            `}
            aria-busy={form.isSubmitting}
          >
            {form.isSubmitting ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="w-5 h-5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Creating Account...
              </span>
            ) : (
              'Create Account'
            )}
          </button>
        </form>

        {/* Login Link */}
        <div className="mt-6 text-center">
          <p className="text-sm text-gray-600">
            Already have an account? <Link to="/login" className="text-teal-600 font-semibold hover:text-teal-700">Sign In</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
