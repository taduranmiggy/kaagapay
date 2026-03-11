<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class FamilyPlanningService extends Model
{
    use HasFactory;

    protected $fillable = [
        'fp_record_id',
        'provided_by',
        'service_date',
        'service_type',
        'quantity_given',
        'supply_brand',
        'next_service_date',
        'systolic_bp',
        'diastolic_bp',
        'weight',
        'findings',
        'remarks',
    ];

    protected $casts = [
        'service_date' => 'date',
        'next_service_date' => 'date',
        'weight' => 'decimal:2',
    ];

    /**
     * Get the FP record.
     */
    public function fpRecord()
    {
        return $this->belongsTo(FamilyPlanningRecord::class, 'fp_record_id');
    }

    /**
     * Get the provider.
     */
    public function provider()
    {
        return $this->belongsTo(User::class, 'provided_by');
    }

    /**
     * Check if follow-up is due.
     */
    public function getIsFollowupDueAttribute()
    {
        if (!$this->next_service_date) return false;
        return $this->next_service_date->isPast() || $this->next_service_date->isToday();
    }
}
