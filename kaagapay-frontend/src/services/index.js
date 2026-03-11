import api from './api';

export const authService = {
  register: (userData) => api.post('/auth/register', userData),
  login: (credentials) => api.post('/auth/login', credentials),
  logout: () => api.post('/auth/logout'),
  logoutAll: () => api.post('/auth/logout-all'),
  getCurrentUser: () => api.get('/auth/me'),
  refreshToken: () => api.post('/auth/refresh'),
  updateAccessibilitySettings: (settings) => api.put('/auth/accessibility-settings', settings),
  changePassword: (data) => api.put('/auth/change-password', data),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (data) => api.post('/auth/reset-password', data),
};

export const userService = {
  getAll: (params) => api.get('/users', { params }),
  getById: (id) => api.get(`/users/${id}`),
  getMe: () => api.get('/users/me'),
  updateMe: (userData) => api.put('/users/me', userData),
  update: (id, userData) => api.put(`/users/${id}`, userData),
  delete: (id) => api.delete(`/users/${id}`),
  toggleActive: (id) => api.patch(`/users/${id}/toggle-active`),
  updateRole: (id, role) => api.patch(`/users/${id}/update-role`, { role }),
};

export const appointmentService = {
  getAll: (params) => api.get('/appointments', { params }),
  getById: (id) => api.get(`/appointments/${id}`),
  create: (data) => api.post('/appointments', data),
  update: (id, data) => api.put(`/appointments/${id}`, data),
  cancel: (id) => api.post(`/appointments/${id}/cancel`),
  delete: (id) => api.delete(`/appointments/${id}`),
};

export const recordService = {
  getAll: (params) => api.get('/records', { params }),
  getById: (id) => api.get(`/records/${id}`),
  create: (data) => api.post('/records', data),
  update: (id, data) => api.put(`/records/${id}`, data),
  submit: (id) => api.post(`/records/${id}/submit`),
  approve: (id) => api.post(`/records/${id}/approve`),
  reject: (id, reason) => api.post(`/records/${id}/reject`, { reason }),
  delete: (id) => api.delete(`/records/${id}`),
};

export const queueService = {
  getQueues: (params) => api.get('/queues', { params }),
  addToQueue: (data) => api.post('/queues', data),
  getNextQueueNumber: (params) => api.post('/queues/next-number', params),
  updateStatus: (id, status) => api.patch(`/queues/${id}/status`, { status }),
  deleteQueue: (id) => api.delete(`/queues/${id}`),
};

export const activityLogService = {
  getAll: (params) => api.get('/activity-logs', { params }),
  getMyLogs: (params) => api.get('/activity-logs/my-logs', { params }),
  getDashboardStats: () => api.get('/activity-logs/dashboard/stats'),
};

// Admin services
export const adminService = {
  getDashboard: () => api.get('/admin/dashboard'),
  getUsersSummary: (params) => api.get('/admin/users-summary', { params }),
  getSystemStats: () => api.get('/admin/system-stats'),
  getRecentActivity: (limit) => api.get('/admin/recent-activity', { params: { limit } }),
};

// Super Admin services
export const superAdminService = {
  getSystemConfig: () => api.get('/super-admin/system-config'),
  updateSystemConfig: (config) => api.put('/super-admin/system-config', config),
  createAdmin: (userData) => api.post('/super-admin/create-admin', userData),
  getAllAdmins: () => api.get('/super-admin/all-admins'),
  removeAdmin: (id) => api.delete(`/super-admin/remove-admin/${id}`),
};

// Notification services
export const notificationService = {
  getAll: (params) => api.get('/notifications', { params }),
  getUnreadCount: () => api.get('/notifications/unread-count'),
  getRecent: (limit = 10) => api.get('/notifications/recent', { params: { limit } }),
  getPreferences: () => api.get('/notifications/preferences'),
  updatePreferences: (prefs) => api.put('/notifications/preferences', prefs),
  markAsRead: (id) => api.post(`/notifications/${id}/read`),
  markAllAsRead: (category = null) => api.post('/notifications/mark-all-read', { category }),
  delete: (id) => api.delete(`/notifications/${id}`),
  clearRead: () => api.delete('/notifications/clear-read'),
  sendTest: () => api.post('/notifications/test'),
};

