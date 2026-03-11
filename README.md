# Ka-Agapay: Comprehensive Healthcare Management System

A full-featured healthcare management system for Rural Health Units (RHUs) with telemedicine capabilities, digital health records, medicine inventory management, and Data Privacy Act (RA 10173) compliance.

## System Overview

Ka-Agapay is an integrated healthcare platform that modernizes RHU operations with:
- **Telemedicine Services**: Online consultations, e-prescriptions (E-Reseta), and video consultations
- **Health Records Management**: Patient profiles, vital signs, immunization, prenatal care, family planning
- **Medicine Inventory**: Stock tracking, dispensing records, low-stock alerts
- **Event Management**: Health program events with digital queueing and registration
- **Privacy Compliance**: Full Data Privacy Act (RA 10173) compliance with consent management and PHI access logging
- **Cross-RHU Access**: Secure patient data sharing between RHUs with audit trails
- **Digital Services**: Medical certificates, referrals, appointments, and health screenings

## System Architecture

### Backend (Laravel 10)
- **Framework**: Laravel 10 with PHP 8.1+
- **Authentication**: Laravel Sanctum (token-based API authentication)
- **Database**: MySQL with Eloquent ORM
- **Authorization**: Role-based access control (User, Staff, Admin, Super Admin)
- **API**: RESTful architecture with JSON responses
- **Middleware**: Activity logging, role verification, rate limiting

### Frontend (React)
- **Framework**: React 18 with Hooks
- **Routing**: React Router v6
- **State Management**: Zustand
- **API Client**: Axios with interceptors
- **Styling**: Tailwind CSS
- **Accessibility**: WCAG-compliant components

## Key Features

### 🏥 Telemedicine Module
- **Online Consultations**: Complete telemedicine workflow with nurse triage and doctor consultation
- **E-Prescriptions (E-Reseta)**: Digital prescriptions with MHO validation workflow
- **Video Consultations**: Integrated video calling for remote consultations
- **Patient Profiles**: Digital patient records with ID verification
- **Health Worker Profiles**: Professional profiles with digital signatures
- **Consultation Messages**: Secure messaging between patients and healthcare workers

### 📋 RHU Health Services
- **Vital Signs Tracking**: Record and monitor patient vitals with historical data
- **Immunization Records**: Vaccine tracking, schedules, overdue monitoring
- **Prenatal Care**: Pregnancy tracking, visit records, high-risk identification, delivery records
- **Family Planning**: Method tracking, service records, follow-up schedules
- **Medical Certificates**: Digital medical certificate issuance with payment tracking
- **Referral System**: Inter-facility referrals with emergency flagging

### 💊 Medicine Inventory Management
- **Stock Management**: Real-time inventory tracking with add/remove stock transactions
- **Expiry Tracking**: Alerts for expiring and expired medications
- **Low Stock Alerts**: Automatic notifications for low inventory levels
- **Medicine Transactions**: Complete audit trail of all medicine movements
- **Medicine Search**: Fast search across medicine inventory

### 📅 Event & Appointment Management
- **Health Program Events**: Create and manage health campaigns and programs
- **Event Registration**: Digital registration with queue tickets
- **Appointment Scheduling**: Patient appointment booking system
- **Digital Queueing**: Automated queue number generation and management
- **Attendance Tracking**: Mark attendance for registered participants

### 🔒 Data Privacy & Security (RA 10173 Compliance)
- **Consent Management**: Digital consent recording for PHI access
- **Access Logging**: Complete audit trail of all PHI access
- **Cross-RHU Access Control**: Request-approval workflow for inter-RHU data access
- **Privacy Dashboard**: Users can view who accessed their health information
- **Data Subject Rights**: Support for access, correction, and deletion requests

### 📊 Admin & Reporting
- **Dashboard Statistics**: Real-time system metrics and KPIs
- **Activity Logging**: Comprehensive audit trails for all system actions
- **Screening Results**: Patient health screening data
- **Notifications**: In-system notifications with preferences
- **Announcements**: System-wide announcements with approval workflow
- **Comprehensive Reports**: Morbidity, demographics, immunization, maternal health, family planning reports

### 👥 User Management
- **Role-Based Access Control**: User, Staff, Admin, Super Admin roles
- **Multi-RHU Support**: RHU1 and RHU2 assignment for users and staff
- **User Status Management**: Active/inactive user controls
- **Profile Management**: Self-service profile updates
- **Accessibility Settings**: User-customizable accessibility preferences

## Project Structure

