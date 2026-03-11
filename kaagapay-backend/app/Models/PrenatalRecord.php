<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PrenatalRecord extends Model
{
    use HasFactory;

    protected $fillable = [
        'patient_id',
        'attending_midwife',
        'rhu_assigned',
        'lmp',
        'edc',
        'gravidity',
        'parity',
        'abortion',
        'living_children',
        'risk_category',
        'risk_factors',
        'planned_delivery_place',
        'planned_facility',
        'planned_delivery_type',
        'status',
        'delivery_date',
        'delivery_outcome',
        'tt_doses_received',
        'last_tt_date',
        'notes',
    ];

    protected $casts = [
        'lmp' => 'date',
        'edc' => 'date',
        'delivery_date' => 'date',
        'last_tt_date' => 'date',
    ];

    /**
     * Get the patient.
     */
    public function patient()
    {
        return $this->belongsTo(User::class, 'patient_id');
    }

    /**
     * Get the attending midwife.
     */
    public function midwife()
    {
        return $this->belongsTo(User::class, 'attending_midwife');
    }

    /**
     * Get prenatal visits.
     */
    public function visits()
    {
        return $this->hasMany(PrenatalVisit::class)->orderBy('visit_date', 'desc');
    }

    /**
     * Calculate Age of Gestation in weeks.
     */
    public function getAogWeeksAttribute()
    {
        if (!$this->lmp) return null;
        return $this->lmp->diffInWeeks(now());
    }

    /**
     * Get trimester based on AOG.
     */
    public function getTrimesterAttribute()
    {
        $weeks = $this->aog_weeks;
        if (!$weeks) return null;
        if ($weeks <= 12) return 1;
        if ($weeks <= 27) return 2;
        return 3;
    }

    /**
     * Get GPAS string (Gravidity, Parity, Abortion, Living).
     */
    public function getGpasAttribute()
    {
        return "G{$this->gravidity}P{$this->parity}A{$this->abortion}L{$this->living_children}";
    }

    /**
     * Check if high risk pregnancy.
     */
    public function getIsHighRiskAttribute()
    {
        return $this->risk_category === 'high';
    }

    /**
     * Scope to filter active pregnancies.
     */
    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }

    /**
     * Scope to filter high risk pregnancies.
     */
    public function scopeHighRisk($query)
    {
        return $query->where('risk_category', 'high');
    }

    /**
     * Scope to filter by RHU.
     */
    public function scopeByRhu($query, $rhu)
    {
        return $query->where('rhu_assigned', $rhu);
    }

    /**
     * Scope to get pregnancies due within X days.
     */
    public function scopeDueWithin($query, $days = 30)
    {
        return $query->where('status', 'active')
            ->whereBetween('edc', [now(), now()->addDays($days)]);
    }
}
