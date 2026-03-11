import React from 'react';

// ================================
// CARD COMPONENTS
// ================================

export const Card = ({ children, className = '', hover = true, padding = 'p-6', ...props }) => (
  <div 
    className={`
      bg-white rounded-2xl shadow-card border border-gray-100
      ${hover ? 'hover:shadow-card-hover hover:-translate-y-0.5' : ''}
      transition-all duration-300 ease-smooth
      ${padding}
      ${className}
    `}
    {...props}
  >
    {children}
  </div>
);

export const GlassCard = ({ children, className = '', ...props }) => (
  <div 
    className={`
      bg-white/70 backdrop-blur-lg rounded-2xl shadow-glass
      border border-white/20
      ${className}
    `}
    {...props}
  >
    {children}
  </div>
);

export const GradientCard = ({ 
  children, 
  className = '', 
  gradient = 'from-primary-500 to-secondary-500',
  ...props 
}) => (
  <div 
    className={`
      bg-gradient-to-br ${gradient}
      rounded-2xl shadow-lg
      text-white
      ${className}
    `}
    {...props}
  >
    {children}
  </div>
);

export const StatCard = ({ 
  title, 
  value, 
  icon, 
  trend, 
  trendValue, 
  color = 'primary',
  className = '' 
}) => {
  const colorClasses = {
    primary: {
      bg: 'bg-primary-50',
      iconBg: 'bg-primary-100',
      iconColor: 'text-primary-600',
      accent: 'text-primary-600',
    },
    secondary: {
      bg: 'bg-secondary-50',
      iconBg: 'bg-secondary-100',
      iconColor: 'text-secondary-600',
      accent: 'text-secondary-600',
    },
    accent: {
      bg: 'bg-accent-50',
      iconBg: 'bg-accent-100',
      iconColor: 'text-accent-600',
      accent: 'text-accent-600',
    },
    danger: {
      bg: 'bg-danger-50',
      iconBg: 'bg-danger-100',
      iconColor: 'text-danger-600',
      accent: 'text-danger-600',
    },
  };

  const colors = colorClasses[color] || colorClasses.primary;

  return (
    <Card className={`relative overflow-hidden group ${className}`}>
      {/* Background decoration */}
      <div className={`absolute -right-4 -top-4 w-24 h-24 ${colors.bg} rounded-full opacity-50 group-hover:scale-150 transition-transform duration-500`} />
      
      <div className="relative flex items-start justify-between">
        <div className="space-y-2">
          <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">{title}</p>
          <p className="text-3xl font-bold text-gray-900">{value}</p>
          {trend && (
            <div className={`flex items-center gap-1 text-sm ${trend === 'up' ? 'text-green-600' : 'text-red-600'}`}>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                  d={trend === 'up' ? 'M7 17l9.2-9.2M17 17V7H7' : 'M17 7l-9.2 9.2M7 7v10h10'} 
                />
              </svg>
              <span>{trendValue}</span>
            </div>
          )}
        </div>
        
        <div className={`${colors.iconBg} ${colors.iconColor} p-3 rounded-xl`}>
          {icon}
        </div>
      </div>
    </Card>
  );
};

// ================================
// BUTTON COMPONENTS
// ================================

export const Button = ({ 
  children, 
  variant = 'primary', 
  size = 'md', 
  loading = false,
  disabled = false,
  icon,
  iconPosition = 'left',
  className = '',
  ...props 
}) => {
  const variants = {
    primary: 'bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white shadow-button hover:shadow-button-hover',
    secondary: 'bg-white border-2 border-gray-200 hover:border-primary-300 hover:bg-primary-50 text-gray-700',
    ghost: 'bg-transparent hover:bg-gray-100 text-gray-700',
    danger: 'bg-gradient-to-r from-danger-500 to-danger-600 hover:from-danger-600 hover:to-danger-700 text-white shadow-button hover:shadow-button-hover',
    success: 'bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white shadow-button hover:shadow-button-hover',
    outline: 'bg-transparent border-2 border-primary-500 text-primary-600 hover:bg-primary-50',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-sm rounded-lg',
    md: 'px-5 py-2.5 text-base rounded-xl',
    lg: 'px-6 py-3.5 text-lg rounded-xl',
    xl: 'px-8 py-4 text-xl rounded-2xl',
  };

  return (
    <button
      className={`
        ${variants[variant]}
        ${sizes[size]}
        inline-flex items-center justify-center gap-2
        font-semibold
        transition-all duration-200 ease-smooth
        transform active:scale-[0.98]
        focus:outline-none focus:ring-4 focus:ring-primary-300 focus:ring-offset-2
        disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none
        ${className}
      `}
      disabled={disabled || loading}
      {...props}
    >
      {loading && (
        <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
      )}
      {!loading && icon && iconPosition === 'left' && icon}
      {children}
      {!loading && icon && iconPosition === 'right' && icon}
    </button>
  );
};

