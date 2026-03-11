import React from 'react';
import { useAuth } from '../context/AuthContext';

/* Accessible Button Component */
export const Button = ({ 
  variant = 'primary', 
  size = 'md', 
  children, 
  icon: Icon,
  fullWidth = false,
  isLoading = false,
  ...props 
}) => {
  const sizeClasses = {
    sm: 'px-3 py-2 text-sm',
    md: 'px-4 py-3 text-base',
    lg: 'px-6 py-4 text-lg',
  };

  const variantClasses = {
    primary: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    secondary: 'bg-gray-200 hover:bg-gray-300 text-gray-900 border-2 border-gray-400',
    danger: 'bg-red-600 hover:bg-red-700 text-white',
    success: 'bg-green-600 hover:bg-green-700 text-white',
  };

  return (
    <button
      className={`
        font-semibold rounded-lg transition-all duration-200
        focus:outline-none focus:ring-4 focus:ring-emerald-300
        disabled:opacity-50 disabled:cursor-not-allowed
        inline-flex items-center justify-center gap-2
        ${sizeClasses[size]}
        ${variantClasses[variant]}
        ${fullWidth ? 'w-full' : ''}
      `}
      {...props}
    >
      {Icon && !isLoading && <Icon size={20} aria-hidden="true" />}
      {isLoading && <span className="animate-spin">⟳</span>}
      {children}
    </button>
  );
};

/* Accessible Form Input */
export const FormInput = ({ 
  id,
  label, 
  error, 
  required,
  helperText,
  ...props 
}) => {
  return (
    <div className="mb-6">
      {label && (
        <label 
          htmlFor={id}
          className="block text-base font-semibold text-gray-900 mb-2"
        >
          {label}
          {required && <span className="text-red-600 ml-1" aria-label="required">*</span>}
        </label>
      )}
      <input
        id={id}
        className={`
          w-full px-4 py-3 text-base
          border-2 rounded-lg
          focus:outline-none focus:ring-4 focus:ring-emerald-300 focus:border-emerald-600
          disabled:bg-gray-100 disabled:text-gray-600
          transition-all duration-200
          ${error 
            ? 'border-red-600 bg-red-50' 
            : 'border-gray-300 bg-white'
          }
        `}
        required={required}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={error || helperText ? `${id}-message` : undefined}
        {...props}
      />
      {(error || helperText) && (
        <div 
          id={`${id}-message`}
          className={`mt-2 text-sm ${error ? 'text-red-600' : 'text-gray-600'}`}
          role={error ? 'alert' : 'note'}
        >
          {error || helperText}
        </div>
      )}
    </div>
  );
};

/* Accessible Form Select */
export const FormSelect = ({ 
  id,
  label, 
  options,
  error,
  required,
  ...props 
}) => {
  return (
    <div className="mb-6">
      {label && (
        <label 
          htmlFor={id}
          className="block text-base font-semibold text-gray-900 mb-2"
        >
          {label}
          {required && <span className="text-red-600 ml-1">*</span>}
        </label>
      )}
      <select
        id={id}
        className={`
          w-full px-4 py-3 text-base
          border-2 rounded-lg
          focus:outline-none focus:ring-4 focus:ring-emerald-300 focus:border-emerald-600
          disabled:bg-gray-100
          transition-all duration-200
          ${error ? 'border-red-600 bg-red-50' : 'border-gray-300 bg-white'}
        `}
        required={required}
        aria-invalid={error ? 'true' : 'false'}
        {...props}
      >
        {options.map(option => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <div className="mt-2 text-sm text-red-600" role="alert">
          {error}
        </div>
      )}
    </div>
  );
};

/* Accessible Card Component */
export const Card = ({ title, children, footer }) => {
  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden">
      {title && (
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
        </div>
      )}
      <div className="p-6">
        {children}
      </div>
      {footer && (
        <div className="px-6 py-4 border-t border-gray-200 bg-gray-50">
          {footer}
        </div>
      )}
    </div>
  );
};