### Backend Structure
```
kaagapay-backend/
├── app/
│   ├── Http/
│   │   ├── Controllers/API/
│   │   │   ├── AuthController.php
│   │   │   ├── UserController.php
│   │   │   ├── AdminController.php
│   │   │   ├── AppointmentController.php
│   │   │   ├── QueueController.php
│   │   │   ├── EventController.php
│   │   │   ├── EventRegistrationController.php
│   │   │   ├── NotificationController.php
│   │   │   ├── PatientProfileController.php
│   │   │   ├── HealthWorkerProfileController.php
│   │   │   ├── ConsultationController.php
│   │   │   ├── PrescriptionController.php
│   │   │   ├── AnnouncementController.php
│   │   │   ├── ScreeningController.php
│   │   │   ├── MedicineController.php
│   │   │   ├── VideoCallController.php
│   │   │   ├── PrivacyController.php
│   │   │   ├── CrossRhuAccessController.php
│   │   │   ├── VitalSignsController.php
│   │   │   ├── ImmunizationController.php
│   │   │   ├── PrenatalController.php
│   │   │   ├── FamilyPlanningController.php
│   │   │   ├── ReferralController.php
│   │   │   ├── MedicalCertificateController.php
│   │   │   ├── ReportController.php
│   │   │   ├── RecordController.php
│   │   │   └── ActivityLogController.php
│   │   └── Middleware/
│   │       └── (Role verification, logging, etc.)
│   ├── Models/
│   │   ├── User.php
│   │   ├── PatientProfile.php
│   │   ├── HealthWorkerProfile.php
│   │   ├── Appointment.php
│   │   ├── Queue.php
│   │   ├── Event.php
│   │   ├── EventRegistration.php
│   │   ├── Consultation.php
│   │   ├── ConsultationMessage.php
│   │   ├── Prescription.php
│   │   ├── Medicine.php
│   │   ├── MedicineTransaction.php
│   │   ├── VitalSign.php
│   │   ├── ImmunizationRecord.php
│   │   ├── PrenatalRecord.php
│   │   ├── PrenatalVisit.php
│   │   ├── FamilyPlanningRecord.php
│   │   ├── FamilyPlanningService.php
│   │   ├── Referral.php
│   │   ├── MedicalCertificate.php
│   │   ├── Announcement.php
│   │   ├── Notification.php
│   │   ├── ScreeningResult.php
│   │   ├── VideoCall.php
│   │   ├── ConsentRecord.php
│   │   ├── PhiAccessLog.php
│   │   ├── CrossRhuAccessRequest.php
│   │   ├── ActiveCrossRhuAccess.php
│   │   ├── ActivityLog.php
│   │   ├── AiChatLog.php
│   │   ├── SmsLog.php
│   │   ├── Attachment.php
│   │   └── Record.php
│   └── Services/
│       └── AIPrioritizationService.php
├── database/
│   ├── migrations/ (30+ migration files)
│   └── seeders/
├── routes/
│   └── api.php (535+ lines of route definitions)
├── config/
│   ├── app.php
│   ├── database.php
│   ├── sanctum.php
│   ├── cors.php
│   └── services.php
├── .env.example
└── composer.json
```

### Frontend Structure
```
kaagapay-frontend/
├── src/
│   ├── components/
│   │   ├── ProtectedRoute.jsx
│   │   ├── PublicRoute.jsx
│   │   ├── Header.jsx
│   │   ├── Sidebar.jsx
│   │   ├── Layout.jsx
│   │   ├── AIChatbot.jsx
│   │   ├── NotificationBell.jsx
│   │   ├── PrivacyConsentComponent.jsx
│   │   ├── AccessibilityPanel.jsx
│   │   └── AccessibleComponents.jsx
│   ├── context/
│   │   └── (Auth and state management)
│   ├── hooks/
│   │   └── index.js
│   ├── pages/
│   │   ├── LoginPage.jsx
│   │   ├── RegisterPage.jsx
│   │   ├── Dashboard.jsx
│   │   ├── AppointmentsPage.jsx
│   │   ├── ConsultationsPage.jsx
│   │   ├── PrescriptionsPage.jsx
│   │   ├── EventsPage.jsx
│   │   ├── HealthRecordsPage.jsx
│   │   └── (20+ page components)
│   ├── services/
│   │   ├── api.js
│   │   └── index.js
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── index.html
├── vite.config.js
├── tailwind.config.js
├── package.json
├── .env.example
└── .gitignore
```

## Database Schema (Key Tables)

### Core Tables
- **users** - User accounts with roles (user, staff, admin, super_admin) and RHU assignments
- **patient_profiles** - Patient demographics, medical history, emergency contacts, ID verification
- **health_worker_profiles** - Healthcare provider information, specializations, digital signatures
- **activity_logs** - Complete audit trail of all system actions

### Telemedicine Tables
- **consultations** - Telemedicine consultation sessions with workflow status
- **consultation_messages** - Secure messaging between patients and healthcare providers
- **prescriptions** - E-prescriptions with validation workflow and dispensing status
- **video_calls** - Video consultation session records

### RHU Health Services Tables
- **vital_signs** - Patient vital signs records (BP, temperature, pulse, etc.)
- **immunization_records** - Vaccination records with schedules and next dose dates
- **prenatal_records** - Pregnancy tracking with LMP, EDD, risk assessment
- **prenatal_visits** - Individual prenatal checkup records
- **family_planning_records** - Family planning enrollments with method tracking
- **family_planning_services** - Service visits and supply distribution records
- **referrals** - Patient referrals to other facilities with tracking
- **medical_certificates** - Digital medical certificate issuance and payment