export const IconButton = ({ 
  children, 
  variant = 'ghost', 
  size = 'md',
  className = '',
  ...props 
}) => {
  const variants = {
    primary: 'bg-primary-600 hover:bg-primary-700 text-white',
    secondary: 'bg-gray-100 hover:bg-gray-200 text-gray-700',
    ghost: 'hover:bg-gray-100 text-gray-600',
    danger: 'hover:bg-danger-50 text-danger-600',
  };

  const sizes = {
    sm: 'p-1.5 rounded-md',
    md: 'p-2 rounded-lg',
    lg: 'p-3 rounded-xl',
  };

  return (
    <button
      className={`
        ${variants[variant]}
        ${sizes[size]}
        inline-flex items-center justify-center
        transition-all duration-200
        focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2
        ${className}
      `}
      {...props}
    >
      {children}
    </button>
  );
};

// ================================
// INPUT COMPONENTS
// ================================

export const Input = ({ 
  label, 
  error, 
  icon,
  className = '',
  inputClassName = '',
  ...props 
}) => (
  <div className={className}>
    {label && (
      <label className="block text-sm font-semibold text-gray-700 mb-2">
        {label}
      </label>
    )}
    <div className="relative">
      {icon && (
        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
          {icon}
        </div>
      )}
      <input
        className={`
          w-full px-4 py-3 rounded-xl
          border-2 border-gray-200
          bg-gray-50/50
          text-gray-900 placeholder-gray-400
          transition-all duration-200
          hover:border-primary-300 hover:bg-white
          focus:outline-none focus:border-primary-500 focus:bg-white focus:ring-4 focus:ring-primary-100
          ${icon ? 'pl-12' : ''}
          ${error ? 'border-danger-300 focus:border-danger-500 focus:ring-danger-100' : ''}
          ${inputClassName}
        `}
        {...props}
      />
    </div>
    {error && (
      <p className="mt-2 text-sm text-danger-600 flex items-center gap-1">
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
        </svg>
        {error}
      </p>
    )}
  </div>
);

export const Select = ({ label, options = [], error, className = '', ...props }) => (
  <div className={className}>
    {label && (
      <label className="block text-sm font-semibold text-gray-700 mb-2">
        {label}
      </label>
    )}
    <select
      className={`
        w-full px-4 py-3 rounded-xl
        border-2 border-gray-200
        bg-gray-50/50
        text-gray-900
        transition-all duration-200
        hover:border-primary-300 hover:bg-white
        focus:outline-none focus:border-primary-500 focus:bg-white focus:ring-4 focus:ring-primary-100
        appearance-none cursor-pointer
        ${error ? 'border-danger-300' : ''}
      `}
      {...props}
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>{opt.label}</option>
      ))}
    </select>
    {error && <p className="mt-2 text-sm text-danger-600">{error}</p>}
  </div>
);

// ================================
// BADGE COMPONENTS
// ================================

export const Badge = ({ 
  children, 
  variant = 'default', 
  size = 'md',
  dot = false,
  className = '' 
}) => {
  const variants = {
    default: 'bg-gray-100 text-gray-700',
    primary: 'bg-primary-100 text-primary-700',
    success: 'bg-green-100 text-green-700',
    warning: 'bg-amber-100 text-amber-700',
    danger: 'bg-danger-100 text-danger-700',
    info: 'bg-blue-100 text-blue-700',
  };

  const sizes = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-2.5 py-1 text-sm',
    lg: 'px-3 py-1.5 text-base',
  };

  return (
    <span 
      className={`
        inline-flex items-center gap-1.5
        font-medium rounded-full
        ${variants[variant]}
        ${sizes[size]}
        ${className}
      `}
    >
      {dot && (
        <span className={`w-2 h-2 rounded-full ${variant === 'success' ? 'bg-green-500' : variant === 'danger' ? 'bg-danger-500' : 'bg-current'}`} />
      )}
      {children}
    </span>
  );
};

// ================================
// AVATAR COMPONENTS
// ================================

export const Avatar = ({ 
  src, 
  name, 
  size = 'md', 
  status,
  className = '' 
}) => {
  const sizes = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
    xl: 'w-16 h-16 text-lg',
    '2xl': 'w-20 h-20 text-xl',
  };

  const statusColors = {
    online: 'bg-green-500',
    offline: 'bg-gray-400',
    busy: 'bg-danger-500',
    away: 'bg-amber-500',
  };

  const initials = name
    ?.split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || '?';

  return (
    <div className={`relative inline-block ${className}`}>
      {src ? (
        <img 
          src={src} 
          alt={name} 
          className={`${sizes[size]} rounded-full object-cover ring-2 ring-white`}
        />
      ) : (
        <div className={`
          ${sizes[size]} 
          rounded-full 
          bg-gradient-to-br from-primary-400 to-primary-600 
          flex items-center justify-center 
          font-bold text-white
          ring-2 ring-white
        `}>
          {initials}
        </div>
      )}
      {status && (
        <span className={`
          absolute bottom-0 right-0 
          w-3 h-3 rounded-full 
          ${statusColors[status]} 
          ring-2 ring-white
        `} />
      )}
    </div>
  );
};

