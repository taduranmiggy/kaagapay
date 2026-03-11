<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Carbon\Carbon;

class PatientProfile extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'sex',
        'date_of_birth',
        'civil_status',
        'barangay',
        'municipality',
        'province',
        'complete_address',
        'emergency_contact_name',
        'emergency_contact_phone',
        'emergency_contact_relationship',
        'blood_type',
        'allergies',
        'chronic_conditions',
        'current_medications',
        'philhealth_number',
        'philhealth_category',
        'id_type',
        'id_number',
        'id_image_path',
        'id_verified',
        'verified_at',
        'verified_by',
    ];

    protected $casts = [
        'date_of_birth' => 'date',
        'id_verified' => 'boolean',
        'verified_at' => 'datetime',
    ];

    protected $appends = ['age', 'full_address', 'age_group'];

    /**
     * Get the user that owns this profile.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the user who verified this profile.
     */
    public function verifiedByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }

    /**
     * Calculate age from date of birth.
     */
    public function getAgeAttribute(): ?int
    {
        if (!$this->date_of_birth) {
            return null;
        }
        return Carbon::parse($this->date_of_birth)->age;
    }

    /**
     * Get full address.
     */
    public function getFullAddressAttribute(): string
    {
        $parts = array_filter([
            $this->complete_address,
            $this->barangay ? "Brgy. {$this->barangay}" : null,
            $this->municipality,
            $this->province,
        ]);
        return implode(', ', $parts);
    }

    /**
     * Get age group for prioritization.
     */
    public function getAgeGroupAttribute(): string
    {
        $age = $this->age;
        if ($age === null) {
            return 'adult';
        }
        if ($age < 18) {
            return 'child';
        }
        if ($age >= 60) {
            return 'senior';
        }
        return 'adult';
    }

    /**
     * Calculate priority score based on patient profile.
     */
    public function calculatePriorityScore(): int
    {
        $score = 0;
        $age = $this->age;

        // Age-based priority
        if ($age !== null) {
            if ($age < 5) $score += 30; // Infants/toddlers
            elseif ($age < 12) $score += 20; // Children
            elseif ($age >= 60 && $age < 70) $score += 25; // Young seniors
            elseif ($age >= 70 && $age < 80) $score += 35; // Seniors
            elseif ($age >= 80) $score += 45; // Elderly
        }

        // Medical condition priority
        if ($this->chronic_conditions) {
            $score += 15;
        }

        // PhilHealth member
        if ($this->philhealth_number) {
            $score += 5;
        }

        return $score;
    }

    /**
     * Check if patient has critical medical conditions.
     */
    public function hasCriticalCondition(): bool
    {
        if (!$this->chronic_conditions) {
            return false;
        }

        $criticalKeywords = [
            'diabetes', 'hypertension', 'heart', 'cancer', 'kidney',
            'asthma', 'copd', 'tuberculosis', 'hiv', 'stroke'
        ];

        $conditions = strtolower($this->chronic_conditions);
        foreach ($criticalKeywords as $keyword) {
            if (str_contains($conditions, $keyword)) {
                return true;
            }
        }

        return false;
    }
}