### Event & Appointment Tables
- **appointments** - Patient appointment bookings with scheduling
- **queues** - Digital queue management for appointments
- **events** - Health program events with approval workflow
- **event_registrations** - Event participant registrations with queue tickets

### Medicine & Inventory Tables
- **medicines** - Medicine master list with stock levels and expiry dates
- **medicine_transactions** - Stock movements (additions, dispensing, adjustments)

### Privacy & Compliance Tables
- **consent_records** - Patient consent for PHI access (RA 10173 compliance)
- **phi_access_logs** - Audit log of all protected health information access
- **cross_rhu_access_requests** - Inter-RHU data access requests
- **active_cross_rhu_access** - Currently active cross-RHU access permissions

### System Tables
- **notifications** - In-system notifications with read status
- **announcements** - System announcements with approval workflow
- **screening_results** - Health screening submissions
- **ai_chat_logs** - AI chatbot interaction logs
- **sms_logs** - SMS notification delivery logs
- **attachments** - File attachments for records

## API Endpoints Overview

### 🔐 Authentication
```
POST   /api/auth/register                  - New user registration
POST   /api/auth/login                     - User login
POST   /api/auth/logout                    - User logout
POST   /api/auth/forgot-password           - Password reset request
POST   /api/auth/reset-password            - Password reset
GET    /api/auth/me                        - Get current user
PUT    /api/auth/change-password           - Change password
PUT    /api/auth/accessibility-settings    - Update accessibility settings
POST   /api/auth/logout-all                - Logout from all devices
```

### 👤 User Management
```
GET    /api/users/me                       - Get own profile
PUT    /api/users/me                       - Update own profile
GET    /api/users                          - List users (staff+)
GET    /api/users/{id}                     - Get user details (staff+)
PUT    /api/users/{id}                     - Update user (admin+)
PATCH  /api/users/{id}/toggle-active       - Toggle active status (admin+)
PATCH  /api/users/{id}/update-role         - Update user role (admin+)
```

### 🏥 Telemedicine - Consultations
```
GET    /api/consultations                          - List consultations
POST   /api/consultations                          - Create consultation request
GET    /api/consultations/{id}                     - Get consultation details
GET    /api/consultations/{id}/messages            - Get consultation messages
POST   /api/consultations/{id}/messages            - Send message
POST   /api/consultations/{id}/cancel              - Cancel consultation
GET    /api/consultations/queue/pending            - Pending consultations (staff+)
POST   /api/consultations/{id}/assign-nurse        - Assign nurse (staff+)
POST   /api/consultations/{id}/complete-triage     - Complete triage (staff+)
POST   /api/consultations/{id}/assign-doctor       - Assign doctor (staff+)
POST   /api/consultations/{id}/start               - Start consultation (staff+)
POST   /api/consultations/{id}/complete            - Complete consultation (staff+)
POST   /api/consultations/{id}/submit-for-mho-approval  - Submit for MHO approval (staff+)
POST   /api/consultations/{id}/mho-approve         - MHO approve (super_admin)
POST   /api/consultations/{id}/mho-reject          - MHO reject (super_admin)
```

### 💊 Prescriptions (E-Reseta)
```
GET    /api/prescriptions                          - List prescriptions
GET    /api/prescriptions/{id}                     - Get prescription details
GET    /api/prescriptions/{id}/download            - Download prescription PDF
POST   /api/prescriptions                          - Create prescription (staff+)
PUT    /api/prescriptions/{id}                     - Update prescription (staff+)
POST   /api/prescriptions/{id}/issue               - Issue prescription (staff+)
POST   /api/prescriptions/{id}/dispense            - Dispense medicine (staff+)
POST   /api/prescriptions/{id}/submit-for-validation  - Submit for validation (staff+)
POST   /api/prescriptions/{id}/validate            - Validate prescription (super_admin)
POST   /api/prescriptions/{id}/reject              - Reject prescription (super_admin)
```

### 📋 Patient & Health Worker Profiles
```
GET    /api/patient-profile                        - Get own patient profile
POST   /api/patient-profile                        - Create patient profile
POST   /api/patient-profile/upload-id              - Upload ID document
GET    /api/patient-profiles/pending-verification  - Pending ID verifications (staff+)
POST   /api/patient-profiles/{userId}/verify       - Verify patient ID (staff+)

GET    /api/health-worker-profile                  - Get own HW profile
POST   /api/health-worker-profile                  - Create HW profile
POST   /api/health-worker-profile/upload-signature - Upload digital signature
GET    /api/health-workers                         - List health workers (staff+)
GET    /api/health-workers/available-doctors       - Available doctors (staff+)
POST   /api/health-workers/{userId}/verify         - Verify HW (admin+)
```

