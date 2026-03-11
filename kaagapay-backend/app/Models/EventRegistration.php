<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Carbon\Carbon;

class EventRegistration extends Model
{
    use HasFactory;

    protected $fillable = [
        'event_id',
        'user_id',
        'status',
        'full_name',
        'date_of_birth',
        'phone_number',
        'address',
        'medical_conditions',
        'priority_score',
        'age_group',
        'has_medical_priority',
        'priority_factors',
        'queue_ticket_number',
        'queue_issued_at',
        'queue_position',
        'notes',
        'confirmed_at',
        'attended_at',
    ];

    protected $casts = [
        'date_of_birth' => 'date',
        'has_medical_priority' => 'boolean',
        'priority_factors' => 'array',
        'queue_issued_at' => 'datetime',
        'confirmed_at' => 'datetime',
        'attended_at' => 'datetime',
    ];

    // Status constants
    const STATUS_PENDING = 'pending';
    const STATUS_CONFIRMED = 'confirmed';
    const STATUS_ATTENDED = 'attended';
    const STATUS_NO_SHOW = 'no_show';
    const STATUS_CANCELLED = 'cancelled';

    /**
     * Get the event for this registration
     */
    public function event()
    {
        return $this->belongsTo(Event::class);
    }

    /**
     * Get the user who registered
     */
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Calculate age group based on date of birth
     */
    public static function calculateAgeGroup($dateOfBirth)
    {
        if (!$dateOfBirth) {
            return 'adult';
        }

        $age = Carbon::parse($dateOfBirth)->age;

        if ($age < 18) {
            return 'child';
        } elseif ($age >= 60) {
            return 'senior';
        }
        return 'adult';
    }

    /**
     * AI Queue Prioritization Engine (Process 6.2)
     * Calculates priority score based on demographic & medical profile
     */
    public static function calculatePriorityScore($userData, $eventType)
    {
        $score = 0;
        $factors = [];

        // Age-based priority (seniors get highest priority for healthcare)
        $ageGroup = self::calculateAgeGroup($userData['date_of_birth'] ?? null);
        
        if ($ageGroup === 'senior') {
            $score += 30;
            $factors[] = 'Senior citizen priority';
        } elseif ($ageGroup === 'child') {
            $score += 15;
            $factors[] = 'Minor priority';
        }

        // Medical conditions priority
        $medicalConditions = $userData['medical_conditions'] ?? '';
        if (!empty($medicalConditions)) {
            // Check for priority conditions
            $priorityConditions = ['diabetes', 'hypertension', 'heart', 'cancer', 'disability', 'pwd', 'pregnant'];
            $conditionsLower = strtolower($medicalConditions);
            
            foreach ($priorityConditions as $condition) {
                if (strpos($conditionsLower, $condition) !== false) {
                    $score += 20;
                    $factors[] = "Medical priority: {$condition}";
                    break; // Only add medical priority once
                }
            }
        }

        // Event type specific priority
        if (in_array($eventType, ['vaccination', 'checkup', 'health_campaign'])) {
            if ($ageGroup === 'senior') {
                $score += 10;
                $factors[] = 'Health event senior boost';
            }
        }

        // PWD priority (check in address/notes for PWD ID)
        if (isset($userData['notes']) && stripos($userData['notes'], 'pwd') !== false) {
            $score += 25;
            $factors[] = 'PWD priority';
        }

        // First-time registrant boost (encourage participation)
        if (isset($userData['is_first_registration']) && $userData['is_first_registration']) {
            $score += 5;
            $factors[] = 'First-time participant';
        }

        return [
            'score' => $score,
            'factors' => $factors,
            'age_group' => $ageGroup,
            'has_medical_priority' => $score >= 20,
        ];
    }

    /**
     * Generate queue ticket number
     */
    public static function generateQueueTicketNumber($eventId, $priorityScore)
    {
        // Format: EVENT{ID}-{PRIORITY_LETTER}{SEQUENCE}
        // A = High priority (50+), B = Medium (20-49), C = Standard (0-19)
        
        $priorityLetter = 'C';
        if ($priorityScore >= 50) {
            $priorityLetter = 'A';
        } elseif ($priorityScore >= 20) {
            $priorityLetter = 'B';
        }

        // Get count of existing registrations for this event with same priority letter
        $existingCount = self::where('event_id', $eventId)
            ->whereNotNull('queue_ticket_number')
            ->where('queue_ticket_number', 'like', "E{$eventId}-{$priorityLetter}%")
            ->count();

        $sequence = str_pad($existingCount + 1, 3, '0', STR_PAD_LEFT);

        return "E{$eventId}-{$priorityLetter}{$sequence}";
    }

    /**
     * Calculate queue position based on priority
     */
    public static function calculateQueuePosition($eventId, $priorityScore)
    {
        // Higher priority = lower position number (served first)
        // Count how many have higher or equal priority
        $position = self::where('event_id', $eventId)
            ->whereIn('status', [self::STATUS_PENDING, self::STATUS_CONFIRMED])
            ->where('priority_score', '>=', $priorityScore)
            ->count();

        return $position + 1;
    }

    /**
     * Scope for confirmed registrations
     */
    public function scopeConfirmed($query)
    {
        return $query->where('status', self::STATUS_CONFIRMED);
    }

    /**
     * Scope ordered by priority (highest first)
     */
    public function scopeByPriority($query)
    {
        return $query->orderBy('priority_score', 'desc')
                     ->orderBy('created_at', 'asc');
    }
}