// ==========================================
// TELEMEDICINE MODULE SERVICES
// ==========================================

// Patient Profile services
export const patientProfileService = {
  // Get current user's patient profile
  getProfile: () => api.get('/patient-profile'),
  
  // Create or update patient profile
  saveProfile: (data) => api.post('/patient-profile', data),
  
  // Upload ID for verification
  uploadId: (formData) => api.post('/patient-profile/upload-id', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  
  // Search patients (staff only)
  search: (query) => api.get('/patient-profile/search', { params: { query } }),
  
  // Staff: Get pending verifications
  getPendingVerification: () => api.get('/patient-profiles/pending-verification'),
  
  // Staff: Get patient by user ID
  getByUserId: (userId) => api.get(`/patient-profiles/${userId}`),
  
  // Staff: Verify patient ID
  verifyId: (userId, data) => api.post(`/patient-profiles/${userId}/verify`, data),
  
  // Staff: Get barangay statistics
  getBarangayStats: () => api.get('/patient-profiles/barangay-stats'),
};

// Health Worker Profile services
export const healthWorkerProfileService = {
  // Get current health worker profile
  getProfile: () => api.get('/health-worker-profile'),
  
  // Create or update profile
  saveProfile: (data) => api.post('/health-worker-profile', data),
  
  // Upload digital signature
  uploadSignature: (formData) => api.post('/health-worker-profile/upload-signature', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  
  // Get own statistics
  getMyStats: () => api.get('/health-worker-profile/my-stats'),
  
  // Staff: Get all health workers
  getAll: (params) => api.get('/health-workers', { params }),
  
  // Staff: Get available doctors for telemedicine
  getAvailableDoctors: (rhu) => api.get('/health-workers/available-doctors', { params: { rhu } }),
  
  // Staff: Get available nurses for triage
  getAvailableNurses: (rhu) => api.get('/health-workers/available-nurses', { params: { rhu } }),
  
  // Staff: Update availability status
  updateAvailability: (userId, isAvailable) => 
    api.patch(`/health-workers/${userId}/availability`, { is_available_for_telemedicine: isAvailable }),
  
  // Admin: Verify health worker
  verify: (userId) => api.post(`/health-workers/${userId}/verify`),
};

// Consultation services (Telemedicine)
export const consultationService = {
  // Get consultations (filtered by role automatically)
  getAll: (params) => api.get('/consultations', { params }),
  
  // Create new consultation request
  create: (data) => api.post('/consultations', data),
  
  // Get consultation details
  getById: (id) => api.get(`/consultations/${id}`),
  
  // Get consultation messages
  getMessages: (id) => api.get(`/consultations/${id}/messages`),
  
  // Send message in consultation
  sendMessage: (id, message, attachment = null) => {
    if (attachment) {
      const formData = new FormData();
      formData.append('message', message);
      formData.append('attachment', attachment);
      formData.append('message_type', 'file');
      return api.post(`/consultations/${id}/messages`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    }
    return api.post(`/consultations/${id}/messages`, { message, message_type: 'text' });
  },
  
  // Cancel consultation
  cancel: (id, reason) => api.post(`/consultations/${id}/cancel`, { reason }),
  
  // Staff: Get pending consultations for triage
  getPending: () => api.get('/consultations/queue/pending'),
  
  // Staff: Get consultation statistics
  getStatistics: (rhu) => api.get('/consultations/statistics/overview', { params: { rhu } }),
  
  // Staff: Assign nurse for triage
  assignNurse: (id, nurseId = null) => api.post(`/consultations/${id}/assign-nurse`, { nurse_id: nurseId }),
  
  // Nurse: Complete triage
  completeTriage: (id, data) => api.post(`/consultations/${id}/complete-triage`, data),
  
  // Staff: Assign doctor
  assignDoctor: (id, doctorId) => api.post(`/consultations/${id}/assign-doctor`, { doctor_id: doctorId }),
  
  // Doctor: Start consultation
  start: (id) => api.post(`/consultations/${id}/start`),
  
  // Doctor: Complete consultation
  complete: (id, data) => api.post(`/consultations/${id}/complete`, data),
  
  // Staff: Submit consultation for MHO approval
  submitForMhoApproval: (id) => api.post(`/consultations/${id}/submit-for-mho-approval`),
  
  // Super Admin: Get pending MHO approvals
  getPendingMhoApproval: () => api.get('/consultations/queue/pending-mho-approval'),
  
  // Super Admin: Approve consultation
  mhoApprove: (id, notes = null) => api.post(`/consultations/${id}/mho-approve`, { approval_notes: notes }),
  
  // Super Admin: Reject consultation
  mhoReject: (id, reason) => api.post(`/consultations/${id}/mho-reject`, { rejection_reason: reason }),
};

// Prescription services (E-Reseta)
export const prescriptionService = {
  // Get prescriptions (patients see own, staff see all)
  getAll: (params) => api.get('/prescriptions', { params }),
  
  // Get prescription details
  getById: (id) => api.get(`/prescriptions/${id}`),
  
  // Download prescription PDF
  downloadPdf: (id) => api.get(`/prescriptions/${id}/download`),
  
  // Staff: Create prescription
  create: (data) => api.post('/prescriptions', data),
  
  // Staff: Update draft prescription
  update: (id, data) => api.put(`/prescriptions/${id}`, data),
  
  // Doctor: Issue prescription (make official)
  issue: (id) => api.post(`/prescriptions/${id}/issue`),
  
  // Staff: Mark as dispensed
  dispense: (id, data) => api.post(`/prescriptions/${id}/dispense`, data),
  
  // Doctor: Cancel prescription
  cancel: (id) => api.post(`/prescriptions/${id}/cancel`),
  
  // Staff: Upload handwritten prescription for OCR
  uploadHandwritten: (formData) => api.post('/prescriptions/upload-handwritten', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  
  // Staff: Get statistics
  getStatistics: (rhu) => api.get('/prescriptions/statistics/overview', { params: { rhu } }),
  
  // Staff: Submit prescription for MHO validation (Process 5.0)
  submitForValidation: (id) => api.post(`/prescriptions/${id}/submit-for-validation`),
  
  // Super Admin: Get pending validations
  getPendingValidation: () => api.get('/prescriptions/queue/pending-validation'),
  
  // Super Admin: Validate prescription
  validate: (id, notes = null) => api.post(`/prescriptions/${id}/validate`, { validation_notes: notes }),
  
  // Super Admin: Reject prescription
  reject: (id, reason) => api.post(`/prescriptions/${id}/reject`, { rejection_reason: reason }),
};

// Announcement services
export const announcementService = {
  // Get published announcements
  getAll: (params) => api.get('/announcements', { params }),
  
  // Get featured announcements (for homepage)
  getFeatured: (rhu) => api.get('/announcements/featured', { params: { rhu } }),
  
  // Get announcement details
  getById: (id) => api.get(`/announcements/${id}`),
  
  // Staff: Create announcement
  create: (data) => api.post('/announcements', data),
  
  // Staff: Update announcement
  update: (id, data) => api.put(`/announcements/${id}`, data),
  
  // Staff: Submit for approval
  submitForApproval: (id) => api.post(`/announcements/${id}/submit-for-approval`),
  
  // Staff: Upload image
  uploadImage: (formData) => api.post('/announcements/upload-image', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  
  // Staff: Get statistics
  getStatistics: (rhu) => api.get('/announcements/statistics/overview', { params: { rhu } }),
  
  // Admin: Get pending approvals
  getPendingApprovals: () => api.get('/announcements/queue/pending-approvals'),
  
  // Admin: Approve announcement
  approve: (id) => api.post(`/announcements/${id}/approve`),
  
  // Admin: Reject announcement
  reject: (id, reason) => api.post(`/announcements/${id}/reject`, { reason }),
  
  // Admin: Publish announcement
  publish: (id) => api.post(`/announcements/${id}/publish`),
  
  // Admin: Archive announcement
  archive: (id) => api.post(`/announcements/${id}/archive`),
  
  // Admin: Delete announcement
  delete: (id) => api.delete(`/announcements/${id}`),
};

// ==========================================
// INVENTORY MODULE SERVICES
// ==========================================

export const inventoryService = {
  // Get all inventory items with filters
  getAll: (params) => api.get('/inventory', { params }),
  
  // Get inventory item by ID
  getById: (id) => api.get(`/inventory/${id}`),
  
  // Create new inventory item
  create: (data) => api.post('/inventory', data),
  
  // Update inventory item
  update: (id, data) => api.put(`/inventory/${id}`, data),
  
  // Delete inventory item
  delete: (id) => api.delete(`/inventory/${id}`),
  
  // Add stock to item
  addStock: (id, data) => api.post(`/inventory/${id}/add-stock`, data),
  
  // Deduct stock from item
  deductStock: (id, data) => api.post(`/inventory/${id}/deduct-stock`, data),
  
  // Get stock history
  getStockHistory: (id) => api.get(`/inventory/${id}/stock-history`),
  
  // Get low stock items
  getLowStock: (params) => api.get('/inventory/alerts/low-stock', { params }),
  
  // Get expiring items
  getExpiring: (days = 30) => api.get('/inventory/alerts/expiring', { params: { days } }),
  
  // Get inventory statistics
  getStatistics: (rhu) => api.get('/inventory/statistics/overview', { params: { rhu } }),
  
  // Export inventory report
  exportReport: (params) => api.get('/inventory/reports/export', { params, responseType: 'blob' }),
};

// ==========================================
// MEDICINE INVENTORY MODULE SERVICES
// ==========================================

export const medicineService = {
  // Get all medicines with filters
  getAll: (params) => api.get('/medicines', { params }),
  
  // Get medicine by ID
  getById: (id) => api.get(`/medicines/${id}`),
  
  // Create new medicine
  create: (data) => api.post('/medicines', data),
  
  // Update medicine
  update: (id, data) => api.put(`/medicines/${id}`, data),
  
  // Delete medicine (admin only)
  delete: (id) => api.delete(`/medicines/${id}`),
  
  // Add stock to medicine
  addStock: (id, data) => api.post(`/medicines/${id}/add-stock`, data),
  
  // Remove stock from medicine
  removeStock: (id, data) => api.post(`/medicines/${id}/remove-stock`, data),
  
  // Get medicine transactions
  getTransactions: (id, params) => api.get(`/medicines/${id}/transactions`, { params }),
  
  // Get inventory statistics
  getStatistics: (rhu) => api.get('/medicines/statistics', { params: { rhu } }),
  
  // Get low stock alerts
  getLowStockAlerts: () => api.get('/medicines/low-stock-alerts'),
  
  // Get expiring medicine alerts
  getExpiringAlerts: () => api.get('/medicines/expiring-alerts'),
  
  // Search medicines (autocomplete)
  search: (query) => api.get('/medicines/search', { params: { q: query } }),
};

// ==========================================
// VIDEO CALL / TELEMEDICINE SERVICES
// ==========================================

export const videoCallService = {
  // Get video calls for a consultation
  getByConsultation: (consultationId) => api.get(`/consultations/${consultationId}/video-calls`),
  
  // Initiate a video call
  initiate: (consultationId, callType = 'video') => 
    api.post(`/consultations/${consultationId}/video-calls/initiate`, { call_type: callType }),
  
  // Join a video call
  join: (callId) => api.post(`/video-calls/${callId}/join`),
  
  // Leave a video call
  leave: (callId) => api.post(`/video-calls/${callId}/leave`),
  
  // End a video call
  end: (callId) => api.post(`/video-calls/${callId}/end`),
  
  // Decline a video call
  decline: (callId) => api.post(`/video-calls/${callId}/decline`),
  
  // Get call status
  getStatus: (callId) => api.get(`/video-calls/${callId}/status`),
  
  // Get call history
  getHistory: (params) => api.get('/video-calls/history', { params }),
  
  // Get active calls (staff only)
  getActiveCalls: () => api.get('/video-calls/active'),
  
  // Get video call statistics (staff only)
  getStatistics: (params) => api.get('/video-calls/statistics', { params }),
};
// ==========================================
// RHU HEALTH SERVICES - NEW MODULES
// ==========================================

// Vital Signs Service
export const vitalSignsService = {
  // Get all vital signs records
  getAll: (params) => api.get('/vital-signs', { params }),
  
  // Get vital signs by ID
  getById: (id) => api.get(`/vital-signs/${id}`),
  
  // Create vital signs record
  create: (data) => api.post('/vital-signs', data),
  
  // Update vital signs record
  update: (id, data) => api.put(`/vital-signs/${id}`, data),
  
  // Delete vital signs record
  delete: (id) => api.delete(`/vital-signs/${id}`),
  
  // Get patient vital signs history
  getPatientHistory: (patientId, params) => 
    api.get(`/vital-signs/patient/${patientId}/history`, { params }),
  
  // Get latest vital signs for patient
  getLatest: (patientId) => api.get(`/vital-signs/patient/${patientId}/latest`),
  
  // Get vital signs statistics
  getStatistics: (params) => api.get('/vital-signs/statistics', { params }),
};

// Immunization Service
export const immunizationService = {
  // Get all immunization records
  getAll: (params) => api.get('/immunizations', { params }),
  
  // Get immunization by ID
  getById: (id) => api.get(`/immunizations/${id}`),
  
  // Create immunization record
  create: (data) => api.post('/immunizations', data),
  
  // Update immunization record
  update: (id, data) => api.put(`/immunizations/${id}`, data),
  
  // Delete immunization record
  delete: (id) => api.delete(`/immunizations/${id}`),
  
  // Get patient immunization history
  getPatientHistory: (patientId) => api.get(`/immunizations/patient/${patientId}/history`),
  
  // Get immunization schedule
  getSchedule: (patientId) => api.get(`/immunizations/patient/${patientId}/schedule`),
  
  // Get overdue immunizations
  getOverdue: (params) => api.get('/immunizations/overdue', { params }),
  
  // Get immunization statistics
  getStatistics: (params) => api.get('/immunizations/statistics', { params }),
};

// Prenatal/Maternal Health Service
export const prenatalService = {
  // Get all prenatal records
  getAll: (params) => api.get('/prenatal', { params }),
  
  // Get prenatal record by ID
  getById: (id) => api.get(`/prenatal/${id}`),
  
  // Create prenatal record
  create: (data) => api.post('/prenatal', data),
  
  // Update prenatal record
  update: (id, data) => api.put(`/prenatal/${id}`, data),
  
  // Delete prenatal record
  delete: (id) => api.delete(`/prenatal/${id}`),
  
  // Get prenatal visits for a record
  getVisits: (prenatalId) => api.get(`/prenatal/${prenatalId}/visits`),
  
  // Add prenatal visit
  addVisit: (prenatalId, data) => api.post(`/prenatal/${prenatalId}/visits`, data),
  
  // Update prenatal visit
  updateVisit: (prenatalId, visitId, data) => 
    api.put(`/prenatal/${prenatalId}/visits/${visitId}`, data),
  
  // Delete prenatal visit
  deleteVisit: (prenatalId, visitId) => 
    api.delete(`/prenatal/${prenatalId}/visits/${visitId}`),
  
  // Get high-risk pregnancies
  getHighRisk: (params) => api.get('/prenatal/high-risk', { params }),
  
  // Get upcoming deliveries
  getUpcomingDeliveries: (params) => api.get('/prenatal/upcoming-deliveries', { params }),
  
  // Get prenatal statistics
  getStatistics: (params) => api.get('/prenatal/statistics', { params }),
};

// Family Planning Service
export const familyPlanningService = {
  // Get all family planning records
  getAll: (params) => api.get('/family-planning', { params }),
  
  // Get family planning record by ID
  getById: (id) => api.get(`/family-planning/${id}`),
  
  // Create family planning record
  create: (data) => api.post('/family-planning', data),
  
  // Update family planning record
  update: (id, data) => api.put(`/family-planning/${id}`, data),
  
  // Delete family planning record
  delete: (id) => api.delete(`/family-planning/${id}`),
  
  // Get family planning services for a record
  getServices: (recordId) => api.get(`/family-planning/${recordId}/services`),
  
  // Add service/resupply
  addService: (recordId, data) => api.post(`/family-planning/${recordId}/services`, data),
  
  // Get due for resupply
  getDueForResupply: (params) => api.get('/family-planning/due-resupply', { params }),
  
  // Get statistics by method
  getStatistics: (params) => api.get('/family-planning/statistics', { params }),
};

// Referral Service
export const referralService = {
  // Get all referrals
  getAll: (params) => api.get('/referrals', { params }),
  
  // Get referral by ID
  getById: (id) => api.get(`/referrals/${id}`),
  
  // Create referral
  create: (data) => api.post('/referrals', data),
  
  // Update referral
  update: (id, data) => api.put(`/referrals/${id}`, data),
  
  // Delete referral
  delete: (id) => api.delete(`/referrals/${id}`),
  
  // Approve referral (MHO)
  approve: (id, data) => api.post(`/referrals/${id}/approve`, data),
  
  // Update referral status
  updateStatus: (id, data) => api.patch(`/referrals/${id}/status`, data),
  
  // Download referral PDF
  downloadPdf: (id) => api.get(`/referrals/${id}/download`, { responseType: 'blob' }),
  
  // Get referral statistics
  getStatistics: (params) => api.get('/referrals/statistics', { params }),
};

// Medical Certificate Service
export const medicalCertificateService = {
  // Get all certificates
  getAll: (params) => api.get('/certificates', { params }),
  
  // Get certificate by ID
  getById: (id) => api.get(`/certificates/${id}`),
  
  // Create certificate
  create: (data) => api.post('/certificates', data),
  
  // Update certificate
  update: (id, data) => api.put(`/certificates/${id}`, data),
  
  // Delete certificate
  delete: (id) => api.delete(`/certificates/${id}`),
  
  // Submit for MHO approval
  submitForApproval: (id) => api.post(`/certificates/${id}/submit`),
  
  // Approve certificate (MHO)
  approve: (id, data) => api.post(`/certificates/${id}/approve`, data),
  
  // Reject certificate (MHO)
  reject: (id, data) => api.post(`/certificates/${id}/reject`, data),
  
  // Issue certificate
  issue: (id) => api.post(`/certificates/${id}/issue`),
  
  // Download certificate PDF
  downloadPdf: (id) => api.get(`/certificates/${id}/download`, { responseType: 'blob' }),
  
  // Get certificate statistics
  getStatistics: (params) => api.get('/certificates/statistics', { params }),
};

// Reports Service
export const reportService = {
  // Generate daily report
  getDailyReport: (date) => api.get('/reports/daily', { params: { date } }),
  
  // Generate monthly report
  getMonthlyReport: (year, month) => 
    api.get('/reports/monthly', { params: { year, month } }),
  
  // Get morbidity report
  getMorbidityReport: (params) => api.get('/reports/morbidity', { params }),
  
  // Get demographic statistics
  getDemographics: (params) => api.get('/reports/demographics', { params }),
  
  // Get immunization coverage report
  getImmunizationCoverage: (params) => api.get('/reports/immunization-coverage', { params }),
  
  // Get maternal health report
  getMaternalHealthReport: (params) => api.get('/reports/maternal-health', { params }),
  
  // Get family planning report
  getFamilyPlanningReport: (params) => api.get('/reports/family-planning', { params }),
  
  // Export report as PDF
  exportPdf: (type, params) => 
    api.get(`/reports/${type}/export/pdf`, { params, responseType: 'blob' }),
  
  // Export report as Excel
  exportExcel: (type, params) => 
    api.get(`/reports/${type}/export/excel`, { params, responseType: 'blob' }),
};