### 💊 Medicine Inventory
```
GET    /api/medicines/search                       - Search medicines
GET    /api/medicines                              - List all medicines (staff+)
POST   /api/medicines                              - Add new medicine (staff+)
GET    /api/medicines/{id}                         - Get medicine details (staff+)
PUT    /api/medicines/{id}                         - Update medicine (staff+)
POST   /api/medicines/{id}/add-stock               - Add stock (staff+)
POST   /api/medicines/{id}/remove-stock            - Remove stock (staff+)
GET    /api/medicines/low-stock-alerts             - Low stock alerts (staff+)
GET    /api/medicines/expiring-alerts              - Expiring medicines (staff+)
GET    /api/medicines/statistics                   - Inventory stats (staff+)
```

### 📊 RHU Health Services
```
# Vital Signs
POST   /api/vital-signs                            - Record vital signs (staff+)
GET    /api/vital-signs/patient/{id}/history       - Patient vital history (staff+)
GET    /api/vital-signs/patient/{id}/latest        - Latest vitals (staff+)

# Immunization
GET    /api/immunizations                          - List immunizations (staff+)
POST   /api/immunizations                          - Record immunization (staff+)
GET    /api/immunizations/upcoming                 - Upcoming schedules (staff+)
GET    /api/immunizations/overdue                  - Overdue vaccines (staff+)
GET    /api/immunizations/patient/{id}/history     - Patient immunization history (staff+)

# Prenatal Care
GET    /api/prenatal                               - List prenatal records (staff+)
POST   /api/prenatal                               - Create prenatal record (staff+)
GET    /api/prenatal/high-risk                     - High-risk pregnancies (staff+)
GET    /api/prenatal/due-soon                      - Due soon patients (staff+)
POST   /api/prenatal/{id}/visits                   - Add prenatal visit (staff+)
POST   /api/prenatal/{id}/delivery                 - Record delivery (staff+)

# Family Planning
GET    /api/family-planning                        - List FP records (staff+)
POST   /api/family-planning                        - Create FP record (staff+)
GET    /api/family-planning/methods                - Available FP methods (staff+)
GET    /api/family-planning/upcoming-followups     - Upcoming follow-ups (staff+)
POST   /api/family-planning/{id}/services          - Add FP service (staff+)
POST   /api/family-planning/{id}/discontinue       - Discontinue FP (staff+)

# Referrals
GET    /api/referrals                              - List referrals (staff+)
POST   /api/referrals                              - Create referral (staff+)
GET    /api/referrals/pending                      - Pending referrals (staff+)
GET    /api/referrals/emergency                    - Emergency referrals (staff+)
POST   /api/referrals/{id}/sent                    - Mark as sent (staff+)
POST   /api/referrals/{id}/complete                - Complete referral (staff+)

# Medical Certificates
GET    /api/certificates                           - List own certificates
POST   /api/certificates                           - Create certificate (staff+)
GET    /api/certificates/pending-approvals         - Pending approvals (staff+)
POST   /api/certificates/{id}/submit               - Submit for approval (staff+)
POST   /api/certificates/{id}/approve              - Approve certificate (admin+)
POST   /api/certificates/{id}/payment              - Record payment (staff+)
POST   /api/certificates/{id}/issue                - Issue certificate (staff+)
GET    /api/certificates/{id}/download             - Download certificate
```

### 📅 Events & Appointments
```
GET    /api/events                                 - List approved events
POST   /api/events                                 - Create event (staff+)
GET    /api/events/{id}                            - Get event details
POST   /api/events/{id}/register                   - Register for event
GET    /api/events/{id}/my-ticket                  - View registration ticket
POST   /api/events/{id}/submit-for-approval        - Submit for approval (staff+)
POST   /api/events/{id}/approve                    - Approve event (super_admin)
GET    /api/events/{id}/registrations              - List registrations (staff+)

GET    /api/appointments                           - List appointments
POST   /api/appointments                           - Create appointment
POST   /api/appointments/{id}/cancel               - Cancel appointment
GET    /api/queues                                 - Get queue list
POST   /api/queues/next-number                     - Generate queue number
PATCH  /api/queues/{id}/status                     - Update queue status (staff+)
```

### 🔒 Privacy & Compliance (RA 10173)
```
GET    /api/privacy/notice                         - Get privacy notice
GET    /api/privacy/my-consents                    - View own consents
POST   /api/privacy/consent                        - Grant consent
POST   /api/privacy/revoke-consent                 - Revoke consent
GET    /api/privacy/my-access-logs                 - View who accessed my PHI
GET    /api/phi-logs                               - All PHI access logs (staff+)
GET    /api/phi-logs/statistics                    - PHI access statistics (staff+)

POST   /api/cross-rhu-access/request               - Request cross-RHU access
GET    /api/cross-rhu-access/my-requests           - View own requests
GET    /api/cross-rhu-access/my-active-access      - View active access
GET    /api/cross-rhu-access/check/{patientId}     - Check if have access
GET    /api/cross-rhu-access/pending               - Pending requests (admin+)
POST   /api/cross-rhu-access/{id}/approve          - Approve request (admin+)
POST   /api/cross-rhu-access/{id}/deny             - Deny request (admin+)
POST   /api/cross-rhu-access/{id}/revoke           - Revoke access (admin+)
```

