<?php

use App\Http\Controllers\API\AuthController;
use App\Http\Controllers\API\UserController;
use App\Http\Controllers\API\AppointmentController;
use App\Http\Controllers\API\RecordController;
use App\Http\Controllers\API\QueueController;
use App\Http\Controllers\API\ActivityLogController;
use App\Http\Controllers\API\AdminController;
use App\Http\Controllers\API\EventController;
use App\Http\Controllers\API\EventRegistrationController;
use App\Http\Controllers\API\NotificationController;
use App\Http\Controllers\API\PatientProfileController;
use App\Http\Controllers\API\HealthWorkerProfileController;
use App\Http\Controllers\API\ConsultationController;
use App\Http\Controllers\API\PrescriptionController;
use App\Http\Controllers\API\AnnouncementController;
use App\Http\Controllers\API\ScreeningController;
use App\Http\Controllers\API\MedicineController;
use App\Http\Controllers\API\VideoCallController;
use App\Http\Controllers\API\PrivacyController;
use App\Http\Controllers\API\CrossRhuAccessController;
use App\Http\Controllers\API\VitalSignsController;
use App\Http\Controllers\API\ImmunizationController;
use App\Http\Controllers\API\PrenatalController;
use App\Http\Controllers\API\FamilyPlanningController;
use App\Http\Controllers\API\ReferralController;
use App\Http\Controllers\API\MedicalCertificateController;
use App\Http\Controllers\API\ReportController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Here is where you can register API routes for your application.
|
*/

// Public Routes with rate limiting for security
Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:5,1');
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1');
    Route::post('/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:3,1');
    Route::post('/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:3,1');
    Route::post('/verify-email/{id}/{hash}', [AuthController::class, 'verifyEmail']);
});

// Public Screening Routes (before registration)
Route::prefix('screening')->group(function () {
    Route::post('/submit', [ScreeningController::class, 'submit'])->middleware('throttle:10,1');
});

// Public Privacy Notice (for registration page)
Route::get('/privacy/notice', [PrivacyController::class, 'getPrivacyNotice']);

