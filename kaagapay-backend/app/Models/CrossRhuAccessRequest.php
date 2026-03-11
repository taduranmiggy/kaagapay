<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CrossRhuAccessRequest extends Model
{
    use HasFactory;

    protected $fillable = [
        'requester_id',
        'patient_id',
        'requester_rhu',
        'patient_rhu',
        'reason',
        'access_type',
        'duration_hours',
        'status',
        'reviewed_by',
        'reviewed_at',
        'review_notes',
        'access_granted_until',
    ];

    protected $casts = [
        'duration_hours' => 'integer',
        'reviewed_at' => 'datetime',
        'access_granted_until' => 'datetime',
    ];

    // Status constants
    const STATUS_PENDING = 'pending';
    const STATUS_APPROVED = 'approved';
    const STATUS_DENIED = 'denied';
    const STATUS_EXPIRED = 'expired';
    const STATUS_REVOKED = 'revoked';

    const STATUSES = [
        self::STATUS_PENDING => 'Pending Review',
        self::STATUS_APPROVED => 'Approved',
        self::STATUS_DENIED => 'Denied',
        self::STATUS_EXPIRED => 'Expired',
        self::STATUS_REVOKED => 'Revoked',
    ];

    // Access Type constants
    const ACCESS_VIEW_ONLY = 'view_only';
    const ACCESS_FULL = 'full_access';
    const ACCESS_EMERGENCY = 'emergency';

    const ACCESS_TYPES = [
        self::ACCESS_VIEW_ONLY => 'View Only',
        self::ACCESS_FULL => 'Full Access',
        self::ACCESS_EMERGENCY => 'Emergency Access (Immediate)',
    ];

    // Relationships
    public function requester()
    {
        return $this->belongsTo(User::class, 'requester_id');
    }

    public function patient()
    {
        return $this->belongsTo(User::class, 'patient_id');
    }

    public function reviewer()
    {
        return $this->belongsTo(User::class, 'reviewed_by');
    }

    public function activeAccess()
    {
        return $this->hasOne(ActiveCrossRhuAccess::class, 'request_id');
    }

    // Scopes
    public function scopePending($query)
    {
        return $query->where('status', self::STATUS_PENDING);
    }

    public function scopeApproved($query)
    {
        return $query->where('status', self::STATUS_APPROVED);
    }

    public function scopeForRequester($query, $userId)
    {
        return $query->where('requester_id', $userId);
    }

    public function scopeForPatient($query, $patientId)
    {
        return $query->where('patient_id', $patientId);
    }

    public function scopeForRhu($query, $rhu)
    {
        return $query->where('patient_rhu', $rhu);
    }

    // Methods
    public function approve($reviewerId, $notes = null)
    {
        $this->update([
            'status' => self::STATUS_APPROVED,
            'reviewed_by' => $reviewerId,
            'reviewed_at' => now(),
            'review_notes' => $notes,
            'access_granted_until' => now()->addHours($this->duration_hours),
        ]);

        // Create active access record
        ActiveCrossRhuAccess::create([
            'request_id' => $this->id,
            'user_id' => $this->requester_id,
            'patient_id' => $this->patient_id,
            'access_type' => $this->access_type,
            'granted_at' => now(),
            'expires_at' => $this->access_granted_until,
            'is_active' => true,
        ]);

        return $this;
    }

    public function deny($reviewerId, $notes = null)
    {
        $this->update([
            'status' => self::STATUS_DENIED,
            'reviewed_by' => $reviewerId,
            'reviewed_at' => now(),
            'review_notes' => $notes,
        ]);

        return $this;
    }

    public function revoke($reviewerId, $notes = null)
    {
        $this->update([
            'status' => self::STATUS_REVOKED,
            'reviewed_by' => $reviewerId,
            'reviewed_at' => now(),
            'review_notes' => $notes,
        ]);

        // Deactivate access
        if ($this->activeAccess) {
            $this->activeAccess->update(['is_active' => false]);
        }

        return $this;
    }

    public function isActive()
    {
        return $this->status === self::STATUS_APPROVED 
            && $this->access_granted_until 
            && $this->access_granted_until->isFuture();
    }

    // Static methods
    public static function requestAccess($requesterId, $patientId, $reason, $accessType = 'view_only', $durationHours = 24)
    {
        $requester = User::findOrFail($requesterId);
        $patient = User::findOrFail($patientId);

        // Check if there's already an active or pending request
        $existing = self::where('requester_id', $requesterId)
            ->where('patient_id', $patientId)
            ->whereIn('status', [self::STATUS_PENDING, self::STATUS_APPROVED])
            ->where(function ($q) {
                $q->whereNull('access_granted_until')
                    ->orWhere('access_granted_until', '>', now());
            })
            ->first();

        if ($existing) {
            return $existing;
        }

        return self::create([
            'requester_id' => $requesterId,
            'patient_id' => $patientId,
            'requester_rhu' => $requester->rhu_assigned ?? 'rhu_1',
            'patient_rhu' => $patient->rhu_assigned ?? 'rhu_1',
            'reason' => $reason,
            'access_type' => $accessType,
            'duration_hours' => $durationHours,
            'status' => self::STATUS_PENDING,
        ]);
    }

    public static function hasActiveAccess($userId, $patientId)
    {
        return ActiveCrossRhuAccess::where('user_id', $userId)
            ->where('patient_id', $patientId)
            ->where('is_active', true)
            ->where('expires_at', '>', now())
            ->exists();
    }
}
