<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ConsentRecord extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'consent_type',
        'consent_text',
        'consent_version',
        'is_granted',
        'ip_address',
        'user_agent',
        'consented_at',
        'revoked_at',
        'revocation_reason',
    ];

    protected $casts = [
        'is_granted' => 'boolean',
        'consented_at' => 'datetime',
        'revoked_at' => 'datetime',
    ];

    // Consent Types
    const TYPE_DATA_COLLECTION = 'data_collection';
    const TYPE_DATA_SHARING = 'data_sharing';
    const TYPE_SMS_NOTIFICATIONS = 'sms_notifications';
    const TYPE_RESEARCH = 'research';
    const TYPE_TELEMEDICINE = 'telemedicine';

    const TYPES = [
        self::TYPE_DATA_COLLECTION => 'Collection and Processing of Personal Data',
        self::TYPE_DATA_SHARING => 'Sharing of Data with Healthcare Providers',
        self::TYPE_SMS_NOTIFICATIONS => 'SMS/Text Message Notifications',
        self::TYPE_RESEARCH => 'Use of Data for Research Purposes',
        self::TYPE_TELEMEDICINE => 'Telemedicine/Video Consultation',
    ];

    // Current consent texts (versioned)
    const CONSENT_TEXTS = [
        self::TYPE_DATA_COLLECTION => [
            'version' => '1.0',
            'text' => 'I consent to the collection, processing, and storage of my personal and health information by RHU 1 & 2 Malasiqui through the Ka-Agapay Health Service Hub. I understand that this data will be used for healthcare delivery, appointment management, and health record keeping in accordance with the Data Privacy Act of 2012 (RA 10173).',
        ],
        self::TYPE_DATA_SHARING => [
            'version' => '1.0',
            'text' => 'I consent to the sharing of my health information with authorized healthcare providers within the Malasiqui Rural Health Units, including doctors, nurses, and other medical staff, for the purpose of providing me with appropriate medical care and treatment.',
        ],
        self::TYPE_SMS_NOTIFICATIONS => [
            'version' => '1.0',
            'text' => 'I consent to receive SMS/text message notifications from Ka-Agapay regarding my appointments, health reminders, and important announcements. Standard messaging rates may apply.',
        ],
        self::TYPE_RESEARCH => [
            'version' => '1.0',
            'text' => 'I consent to the use of my anonymized health data for public health research and statistical analysis. My personal identity will not be disclosed in any research publications.',
        ],
        self::TYPE_TELEMEDICINE => [
            'version' => '1.0',
            'text' => 'I consent to participate in telemedicine/video consultations. I understand that while these services aim to provide quality care, they have limitations compared to in-person visits. I acknowledge that my video consultation may be recorded for quality assurance purposes.',
        ],
    ];

    // Relationships
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    // Scopes
    public function scopeActive($query)
    {
        return $query->where('is_granted', true)->whereNull('revoked_at');
    }

    public function scopeOfType($query, $type)
    {
        return $query->where('consent_type', $type);
    }

    public function scopeForUser($query, $userId)
    {
        return $query->where('user_id', $userId);
    }

    // Methods
    public function revoke($reason = null)
    {
        $this->update([
            'is_granted' => false,
            'revoked_at' => now(),
            'revocation_reason' => $reason,
        ]);
    }

    public function isActive()
    {
        return $this->is_granted && is_null($this->revoked_at);
    }

    // Static methods
    public static function hasActiveConsent($userId, $consentType)
    {
        return self::where('user_id', $userId)
            ->where('consent_type', $consentType)
            ->where('is_granted', true)
            ->whereNull('revoked_at')
            ->exists();
    }

    public static function grantConsent($userId, $consentType, $request = null)
    {
        $consentData = self::CONSENT_TEXTS[$consentType] ?? null;
        
        if (!$consentData) {
            throw new \InvalidArgumentException("Invalid consent type: {$consentType}");
        }

        return self::create([
            'user_id' => $userId,
            'consent_type' => $consentType,
            'consent_text' => $consentData['text'],
            'consent_version' => $consentData['version'],
            'is_granted' => true,
            'ip_address' => $request?->ip(),
            'user_agent' => $request?->userAgent(),
            'consented_at' => now(),
        ]);
    }
}
