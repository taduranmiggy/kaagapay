<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class HealthWorkerProfile extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'license_number',
        'specialization',
        'position',
        'department',
        'signature_image_path',
        'electronic_signature_hash',
        'is_available_telemedicine',
        'consultation_hours',
        'max_daily_consultations',
        'total_consultations',
        'total_prescriptions_issued',
        'average_consultation_duration',
        'verified_at',
        'verified_by',
    ];

    protected $casts = [
        'is_available_telemedicine' => 'boolean',
        'consultation_hours' => 'array',
        'verified_at' => 'datetime',
    ];

    const POSITIONS = [
        'doctor' => 'Doctor/Physician',
        'nurse' => 'Nurse',
        'midwife' => 'Midwife',
        'bhw' => 'Barangay Health Worker',
        'dentist' => 'Dentist',
        'lab_technician' => 'Laboratory Technician',
        'pharmacist' => 'Pharmacist',
        'it_personnel' => 'IT Personnel',
    ];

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
     * Get consultations as nurse.
     */
    public function consultationsAsNurse(): HasMany
    {
        return $this->hasMany(Consultation::class, 'nurse_id', 'user_id');
    }

    /**
     * Get consultations as doctor.
     */
    public function consultationsAsDoctor(): HasMany
    {
        return $this->hasMany(Consultation::class, 'doctor_id', 'user_id');
    }

    /**
     * Get prescriptions issued.
     */
    public function prescriptions(): HasMany
    {
        return $this->hasMany(Prescription::class, 'prescribed_by', 'user_id');
    }

    /**
     * Check if currently available for telemedicine.
     */
    public function isAvailableNow(): bool
    {
        if (!$this->is_available_telemedicine) {
            return false;
        }

        if (!$this->consultation_hours) {
            return true; // No specific hours set, assume always available
        }

        $now = now();
        $dayOfWeek = strtolower($now->format('l')); // monday, tuesday, etc.
        $currentTime = $now->format('H:i');

        $todayHours = $this->consultation_hours[$dayOfWeek] ?? null;
        if (!$todayHours) {
            return false;
        }

        foreach ($todayHours as $slot) {
            if ($currentTime >= $slot['start'] && $currentTime <= $slot['end']) {
                return true;
            }
        }

        return false;
    }

    /**
     * Check if reached daily consultation limit.
     */
    public function hasReachedDailyLimit(): bool
    {
        $todayCount = Consultation::where('doctor_id', $this->user_id)
            ->whereDate('created_at', today())
            ->count();

        return $todayCount >= $this->max_daily_consultations;
    }

    /**
     * Get today's consultation count.
     */
    public function getTodayConsultationCount(): int
    {
        return Consultation::where('doctor_id', $this->user_id)
            ->whereDate('created_at', today())
            ->count();
    }

    /**
     * Increment consultation count.
     */
    public function incrementConsultationCount(): void
    {
        $this->increment('total_consultations');
    }

    /**
     * Increment prescription count.
     */
    public function incrementPrescriptionCount(): void
    {
        $this->increment('total_prescriptions_issued');
    }

    /**
     * Get position label.
     */
    public function getPositionLabelAttribute(): string
    {
        return self::POSITIONS[$this->position] ?? $this->position;
    }

    /**
     * Check if user is a doctor.
     */
    public function isDoctor(): bool
    {
        return $this->position === 'doctor';
    }

    /**
     * Check if user is a nurse.
     */
    public function isNurse(): bool
    {
        return $this->position === 'nurse';
    }

    /**
     * Check if user can prescribe medications.
     */
    public function canPrescribe(): bool
    {
        return in_array($this->position, ['doctor', 'dentist']);
    }
}
