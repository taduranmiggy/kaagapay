<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Referral extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'referral_number',
        'patient_id',
        'referred_by',
        'approved_by',
        'rhu_assigned',
        'referral_type',
        'urgency',
        'referred_to_facility',
        'referred_to_department',
        'referred_to_physician',
        'chief_complaint',
        'diagnosis',
        'clinical_findings',
        'treatment_given',
        'reason_for_referral',
        'systolic_bp',
        'diastolic_bp',
        'temperature',
        'pulse_rate',
        'respiratory_rate',
        'status',
        'approved_at',
        'sent_at',
        'received_at',
        'completed_at',
        'feedback',
        'feedback_by',
        'feedback_at',
        'transport_used',
        'accompanied_by_staff',
        'accompanying_staff_name',
        'notes',
    ];

    protected $casts = [
        'approved_at' => 'datetime',
        'sent_at' => 'datetime',
        'received_at' => 'datetime',
        'completed_at' => 'datetime',
        'feedback_at' => 'datetime',
        'temperature' => 'decimal:1',
        'accompanied_by_staff' => 'boolean',
    ];

    /**
     * Boot method to auto-generate referral number.
     */
    protected static function boot()
    {
        parent::boot();

        static::creating(function ($referral) {
            if (!$referral->referral_number) {
                $prefix = $referral->rhu_assigned === 'RHU1' ? 'R1' : 'R2';
                $date = now()->format('Ymd');
                $count = static::whereDate('created_at', now())->count() + 1;
                $referral->referral_number = "{$prefix}-{$date}-" . str_pad($count, 4, '0', STR_PAD_LEFT);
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
     * Get the referring health worker.
     */
    public function referredByUser()
    {
        return $this->belongsTo(User::class, 'referred_by');
    }

    /**
     * Get the approving MHO.
     */
    public function approvedByUser()
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    /**
     * Check if emergency referral.
     */
    public function getIsEmergencyAttribute()
    {
        return $this->referral_type === 'emergency' || $this->urgency === 'immediate';
    }

    /**
     * Scope to filter pending referrals.
     */
    public function scopePending($query)
    {
        return $query->where('status', 'pending');
    }

    /**
     * Scope to filter by urgency.
     */
    public function scopeByUrgency($query, $urgency)
    {
        return $query->where('urgency', $urgency);
    }

    /**
     * Scope to filter by RHU.
     */
    public function scopeByRhu($query, $rhu)
    {
        return $query->where('rhu_assigned', $rhu);
    }

    /**
     * Scope for emergency referrals.
     */
    public function scopeEmergency($query)
    {
        return $query->where('referral_type', 'emergency')
            ->orWhere('urgency', 'immediate');
    }
}