// ================================
// LOADING COMPONENTS
// ================================

export const Skeleton = ({ className = '', variant = 'text' }) => {
  const variants = {
    text: 'h-4 rounded',
    title: 'h-8 rounded w-1/3',
    avatar: 'w-12 h-12 rounded-full',
    thumbnail: 'w-20 h-20 rounded-lg',
    card: 'h-32 rounded-2xl',
    button: 'h-10 w-24 rounded-xl',
  };

  return (
    <div 
      className={`
        bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200
        animate-shimmer bg-[length:200%_100%]
        ${variants[variant]}
        ${className}
      `}
    />
  );
};

export const Spinner = ({ size = 'md', className = '' }) => {
  const sizes = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16',
  };

  return (
    <div className={`${sizes[size]} ${className}`}>
      <svg className="animate-spin text-primary-600" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
      </svg>
    </div>
  );
};

// ================================
// PROGRESS COMPONENTS
// ================================

export const Progress = ({ value = 0, max = 100, color = 'primary', showLabel = false, className = '' }) => {
  const percentage = Math.min(100, Math.max(0, (value / max) * 100));
  
  const colors = {
    primary: 'bg-primary-600',
    secondary: 'bg-secondary-600',
    success: 'bg-green-500',
    warning: 'bg-amber-500',
    danger: 'bg-danger-500',
  };

  return (
    <div className={className}>
      <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
        <div 
          className={`h-full ${colors[color]} rounded-full transition-all duration-500 ease-out`}
          style={{ width: `${percentage}%` }}
        />
      </div>
      {showLabel && (
        <p className="text-sm text-gray-600 mt-1">{Math.round(percentage)}%</p>
      )}
    </div>
  );
};

// ================================
// TOOLTIP COMPONENT
// ================================

export const Tooltip = ({ children, content, position = 'top' }) => {
  const positions = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    left: 'right-full top-1/2 -translate-y-1/2 mr-2',
    right: 'left-full top-1/2 -translate-y-1/2 ml-2',
  };

  return (
    <div className="relative group inline-block">
      {children}
      <div className={`
        absolute ${positions[position]}
        px-3 py-1.5 rounded-lg
        bg-gray-900 text-white text-sm
        opacity-0 group-hover:opacity-100
        pointer-events-none
        transition-opacity duration-200
        whitespace-nowrap z-50
      `}>
        {content}
      </div>
    </div>
  );
};

// ================================
// EMPTY STATE COMPONENT
// ================================

export const EmptyState = ({ 
  icon, 
  title, 
  description, 
  action,
  className = '' 
}) => (
  <div className={`text-center py-12 ${className}`}>
    {icon && (
      <div className="mx-auto w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center text-gray-400 mb-4">
        {icon}
      </div>
    )}
    <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
    {description && (
      <p className="text-gray-500 mb-6 max-w-sm mx-auto">{description}</p>
    )}
    {action}
  </div>
);

// ================================
// DIVIDER COMPONENT
// ================================

export const Divider = ({ label, className = '' }) => (
  <div className={`relative ${className}`}>
    <div className="absolute inset-0 flex items-center">
      <div className="w-full border-t border-gray-200" />
    </div>
    {label && (
      <div className="relative flex justify-center">
        <span className="bg-white px-4 text-sm text-gray-500">{label}</span>
      </div>
    )}
  </div>
);

// ================================
// MODAL COMPONENT
// ================================

export const Modal = ({ 
  isOpen, 
  onClose, 
  title, 
  children, 
  size = 'md',
  showCloseButton = true,
  className = '' 
}) => {
  if (!isOpen) return null;

  const sizeClasses = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
    full: 'max-w-4xl',
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
      
      {/* Modal Content */}
      <div 
        className={`
          relative bg-white rounded-2xl shadow-2xl w-full
          ${sizeClasses[size] || sizeClasses.md}
          max-h-[90vh] overflow-hidden
          animate-fade-in
          ${className}
        `}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        {(title || showCloseButton) && (
          <div className="flex items-center justify-between p-4 border-b border-gray-200">
            {title && (
              <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
            )}
            {showCloseButton && (
              <button
                onClick={onClose}
                className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        )}
        
        {/* Body */}
        <div className="p-4 overflow-y-auto max-h-[calc(90vh-120px)]">
          {children}
        </div>
      </div>
    </div>
  );
};

export default {
  Card,
  GlassCard,
  GradientCard,
  StatCard,
  Button,
  IconButton,
  Input,
  Select,
  Badge,
  Avatar,
  Skeleton,
  Spinner,
  Progress,
  Tooltip,
  EmptyState,
  Divider,
  Modal,
};
