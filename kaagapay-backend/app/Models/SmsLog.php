<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SmsLog extends Model
{
    use HasFactory;

    protected $fillable = [
        'notification_id',
        'announcement_id',
        'user_id',
        'recipient_phone',
        'recipient_name',
        'message_content',
        'message_type',
        'provider',
        'provider_message_id',
        'provider_status',
        'status',
        'queued_at',
        'sent_at',
        'delivered_at',
        'failed_reason',
        'cost',
        'currency',
        'retry_count',
        'max_retries',
        'next_retry_at',
    ];

    protected $casts = [
        'queued_at' => 'datetime',
        'sent_at' => 'datetime',
        'delivered_at' => 'datetime',
        'next_retry_at' => 'datetime',
        'cost' => 'decimal:4',
    ];

    const STATUS_PENDING = 'pending';
    const STATUS_QUEUED = 'queued';
    const STATUS_SENT = 'sent';
    const STATUS_DELIVERED = 'delivered';
    const STATUS_FAILED = 'failed';
    const STATUS_CANCELLED = 'cancelled';

    const TYPE_NOTIFICATION = 'notification';
    const TYPE_ANNOUNCEMENT = 'announcement';
    const TYPE_REMINDER = 'reminder';
    const TYPE_VERIFICATION = 'verification';
    const TYPE_EMERGENCY = 'emergency';

    /**
     * Get the notification.
     */
    public function notification(): BelongsTo
    {
        return $this->belongsTo(Notification::class);
    }

    /**
     * Get the announcement.
     */
    public function announcement(): BelongsTo
    {
        return $this->belongsTo(Announcement::class);
    }

    /**
     * Get the user.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Scope pending SMS.
     */
    public function scopePending($query)
    {
        return $query->where('status', self::STATUS_PENDING);
    }

    /**
     * Scope failed SMS that can be retried.
     */
    public function scopeRetryable($query)
    {
        return $query->where('status', self::STATUS_FAILED)
            ->whereColumn('retry_count', '<', 'max_retries')
            ->where(function ($q) {
                $q->whereNull('next_retry_at')
                    ->orWhere('next_retry_at', '<=', now());
            });
    }

    /**
     * Mark as queued.
     */
    public function markAsQueued(): void
    {
        $this->update([
            'status' => self::STATUS_QUEUED,
            'queued_at' => now(),
        ]);
    }

    /**
     * Mark as sent.
     */
    public function markAsSent(?string $providerId = null, ?string $providerStatus = null): void
    {
        $this->update([
            'status' => self::STATUS_SENT,
            'sent_at' => now(),
            'provider_message_id' => $providerId,
            'provider_status' => $providerStatus,
        ]);
    }

    /**
     * Mark as delivered.
     */
    public function markAsDelivered(): void
    {
        $this->update([
            'status' => self::STATUS_DELIVERED,
            'delivered_at' => now(),
        ]);
    }

    /**
     * Mark as failed.
     */
    public function markAsFailed(string $reason): void
    {
        $retryCount = $this->retry_count + 1;
        $nextRetry = null;

        if ($retryCount < $this->max_retries) {
            // Exponential backoff: 1min, 5min, 15min
            $delays = [1, 5, 15];
            $delayMinutes = $delays[$retryCount - 1] ?? 30;
            $nextRetry = now()->addMinutes($delayMinutes);
        }

        $this->update([
            'status' => self::STATUS_FAILED,
            'failed_reason' => $reason,
            'retry_count' => $retryCount,
            'next_retry_at' => $nextRetry,
        ]);
    }

    /**
     * Cancel the SMS.
     */
    public function cancel(): void
    {
        $this->update([
            'status' => self::STATUS_CANCELLED,
        ]);
    }

    /**
     * Check if can be retried.
     */
    public function canRetry(): bool
    {
        return $this->status === self::STATUS_FAILED
            && $this->retry_count < $this->max_retries;
    }

    /**
     * Create SMS log for notification.
     */
    public static function createForNotification(Notification $notification, User $user): self
    {
        return static::create([
            'notification_id' => $notification->id,
            'user_id' => $user->id,
            'recipient_phone' => $user->phone_number,
            'recipient_name' => $user->name,
            'message_content' => $notification->message,
            'message_type' => self::TYPE_NOTIFICATION,
        ]);
    }

    /**
     * Create SMS log for announcement.
     */
    public static function createForAnnouncement(Announcement $announcement, User $user): self
    {
        $message = $announcement->summary ?? substr($announcement->content, 0, 150);
        
        return static::create([
            'announcement_id' => $announcement->id,
            'user_id' => $user->id,
            'recipient_phone' => $user->phone_number,
            'recipient_name' => $user->name,
            'message_content' => "[Ka-agapay] {$announcement->title}: {$message}",
            'message_type' => self::TYPE_ANNOUNCEMENT,
        ]);
    }
}
