<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class VitalSign extends Model
{
    use HasFactory;

    protected $fillable = [
        'patient_id',
        'recorded_by',
        'appointment_id',
        'rhu_assigned',
        'systolic_bp',
        'diastolic_bp',
        'temperature',
        'pulse_rate',
        'respiratory_rate',
        'oxygen_saturation',
        'weight',
        'height',
        'bmi',
        'waist_circumference',
        'blood_sugar',
        'blood_sugar_type',
        'notes',
        'recorded_at',
    ];

    protected $casts = [
        'temperature' => 'decimal:1',
        'weight' => 'decimal:2',
        'height' => 'decimal:2',
        'bmi' => 'decimal:2',
        'waist_circumference' => 'decimal:2',
        'blood_sugar' => 'decimal:2',
        'recorded_at' => 'datetime',
    ];

    /**
     * Get the patient that owns the vital sign record.
     */
    public function patient()
    {
        return $this->belongsTo(User::class, 'patient_id');
    }

    /**
     * Get the user who recorded the vital signs.
     */
    public function recorder()
    {
        return $this->belongsTo(User::class, 'recorded_by');
    }

    /**
     * Get the appointment associated with this vital sign.
     */
    public function appointment()
    {
        return $this->belongsTo(Appointment::class);
    }

    /**
     * Calculate BMI from weight and height.
     */
    public static function calculateBmi($weightKg, $heightCm)
    {
        if (!$weightKg || !$heightCm || $heightCm == 0) {
            return null;
        }
        $heightM = $heightCm / 100;
        return round($weightKg / ($heightM * $heightM), 2);
    }

    /**
     * Get BMI classification.
     */
    public function getBmiClassificationAttribute()
    {
        if (!$this->bmi) return null;
        
        if ($this->bmi < 18.5) return 'Underweight';
        if ($this->bmi < 25) return 'Normal';
        if ($this->bmi < 30) return 'Overweight';
        return 'Obese';
    }

    /**
     * Get blood pressure classification.
     */
    public function getBpClassificationAttribute()
    {
        if (!$this->systolic_bp || !$this->diastolic_bp) return null;

        if ($this->systolic_bp < 120 && $this->diastolic_bp < 80) {
            return 'Normal';
        }
        if ($this->systolic_bp < 130 && $this->diastolic_bp < 80) {
            return 'Elevated';
        }
        if ($this->systolic_bp < 140 || $this->diastolic_bp < 90) {
            return 'High BP Stage 1';
        }
        if ($this->systolic_bp >= 140 || $this->diastolic_bp >= 90) {
            return 'High BP Stage 2';
        }
        if ($this->systolic_bp > 180 || $this->diastolic_bp > 120) {
            return 'Hypertensive Crisis';
        }
        return 'Unknown';
    }

    /**
     * Scope to filter by RHU.
     */
    public function scopeByRhu($query, $rhu)
    {
        return $query->where('rhu_assigned', $rhu);
    }

    /**
     * Scope to filter by date range.
     */
    public function scopeDateRange($query, $startDate, $endDate)
    {
        return $query->whereBetween('recorded_at', [$startDate, $endDate]);
    }
}
