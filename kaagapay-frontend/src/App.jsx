import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { WebSocketProvider } from './context/WebSocketContext';
import { AccessibilityProvider } from './context/AccessibilityContext';
import { ProtectedRoute, AdminRoute, StaffRoute, SuperAdminRoute } from './components/ProtectedRoute';
import PublicRoute from './components/PublicRoute';
import { MainLayout } from './components/Layout';
import { ToastProvider } from './components/ui/Toast';
import AIChatbot from './components/AIChatbot';

// Pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import Dashboard from './pages/Dashboard';
import AppointmentsPage from './pages/AppointmentsPage';
import RecordsPage from './pages/RecordsPage';
import UsersPage from './pages/UsersPage';
import ActivityLogPage from './pages/ActivityLogPage';
import ProfilePage from './pages/ProfilePage';
import AdminDashboard from './pages/AdminDashboard';
import SettingsPage from './pages/SettingsPage';
import EventsPage from './pages/EventsPage';
import EventsManagementPage from './pages/EventsManagementPage';
import NotificationsPage from './pages/NotificationsPage';
import QueuePage from './pages/QueuePage';
import ConsultationsPage from './pages/ConsultationsPage';
import PrescriptionsPage from './pages/PrescriptionsPage';
import AnnouncementsPage from './pages/AnnouncementsPage';
import InventoryPage from './pages/InventoryPage';
import MhoApprovalsPage from './pages/MhoApprovalsPage';
import MedicinePage from './pages/MedicinePage';
import VitalSignsPage from './pages/VitalSignsPage';
import ImmunizationPage from './pages/ImmunizationPage';
import MaternalHealthPage from './pages/MaternalHealthPage';
import FamilyPlanningPage from './pages/FamilyPlanningPage';
import ReferralsPage from './pages/ReferralsPage';
import MedicalCertificatesPage from './pages/MedicalCertificatesPage';
import ReportsPage from './pages/ReportsPage';

function App() {
  return (
    <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <ToastProvider>
        <AccessibilityProvider>
          <AuthProvider>
            <WebSocketProvider>
              {/* Skip to main content link for accessibility */}
              <a 
                href="#main-content" 
                className="skip-link"
                tabIndex={0}
              >
                Skip to main content
              </a>
            
              <Routes>
            {/* Landing Page */}
            <Route path="/" element={<LandingPage />} />
            
            {/* Public Routes */}
            <Route
              path="/login"
              element={
                <PublicRoute>
                  <LoginPage />
                </PublicRoute>
              }
            />
            <Route
              path="/register"
              element={
                <PublicRoute>
                  <RegisterPage />
                </PublicRoute>
              }
            />
            <Route
              path="/forgot-password"
              element={
                <PublicRoute>
                  <ForgotPasswordPage />
                </PublicRoute>
              }
            />

            {/* Protected Routes - All Users */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <Dashboard />
                  </MainLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/appointments"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <AppointmentsPage />
                  </MainLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/records"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <RecordsPage />
                  </MainLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <ProfilePage />
                  </MainLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <SettingsPage />
                  </MainLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/notifications"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <NotificationsPage />
                  </MainLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/events"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <EventsPage />
                  </MainLayout>
                </ProtectedRoute>
              }
            />

            {/* Queue - Accessible to all users */}
            <Route
              path="/queue"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <QueuePage />
                  </MainLayout>
                </ProtectedRoute>
              }
            />

            {/* Staff and Admin Routes */}
            <Route
              path="/consultations"
              element={
                <StaffRoute>
                  <MainLayout>
                    <ConsultationsPage />
                  </MainLayout>
                </StaffRoute>
              }
            />
            <Route
              path="/prescriptions"
              element={
                <StaffRoute>
                  <MainLayout>
                    <PrescriptionsPage />
                  </MainLayout>
                </StaffRoute>
              }
            />
            <Route
              path="/announcements"
              element={
                <StaffRoute>
                  <MainLayout>
                    <AnnouncementsPage />
                  </MainLayout>
                </StaffRoute>
              }
            />
            <Route
              path="/inventory"
              element={
                <StaffRoute>
                  <MainLayout>
                    <InventoryPage />
                  </MainLayout>
                </StaffRoute>
              }
            />
            <Route
              path="/medicines"
              element={
                <StaffRoute>
                  <MainLayout>
                    <MedicinePage />
                  </MainLayout>
                </StaffRoute>
              }
            />
            <Route
              path="/vital-signs"
              element={
                <StaffRoute>
                  <MainLayout>
                    <VitalSignsPage />
                  </MainLayout>
                </StaffRoute>
              }
            />
            <Route
              path="/immunizations"
              element={
                <StaffRoute>
                  <MainLayout>
                    <ImmunizationPage />
                  </MainLayout>
                </StaffRoute>
              }
            />
            <Route
              path="/maternal-health"
              element={
                <StaffRoute>
                  <MainLayout>
                    <MaternalHealthPage />
                  </MainLayout>
                </StaffRoute>
              }
            />
            <Route
              path="/family-planning"
              element={
                <StaffRoute>
                  <MainLayout>
                    <FamilyPlanningPage />
                  </MainLayout>
                </StaffRoute>
              }
            />
            <Route
              path="/referrals"
              element={
                <StaffRoute>
                  <MainLayout>
                    <ReferralsPage />
                  </MainLayout>
                </StaffRoute>
              }
            />
            <Route
              path="/medical-certificates"
              element={
                <StaffRoute>
                  <MainLayout>
                    <MedicalCertificatesPage />
                  </MainLayout>
                </StaffRoute>
              }
            />
            <Route
              path="/reports"
              element={
                <StaffRoute>
                  <MainLayout>
                    <ReportsPage />
                  </MainLayout>
                </StaffRoute>
              }
            />
            <Route
              path="/events/manage"
              element={
                <StaffRoute>
                  <MainLayout>
                    <EventsManagementPage />
                  </MainLayout>
                </StaffRoute>
              }
            />
            <Route
              path="/users"
              element={
                <StaffRoute>
                  <MainLayout>
                    <UsersPage />
                  </MainLayout>
                </StaffRoute>
              }
            />
            <Route
              path="/activity-log"
              element={
                <StaffRoute>
                  <MainLayout>
                    <ActivityLogPage />
                  </MainLayout>
                </StaffRoute>
              }
            />

            {/* Admin Routes */}
            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <MainLayout>
                    <AdminDashboard />
                  </MainLayout>
                </AdminRoute>
              }
            />
            <Route
              path="/admin/*"
              element={
                <AdminRoute>
                  <MainLayout>
                    <AdminDashboard />
                  </MainLayout>
                </AdminRoute>
              }
            />

            {/* Super Admin Routes */}
            <Route
              path="/mho-approvals"
              element={
                <SuperAdminRoute>
                  <MainLayout>
                    <MhoApprovalsPage />
                  </MainLayout>
                </SuperAdminRoute>
              }
            />

            {/* Redirect */}
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
          
          {/* AI Chatbot - Available on all pages */}
          <AIChatbot />
        </WebSocketProvider>
      </AuthProvider>
    </AccessibilityProvider>
  </ToastProvider>
  </Router>
  );
}

export default App;