/* Alert Component */
export const Alert = ({ type = 'info', title, message, onDismiss }) => {
  const colors = {
    info: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    success: 'bg-green-50 border-green-200 text-green-900',
    warning: 'bg-yellow-50 border-yellow-200 text-yellow-900',
    error: 'bg-red-50 border-red-200 text-red-900',
  };

  const iconSvgs = {
    info: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    success: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    warning: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      </svg>
    ),
    error: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  };

  return (
    <div 
      className={`
        p-4 rounded-lg border-2 mb-6
        flex items-start gap-4
        ${colors[type]}
      `}
      role="alert"
    >
      <span className="flex-shrink-0" aria-hidden="true">
        {iconSvgs[type]}
      </span>
      <div className="flex-1">
        {title && <h3 className="font-semibold mb-1">{title}</h3>}
        <p className="text-base">{message}</p>
      </div>
      {onDismiss && (
        <button
          onClick={onDismiss}
          className="flex-shrink-0 text-xl leading-none hover:opacity-70"
          aria-label="Close alert"
        >
          ✕
        </button>
      )}
    </div>
  );
};

/* Badge Component */
export const Badge = ({ variant = 'default', children }) => {
  const colors = {
    default: 'bg-gray-100 text-gray-900',
    primary: 'bg-emerald-100 text-emerald-900',
    success: 'bg-green-100 text-green-900',
    warning: 'bg-yellow-100 text-yellow-900',
    danger: 'bg-red-100 text-red-900',
  };

  return (
    <span className={`
      px-3 py-1 rounded-full text-sm font-semibold
      ${colors[variant]}
      inline-block
    `}>
      {children}
    </span>
  );
};

/* Breadcrumb Navigation */
export const Breadcrumb = ({ items }) => {
  return (
    <nav aria-label="Breadcrumb" className="mb-6">
      <ol className="flex items-center gap-2 text-base">
        {items.map((item, index) => (
          <li key={index} className="flex items-center gap-2">
            {index > 0 && <span className="text-gray-600">/</span>}
            {item.href ? (
              <a href={item.href} className="text-emerald-600 hover:underline">
                {item.label}
              </a>
            ) : (
              <span className="text-gray-900 font-semibold">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
};

/* Data Table with Accessibility */
export const DataTable = ({ columns, rows, rowsPerPage = 10 }) => {
  const [currentPage, setCurrentPage] = React.useState(1);
  const totalPages = Math.ceil(rows.length / rowsPerPage);
  const startIndex = (currentPage - 1) * rowsPerPage;
  const displayedRows = rows.slice(startIndex, startIndex + rowsPerPage);

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <thead className="bg-gray-100 border-b-2 border-gray-300">
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className="px-6 py-4 text-left font-semibold text-base text-gray-900"
              >
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {displayedRows.map((row, idx) => (
            <tr 
              key={idx}
              className="border-b border-gray-200 hover:bg-gray-50 transition-colors"
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className="px-6 py-4 text-base text-gray-700"
                >
                  {col.render ? col.render(row[col.key], row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6 p-4">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
          >
            ← Previous
          </Button>
          <div className="text-base font-semibold text-gray-700 px-4">
            Page {currentPage} of {totalPages}
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages}
          >
            Next →
          </Button>
        </div>
      )}
    </div>
  );
};

/* Loading Spinner */
export const LoadingSpinner = ({ size = 'md' }) => {
  const sizes = {
    sm: 'w-6 h-6',
    md: 'w-12 h-12',
    lg: 'w-16 h-16',
  };

  return (
    <div className="flex items-center justify-center p-8">
      <div 
        className={`${sizes[size]} border-4 border-gray-200 border-t-emerald-600 rounded-full animate-spin`}
        role="status"
        aria-label="Loading"
      />
    </div>
  );
};

/* Stat Card */
export const StatCard = ({ label, value, change, icon: Icon }) => {
  return (
    <Card>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-base text-gray-600 mb-2">{label}</p>
          <p className="text-4xl font-bold text-gray-900 mb-2">{value}</p>
          {change && (
            <p className={`text-base font-semibold ${
              change.positive ? 'text-green-600' : 'text-red-600'
            }`}>
              {change.positive ? '↑' : '↓'} {change.percent}% vs last month
            </p>
          )}
        </div>
        {Icon && (
          <Icon size={40} className="text-emerald-600" aria-hidden="true" />
        )}
      </div>
    </Card>
  );
};
