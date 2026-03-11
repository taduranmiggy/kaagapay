<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class AiChatLog extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'session_id',
        'message_type',
        'message_content',
        'intent_detected',
        'entities_extracted',
        'language',
        'model_used',
        'response_time_ms',
        'confidence_score',
        'tokens_used',
        'was_helpful',
        'user_feedback',
        'had_error',
        'error_message',
    ];

    protected $casts = [
        'entities_extracted' => 'array',
        'confidence_score' => 'decimal:2',
        'was_helpful' => 'boolean',
        'had_error' => 'boolean',
    ];

    const TYPE_USER = 'user';
    const TYPE_AI = 'ai';
    const TYPE_SYSTEM = 'system';

    const INTENT_REGISTRATION_HELP = 'registration_help';
    const INTENT_QUEUE_INQUIRY = 'queue_inquiry';
    const INTENT_PROGRAM_INFO = 'program_info';
    const INTENT_APPOINTMENT_HELP = 'appointment_help';
    const INTENT_PRESCRIPTION_INQUIRY = 'prescription_inquiry';
    const INTENT_GENERAL_HEALTH = 'general_health';
    const INTENT_NAVIGATION = 'navigation';
    const INTENT_EMERGENCY = 'emergency';
    const INTENT_UNKNOWN = 'unknown';

    /**
     * Boot method to generate session ID if not provided.
     */
    protected static function boot()
    {
        parent::boot();

        static::creating(function ($log) {
            if (!$log->session_id) {
                $log->session_id = Str::uuid();
            }
        });
    }

    /**
     * Get the user.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Scope by session.
     */
    public function scopeBySession($query, string $sessionId)
    {
        return $query->where('session_id', $sessionId);
    }

    /**
     * Scope user messages.
     */
    public function scopeUserMessages($query)
    {
        return $query->where('message_type', self::TYPE_USER);
    }

    /**
     * Scope AI messages.
     */
    public function scopeAiMessages($query)
    {
        return $query->where('message_type', self::TYPE_AI);
    }

    /**
     * Get conversation history for a session.
     */
    public static function getConversationHistory(string $sessionId, int $limit = 20): array
    {
        return static::bySession($sessionId)
            ->orderBy('created_at', 'asc')
            ->limit($limit)
            ->get()
            ->map(function ($log) {
                return [
                    'role' => $log->message_type === self::TYPE_USER ? 'user' : 'assistant',
                    'content' => $log->message_content,
                ];
            })
            ->toArray();
    }

    /**
     * Log user message.
     */
    public static function logUserMessage(string $sessionId, string $message, ?int $userId = null, string $language = 'en'): self
    {
        return static::create([
            'user_id' => $userId,
            'session_id' => $sessionId,
            'message_type' => self::TYPE_USER,
            'message_content' => $message,
            'language' => $language,
        ]);
    }

    /**
     * Log AI response.
     */
    public static function logAiResponse(
        string $sessionId,
        string $message,
        ?int $userId = null,
        ?string $intent = null,
        ?array $entities = null,
        ?string $model = null,
        ?int $responseTime = null,
        ?float $confidence = null,
        ?int $tokens = null
    ): self {
        return static::create([
            'user_id' => $userId,
            'session_id' => $sessionId,
            'message_type' => self::TYPE_AI,
            'message_content' => $message,
            'intent_detected' => $intent,
            'entities_extracted' => $entities,
            'model_used' => $model,
            'response_time_ms' => $responseTime,
            'confidence_score' => $confidence,
            'tokens_used' => $tokens,
        ]);
    }

    /**
     * Log error.
     */
    public static function logError(string $sessionId, string $errorMessage, ?int $userId = null): self
    {
        return static::create([
            'user_id' => $userId,
            'session_id' => $sessionId,
            'message_type' => self::TYPE_SYSTEM,
            'message_content' => 'An error occurred while processing your request.',
            'had_error' => true,
            'error_message' => $errorMessage,
        ]);
    }

    /**
     * Add feedback to a response.
     */
    public function addFeedback(bool $wasHelpful, ?string $feedback = null): void
    {
        $this->update([
            'was_helpful' => $wasHelpful,
            'user_feedback' => $feedback,
        ]);
    }

    /**
     * Get common intents statistics.
     */
    public static function getIntentStatistics(?\DateTime $from = null, ?\DateTime $to = null): array
    {
        $query = static::whereNotNull('intent_detected');

        if ($from) {
            $query->where('created_at', '>=', $from);
        }
        if ($to) {
            $query->where('created_at', '<=', $to);
        }

        return $query->selectRaw('intent_detected, COUNT(*) as count')
            ->groupBy('intent_detected')
            ->orderByDesc('count')
            ->pluck('count', 'intent_detected')
            ->toArray();
    }

    /**
     * Get average response time.
     */
    public static function getAverageResponseTime(?\DateTime $from = null, ?\DateTime $to = null): ?float
    {
        $query = static::whereNotNull('response_time_ms');

        if ($from) {
            $query->where('created_at', '>=', $from);
        }
        if ($to) {
            $query->where('created_at', '<=', $to);
        }

        return $query->avg('response_time_ms');
    }

    /**
     * Get user satisfaction rate (percentage of helpful responses).
     */
    public static function getSatisfactionRate(?\DateTime $from = null, ?\DateTime $to = null): ?float
    {
        $query = static::whereNotNull('was_helpful');

        if ($from) {
            $query->where('created_at', '>=', $from);
        }
        if ($to) {
            $query->where('created_at', '<=', $to);
        }

        $total = $query->count();
        if ($total === 0) {
            return null;
        }

        $helpful = (clone $query)->where('was_helpful', true)->count();
        
        return round(($helpful / $total) * 100, 2);
    }
}
