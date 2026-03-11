<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class FamilyPlanningRecord extends Model
{
    use HasFactory;

    protected $fillable = [
        'patient_id',
        'spouse_id',
        'counseled_by',
        'rhu_assigned',
        'client_type',
        'date_of_enrollment',
        'method',
        'method_brand',
        'insertion_date',
        'removal_date',
        'expiry_date',
        'medical_conditions',
        'medically_eligible',
        'side_effects_experienced',
        'status',
        'discontinuation_reason',
        'discontinuation_date',
        'notes',
    ];

    protected $casts = [
        'date_of_enrollment' => 'date',
        'insertion_date' => 'date',
        'removal_date' => 'date',
        'expiry_date' => 'date',
        'discontinuation_date' => 'date',
        'medically_eligible' => 'boolean',
    ];

    /**
     * FP Method Categories.
     */
    public const METHOD_CATEGORIES = [
        'modern' => ['pills', 'iud', 'injectables', 'implant', 'condom', 'btl', 'vasectomy'],
        'natural' => ['bbt', 'cmm', 'sdm', 'lam'],
    ];

    /**
     * Get the patient.
     */
    public function patient()
    {
        return $this->belongsTo(User::class, 'patient_id');
    }

    /**
     * Get the spouse.
     */
    public function spouse()
    {
        return $this->belongsTo(User::class, 'spouse_id');
    }

    /**
     * Get the counselor.
     */
    public function counselor()
    {
        return $this->belongsTo(User::class, 'counseled_by');
    }

    /**
     * Get services/supply records.
     */
    public function services()
    {
        return $this->hasMany(FamilyPlanningService::class, 'fp_record_id')->orderBy('service_date', 'desc');
    }

    /**
     * Check if method is modern family planning.
     */
    public function getIsModernMethodAttribute()
    {
        return in_array($this->method, self::METHOD_CATEGORIES['modern']);
    }

    /**
     * Check if IUD/Implant is expiring soon.
     */
    public function getIsExpiringSoonAttribute()
    {
        if (!$this->expiry_date) return false;
        return $this->expiry_date->isFuture() && $this->expiry_date->diffInDays(now()) <= 30;
    }

    /**
     * Scope to filter active records.
     */
    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }

    /**
     * Scope to filter by method.
     */
    public function scopeByMethod($query, $method)
    {
        return $query->where('method', $method);
    }

    /**
     * Scope to filter by RHU.
     */
    public function scopeByRhu($query, $rhu)
    {
        return $query->where('rhu_assigned', $rhu);
    }

    /**
     * Scope for modern method users.
     */
    public function scopeModernMethod($query)
    {
        return $query->whereIn('method', self::METHOD_CATEGORIES['modern']);
    }
}