### 📢 System Features
```
GET    /api/notifications                          - List notifications
GET    /api/notifications/unread-count             - Unread count
POST   /api/notifications/{id}/read                - Mark as read
POST   /api/notifications/mark-all-read            - Mark all as read

GET    /api/announcements                          - List active announcements
POST   /api/announcements                          - Create announcement (staff+)
POST   /api/announcements/{id}/submit-for-approval - Submit for approval (staff+)
POST   /api/announcements/{id}/approve             - Approve announcement (admin+)

POST   /api/screening/submit                       - Submit health screening
GET    /api/screening/history                      - View screening history
GET    /api/screening                              - List all screenings (staff+)

GET    /api/video-calls/history                    - Video call history
POST   /api/consultations/{id}/video-calls/initiate  - Initiate video call
POST   /api/video-calls/{id}/join                  - Join video call
POST   /api/video-calls/{id}/leave                 - Leave video call
```

### 📊 Reports & Analytics (Admin+)
```
GET    /api/admin/dashboard                        - Admin dashboard stats
GET    /api/admin/system-stats                     - System statistics
GET    /api/admin/recent-activity                  - Recent activity logs

GET    /api/reports/daily-summary                  - Daily summary report
GET    /api/reports/monthly-summary                - Monthly summary report
GET    /api/reports/morbidity                      - Morbidity report
GET    /api/reports/demographics                   - Demographics report
GET    /api/reports/immunization                   - Immunization report
GET    /api/reports/maternal                       - Maternal health report
GET    /api/reports/family-planning                - Family planning report
```

### 🛡️ Activity Logs (Staff+)
```
GET    /api/activity-logs                          - List all activity logs
GET    /api/activity-logs/my-logs                  - Get own activity logs
GET    /api/activity-logs/{id}                     - Get log details
GET    /api/activity-logs/dashboard/stats          - Activity statistics
```

## Setup Instructions (Development)

### Prerequisites
- PHP 8.1 or higher
- Composer 2.x
- MySQL 8.0 or higher
- Node.js 18+ and npm
- Git

### Backend Setup

1. **Install Dependencies**
```bash
cd kaagapay-backend
composer install
```

2. **Environment Configuration**
```bash
cp .env.example .env
```

Edit `.env` file with your database credentials:
```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=kaagapay
DB_USERNAME=root
DB_PASSWORD=your_password

SANCTUM_STATEFUL_DOMAINS=localhost:5173
SESSION_DOMAIN=localhost
```

3. **Generate Application Key**
```bash
php artisan key:generate
```

4. **Run Migrations**
```bash
php artisan migrate
```

5. **Create Storage Link**
```bash
php artisan storage:link
```

6. **Start Development Server**
```bash
php artisan serve
# Server runs on http://localhost:8000
```

### Frontend Setup

1. **Install Dependencies**
```bash
cd kaagapay-frontend
npm install
```

2. **Environment Configuration**
```bash
cp .env.example .env
```

Default `.env` content:
```env
VITE_API_URL=http://localhost:8000
```

3. **Start Development Server**
```bash
npm run dev
# Server runs on http://localhost:5173
```

### Testing the System

1. Register a new user account via the frontend
2. Use MySQL to manually set role to 'admin' for testing admin features:
```sql
UPDATE users SET role = 'admin' WHERE email = 'your@email.com';
```

3. Log in and explore the system features

### Common Issues & Solutions

**Issue: CORS errors**
- Ensure `SANCTUM_STATEFUL_DOMAINS` in backend `.env` matches frontend domain
- Check that backend API URL in frontend `.env` is correct

**Issue: Database connection failed**
- Verify MySQL is running: `mysql -u root -p`
- Check database exists: `CREATE DATABASE kaagapay;`
- Verify credentials in `.env`

**Issue: Storage permissions**
- Run: `chmod -R 775 storage bootstrap/cache`
- Ensure storage link exists: `php artisan storage:link`

## Authentication Flow

### User Registration
1. User fills registration form
2. Frontend validates input
3. POST request to `/api/auth/register`
4. Backend creates user with hashed password
5. User redirected to login page

### User Login
1. User enters credentials
2. POST request to `/api/auth/login`
3. Backend validates credentials
4. Returns user data + Sanctum token
5. Token stored in localStorage
6. User redirected to dashboard

### Protected Requests
1. All API requests include `Authorization: Bearer {token}` header
2. Axios interceptor automatically adds token
3. Backend validates token via Sanctum middleware
4. If token invalid/expired, user redirected to login

## Role-Based Access Control

