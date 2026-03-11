<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Prescription extends Model
{
    use HasFactory;

    protected $fillable = [
        'prescription_number',
        'consultation_id',
        'patient_id',
        'prescribed_by',
        'diagnosis',
        'medications',
        'special_instructions',
        'handwritten_image_path',
        'ocr_processed',
        'ocr_accuracy_score',
        'ocr_raw_text',
        'status',
        'issued_at',
        'dispensed_at',
        'expires_at',
        'doctor_signature_path',
        'electronic_signature_hash',
        'is_digitally_signed',
        'pdf_path',
        'pdf_generated_at',
        'dispensed_by',
        'pharmacy_name',
        'dispensing_notes',
        'rhu_assigned',
        'notes',
        'validated_by',
        'validated_at',
        'validation_notes',
        'rejection_reason',
    ];

    protected $casts = [
        'medications' => 'array',
        'ocr_processed' => 'boolean',
        'ocr_accuracy_score' => 'decimal:2',
        'is_digitally_signed' => 'boolean',
        'issued_at' => 'datetime',
        'dispensed_at' => 'datetime',
        'expires_at' => 'datetime',
        'pdf_generated_at' => 'datetime',
        'validated_at' => 'datetime',
    ];

    const STATUS_DRAFT = 'draft';
    const STATUS_PENDING_VALIDATION = 'pending_validation';
    const STATUS_VALIDATED = 'validated';
    const STATUS_REJECTED = 'rejected';
    const STATUS_ISSUED = 'issued';
    const STATUS_DISPENSED = 'dispensed';
    const STATUS_EXPIRED = 'expired';
    const STATUS_CANCELLED = 'cancelled';

    /**
     * Boot method to generate prescription number.
     */
    protected static function boot()
    {
        parent::boot();

        static::creating(function ($prescription) {
            if (!$prescription->prescription_number) {
                $prescription->prescription_number = static::generatePrescriptionNumber();
            }
            
            // Set default expiry (30 days from issue)
            if (!$prescription->expires_at) {
                $prescription->expires_at = now()->addDays(30);
            }
        });
    }

    /**
     * Generate unique prescription number.
     */
    public static function generatePrescriptionNumber(): string
    {
        $year = date('Y');
        $lastPrescription = static::whereYear('created_at', $year)
            ->orderBy('id', 'desc')
            ->first();

        $sequence = 1;
        if ($lastPrescription && preg_match('/RX-\d{4}-(\d+)/', $lastPrescription->prescription_number, $matches)) {
            $sequence = (int)$matches[1] + 1;
        }

        return sprintf('RX-%s-%05d', $year, $sequence);
    }

    /**
     * Get the consultation.
     */
    public function consultation(): BelongsTo
    {
        return $this->belongsTo(Consultation::class);
    }

    /**
     * Get the patient.
     */
    public function patient(): BelongsTo
    {
        return $this->belongsTo(User::class, 'patient_id');
    }

    /**
     * Get the prescribing doctor.
     */
    public function prescribedByDoctor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'prescribed_by');
    }

    /**
     * Scope by status.
     */
    public function scopeByStatus($query, string $status)
    {
        return $query->where('status', $status);
    }

    /**
     * Scope by RHU.
     */
    public function scopeByRhu($query, string $rhu)
    {
        return $query->where('rhu_assigned', $rhu);
    }

    /**
     * Check if prescription is expired.
     */
    public function isExpired(): bool
    {
        return $this->expires_at && $this->expires_at->isPast();
    }

    /**
     * Issue the prescription.
     */
    public function issue(): void
    {
        $this->update([
            'status' => self::STATUS_ISSUED,
            'issued_at' => now(),
        ]);

        // Update health worker statistics
        $profile = HealthWorkerProfile::where('user_id', $this->prescribed_by)->first();
        if ($profile) {
            $profile->incrementPrescriptionCount();
        }
    }

    /**
     * Mark as dispensed.
     */
    public function markAsDispensed(?string $dispensedBy = null, ?string $pharmacyName = null, ?string $notes = null): void
    {
        $this->update([
            'status' => self::STATUS_DISPENSED,
            'dispensed_at' => now(),
            'dispensed_by' => $dispensedBy,
            'pharmacy_name' => $pharmacyName,
            'dispensing_notes' => $notes,
        ]);
    }

    /**
     * Cancel the prescription.
     */
    public function cancel(): void
    {
        $this->update([
            'status' => self::STATUS_CANCELLED,
        ]);
    }

    /**
     * Get medication count.
     */
    public function getMedicationCountAttribute(): int
    {
        return count($this->medications ?? []);
    }

    /**
     * Add a medication to the prescription.
     */
    public function addMedication(array $medication): void
    {
        $medications = $this->medications ?? [];
        $medications[] = $medication;
        $this->update(['medications' => $medications]);
    }

    /**
     * Format medications for display.
     */
    public function getFormattedMedicationsAttribute(): array
    {
        if (!$this->medications) {
            return [];
        }

        return array_map(function ($med) {
            return [
                'drug_name' => $med['drug_name'] ?? '',
                'dosage' => $med['dosage'] ?? '',
                'frequency' => $med['frequency'] ?? '',
                'duration' => $med['duration'] ?? '',
                'quantity' => $med['quantity'] ?? '',
                'instructions' => $med['instructions'] ?? '',
                'formatted' => sprintf(
                    '%s %s - %s for %s (%s)',
                    $med['drug_name'] ?? '',
                    $med['dosage'] ?? '',
                    $med['frequency'] ?? '',
                    $med['duration'] ?? '',
                    $med['instructions'] ?? ''
                ),
            ];
        }, $this->medications);
    }

    /**
     * Mark digital signature.
     */
    public function signDigitally(string $signaturePath, string $hash): void
    {
        $this->update([
            'doctor_signature_path' => $signaturePath,
            'electronic_signature_hash' => $hash,
            'is_digitally_signed' => true,
        ]);
    }

    /**
     * Store PDF path.
     */
    public function storePdf(string $path): void
    {
        $this->update([
            'pdf_path' => $path,
            'pdf_generated_at' => now(),
        ]);
    }

    /**
     * Get the validator (MHO/Super Admin).
     */
    public function validator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'validated_by');
    }

    /**
     * Submit prescription for MHO/Super Admin validation.
     */
    public function submitForValidation(): void
    {
        $this->update([
            'status' => self::STATUS_PENDING_VALIDATION,
        ]);
    }

    /**
     * Validate prescription by MHO/Super Admin.
     */
    public function validate(User $validator, ?string $notes = null): void
    {
        $this->update([
            'status' => self::STATUS_VALIDATED,
            'validated_by' => $validator->id,
            'validated_at' => now(),
            'validation_notes' => $notes,
        ]);
    }

    /**
     * Reject prescription by MHO/Super Admin.
     */
    public function reject(User $validator, string $reason): void
    {
        $this->update([
            'status' => self::STATUS_REJECTED,
            'validated_by' => $validator->id,
            'validated_at' => now(),
            'rejection_reason' => $reason,
        ]);
    }

    /**
     * Check if prescription is pending validation.
     */
    public function isPendingValidation(): bool
    {
        return $this->status === self::STATUS_PENDING_VALIDATION;
    }

    /**
     * Scope for prescriptions pending validation.
     */
    public function scopePendingValidation($query)
    {
        return $query->where('status', self::STATUS_PENDING_VALIDATION);
    }
}
