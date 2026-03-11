<?php

namespace App\Services;

use App\Models\ActivityLog;
use App\Models\User;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Request;

class AuditService
{
    /**
     * Log an activity.
     */
    public function log(
        string $action,
        string $description,
        ?string $modelType = null,
        ?int $modelId = null,
        array $oldValues = [],
        array $newValues = [],
        ?User $user = null
    ): ActivityLog {
        $user = $user ?? Auth::user();

        return ActivityLog::create([
            'user_id' => $user?->id,
            'action' => $action,
            'description' => $description,
            'model_type' => $modelType,
            'model_id' => $modelId,
            'old_values' => $oldValues ?: null,
            'new_values' => $newValues ?: null,
            'ip_address' => Request::ip(),
            'user_agent' => Request::userAgent(),
        ]);
    }

    /**
     * Log a create action.
     */
    public function logCreated($model, ?string $description = null): ActivityLog
    {
        $modelType = get_class($model);
        $modelName = class_basename($model);
        
        return $this->log(
            action: 'created',
            description: $description ?? "{$modelName} #{$model->id} was created",
            modelType: $modelType,
            modelId: $model->id,
            newValues: $model->toArray()
        );
    }

    /**
     * Log an update action.
     */
    public function logUpdated($model, array $oldValues, ?string $description = null): ActivityLog
    {
        $modelType = get_class($model);
        $modelName = class_basename($model);
        $changes = $model->getChanges();
        
        return $this->log(
            action: 'updated',
            description: $description ?? "{$modelName} #{$model->id} was updated",
            modelType: $modelType,
            modelId: $model->id,
            oldValues: array_intersect_key($oldValues, $changes),
            newValues: $changes
        );
    }

    /**
     * Log a delete action.
     */
    public function logDeleted($model, ?string $description = null): ActivityLog
    {
        $modelType = get_class($model);
        $modelName = class_basename($model);
        
        return $this->log(
            action: 'deleted',
            description: $description ?? "{$modelName} #{$model->id} was deleted",
            modelType: $modelType,
            modelId: $model->id,
            oldValues: $model->toArray()
        );
    }

    /**
     * Log a login action.
     */
    public function logLogin(User $user): ActivityLog
    {
        return $this->log(
            action: 'login',
            description: "User {$user->name} logged in",
            modelType: User::class,
            modelId: $user->id,
            user: $user
        );
    }

    /**
     * Log a logout action.
     */
    public function logLogout(User $user): ActivityLog
    {
        return $this->log(
            action: 'logout',
            description: "User {$user->name} logged out",
            modelType: User::class,
            modelId: $user->id,
            user: $user
        );
    }

    /**
     * Log a failed login attempt.
     */
    public function logFailedLogin(string $email): ActivityLog
    {
        return $this->log(
            action: 'failed_login',
            description: "Failed login attempt for {$email}",
            newValues: ['email' => $email]
        );
    }

    /**
     * Log a password change.
     */
    public function logPasswordChanged(User $user): ActivityLog
    {
        return $this->log(
            action: 'password_changed',
            description: "User {$user->name} changed their password",
            modelType: User::class,
            modelId: $user->id,
            user: $user
        );
    }

    /**
     * Log role change.
     */
    public function logRoleChanged(User $user, string $oldRole, string $newRole): ActivityLog
    {
        return $this->log(
            action: 'role_changed',
            description: "User {$user->name} role changed from {$oldRole} to {$newRole}",
            modelType: User::class,
            modelId: $user->id,
            oldValues: ['role' => $oldRole],
            newValues: ['role' => $newRole]
        );
    }

    /**
     * Log appointment action.
     */
    public function logAppointment(string $action, $appointment, ?string $details = null): ActivityLog
    {
        $actions = [
            'scheduled' => 'Appointment scheduled',
            'confirmed' => 'Appointment confirmed',
            'cancelled' => 'Appointment cancelled',
            'completed' => 'Appointment completed',
            'no_show' => 'Patient no-show recorded',
            'rescheduled' => 'Appointment rescheduled',
        ];

        $description = $actions[$action] ?? "Appointment {$action}";
        if ($details) {
            $description .= ": {$details}";
        }

        return $this->log(
            action: "appointment_{$action}",
            description: $description,
            modelType: get_class($appointment),
            modelId: $appointment->id
        );
    }

    /**
     * Log referral action.
     */
    public function logReferral(string $action, $referral): ActivityLog
    {
        $actions = [
            'created' => 'Referral created',
            'approved' => 'Referral approved',
            'sent' => 'Referral sent to facility',
            'received' => 'Referral received by facility',
            'completed' => 'Referral completed',
            'cancelled' => 'Referral cancelled',
        ];

        return $this->log(
            action: "referral_{$action}",
            description: $actions[$action] ?? "Referral {$action}",
            modelType: get_class($referral),
            modelId: $referral->id
        );
    }

    /**
     * Log certificate action.
     */
    public function logCertificate(string $action, $certificate): ActivityLog
    {
        $actions = [
            'created' => 'Medical certificate created',
            'submitted' => 'Certificate submitted for approval',
            'approved' => 'Certificate approved by MHO',
            'issued' => 'Certificate issued',
            'cancelled' => 'Certificate cancelled',
        ];

        return $this->log(
            action: "certificate_{$action}",
            description: $actions[$action] ?? "Certificate {$action}",
            modelType: get_class($certificate),
            modelId: $certificate->id
        );
    }

    /**
     * Log sensitive data access.
     */
    public function logSensitiveAccess(string $dataType, ?int $patientId = null, ?string $details = null): ActivityLog
    {
        return $this->log(
            action: 'sensitive_access',
            description: "Accessed sensitive data: {$dataType}" . ($details ? " - {$details}" : ''),
            modelType: User::class,
            modelId: $patientId
        );
    }

    /**
     * Log data export.
     */
    public function logExport(string $reportType, array $filters = []): ActivityLog
    {
        return $this->log(
            action: 'data_export',
            description: "Exported {$reportType} report",
            newValues: ['filters' => $filters]
        );
    }

    /**
     * Get activity logs with filters.
     */
    public function getActivityLogs(array $filters = [], int $perPage = 20)
    {
        $query = ActivityLog::with('user:id,name,role');

        if (isset($filters['user_id'])) {
            $query->where('user_id', $filters['user_id']);
        }

        if (isset($filters['action'])) {
            $query->where('action', $filters['action']);
        }

        if (isset($filters['model_type'])) {
            $query->where('model_type', $filters['model_type']);
        }

        if (isset($filters['start_date']) && isset($filters['end_date'])) {
            $query->whereBetween('created_at', [$filters['start_date'], $filters['end_date']]);
        }

        if (isset($filters['search'])) {
            $query->where('description', 'like', "%{$filters['search']}%");
        }

        return $query->orderBy('created_at', 'desc')->paginate($perPage);
    }

    /**
     * Get user activity summary.
     */
    public function getUserActivitySummary(User $user, int $days = 30): array
    {
        $startDate = now()->subDays($days);

        $logs = ActivityLog::where('user_id', $user->id)
            ->where('created_at', '>=', $startDate)
            ->get();

        return [
            'total_activities' => $logs->count(),
            'by_action' => $logs->groupBy('action')->map->count(),
            'by_day' => $logs->groupBy(fn($log) => $log->created_at->toDateString())->map->count(),
            'last_login' => $logs->where('action', 'login')->sortByDesc('created_at')->first()?->created_at,
        ];
    }
}
