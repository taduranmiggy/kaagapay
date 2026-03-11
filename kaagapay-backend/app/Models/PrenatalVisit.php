<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PrenatalVisit extends Model
{
    use HasFactory;

    protected $fillable = [
        'prenatal_record_id',
        'attended_by',
        'visit_date',
        'aog_weeks',
        'visit_number',
        'systolic_bp',
        'diastolic_bp',
        'weight',
        'fundic_height',
        'fetal_heart_tone',
        'fetal_presentation',
        'urinalysis_result',
        'hemoglobin',
        'iron_given',
        'folic_acid_given',
        'calcium_given',
        'findings',
        'recommendations',
        'next_visit_date',
    ];

    protected $casts = [
        'visit_date' => 'date',
        'next_visit_date' => 'date',
        'weight' => 'decimal:2',
        'hemoglobin' => 'decimal:1',
        'iron_given' => 'boolean',
        'folic_acid_given' => 'boolean',
        'calcium_given' => 'boolean',
    ];

    /**
     * Get the prenatal record.
     */
    public function prenatalRecord()
    {
        return $this->belongsTo(PrenatalRecord::class);
    }

    /**
     * Get the health worker who attended.
     */
    public function attendedBy()
    {
        return $this->belongsTo(User::class, 'attended_by');
    }

    /**
     * Check if BP is elevated (potential pre-eclampsia warning).
     */
    public function getIsBpElevatedAttribute()
    {
        return $this->systolic_bp >= 140 || $this->diastolic_bp >= 90;
    }

    /**
     * Get supplements given as array.
     */
    public function getSupplementsGivenAttribute()
    {
        $supplements = [];
        if ($this->iron_given) $supplements[] = 'Iron';
        if ($this->folic_acid_given) $supplements[] = 'Folic Acid';
        if ($this->calcium_given) $supplements[] = 'Calcium';
        return $supplements;
    }
}
