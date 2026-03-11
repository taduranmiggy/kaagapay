<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'name',
        'email',
        'phone_number',
        'password',
        'role',
        'rhu_assigned',
        'is_active',
        'email_verified_at',
        'accessibility_settings',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var array<int, string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'email_verified_at' => 'datetime',
        'is_active' => 'boolean',
        'accessibility_settings' => 'array',
    ];

    /**
     * Role constants with hierarchy
     * super_admin > admin > staff > user
     */
    const ROLE_SUPER_ADMIN = 'super_admin';
    const ROLE_ADMIN = 'admin';
    const ROLE_STAFF = 'staff';
    const ROLE_USER = 'user';

    /**
     * Role hierarchy for permission checking
     */
    const ROLE_HIERARCHY = [
        'super_admin' => 4,
        'admin' => 3,
        'staff' => 2,
        'user' => 1,
    ];

    /**
     * Default accessibility settings
     */
    const DEFAULT_ACCESSIBILITY_SETTINGS = [
        'font_size' => 'normal',        // normal, large, extra-large
        'high_contrast' => false,
        'reduce_motion' => false,
        'screen_reader_mode' => false,
        'keyboard_navigation' => true,
        'color_scheme' => 'default',    // default, dark, high-contrast
    ];

    /**
     * Get all appointments for this user
     */
    public function appointments()
    {
        return $this->hasMany(Appointment::class);
    }

    /**
     * Get all records/submissions for this user
     */
    public function records()
    {
        return $this->hasMany(Record::class);
    }

    /**
     * Get all activity logs for this user
     */
    public function activityLogs()
    {
        return $this->hasMany(ActivityLog::class);
    }

    /**
     * Get patient profile for this user
     */
    public function patientProfile()
    {
        return $this->hasOne(PatientProfile::class);
    }

    /**
     * Get health worker profile for this user
     */
    public function healthWorkerProfile()
    {
        return $this->hasOne(HealthWorkerProfile::class);
    }

    /**
     * Get consultations where user is the patient
     */
    public function consultationsAsPatient()
    {
        return $this->hasMany(Consultation::class, 'patient_id');
    }

    /**
     * Get consultations where user is the nurse
     */
    public function consultationsAsNurse()
    {
        return $this->hasMany(Consultation::class, 'nurse_id');
    }

    /**
     * Get consultations where user is the doctor
     */
    public function consultationsAsDoctor()
    {
        return $this->hasMany(Consultation::class, 'doctor_id');
    }

    /**
     * Get prescriptions received by this user (as patient)
     */
    public function prescriptionsReceived()
    {
        return $this->hasMany(Prescription::class, 'patient_id');
    }

    /**
     * Get prescriptions issued by this user (as doctor)
     */
    public function prescriptionsIssued()
    {
        return $this->hasMany(Prescription::class, 'prescribed_by');
    }

    /**
     * Get announcements created by this user
     */
    public function announcements()
    {
        return $this->hasMany(Announcement::class, 'created_by');
    }

    /**
     * Get AI chat logs for this user
     */
    public function aiChatLogs()
    {
        return $this->hasMany(AiChatLog::class);
    }

    /**
     * Check if user is super admin
     */
    public function isSuperAdmin()
    {
        return $this->role === self::ROLE_SUPER_ADMIN;
    }

    /**
     * Check if user has admin role (includes super_admin)
     */
    public function isAdmin()
    {
        return in_array($this->role, [self::ROLE_ADMIN, self::ROLE_SUPER_ADMIN]);
    }

    /**
     * Check if user has staff role or higher
     */
    public function isStaff()
    {
        return $this->hasMinimumRole(self::ROLE_STAFF);
    }

    /**
     * Check if user is a regular user
     */
    public function isUser()
    {
        return $this->role === self::ROLE_USER;
    }

    /**
     * Check if user has a specific role
     */
    public function hasRole($role)
    {
        return $this->role === $role;
    }

    /**
     * Check if user has any of the given roles
     */
    public function hasAnyRole(array $roles)
    {
        return in_array($this->role, $roles);
    }

    /**
     * Check if user has minimum role level
     */
    public function hasMinimumRole($minimumRole)
    {
        $userLevel = self::ROLE_HIERARCHY[$this->role] ?? 0;
        $requiredLevel = self::ROLE_HIERARCHY[$minimumRole] ?? 0;
        return $userLevel >= $requiredLevel;
    }

    /**
     * Check if user can manage another user
     */
    public function canManageUser(User $targetUser)
    {
        // Super admin can manage everyone
        if ($this->isSuperAdmin()) {
            return true;
        }

        // Admin can manage staff and users, but not other admins or super_admins
        if ($this->hasRole(self::ROLE_ADMIN)) {
            return in_array($targetUser->role, [self::ROLE_STAFF, self::ROLE_USER]);
        }

        return false;
    }

    /**
     * Get accessibility settings with defaults
     */
    public function getAccessibilitySettings()
    {
        return array_merge(
            self::DEFAULT_ACCESSIBILITY_SETTINGS,
            $this->accessibility_settings ?? []
        );
    }

    /**
     * Update accessibility settings
     */
    public function updateAccessibilitySettings(array $settings)
    {
        $currentSettings = $this->getAccessibilitySettings();
        $this->accessibility_settings = array_merge($currentSettings, $settings);
        $this->save();
        return $this->accessibility_settings;
    }

    /**
     * Get all available roles
     */
    public static function getAllRoles()
    {
        return [
            self::ROLE_SUPER_ADMIN,
            self::ROLE_ADMIN,
            self::ROLE_STAFF,
            self::ROLE_USER,
        ];
    }

    /**
     * Get roles that can be assigned by a user
     */
    public static function getAssignableRolesFor(User $assigner)
    {
        if ($assigner->isSuperAdmin()) {
            return [self::ROLE_ADMIN, self::ROLE_STAFF, self::ROLE_USER];
        }
        
        if ($assigner->hasRole(self::ROLE_ADMIN)) {
            return [self::ROLE_STAFF, self::ROLE_USER];
        }

        return [];
    }

    /**
     * Default notification preferences
     */
    const DEFAULT_NOTIFICATION_PREFERENCES = [
        'sms_appointments' => true,
        'sms_queue' => true,
        'email_updates' => false,
        'push_notifications' => true,
        'quiet_hours' => false,
        'quiet_start' => '22:00',
        'quiet_end' => '07:00',
    ];

    /**
     * Get all notifications for this user
     */
    public function notifications()
    {
        return $this->hasMany(Notification::class)->orderBy('created_at', 'desc');
    }

    /**
     * Get unread notifications count
     */
    public function unreadNotificationsCount()
    {
        return $this->notifications()->unread()->count();
    }

    /**
     * Get notification preferences with defaults
     */
    public function getNotificationPreferences()
    {
        return array_merge(
            self::DEFAULT_NOTIFICATION_PREFERENCES,
            $this->notification_preferences ?? []
        );
    }

    /**
     * Update notification preferences
     */
    public function updateNotificationPreferences(array $settings)
    {
        $currentSettings = $this->getNotificationPreferences();
        $this->notification_preferences = array_merge($currentSettings, $settings);
        $this->save();
        return $this->notification_preferences;
    }

    /**
     * Get all event registrations for this user
     */
    public function eventRegistrations()
    {
        return $this->hasMany(EventRegistration::class);
    }
}