// Protected Routes
Route::middleware('auth:sanctum')->group(function () {
    // Auth Routes
    Route::prefix('auth')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/refresh', [AuthController::class, 'refresh']);
        Route::put('/accessibility-settings', [AuthController::class, 'updateAccessibilitySettings']);
        Route::put('/change-password', [AuthController::class, 'changePassword']);
        Route::post('/logout-all', [AuthController::class, 'logoutAll']);
    });

    // User Routes (self-management)
    Route::prefix('users')->group(function () {
        Route::get('/me', [UserController::class, 'me']);
        Route::put('/me', [UserController::class, 'updateSelf']);
    });

    // Staff and Admin user management routes
    Route::middleware('role.minimum:staff')->prefix('users')->group(function () {
        Route::get('/', [UserController::class, 'index']);
        Route::get('/{user}', [UserController::class, 'show']);
    });

    // Admin-only user management
    Route::middleware('role.minimum:admin')->prefix('users')->group(function () {
        Route::put('/{user}', [UserController::class, 'update']);
        Route::delete('/{user}', [UserController::class, 'destroy']);
        Route::patch('/{user}/toggle-active', [UserController::class, 'toggleActive']);
        Route::patch('/{user}/update-role', [UserController::class, 'updateRole']);
    });

    // Appointment Routes
    Route::prefix('appointments')->group(function () {
        Route::get('/', [AppointmentController::class, 'index']);
        Route::post('/', [AppointmentController::class, 'store']);
        Route::get('/{appointment}', [AppointmentController::class, 'show']);
        Route::put('/{appointment}', [AppointmentController::class, 'update']);
        Route::post('/{appointment}/cancel', [AppointmentController::class, 'cancel']);
        Route::delete('/{appointment}', [AppointmentController::class, 'destroy']);
    });

    // Record Routes
    Route::prefix('records')->group(function () {
        Route::get('/', [RecordController::class, 'index']);
        Route::post('/', [RecordController::class, 'store']);
        Route::get('/{record}', [RecordController::class, 'show']);
        Route::put('/{record}', [RecordController::class, 'update']);
        Route::post('/{record}/submit', [RecordController::class, 'submit']);
        Route::post('/{record}/approve', [RecordController::class, 'approve']);
        Route::post('/{record}/reject', [RecordController::class, 'reject']);
        Route::delete('/{record}', [RecordController::class, 'destroy']);
    });

    // Queue Routes
    Route::prefix('queues')->group(function () {
        Route::get('/', [QueueController::class, 'index']);
        Route::post('/next-number', [QueueController::class, 'getNextQueueNumber']);
        Route::patch('/{queue}/status', [QueueController::class, 'updateStatus']);
    });

    // Activity Logs (Staff and above)
    Route::middleware('role.minimum:staff')->prefix('activity-logs')->group(function () {
        Route::get('/', [ActivityLogController::class, 'index']);
        Route::get('/my-logs', [ActivityLogController::class, 'myLogs']);
        Route::get('/{log}', [ActivityLogController::class, 'show']);
        Route::get('/dashboard/stats', [ActivityLogController::class, 'getDashboardStats']);
    });

    // Privacy & Consent Routes (Data Privacy Act RA 10173 Compliance)
    Route::prefix('privacy')->group(function () {
        Route::get('/my-consents', [PrivacyController::class, 'getMyConsents']);
        Route::post('/consent', [PrivacyController::class, 'grantConsent']);
        Route::post('/revoke-consent', [PrivacyController::class, 'revokeConsent']);
        Route::get('/my-access-logs', [PrivacyController::class, 'getMyAccessLogs']);
    });

    // PHI Access Logs (Staff and above)
    Route::middleware('role.minimum:staff')->prefix('phi-logs')->group(function () {
        Route::get('/', [PrivacyController::class, 'getAllAccessLogs']);
        Route::get('/statistics', [PrivacyController::class, 'getAccessStatistics']);
    });

    // Cross-RHU Access Control
    Route::prefix('cross-rhu-access')->group(function () {
        // Staff routes - request and view their own
        Route::get('/my-requests', [CrossRhuAccessController::class, 'myRequests']);
        Route::get('/my-active-access', [CrossRhuAccessController::class, 'myActiveAccess']);
        Route::post('/request', [CrossRhuAccessController::class, 'requestAccess']);
        Route::get('/check/{patientId}', [CrossRhuAccessController::class, 'checkAccess']);
    });

    // Cross-RHU Access Management (Admin and above)
    Route::middleware('role.minimum:admin')->prefix('cross-rhu-access')->group(function () {
        Route::get('/pending', [CrossRhuAccessController::class, 'pendingRequests']);
        Route::get('/all', [CrossRhuAccessController::class, 'allRequests']);
        Route::post('/{id}/approve', [CrossRhuAccessController::class, 'approveRequest']);
        Route::post('/{id}/deny', [CrossRhuAccessController::class, 'denyRequest']);
        Route::post('/{id}/revoke', [CrossRhuAccessController::class, 'revokeAccess']);
        Route::get('/statistics', [CrossRhuAccessController::class, 'statistics']);
    });

    // Admin Dashboard & System Management
    Route::middleware('role.minimum:admin')->prefix('admin')->group(function () {
        Route::get('/dashboard', [AdminController::class, 'dashboard']);
        Route::get('/users-summary', [AdminController::class, 'usersSummary']);
        Route::get('/system-stats', [AdminController::class, 'systemStats']);
        Route::get('/recent-activity', [AdminController::class, 'recentActivity']);
    });

    // Super Admin Only Routes
    Route::middleware('role:super_admin')->prefix('super-admin')->group(function () {
        Route::get('/system-config', [AdminController::class, 'getSystemConfig']);
        Route::put('/system-config', [AdminController::class, 'updateSystemConfig']);
        Route::post('/create-admin', [AdminController::class, 'createAdmin']);
        Route::get('/all-admins', [AdminController::class, 'getAllAdmins']);
        Route::delete('/remove-admin/{user}', [AdminController::class, 'removeAdmin']);
    });

    // Event Routes (Process 3.1 - 3.6)
    Route::prefix('events')->group(function () {
        // Public routes (authenticated users can view approved events)
        Route::get('/', [EventController::class, 'index']);
        Route::get('/{event}', [EventController::class, 'show']);

        // User registration routes
        Route::get('/{event}/registration-form', [EventRegistrationController::class, 'getRegistrationForm']);
        Route::post('/{event}/register', [EventRegistrationController::class, 'register']);
        Route::get('/{event}/my-ticket', [EventRegistrationController::class, 'viewQueueTicket']);
        Route::post('/{event}/cancel-registration', [EventRegistrationController::class, 'cancel']);
    });

    // My registrations
    Route::get('/my-registrations', [EventRegistrationController::class, 'myRegistrations']);

    // Staff/Admin Event Management
    Route::middleware('role.minimum:staff')->prefix('events')->group(function () {
        Route::post('/', [EventController::class, 'store']);
        Route::put('/{event}', [EventController::class, 'update']);
        Route::post('/{event}/submit-for-approval', [EventController::class, 'submitForApproval']);
        Route::get('/{event}/registrations', [EventRegistrationController::class, 'index']);
        Route::get('/{event}/queue-statistics', [EventRegistrationController::class, 'queueStatistics']);
        Route::patch('/registrations/{registration}/attendance', [EventRegistrationController::class, 'markAttendance']);
        Route::get('/statistics/overview', [EventController::class, 'statistics']);
    });

    // Admin Event Management
    Route::middleware('role.minimum:admin')->prefix('events')->group(function () {
        Route::post('/{event}/cancel', [EventController::class, 'cancel']);
        Route::delete('/{event}', [EventController::class, 'destroy']);
    });

    // Notification Routes
    Route::prefix('notifications')->group(function () {
        Route::get('/', [NotificationController::class, 'index']);
        Route::get('/unread-count', [NotificationController::class, 'unreadCount']);
        Route::get('/recent', [NotificationController::class, 'recent']);
        Route::get('/preferences', [NotificationController::class, 'getPreferences']);
        Route::put('/preferences', [NotificationController::class, 'updatePreferences']);
        Route::post('/mark-all-read', [NotificationController::class, 'markAllAsRead']);
        Route::delete('/clear-read', [NotificationController::class, 'clearRead']);
        Route::post('/test', [NotificationController::class, 'sendTestNotification']);
        Route::post('/{notification}/read', [NotificationController::class, 'markAsRead']);
        Route::delete('/{notification}', [NotificationController::class, 'destroy']);
    });

    // Super Admin Event Approval (Process 3.1 - Approval Decision)
    Route::middleware('role:super_admin')->prefix('events')->group(function () {
        Route::post('/{event}/approve', [EventController::class, 'approve']);
        Route::post('/{event}/reject', [EventController::class, 'reject']);
    });

    // ==========================================
    // TELEMEDICINE MODULE ROUTES
    // ==========================================

    // Patient Profile Routes
    Route::prefix('patient-profile')->group(function () {
        Route::get('/', [PatientProfileController::class, 'show']);
        Route::post('/', [PatientProfileController::class, 'store']);
        Route::post('/upload-id', [PatientProfileController::class, 'uploadId']);
        Route::get('/search', [PatientProfileController::class, 'search']);
    });

    // Staff-only patient profile routes
    Route::middleware('role.minimum:staff')->prefix('patient-profiles')->group(function () {
        Route::get('/pending-verification', [PatientProfileController::class, 'pendingVerification']);
        Route::get('/barangay-stats', [PatientProfileController::class, 'barangayStats']);
        Route::get('/{userId}', [PatientProfileController::class, 'getByUserId']);
        Route::post('/{userId}/verify', [PatientProfileController::class, 'verifyId']);
    });

    // Health Worker Profile Routes
    Route::prefix('health-worker-profile')->group(function () {
        Route::get('/', [HealthWorkerProfileController::class, 'show']);
        Route::post('/', [HealthWorkerProfileController::class, 'store']);
        Route::post('/upload-signature', [HealthWorkerProfileController::class, 'uploadSignature']);
        Route::get('/my-stats', [HealthWorkerProfileController::class, 'statistics']);
    });

    // Staff-only health worker routes
    Route::middleware('role.minimum:staff')->prefix('health-workers')->group(function () {
        Route::get('/', [HealthWorkerProfileController::class, 'index']);
        Route::get('/available-doctors', [HealthWorkerProfileController::class, 'availableDoctors']);
        Route::get('/available-nurses', [HealthWorkerProfileController::class, 'availableNurses']);
        Route::patch('/{userId}/availability', [HealthWorkerProfileController::class, 'updateAvailability']);
    });

    // Admin-only health worker management
    Route::middleware('role.minimum:admin')->prefix('health-workers')->group(function () {
        Route::post('/{userId}/verify', [HealthWorkerProfileController::class, 'verify']);
    });

    // Consultation Routes (Telemedicine)
    Route::prefix('consultations')->group(function () {
        Route::get('/', [ConsultationController::class, 'index']);
        Route::post('/', [ConsultationController::class, 'store']);
        Route::get('/{consultation}', [ConsultationController::class, 'show']);
        Route::get('/{consultation}/messages', [ConsultationController::class, 'getMessages']);
        Route::post('/{consultation}/messages', [ConsultationController::class, 'sendMessage']);
        Route::post('/{consultation}/cancel', [ConsultationController::class, 'cancel']);
    });

    // Staff consultation management
    Route::middleware('role.minimum:staff')->prefix('consultations')->group(function () {
        Route::get('/queue/pending', [ConsultationController::class, 'pending']);
        Route::get('/statistics/overview', [ConsultationController::class, 'statistics']);
        Route::post('/{consultation}/assign-nurse', [ConsultationController::class, 'assignNurse']);
        Route::post('/{consultation}/complete-triage', [ConsultationController::class, 'completeTriage']);
        Route::post('/{consultation}/assign-doctor', [ConsultationController::class, 'assignDoctor']);
        Route::post('/{consultation}/start', [ConsultationController::class, 'start']);
        Route::post('/{consultation}/complete', [ConsultationController::class, 'complete']);
        Route::post('/{consultation}/submit-for-mho-approval', [ConsultationController::class, 'submitForMhoApproval']);
    });

    // Super Admin/MHO consultation approval (Process 4.0 - Medical Report approval)
    Route::middleware('role:super_admin')->prefix('consultations')->group(function () {
        Route::get('/queue/pending-mho-approval', [ConsultationController::class, 'pendingMhoApproval']);
        Route::post('/{consultation}/mho-approve', [ConsultationController::class, 'mhoApprove']);
        Route::post('/{consultation}/mho-reject', [ConsultationController::class, 'mhoReject']);
    });

    // Prescription Routes (E-Reseta)
    Route::prefix('prescriptions')->group(function () {
        Route::get('/', [PrescriptionController::class, 'index']);
        Route::get('/{prescription}', [PrescriptionController::class, 'show']);
        Route::get('/{prescription}/download', [PrescriptionController::class, 'downloadPdf']);
    });

    // Staff prescription management
    Route::middleware('role.minimum:staff')->prefix('prescriptions')->group(function () {
        Route::post('/', [PrescriptionController::class, 'store']);
        Route::put('/{prescription}', [PrescriptionController::class, 'update']);
        Route::post('/{prescription}/issue', [PrescriptionController::class, 'issue']);
        Route::post('/{prescription}/dispense', [PrescriptionController::class, 'dispense']);
        Route::post('/{prescription}/cancel', [PrescriptionController::class, 'cancel']);
        Route::post('/upload-handwritten', [PrescriptionController::class, 'uploadHandwritten']);
        Route::get('/statistics/overview', [PrescriptionController::class, 'statistics']);
        Route::post('/{prescription}/submit-for-validation', [PrescriptionController::class, 'submitForValidation']);
    });

    // Super Admin/MHO prescription validation (Process 5.0 - Validate Prescription)
    Route::middleware('role:super_admin')->prefix('prescriptions')->group(function () {
        Route::get('/queue/pending-validation', [PrescriptionController::class, 'pendingValidation']);
        Route::post('/{prescription}/validate', [PrescriptionController::class, 'validatePrescription']);
        Route::post('/{prescription}/reject', [PrescriptionController::class, 'rejectPrescription']);
    });

    // Announcement Routes
    Route::prefix('announcements')->group(function () {
        Route::get('/', [AnnouncementController::class, 'index']);
        Route::get('/featured', [AnnouncementController::class, 'featured']);
        Route::get('/{announcement}', [AnnouncementController::class, 'show']);
    });

    // Staff announcement management
    Route::middleware('role.minimum:staff')->prefix('announcements')->group(function () {
        Route::post('/', [AnnouncementController::class, 'store']);
        Route::put('/{announcement}', [AnnouncementController::class, 'update']);
        Route::post('/{announcement}/submit-for-approval', [AnnouncementController::class, 'submitForApproval']);
        Route::post('/upload-image', [AnnouncementController::class, 'uploadImage']);
        Route::get('/statistics/overview', [AnnouncementController::class, 'statistics']);
    });

    // Admin announcement management
    Route::middleware('role.minimum:admin')->prefix('announcements')->group(function () {
        Route::get('/queue/pending-approvals', [AnnouncementController::class, 'pendingApprovals']);
        Route::post('/{announcement}/approve', [AnnouncementController::class, 'approve']);
        Route::post('/{announcement}/reject', [AnnouncementController::class, 'reject']);
        Route::post('/{announcement}/publish', [AnnouncementController::class, 'publish']);
        Route::post('/{announcement}/archive', [AnnouncementController::class, 'archive']);
        Route::delete('/{announcement}', [AnnouncementController::class, 'destroy']);
    });

    // Screening (authenticated routes)
    Route::prefix('screening')->group(function () {
        Route::get('/history', [ScreeningController::class, 'history']);
    });

    // Admin screening management
    Route::middleware('role.minimum:staff')->prefix('screening')->group(function () {
        Route::get('/', [ScreeningController::class, 'index']);
        Route::get('/statistics', [ScreeningController::class, 'statistics']);
    });

    // ==========================================
    // MEDICINE INVENTORY MODULE ROUTES
    // ==========================================

    // Medicine search (all authenticated users can search available medicines)
    Route::get('/medicines/search', [MedicineController::class, 'search']);

    // Staff medicine management
    Route::middleware('role.minimum:staff')->prefix('medicines')->group(function () {
        Route::get('/', [MedicineController::class, 'index']);
        Route::get('/statistics', [MedicineController::class, 'statistics']);
        Route::get('/low-stock-alerts', [MedicineController::class, 'lowStockAlerts']);
        Route::get('/expiring-alerts', [MedicineController::class, 'expiringAlerts']);
        Route::get('/{medicine}', [MedicineController::class, 'show']);
        Route::get('/{medicine}/transactions', [MedicineController::class, 'transactions']);
        Route::post('/', [MedicineController::class, 'store']);
        Route::put('/{medicine}', [MedicineController::class, 'update']);
        Route::post('/{medicine}/add-stock', [MedicineController::class, 'addStock']);
        Route::post('/{medicine}/remove-stock', [MedicineController::class, 'removeStock']);
    });

    // Admin-only medicine deletion
    Route::middleware('role.minimum:admin')->prefix('medicines')->group(function () {
        Route::delete('/{medicine}', [MedicineController::class, 'destroy']);
    });

    // ==========================================
    // VIDEO CALL MODULE ROUTES
    // ==========================================

    // Video call routes (authenticated users)
    Route::prefix('video-calls')->group(function () {
        Route::get('/history', [VideoCallController::class, 'history']);
        Route::get('/{videoCall}/status', [VideoCallController::class, 'status']);
        Route::post('/{videoCall}/join', [VideoCallController::class, 'join']);
        Route::post('/{videoCall}/leave', [VideoCallController::class, 'leave']);
        Route::post('/{videoCall}/decline', [VideoCallController::class, 'decline']);
    });

    // Consultation video calls
    Route::prefix('consultations/{consultation}/video-calls')->group(function () {
        Route::get('/', [VideoCallController::class, 'index']);
        Route::post('/initiate', [VideoCallController::class, 'initiate']);
    });

    // Staff video call management
    Route::middleware('role.minimum:staff')->prefix('video-calls')->group(function () {
        Route::get('/active', [VideoCallController::class, 'activeCalls']);
        Route::get('/statistics', [VideoCallController::class, 'statistics']);
        Route::post('/{videoCall}/end', [VideoCallController::class, 'end']);
    });

    // ==========================================
    // RHU HEALTH SERVICES MODULE ROUTES
    // ==========================================

    // Vital Signs Routes
    Route::middleware('role.minimum:staff')->prefix('vital-signs')->group(function () {
        Route::get('/', [VitalSignsController::class, 'index']);
        Route::post('/', [VitalSignsController::class, 'store']);
        Route::get('/statistics', [VitalSignsController::class, 'statistics']);
        Route::get('/patient/{patientId}/history', [VitalSignsController::class, 'patientHistory']);
        Route::get('/patient/{patientId}/latest', [VitalSignsController::class, 'latest']);
        Route::get('/{vitalSign}', [VitalSignsController::class, 'show']);
        Route::put('/{vitalSign}', [VitalSignsController::class, 'update']);
        Route::delete('/{vitalSign}', [VitalSignsController::class, 'destroy']);
    });

    // Immunization Routes
    Route::middleware('role.minimum:staff')->prefix('immunizations')->group(function () {
        Route::get('/', [ImmunizationController::class, 'index']);
        Route::post('/', [ImmunizationController::class, 'store']);
        Route::get('/vaccines', [ImmunizationController::class, 'vaccineList']);
        Route::get('/upcoming', [ImmunizationController::class, 'upcomingSchedules']);
        Route::get('/overdue', [ImmunizationController::class, 'overdue']);
        Route::get('/statistics', [ImmunizationController::class, 'statistics']);
        Route::get('/patient/{patientId}/history', [ImmunizationController::class, 'patientHistory']);
        Route::get('/{immunization}', [ImmunizationController::class, 'show']);
        Route::put('/{immunization}', [ImmunizationController::class, 'update']);
        Route::delete('/{immunization}', [ImmunizationController::class, 'destroy']);
    });

    // Prenatal Care Routes
    Route::middleware('role.minimum:staff')->prefix('prenatal')->group(function () {
        Route::get('/', [PrenatalController::class, 'index']);
        Route::post('/', [PrenatalController::class, 'store']);
        Route::get('/high-risk', [PrenatalController::class, 'highRisk']);
        Route::get('/due-soon', [PrenatalController::class, 'dueSoon']);
        Route::get('/statistics', [PrenatalController::class, 'statistics']);
        Route::get('/{prenatal}', [PrenatalController::class, 'show']);
        Route::put('/{prenatal}', [PrenatalController::class, 'update']);
        Route::get('/{prenatal}/visits', [PrenatalController::class, 'visits']);
        Route::post('/{prenatal}/visits', [PrenatalController::class, 'addVisit']);
        Route::post('/{prenatal}/delivery', [PrenatalController::class, 'recordDelivery']);
    });

    // Family Planning Routes
    Route::middleware('role.minimum:staff')->prefix('family-planning')->group(function () {
        Route::get('/', [FamilyPlanningController::class, 'index']);
        Route::post('/', [FamilyPlanningController::class, 'store']);
        Route::get('/methods', [FamilyPlanningController::class, 'methods']);
        Route::get('/upcoming-followups', [FamilyPlanningController::class, 'upcomingFollowups']);
        Route::get('/statistics', [FamilyPlanningController::class, 'statistics']);
        Route::get('/{familyPlanning}', [FamilyPlanningController::class, 'show']);
        Route::put('/{familyPlanning}', [FamilyPlanningController::class, 'update']);
        Route::get('/{familyPlanning}/services', [FamilyPlanningController::class, 'services']);
        Route::post('/{familyPlanning}/services', [FamilyPlanningController::class, 'addService']);
        Route::post('/{familyPlanning}/discontinue', [FamilyPlanningController::class, 'discontinue']);
    });

    // Referral Routes
    Route::middleware('role.minimum:staff')->prefix('referrals')->group(function () {
        Route::get('/', [ReferralController::class, 'index']);
        Route::post('/', [ReferralController::class, 'store']);
        Route::get('/pending', [ReferralController::class, 'pending']);
        Route::get('/emergency', [ReferralController::class, 'emergency']);
        Route::get('/statistics', [ReferralController::class, 'statistics']);
        Route::get('/{referral}', [ReferralController::class, 'show']);
        Route::put('/{referral}', [ReferralController::class, 'update']);
        Route::post('/{referral}/sent', [ReferralController::class, 'markSent']);
        Route::post('/{referral}/received', [ReferralController::class, 'markReceived']);
        Route::post('/{referral}/complete', [ReferralController::class, 'complete']);
        Route::post('/{referral}/cancel', [ReferralController::class, 'cancel']);
    });

    // Admin referral approval
    Route::middleware('role.minimum:admin')->prefix('referrals')->group(function () {
        Route::post('/{referral}/approve', [ReferralController::class, 'approve']);
    });

    // Medical Certificate Routes
    Route::prefix('certificates')->group(function () {
        // User can view their own certificates
        Route::get('/', [MedicalCertificateController::class, 'index']);
        Route::get('/{certificate}', [MedicalCertificateController::class, 'show']);
    });

    // Staff certificate management
    Route::middleware('role.minimum:staff')->prefix('certificates')->group(function () {
        Route::post('/', [MedicalCertificateController::class, 'store']);
        Route::get('/types', [MedicalCertificateController::class, 'types']);
        Route::get('/pending-approvals', [MedicalCertificateController::class, 'pendingApprovals']);
        Route::get('/unpaid', [MedicalCertificateController::class, 'unpaid']);
        Route::get('/statistics', [MedicalCertificateController::class, 'statistics']);
        Route::put('/{certificate}', [MedicalCertificateController::class, 'update']);
        Route::post('/{certificate}/submit', [MedicalCertificateController::class, 'submitForApproval']);
        Route::post('/{certificate}/payment', [MedicalCertificateController::class, 'recordPayment']);
        Route::post('/{certificate}/issue', [MedicalCertificateController::class, 'issue']);
        Route::get('/{certificate}/download', [MedicalCertificateController::class, 'download']);
        Route::post('/{certificate}/cancel', [MedicalCertificateController::class, 'cancel']);
    });

    // Admin/MHO certificate approval
    Route::middleware('role.minimum:admin')->prefix('certificates')->group(function () {
        Route::post('/{certificate}/approve', [MedicalCertificateController::class, 'approve']);
    });

    // ==========================================
    // REPORTS & STATISTICS MODULE ROUTES
    // ==========================================

    Route::middleware('role.minimum:admin')->prefix('reports')->group(function () {
        Route::get('/daily-summary', [ReportController::class, 'dailySummary']);
        Route::get('/monthly-summary', [ReportController::class, 'monthlySummary']);
        Route::get('/morbidity', [ReportController::class, 'morbidity']);
        Route::get('/demographics', [ReportController::class, 'demographics']);
        Route::get('/immunization', [ReportController::class, 'immunization']);
        Route::get('/maternal', [ReportController::class, 'maternal']);
        Route::get('/family-planning', [ReportController::class, 'familyPlanning']);
    });
});
