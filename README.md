# Ka-Agapay: Health Service Hub

A comprehensive mobile-centric health service portal system with AI-assisted program promotion and digital queueing for RHU1 and RHU2.

## System Architecture

### Backend (Laravel)
- **Framework**: Laravel 10
- **Authentication**: Laravel Sanctum (token-based)
- **Database**: MySQL with Eloquent ORM
- **API**: RESTful architecture with JSON responses

### Frontend (React)
- **Framework**: React 18 with Hooks
- **Routing**: React Router v6
- **State Management**: Zustand
- **API Client**: Axios with interceptors\

- **Styling**: Tailwind CSS

## Project Structure

### Backend Structure
```
kaagapay-backend/
├── app/
│   ├── Http/
│   │   ├── Controllers/API/
│   │   │   ├── AuthController.php
│   │   │   ├── UserController.php
│   │   │   ├── AppointmentController.php
│   │   │   ├── RecordController.php
│   │   │   ├── QueueController.php
│   │   │   └── ActivityLogController.php
│   │   ├── Middleware/
│   │   │   ├── EnsureTokenIsValid.php
│   │   │   └── LogActivity.php
│   │   ├── Requests/
│   │   │   └── StoreUserRequest.php
│   │   └── Resources/
│   │       └── UserResource.php
│   ├── Models/
│   │   ├── User.php
│   │   ├── Appointment.php
│   │   ├── Record.php
│   │   ├── Queue.php
│   │   ├── ActivityLog.php
│   │   └── Attachment.php
├── database/
│   ├── migrations/
│   │   ├── 2024_01_01_000001_create_users_table.php
│   │   ├── 2024_01_01_000002_create_records_table.php
│   │   ├── 2024_01_01_000003_create_appointments_table.php
│   │   ├── 2024_01_01_000004_create_queues_table.php
│   │   ├── 2024_01_01_000005_create_attachments_table.php
│   │   └── 2024_01_01_000006_create_activity_logs_table.php
│   └── seeders/
├── routes/
│   └── api.php
├── config/
│   ├── app.php
│   ├── database.php
│   └── sanctum.php
├── .env.example
└── composer.json
```

