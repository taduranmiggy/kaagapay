<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class VideoCall extends Model
{
    use HasFactory;

    protected $fillable = [
        'room_id',
        'consultation_id',
        'initiated_by',
        'patient_id',
        'doctor_id',
        'nurse_id',
        'status',
        'call_type',
        'started_at',
        'connected_at',
        'ended_at',
        'duration_seconds',
        'end_reason',
        'participants',
        'call_quality_metrics',
        'notes',
        'rhu_assigned',
    ];

    protected $casts = [
        'started_at' => 'datetime',
        'connected_at' => 'datetime',
        'ended_at' => 'datetime',
        'duration_seconds' => 'integer',
        'participants' => 'array',
        'call_quality_metrics' => 'array',
    ];

    // Status constants
    const STATUS_PENDING = 'pending';
    const STATUS_RINGING = 'ringing';
    const STATUS_CONNECTED = 'connected';
    const STATUS_ENDED = 'ended';
    const STATUS_MISSED = 'missed';
    const STATUS_DECLINED = 'declined';
    const STATUS_FAILED = 'failed';

    // Call types
    const TYPE_VIDEO = 'video';
    const TYPE_VOICE = 'voice';

    // End reasons
    const END_COMPLETED = 'completed';
    const END_PATIENT_LEFT = 'patient_left';
    const END_DOCTOR_LEFT = 'doctor_left';
    const END_CONNECTION_LOST = 'connection_lost';
    const END_DECLINED = 'declined';
    const END_TIMEOUT = 'timeout';

    /**
     * Boot method to generate room ID.
     */
    protected static function boot()
    {
        parent::boot();

        static::creating(function ($videoCall) {
            if (!$videoCall->room_id) {
                $videoCall->room_id = static::generateRoomId();
            }
        });
    }

    /**
     * Generate unique room ID.
     */
    public static function generateRoomId(): string
    {
        do {
            $roomId = 'VC-' . strtoupper(Str::random(8)) . '-' . time();
        } while (static::where('room_id', $roomId)->exists());

        return $roomId;
    }

    /**
     * Get the consultation.
     */
    public function consultation(): BelongsTo
    {
        return $this->belongsTo(Consultation::class);
    }

    /**
     * Get the user who initiated the call.
     */
    public function initiator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'initiated_by');
    }

    /**
     * Get the patient.
     */
    public function patient(): BelongsTo
    {
        return $this->belongsTo(User::class, 'patient_id');
    }

    /**
     * Get the doctor.
     */
    public function doctor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'doctor_id');
    }

    /**
     * Get the nurse.
     */
    public function nurse(): BelongsTo
    {
        return $this->belongsTo(User::class, 'nurse_id');
    }

    /**
     * Start the call (initiate ringing).
     */
    public function startRinging(): void
    {
        $this->status = self::STATUS_RINGING;
        $this->started_at = now();
        $this->save();
    }

    /**
     * Connect the call.
     */
    public function connect(): void
    {
        $this->status = self::STATUS_CONNECTED;
        $this->connected_at = now();
        $this->save();
    }

    /**
     * End the call.
     */
    public function end(string $reason = self::END_COMPLETED): void
    {
        $this->status = self::STATUS_ENDED;
        $this->ended_at = now();
        $this->end_reason = $reason;
        
        if ($this->connected_at) {
            $this->duration_seconds = $this->ended_at->diffInSeconds($this->connected_at);
        }
        
        $this->save();
    }

    /**
     * Mark call as missed.
     */
    public function markMissed(): void
    {
        $this->status = self::STATUS_MISSED;
        $this->ended_at = now();
        $this->end_reason = self::END_TIMEOUT;
        $this->save();
    }

    /**
     * Mark call as declined.
     */
    public function decline(): void
    {
        $this->status = self::STATUS_DECLINED;
        $this->ended_at = now();
        $this->end_reason = self::END_DECLINED;
        $this->save();
    }

    /**
     * Add participant to the call.
     */
    public function addParticipant(int $userId, string $role): void
    {
        $participants = $this->participants ?? [];
        $participants[] = [
            'user_id' => $userId,
            'role' => $role,
            'joined_at' => now()->toISOString(),
        ];
        $this->participants = $participants;
        $this->save();
    }

    /**
     * Mark participant as left.
     */
    public function participantLeft(int $userId): void
    {
        $participants = $this->participants ?? [];
        foreach ($participants as &$participant) {
            if ($participant['user_id'] === $userId && !isset($participant['left_at'])) {
                $participant['left_at'] = now()->toISOString();
                break;
            }
        }
        $this->participants = $participants;
        $this->save();
    }

    /**
     * Check if call is active.
     */
    public function isActive(): bool
    {
        return in_array($this->status, [self::STATUS_RINGING, self::STATUS_CONNECTED]);
    }

    /**
     * Check if user can join this call.
     */
    public function canJoin(User $user): bool
    {
        if (!$this->isActive()) {
            return false;
        }

        return $user->id === $this->patient_id ||
               $user->id === $this->doctor_id ||
               $user->id === $this->nurse_id ||
               $user->isAdmin();
    }

    /**
     * Get formatted duration.
     */
    public function getFormattedDuration(): string
    {
        if (!$this->duration_seconds) {
            return '0:00';
        }

        $minutes = floor($this->duration_seconds / 60);
        $seconds = $this->duration_seconds % 60;

        return sprintf('%d:%02d', $minutes, $seconds);
    }

    /**
     * Scope for active calls.
     */
    public function scopeActive($query)
    {
        return $query->whereIn('status', [self::STATUS_RINGING, self::STATUS_CONNECTED]);
    }

    /**
     * Scope for ended calls.
     */
    public function scopeEnded($query)
    {
        return $query->whereIn('status', [self::STATUS_ENDED, self::STATUS_MISSED, self::STATUS_DECLINED]);
    }

    /**
     * Scope for specific consultation.
     */
    public function scopeForConsultation($query, $consultationId)
    {
        return $query->where('consultation_id', $consultationId);
    }

    /**
     * Scope for user's calls.
     */
    public function scopeForUser($query, $userId)
    {
        return $query->where(function ($q) use ($userId) {
            $q->where('patient_id', $userId)
              ->orWhere('doctor_id', $userId)
              ->orWhere('nurse_id', $userId);
        });
    }
}
