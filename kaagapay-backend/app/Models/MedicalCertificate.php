<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class MedicalCertificate extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'certificate_number',
        'patient_id',
        'issued_by',
        'approved_by',
        'rhu_assigned',
        'certificate_type',
        'purpose',
        'purpose_details',
        'examination_findings',
        'diagnosis',
        'recommendations',
        'illness_start_date',
        'illness_end_date',
        'sick_days',
        'date_issued',
        'valid_until',
        'status',
        'approved_at',
        'issued_at',
        'printed_by',
        'printed_at',
        'fee_amount',
        'fee_paid',
        'or_number',
        'notes',
    ];

    protected $casts = [
        'illness_start_date' => 'date',
        'illness_end_date' => 'date',
        'date_issued' => 'date',
        'valid_until' => 'date',
        'approved_at' => 'datetime',
        'issued_at' => 'datetime',
        'printed_at' => 'datetime',
        'fee_amount' => 'decimal:2',
        'fee_paid' => 'boolean',
    ];

    /**
     * Standard certificate fees.
     */
    public const STANDARD_FEES = [
        'fitness' => 50.00,
        'medical' => 50.00,
        'employment' => 100.00,
        'travel' => 100.00,
        'sick_leave' => 50.00,
        'mental_health' => 100.00,
        'sports' => 50.00,
        'clearance' => 100.00,
        'birth' => 0.00,
        'death' => 0.00,
        'other' => 50.00,
    ];

    /**
     * Boot method to auto-generate certificate number.
     */
    protected static function boot()
    {
        parent::boot();

        static::creating(function ($certificate) {
            if (!$certificate->certificate_number) {
                $prefix = $certificate->rhu_assigned === 'RHU1' ? 'MC1' : 'MC2';
                $year = now()->format('Y');
                $count = static::whereYear('created_at', now()->year)->count() + 1;
                $certificate->certificate_number = "{$prefix}-{$year}-" . str_pad($count, 5, '0', STR_PAD_LEFT);
            }

            // Set default fee based on type
            if (!$certificate->fee_amount && isset(self::STANDARD_FEES[$certificate->certificate_type])) {
                $certificate->fee_amount = self::STANDARD_FEES[$certificate->certificate_type];
            }
        });
    }

    /**
     * Get the patient.
     */
    public function patient()
    {
        return $this->belongsTo(User::class, 'patient_id');
    }

    /**
     * Get the issuing doctor.
     */
    public function issuedByUser()
    {
        return $this->belongsTo(User::class, 'issued_by');
    }

    /**
     * Get the approving MHO.
     */
    public function approvedByUser()
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    /**
     * Check if certificate is still valid.
     */
    public function getIsValidAttribute()
    {
        if (!$this->valid_until) return true;
        return $this->valid_until->isFuture() || $this->valid_until->isToday();
    }

    /**
     * Get human-readable certificate type.
     */
    public function getCertificateTypeLabelAttribute()
    {
        $labels = [
            'fitness' => 'Fit to Work/Study',
            'medical' => 'Medical Certificate',
            'employment' => 'Pre-Employment Medical',
            'travel' => 'Fit to Travel',
            'sick_leave' => 'Sick Leave Certificate',
            'mental_health' => 'Mental Health Clearance',
            'sports' => 'Sports Fitness Certificate',
            'clearance' => 'Medical Clearance',
            'birth' => 'Birth Certificate',
            'death' => 'Death Certificate',
            'other' => 'Other Certificate',
        ];

        return $labels[$this->certificate_type] ?? $this->certificate_type;
    }

    /**
     * Scope to filter pending approval.
     */
    public function scopePendingApproval($query)
    {
        return $query->where('status', 'pending_approval');
    }

    /**
     * Scope to filter by type.
     */
    public function scopeByType($query, $type)
    {
        return $query->where('certificate_type', $type);
    }

    /**
     * Scope to filter by RHU.
     */
    public function scopeByRhu($query, $rhu)
    {
        return $query->where('rhu_assigned', $rhu);
    }

    /**
     * Scope for unpaid certificates.
     */
    public function scopeUnpaid($query)
    {
        return $query->where('fee_paid', false)->where('fee_amount', '>', 0);
    }
}