### Frontend Structure
```
kaagapay-frontend/
├── src/
│   ├── components/
│   │   ├── ProtectedRoute.jsx
│   │   └── PublicRoute.jsx
│   ├── context/
│   │   ├── AuthContext.jsx
│   │   └── authStore.js
│   ├── hooks/
│   │   └── index.js
│   ├── pages/
│   │   ├── LoginPage.jsx
│   │   ├── RegisterPage.jsx
│   │   ├── Dashboard.jsx
│   │   ├── AppointmentsPage.jsx
│   │   └── RecordsPage.jsx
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

## Database Schema

### Users Table
```
- id (Primary Key)
- name (string)
- email (unique)
- phone_number (nullable)
- password
- role (admin, staff, user)
- rhu_assigned (RHU1, RHU2)
- is_active (boolean)
- email_verified_at (timestamp)
- timestamps
```

### Appointments Table
```
- id (Primary Key)
- user_id (Foreign Key)
- appointment_type (string)
- title (string)
- description (nullable)
- scheduled_date (date)
- scheduled_time (time)
- rhu_assigned (RHU1, RHU2)
- status (pending, confirmed, in_progress, completed, cancelled, no_show)
- queue_number (nullable)
- notes (nullable)
- timestamps
```

### Records Table
```
- id (Primary Key)
- user_id (Foreign Key)
- record_type (string)
- title (string)
- description (nullable)
- data (json)
- rhu_assigned (RHU1, RHU2)
- status (draft, submitted, approved, rejected)
- submitted_at (timestamp)
- timestamps
```

### Queues Table
```
- id (Primary Key)
- appointment_id (Foreign Key)
- queue_number (string, unique)
- position (integer)
- status (waiting, serving, completed, cancelled)
- service_start_time (timestamp)
- service_end_time (timestamp)
- rhu_assigned (RHU1, RHU2)
- timestamps
```

### Activity Logs Table
```
- id (Primary Key)
- user_id (Foreign Key)
- action (string)
- description (string)
- model_type (string)
- model_id (integer)
- ip_address (nullable)
- user_agent (nullable)
- data_changes (json)
- timestamps
```

### Attachments Table
```
- id (Primary Key)
- record_id (Foreign Key)
- file_name (string)
- file_path (string)
- file_type (string)
- file_size (integer)
- uploaded_by (Foreign Key to users)
- timestamps
```

## API Endpoints

### Authentication Endpoints
```
POST   /api/auth/register          - Register new user
POST   /api/auth/login             - User login
POST   /api/auth/logout            - User logout (protected)
GET    /api/auth/me                - Get current user (protected)
POST   /api/auth/refresh           - Refresh token (protected)
```

### User Endpoints
```
GET    /api/users                  - List all users (admin)
GET    /api/users/{id}             - Get user details (admin or self)
PUT    /api/users/{id}             - Update user (admin or self)
DELETE /api/users/{id}             - Delete user (admin)
PATCH  /api/users/{id}/toggle-active    - Toggle user active status (admin)
PATCH  /api/users/{id}/update-role      - Update user role (admin)
```

### Appointment Endpoints
```
GET    /api/appointments           - List appointments (with filters)
POST   /api/appointments           - Create appointment
GET    /api/appointments/{id}      - Get appointment details
PUT    /api/appointments/{id}      - Update appointment
POST   /api/appointments/{id}/cancel    - Cancel appointment
DELETE /api/appointments/{id}      - Delete appointment
```

### Record Endpoints
```
GET    /api/records                - List records (with filters)
POST   /api/records                - Create record
GET    /api/records/{id}           - Get record details
PUT    /api/records/{id}           - Update record
POST   /api/records/{id}/submit    - Submit record
POST   /api/records/{id}/approve   - Approve record (staff/admin)
POST   /api/records/{id}/reject    - Reject record (staff/admin)
DELETE /api/records/{id}           - Delete record
```

### Queue Endpoints
```
GET    /api/queues                 - Get queue for RHU
POST   /api/queues/next-number     - Get next queue number
PATCH  /api/queues/{id}/status     - Update queue status (staff)
```

### Activity Log Endpoints
```
GET    /api/activity-logs          - List all logs (admin)
GET    /api/activity-logs/my-logs  - Get user's logs
GET    /api/activity-logs/{id}     - Get log details
GET    /api/activity-logs/dashboard/stats - Dashboard statistics (admin)
```

## Setup Instructions

### Backend Setup

1. **Clone and Setup**
```bash
cd kaagapay-backend
cp .env.example .env
composer install
php artisan key:generate
```

2. **Configure Database**
Update `.env` with your MySQL credentials:
```
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=kaagapay
DB_USERNAME=root
DB_PASSWORD=
```

3. **Run Migrations**
```bash
php artisan migrate
php artisan migrate:seed  # if seeders are available
```

4. **Start Server**
```bash
php artisan serve
```

### Frontend Setup

1. **Install Dependencies**
```bash
cd kaagapay-frontend
npm install
```

2. **Configure Environment**
```bash
cp .env.example .env
# Update VITE_API_URL if needed
```

3. **Start Development Server**
```bash
npm run dev
```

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

### Admin Role
- View all users
- Manage user roles and status
- View all appointments and records
- Approve/reject records
- Access activity logs and statistics

### Staff Role
- View appointments and records for assigned RHU
- Update queue status
- Approve/reject records for assigned RHU
- View own activity

### User Role
- View own appointments
- Create/manage own appointments
- Create/view own records
- Submit records for review

## Data Flow

### Creating an Appointment
```
1. User fills form in AppointmentsPage.jsx
2. Form validated locally
3. POST /api/appointments with data
4. Backend creates record in database
5. Response returned to frontend
6. Component re-fetches data
7. Table updated with new appointment
```

### Submitting a Record
```
1. User creates record in draft status
2. User clicks "Submit"
3. POST /api/records/{id}/submit
4. Backend updates status to "submitted"
5. Staff notified of pending review
6. Staff can approve/reject
7. User receives notification of decision
```

### Queue Management
```
1. Appointment scheduled
2. Staff generates queue number via POST /api/queues/next-number
3. Queue entry created with status "waiting"
4. Queue displayed to users
5. Staff updates status to "serving" when called
6. Staff updates status to "completed" after service
```

## Security Features

### Authentication
- Token-based authentication via Laravel Sanctum
- CORS configuration for frontend domain
- Token expiration support
- Refresh token functionality

### Authorization
- Role-based access control (RBAC)
- Policy-based authorization on controllers
- User can only access own data unless admin
- Staff limited to assigned RHU

### Data Protection
- Password hashing with bcrypt
- Input validation on backend
- SQL injection prevention via Eloquent
- CSRF protection via Laravel middleware

### Activity Logging
- All user actions logged
- IP address and user agent captured
- Data changes tracked (before/after)
- Audit trail for compliance

## Scalability Features

### Database
- Indexes on frequently queried columns
- Relationship eager loading to prevent N+1 queries
- Pagination on list endpoints
- Connection pooling support

### API
- Stateless design for horizontal scaling
- JWT tokens (Sanctum) for distributed auth
- Response caching capability
- Rate limiting support

### Frontend
- Code splitting with React Router
- Lazy loading components
- State management with Zustand (lightweight)
- API response caching with React Query ready

### Future Enhancements
- WebSocket support for real-time queue updates
- Push notifications for appointment reminders
- Mobile app integration (native iOS/Android)
- AI-powered program recommendations
- Advanced analytics and reporting
- Multi-language support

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

### Backend Deployment
1. Configure production `.env`
2. Run migrations on production
3. Set up proper logging
4. Configure error reporting (Sentry)
5. Set up backup strategy

### Frontend Deployment
1. Build production bundle: `npm run build`
2. Deploy `dist` folder to CDN or web server
3. Configure API URL environment variable
4. Set up monitoring

## Support & Documentation

For API documentation, refer to API Endpoints section above.
For component documentation, see component files with JSDoc comments.
For database schema, refer to migration files in `database/migrations/`.

## License

MIT License - See LICENSE file for details
