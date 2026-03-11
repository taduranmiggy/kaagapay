<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Consultation extends Model
{
    use HasFactory;

    protected $fillable = [
        'consultation_number',
        'patient_id',
        'nurse_id',
        'doctor_id',
        'chief_complaint',
        'symptoms',
        'medical_history',
        'vital_signs',
        'triage_notes',
        'triage_completed_at',
        'doctor_assessment',
        'diagnosis',
        'treatment_plan',
        'consultation_type',
        'status',
        'rhu_assigned',
        'scheduled_at',
        'started_at',
        'completed_at',
        'requires_physical_visit',
        'follow_up_date',
        'follow_up_notes',
        'priority',
        'attachments',
        'cancellation_reason',
        'cancelled_at',
        'cancelled_by',
        'mho_reviewed_by',
        'mho_reviewed_at',
        'mho_approval_notes',
        'mho_rejection_reason',
    ];

    protected $casts = [
        'vital_signs' => 'array',
        'attachments' => 'array',
        'triage_completed_at' => 'datetime',
        'scheduled_at' => 'datetime',
        'started_at' => 'datetime',
        'completed_at' => 'datetime',
        'cancelled_at' => 'datetime',
        'follow_up_date' => 'date',
        'requires_physical_visit' => 'boolean',
        'mho_reviewed_at' => 'datetime',
    ];

    const STATUS_PENDING = 'pending';
    const STATUS_NURSE_REVIEW = 'nurse_review';
    const STATUS_DOCTOR_ASSIGNED = 'doctor_assigned';
    const STATUS_IN_CONSULTATION = 'in_consultation';
    const STATUS_PENDING_MHO_APPROVAL = 'pending_mho_approval';
    const STATUS_MHO_APPROVED = 'mho_approved';
    const STATUS_MHO_REJECTED = 'mho_rejected';
    const STATUS_COMPLETED = 'completed';
    const STATUS_CANCELLED = 'cancelled';
    const STATUS_FOLLOW_UP_NEEDED = 'follow_up_needed';
    const STATUS_REFERRED = 'referred';

    const TYPE_VIRTUAL = 'virtual';
    const TYPE_PHONE = 'phone';
    const TYPE_CHAT = 'chat';
    const TYPE_VIDEO = 'video';
    const TYPE_WALK_IN = 'walk_in';

    const PRIORITY_LOW = 'low';
    const PRIORITY_NORMAL = 'normal';
    const PRIORITY_HIGH = 'high';
    const PRIORITY_URGENT = 'urgent';

    /**
     * Boot method to generate consultation number.
     */
    protected static function boot()
    {
        parent::boot();

        static::creating(function ($consultation) {
            if (!$consultation->consultation_number) {
                $consultation->consultation_number = static::generateConsultationNumber();
            }
        });
    }

    /**
     * Generate unique consultation number.
     */
    public static function generateConsultationNumber(): string
    {
        $year = date('Y');
        $lastConsultation = static::whereYear('created_at', $year)
            ->orderBy('id', 'desc')
            ->first();

        $sequence = 1;
        if ($lastConsultation && preg_match('/CONS-\d{4}-(\d+)/', $lastConsultation->consultation_number, $matches)) {
            $sequence = (int)$matches[1] + 1;
        }

        return sprintf('CONS-%s-%05d', $year, $sequence);
    }

    /**
     * Get the patient.
     */
    public function patient(): BelongsTo
    {
        return $this->belongsTo(User::class, 'patient_id');
    }

    /**
     * Get the nurse.
     */
    public function nurse(): BelongsTo
    {
        return $this->belongsTo(User::class, 'nurse_id');
    }

    /**
     * Get the doctor.
     */
    public function doctor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'doctor_id');
    }

    /**
     * Get the user who cancelled.
     */
    public function cancelledByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cancelled_by');
    }

    /**
     * Get the MHO/Super Admin who reviewed.
     */
    public function mhoReviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'mho_reviewed_by');
    }

    /**
     * Get consultation messages.
     */
    public function messages(): HasMany
    {
        return $this->hasMany(ConsultationMessage::class)->orderBy('created_at', 'asc');
    }

    /**
     * Get the prescription for this consultation.
     */
    public function prescription(): HasOne
    {
        return $this->hasOne(Prescription::class);
    }

    /**
     * Scope for pending consultations.
     */
    public function scopePending($query)
    {
        return $query->where('status', self::STATUS_PENDING);
    }

    /**
     * Scope for active consultations.
     */
    public function scopeActive($query)
    {
        return $query->whereIn('status', [
            self::STATUS_PENDING,
            self::STATUS_NURSE_REVIEW,
            self::STATUS_DOCTOR_ASSIGNED,
            self::STATUS_IN_CONSULTATION,
        ]);
    }

    /**
     * Scope by RHU.
     */
    public function scopeByRhu($query, string $rhu)
    {
        return $query->where('rhu_assigned', $rhu);
    }

    /**
     * Get duration of consultation in minutes.
     */
    public function getDurationInMinutesAttribute(): ?int
    {
        if (!$this->started_at || !$this->completed_at) {
            return null;
        }
        return $this->started_at->diffInMinutes($this->completed_at);
    }

    /**
     * Check if consultation is active.
     */
    public function isActive(): bool
    {
        return in_array($this->status, [
            self::STATUS_PENDING,
            self::STATUS_NURSE_REVIEW,
            self::STATUS_DOCTOR_ASSIGNED,
            self::STATUS_IN_CONSULTATION,
        ]);
    }

    /**
     * Check if can be cancelled.
     */
    public function canBeCancelled(): bool
    {
        return !in_array($this->status, [
            self::STATUS_COMPLETED,
            self::STATUS_CANCELLED,
        ]);
    }

    /**
     * Assign nurse for triage.
     */
    public function assignNurse(User $nurse): void
    {
        $this->update([
            'nurse_id' => $nurse->id,
            'status' => self::STATUS_NURSE_REVIEW,
        ]);
    }

    /**
     * Complete triage.
     */
    public function completeTriage(string $notes): void
    {
        $this->update([
            'triage_notes' => $notes,
            'triage_completed_at' => now(),
        ]);
    }

    /**
     * Assign doctor.
     */
    public function assignDoctor(User $doctor): void
    {
        $this->update([
            'doctor_id' => $doctor->id,
            'status' => self::STATUS_DOCTOR_ASSIGNED,
        ]);
    }

    /**
     * Start consultation.
     */
    public function startConsultation(): void
    {
        $this->update([
            'status' => self::STATUS_IN_CONSULTATION,
            'started_at' => now(),
        ]);
    }

    /**
     * Complete consultation.
     */
    public function complete(array $data = []): void
    {
        $this->update(array_merge([
            'status' => self::STATUS_COMPLETED,
            'completed_at' => now(),
        ], $data));

        // Update health worker statistics
        if ($this->doctor_id) {
            $profile = HealthWorkerProfile::where('user_id', $this->doctor_id)->first();
            if ($profile) {
                $profile->incrementConsultationCount();
            }
        }
    }

    /**
     * Cancel consultation.
     */
    public function cancel(User $cancelledBy, string $reason): void
    {
        $this->update([
            'status' => self::STATUS_CANCELLED,
            'cancelled_at' => now(),
            'cancelled_by' => $cancelledBy->id,
            'cancellation_reason' => $reason,
        ]);
    }

    /**
     * Mark as needing follow-up.
     */
    public function markForFollowUp(string $date, ?string $notes = null): void
    {
        $this->update([
            'status' => self::STATUS_FOLLOW_UP_NEEDED,
            'follow_up_date' => $date,
            'follow_up_notes' => $notes,
        ]);
    }

    /**
     * Submit consultation for MHO/Super Admin approval.
     */
    public function submitForMhoApproval(): void
    {
        $this->update([
            'status' => self::STATUS_PENDING_MHO_APPROVAL,
        ]);
    }

    /**
     * Approve consultation by MHO/Super Admin.
     */
    public function mhoApprove(User $reviewer, ?string $notes = null): void
    {
        $this->update([
            'status' => self::STATUS_MHO_APPROVED,
            'mho_reviewed_by' => $reviewer->id,
            'mho_reviewed_at' => now(),
            'mho_approval_notes' => $notes,
        ]);
    }

    /**
     * Reject consultation by MHO/Super Admin.
     */
    public function mhoReject(User $reviewer, string $reason): void
    {
        $this->update([
            'status' => self::STATUS_MHO_REJECTED,
            'mho_reviewed_by' => $reviewer->id,
            'mho_reviewed_at' => now(),
            'mho_rejection_reason' => $reason,
        ]);
    }

    /**
     * Check if consultation is pending MHO approval.
     */
    public function isPendingMhoApproval(): bool
    {
        return $this->status === self::STATUS_PENDING_MHO_APPROVAL;
    }

    /**
     * Scope for consultations pending MHO approval.
     */
    public function scopePendingMhoApproval($query)
    {
        return $query->where('status', self::STATUS_PENDING_MHO_APPROVAL);
    }
}
