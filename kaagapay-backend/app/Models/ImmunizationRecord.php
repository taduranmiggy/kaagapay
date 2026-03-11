<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ImmunizationRecord extends Model
{
    use HasFactory;

    protected $fillable = [
        'patient_id',
        'administered_by',
        'rhu_assigned',
        'vaccine_name',
        'vaccine_brand',
        'lot_number',
        'expiry_date',
        'dose_number',
        'dose_series',
        'route',
        'site',
        'date_given',
        'next_dose_date',
        'adverse_reaction',
        'notes',
    ];

    protected $casts = [
        'expiry_date' => 'date',
        'date_given' => 'date',
        'next_dose_date' => 'date',
    ];

    /**
     * Standard child immunization schedule (EPI Philippines).
     */
    public const CHILD_VACCINES = [
        'BCG' => ['doses' => 1, 'schedule' => 'At birth'],
        'Hepatitis B' => ['doses' => 1, 'schedule' => 'At birth (within 24 hours)'],
        'Pentavalent' => ['doses' => 3, 'schedule' => '6, 10, 14 weeks'],
        'OPV' => ['doses' => 3, 'schedule' => '6, 10, 14 weeks'],
        'IPV' => ['doses' => 2, 'schedule' => '14 weeks, 9 months'],
        'PCV' => ['doses' => 3, 'schedule' => '6, 10, 14 weeks'],
        'MMR' => ['doses' => 2, 'schedule' => '9, 12 months'],
    ];

    /**
     * Get the patient that owns the immunization record.
     */
    public function patient()
    {
        return $this->belongsTo(User::class, 'patient_id');
    }

    /**
     * Get the health worker who administered the vaccine.
     */
    public function administrator()
    {
        return $this->belongsTo(User::class, 'administered_by');
    }

    /**
     * Check if next dose is due.
     */
    public function getIsNextDoseDueAttribute()
    {
        if (!$this->next_dose_date) return false;
        return $this->next_dose_date->isPast() || $this->next_dose_date->isToday();
    }

    /**
     * Check if next dose is upcoming (within 7 days).
     */
    public function getIsNextDoseUpcomingAttribute()
    {
        if (!$this->next_dose_date) return false;
        return $this->next_dose_date->isFuture() && $this->next_dose_date->diffInDays(now()) <= 7;
    }

    /**
     * Scope to filter by RHU.
     */
    public function scopeByRhu($query, $rhu)
    {
        return $query->where('rhu_assigned', $rhu);
    }

    /**
     * Scope to get records with upcoming doses.
     */
    public function scopeUpcomingDoses($query, $days = 7)
    {
        return $query->whereNotNull('next_dose_date')
            ->whereBetween('next_dose_date', [now(), now()->addDays($days)]);
    }

    /**
     * Scope to get overdue doses.
     */
    public function scopeOverdueDoses($query)
    {
        return $query->whereNotNull('next_dose_date')
            ->where('next_dose_date', '<', now());
    }
}