### Super Admin Role
- Full system access and configuration
- MHO-level approvals (consultations, prescriptions, certificates)
- Event approval decisions
- System configuration management
- Create/manage admin accounts
- All admin and staff capabilities

### Admin Role
- User management (create, update, roles, status)
- Cross-RHU access approval/denial
- Announcement approvals
- Certificate approvals
- System statistics and reports
- All staff capabilities

### Staff Role (Nurses, Doctors, Healthcare Workers)
- Patient management and verification
- Consultation workflow (triage, diagnosis, completion)
- Prescription creation and dispensing
- Medicine inventory management
- Vital signs, immunization, prenatal, family planning records
- Referral creation and management
- Certificate creation and payment recording
- Event creation (requires approval)
- Announcement creation (requires approval)
- Queue management
- View assigned RHU data

### User Role (Patients)
- Self-registration and profile management
- View own health records
- Request consultations
- View prescriptions
- Book appointments
- Register for health events
- View announcements and notifications
- Grant/revoke PHI access consent
- View own PHI access logs

## Key Workflows

### Telemedicine Consultation Workflow
```
1. Patient requests consultation
2. System creates consultation with "pending" status
3. Nurse assigned for triage
4. Nurse completes triage (vitals, chief complaint)
5. Doctor assigned for consultation
6. Doctor conducts consultation (can initiate video call)
7. Doctor completes consultation and medical report
8. Staff submits for MHO approval
9. MHO (Super Admin) reviews and approves/rejects
10. Patient notified of completed consultation
11. Prescription issued if needed
```

### E-Prescription (E-Reseta) Workflow
```
1. Staff creates prescription after consultation
2. Prescription marked as "draft"
3. Staff submits for MHO validation
4. MHO (Super Admin) validates prescription
5. Prescription status changed to "issued"
6. Patient receives notification
7. Patient presents to pharmacy
8. Staff dispenses medicine from inventory
9. Stock automatically deducted
10. Prescription marked as "dispensed"
```

### Event Registration with Digital Queueing
```
1. Staff creates health program event
2. Staff submits event for approval
3. Super Admin approves event
4. Event published to users
5. User registers for event
6. System generates unique queue ticket
7. User receives digital queue number
8. On event day, staff marks attendance
9. System tracks participation statistics
```

### Cross-RHU Patient Data Access
```
1. Staff member needs to access patient from different RHU
2. Staff requests cross-RHU access with justification
3. Admin reviews request
4. Admin approves/denies request
5. If approved, temporary access granted
6. All PHI access logged automatically
7. Patient can view access logs
8. Admin can revoke access anytime
```

### Medical Certificate Issuance
```
1. Staff creates medical certificate
2. Staff fills patient details and certificate type
3. Staff submits for MHO approval
4. Admin/MHO approves certificate
5. Staff records payment
6. Staff issues certificate
7. Certificate PDF generated with QR code
8. Patient can download digital certificate
```

## Security & Compliance Features

### Authentication & Authorization
- Token-based authentication via Laravel Sanctum
- Role-based access control (User, Staff, Admin, Super Admin)
- Policy-based authorization on all controllers
- Multi-device session management
- Password reset with secure tokens
- Email verification support
- Rate limiting on authentication endpoints (5 attempts per minute)

### Data Privacy Act (RA 10173) Compliance
- **Consent Management**: Digital consent recording before PHI access
- **Access Logging**: Complete audit trail of all PHI access with IP and user agent
- **Purpose Limitation**: Access justification required for cross-RHU requests
- **Data Subject Rights**: Users can view who accessed their data and when
- **Consent Withdrawal**: Users can revoke consent at any time
- **Administrator Accountability**: All admin actions logged
- **Security Safeguards**: Encryption, access controls, audit trails

### Cross-RHU Access Control
- Request-approval workflow for accessing patient data from different RHU
- Purpose and justification required for access requests
- Time-limited access grants
- Automatic PHI access logging
- Admin oversight and revocation capabilities
- Cross-RHU access statistics and monitoring

### Data Protection
- Password hashing with bcrypt (cost factor 12)
- Input validation on all endpoints
- SQL injection prevention via Eloquent ORM
- XSS protection via output escaping
- CSRF protection via Laravel middleware
- Secure file upload validation
- JSON Web Token (JWT) via Sanctum

### Activity & Audit Logging
- All user actions logged with before/after data
- IP address and user agent capture
- Model-level audit trails (who changed what, when)
- PHI access logging separate from activity logs
- Tamper-proof log design
- Log retention for compliance

### API Security
- CORS configuration for frontend domain
- Rate limiting on public endpoints
- Token expiration and refresh
- Middleware-based route protection
- Input sanitization and validation
- Error message sanitization (no sensitive data exposure)

## Technology Stack

