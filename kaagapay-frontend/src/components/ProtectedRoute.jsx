import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Loading component for better UX
const LoadingScreen = () => (
  <div className="flex flex-col justify-center items-center h-screen bg-gray-50 dark:bg-gray-900">
    <div className="w-16 h-16 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin mb-4" />
    <p className="text-xl text-gray-600 dark:text-gray-300 font-medium">Loading...</p>
    <p className="text-lg text-gray-500 dark:text-gray-400 mt-2">Please wait while we prepare your view</p>
  </div>
);

// Role hierarchy levels
const ROLE_LEVELS = {
  super_admin: 4,
  admin: 3,
  staff: 2,
  user: 1,
};

// Check if user has minimum required role level
const hasMinimumRole = (userRole, requiredRole) => {
  const userLevel = ROLE_LEVELS[userRole] || 0;
  const requiredLevel = ROLE_LEVELS[requiredRole] || 0;
  return userLevel >= requiredLevel;
};

export const ProtectedRoute = ({ children, requiredRole, allowedRoles }) => {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Check specific role requirement
  if (requiredRole && !hasMinimumRole(user?.role, requiredRole)) {
    return <Navigate to="/dashboard" replace />;
  }

  // Check allowed roles array
  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

// Super Admin only route
export const SuperAdminRoute = ({ children }) => {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (user?.role !== 'super_admin') {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

// Admin or Super Admin route
export const AdminRoute = ({ children }) => {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const isAdminOrSuper = user?.role === 'admin' || user?.role === 'super_admin';
  
  if (!isAdminOrSuper) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

// Staff, Admin, or Super Admin route
export const StaffRoute = ({ children }) => {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const hasAccess = hasMinimumRole(user?.role, 'staff');
  
  if (!hasAccess) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

export default ProtectedRoute;