### Backend Technologies
- **PHP 8.1+** - Modern PHP with typing and performance
- **Laravel 10** - Robust MVC framework
- **MySQL 8.0** - Relational database with JSON support
- **Laravel Sanctum** - API authentication
- **Eloquent ORM** - Database abstraction and relationships
- **Laravel Queue** - Asynchronous job processing
- **Laravel Mail** - Email notifications
- **Laravel Storage** - File management

### Frontend Technologies
- **React 18** - Modern UI library with concurrent features
- **Vite** - Fast build tool and dev server
- **Tailwind CSS** - Utility-first CSS framework
- **Axios** - HTTP client with interceptors
- **Zustand** - Lightweight state management
- **React Router v6** - Client-side routing
- **React Query (Ready)** - Server state management

### Scalability Features

#### Database Optimization
- Indexed columns on frequently queried fields
- Eloquent eager loading to prevent N+1 queries
- Pagination on all list endpoints
- Database connection pooling
- Query result caching for static data

#### API Design
- Stateless RESTful design for horizontal scaling
- Token-based authentication (no server sessions)
- Response caching headers
- Rate limiting per endpoint
- API versioning ready

#### Frontend Performance
- Code splitting with React Router
- Lazy loading of components
- Optimized bundle size with tree shaking
- Image optimization and lazy loading
- API response caching (React Query ready)
- Virtual scrolling for large lists

### Future Enhancements

#### Real-Time Features
- WebSocket integration for live queue updates
- Real-time consultation notifications
- Live chat support
- Real-time vital signs monitoring from devices

#### Mobile & Integration
- Native iOS app (Swift/SwiftUI)
- Native Android app (Kotlin/Jetpack Compose)
- Progressive Web App (PWA) support
- Integration with wearable health devices
- SMS gateway integration for notifications

#### AI & Analytics
- AI-powered health risk assessment
- Predictive analytics for disease outbreaks
- AI chatbot for health information
- Automated appointment scheduling suggestions
- Medicine stock forecasting

#### Advanced Features
- Digital payment integration (GCash, Maya, PayMaya)
- Telemedicine insurance claims processing
- Multi-language support (English, Filipino, Local dialects)
- Offline mode for rural areas
- Biometric authentication (fingerprint, face recognition)
- QR code check-in for appointments
- Pharmacy integration for prescription filling
- Laboratory result integration
- Integration with PhilHealth
- Integration with DOH FHSIS reporting system

## Error Handling

### Backend
- Try-catch blocks in all controllers
- Proper HTTP status codes
- JSON error responses with messages
- Validation error details

### Frontend
- Axios error interceptors
- User-friendly error messages
- Automatic logout on 401 errors
- Toast notifications for errors

## Testing Recommendations

### Backend Testing
- Unit tests for models
- Feature tests for API endpoints
- Authorization tests
- Database transaction tests

### Frontend Testing
- Component tests with React Testing Library
- Integration tests for auth flow
- E2E tests with Cypress

## Deployment

### Production Requirements

#### Backend Requirements
- PHP 8.1 or higher
- MySQL 8.0 or higher
- Composer 2.x
- 2GB RAM minimum (4GB recommended)
- SSL certificate for HTTPS
- Web server (Apache/Nginx)

#### Frontend Requirements
- Node.js 18+ and npm/yarn
- Static file hosting or CDN
- SSL certificate for HTTPS

### Backend Deployment Steps

1. **Server Setup**
```bash
# Install PHP extensions
php -m | grep -E "openssl|pdo|mbstring|tokenizer|xml|ctype|json|bcmath"

# Clone repository
git clone https://github.com/taduranmiggy/kaagapay.git
cd kaagapay/kaagapay-backend
```

2. **Install Dependencies**
```bash
composer install --optimize-autoloader --no-dev
```

3. **Environment Configuration**
```bash
cp .env.example .env
# Edit .env with production settings
nano .env
```

Key production `.env` settings:
```env
APP_ENV=production
APP_DEBUG=false
APP_URL=https://yourdomain.com

DB_CONNECTION=mysql
DB_HOST=your-db-host
DB_PORT=3306
DB_DATABASE=kaagapay_production
DB_USERNAME=your-db-user
DB_PASSWORD=your-secure-password

SANCTUM_STATEFUL_DOMAINS=yourdomain.com
SESSION_DOMAIN=.yourdomain.com
```

4. **Generate Keys & Optimize**
```bash
php artisan key:generate
php artisan config:cache
php artisan route:cache
php artisan view:cache
```

5. **Database Migration**
```bash
php artisan migrate --force
php artisan db:seed --force  # if using seeders
```

6. **Storage Setup**
```bash
php artisan storage:link
chmod -R 775 storage bootstrap/cache
chown -R www-data:www-data storage bootstrap/cache
```

7. **Web Server Configuration**
   - Point document root to `/public`
   - Configure URL rewriting
   - Set up SSL certificate
   - Configure CORS headers

### Frontend Deployment Steps

1. **Build Production Bundle**
```bash
cd kaagapay-frontend
npm install
```

2. **Environment Configuration**
```bash
cp .env.example .env
# Set production API URL
echo "VITE_API_URL=https://api.yourdomain.com" > .env
```

3. **Build**
```bash
npm run build
```

4. **Deploy**
   - Upload `dist/` folder to CDN or static hosting
   - Configure custom domain
   - Set up SSL certificate
   - Configure cache headers

### Recommended Deployment Platforms

#### Backend Options
- **DigitalOcean App Platform** - Easy Laravel deployment
- **AWS EC2** - Full control, scalable
- **Heroku** - Simple deployment
- **Laravel Forge** - Managed Laravel hosting
- **Cloudways** - Managed cloud hosting

#### Frontend Options
- **Vercel** - Optimized for React, free tier
- **Netlify** - Easy deployment, free tier
- **AWS S3 + CloudFront** - Highly scalable
- **Cloudflare Pages** - Global CDN
- **Firebase Hosting** - Fast deployment

### Monitoring & Maintenance

#### Application Monitoring
- Set up error tracking (Sentry, Bugsnag)
- Configure Laravel logs
- Monitor API response times
- Track user activity patterns

#### Database Monitoring
- Regular backups (daily recommended)
- Monitor query performance
- Track database size growth
- Set up replication for high availability

#### Security Monitoring
- Review PHI access logs regularly
- Monitor failed login attempts
- Track unusual activity patterns
- Regular security updates

### Backup Strategy
```bash
# Database backup (daily cron job)
mysqldump -u user -p kaagapay_production > backup_$(date +%Y%m%d).sql

# File storage backup
tar -czf storage_backup_$(date +%Y%m%d).tar.gz storage/
```

## Regulatory Compliance

### Data Privacy Act of 2012 (RA 10173)
Ka-Agapay is designed with full compliance to the Philippine Data Privacy Act:

- **Transparency**: Clear privacy notices and consent forms
- **Legitimate Purpose**: Purpose specification for all PHI access
- **Proportionality**: Collect only necessary health information
- **Data Subject Rights**: Access, correction, objection, deletion rights
- **Security Measures**: Encryption, access controls, audit trails
- **Accountability**: Comprehensive logging and monitoring
- **Data Sharing**: Controlled cross-RHU access with justification
- **Retention**: Configurable data retention policies

### Healthcare Information Standards
- Follows DOH (Department of Health) guidelines for health information systems
- Compatible with FHSIS (Field Health Service Information System) reporting
- Supports PhilHealth integration (future)
- Medical certificate formats follow DOH standards

### Accessibility Standards
- WCAG 2.1 Level AA compliance
- Keyboard navigation support
- Screen reader compatible
- Customizable text size and contrast
- Color-blind friendly design

## Enhanced Testing

### Backend Testing
```bash
# Run PHPUnit tests
php artisan test

# Test with coverage
php artisan test --coverage
```

**Test Coverage Areas**:
- Unit tests for models and services
- Feature tests for API endpoints
- Authorization and policy tests
- Database transaction tests
- PHI access logging tests

### Frontend Testing
```bash
# Run Jest tests
npm test

# Run with coverage
npm test -- --coverage
```

**Test Coverage Areas**:
- Component unit tests (React Testing Library)
- Integration tests for auth flow
- API service tests
- Accessibility tests
- E2E tests with Cypress (recommended)

### Security Testing
- Penetration testing for PHI access controls
- OWASP Top 10 vulnerability scanning
- SQL injection testing
- XSS vulnerability testing
- Authentication bypass testing
- API rate limiting validation

## Support & Documentation

### For Developers
- API routes documented in [routes/api.php](kaagapay-backend/routes/api.php)
- Database schema in `database/migrations/`
- Model relationships in `app/Models/`
- Controllers documented with PHPDoc blocks
- React components with JSDoc comments

### For Users
- User manual (to be created)
- Video tutorials (to be created)
- FAQ section in the app
- In-app help system

### For Healthcare Workers
- Staff training manual (to be created)
- Workflow guides for each module
- Best practices documentation
- Troubleshooting guide

## Contributing

This is a healthcare system handling protected health information (PHI). Contributions should:
1. Follow PSR-12 coding standards (PHP)
2. Follow Airbnb React style guide (JavaScript)
3. Include tests for new features
4. Maintain PHI access logging
5. Document API changes
6. Consider data privacy implications

## License

MIT License - See LICENSE file for details

## Acknowledgments

- Built for Rural Health Units in the Philippines
- Designed to support DOH health programs
- Compliant with Philippine Data Privacy Act (RA 10173)
- Follows DOH FHSIS guidelines

## Project Information

- **Repository**: https://github.com/taduranmiggy/kaagapay
- **Backend**: Laravel 10 (PHP 8.1+)
- **Frontend**: React 18 with Vite
- **Database**: MySQL 8.0
- **Version**: 1.0.0
- **Status**: Active Development

---

**Ka-Agapay** - Modernizing Rural Health Unit Services in the Philippines 🏥🇵🇭
