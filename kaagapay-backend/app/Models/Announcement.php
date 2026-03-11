<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Announcement extends Model
{
    use HasFactory;

    protected $fillable = [
        'title',
        'content',
        'summary',
        'type',
        'priority',
        'rhu_assigned',
        'target_audience',
        'target_program',
        'target_barangays',
        'status',
        'published_at',
        'expires_at',
        'approved_by',
        'approved_at',
        'rejection_reason',
        'is_pinned',
        'is_featured',
        'send_push_notification',
        'send_sms',
        'image_url',
        'attachments',
        'created_by',
        'views_count',
    ];

    protected $casts = [
        'target_barangays' => 'array',
        'attachments' => 'array',
        'is_pinned' => 'boolean',
        'is_featured' => 'boolean',
        'send_push_notification' => 'boolean',
        'send_sms' => 'boolean',
        'published_at' => 'datetime',
        'expires_at' => 'datetime',
        'approved_at' => 'datetime',
    ];

    const TYPE_ADVISORY = 'advisory';
    const TYPE_REMINDER = 'reminder';
    const TYPE_ALERT = 'alert';
    const TYPE_NEWS = 'news';
    const TYPE_POLICY = 'policy';
    const TYPE_HEALTH_TIP = 'health_tip';

    const PRIORITY_LOW = 'low';
    const PRIORITY_NORMAL = 'normal';
    const PRIORITY_HIGH = 'high';
    const PRIORITY_URGENT = 'urgent';

    const STATUS_DRAFT = 'draft';
    const STATUS_PENDING_APPROVAL = 'pending_approval';
    const STATUS_APPROVED = 'approved';
    const STATUS_PUBLISHED = 'published';
    const STATUS_ARCHIVED = 'archived';

    const AUDIENCE_ALL = 'all';
    const AUDIENCE_PATIENTS = 'patients';
    const AUDIENCE_SENIOR_CITIZENS = 'senior_citizens';
    const AUDIENCE_CHILDREN = 'children';
    const AUDIENCE_PREGNANT = 'pregnant';
    const AUDIENCE_HEALTH_WORKERS = 'health_workers';
    const AUDIENCE_PROGRAM_SPECIFIC = 'program_specific';

    /**
     * Get the creator.
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * Get the approver.
     */
    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    /**
     * Scope published announcements.
     */
    public function scopePublished($query)
    {
        return $query->where('status', self::STATUS_PUBLISHED)
            ->where(function ($q) {
                $q->whereNull('expires_at')
                    ->orWhere('expires_at', '>', now());
            });
    }

    /**
     * Scope by RHU.
     */
    public function scopeByRhu($query, ?string $rhu = null)
    {
        if ($rhu) {
            return $query->where(function ($q) use ($rhu) {
                $q->where('rhu_assigned', $rhu)
                    ->orWhereNull('rhu_assigned');
            });
        }
        return $query;
    }

    /**
     * Scope pinned announcements.
     */
    public function scopePinned($query)
    {
        return $query->where('is_pinned', true);
    }

    /**
     * Scope featured announcements.
     */
    public function scopeFeatured($query)
    {
        return $query->where('is_featured', true);
    }

    /**
     * Check if announcement is active.
     */
    public function isActive(): bool
    {
        if ($this->status !== self::STATUS_PUBLISHED) {
            return false;
        }

        if ($this->expires_at && $this->expires_at->isPast()) {
            return false;
        }

        return true;
    }

    /**
     * Check if announcement is expired.
     */
    public function isExpired(): bool
    {
        return $this->expires_at && $this->expires_at->isPast();
    }

    /**
     * Submit for approval.
     */
    public function submitForApproval(): void
    {
        $this->update([
            'status' => self::STATUS_PENDING_APPROVAL,
        ]);
    }

    /**
     * Approve the announcement.
     */
    public function approve(User $approver): void
    {
        $this->update([
            'status' => self::STATUS_APPROVED,
            'approved_by' => $approver->id,
            'approved_at' => now(),
            'rejection_reason' => null,
        ]);
    }

    /**
     * Reject the announcement.
     */
    public function reject(User $approver, string $reason): void
    {
        $this->update([
            'status' => self::STATUS_DRAFT,
            'approved_by' => $approver->id,
            'approved_at' => now(),
            'rejection_reason' => $reason,
        ]);
    }

    /**
     * Publish the announcement.
     */
    public function publish(): void
    {
        $this->update([
            'status' => self::STATUS_PUBLISHED,
            'published_at' => now(),
        ]);

        // Send notifications if enabled
        if ($this->send_push_notification || $this->send_sms) {
            $this->sendNotifications();
        }
    }

    /**
     * Archive the announcement.
     */
    public function archive(): void
    {
        $this->update([
            'status' => self::STATUS_ARCHIVED,
        ]);
    }

    /**
     * Increment view count.
     */
    public function incrementViews(): void
    {
        $this->increment('views_count');
    }

    /**
     * Send notifications for this announcement.
     */
    public function sendNotifications(): void
    {
        // Get target users based on audience and RHU
        $query = User::where('role', 'user')->where('is_active', true);

        // Filter by RHU if specified
        if ($this->rhu_assigned) {
            $query->where('rhu_assigned', $this->rhu_assigned);
        }

        // TODO: Add more audience filtering based on patient profiles
        // This would require joining with patient_profiles table

        $users = $query->get();

        foreach ($users as $user) {
            Notification::create([
                'user_id' => $user->id,
                'type' => 'announcement',
                'category' => 'system',
                'title' => $this->title,
                'message' => $this->summary ?? substr($this->content, 0, 150) . '...',
                'data' => [
                    'announcement_id' => $this->id,
                    'type' => $this->type,
                    'priority' => $this->priority,
                ],
                'send_push' => $this->send_push_notification,
                'send_sms' => $this->send_sms,
                'priority' => $this->priority,
                'action_url' => "/announcements/{$this->id}",
                'action_text' => 'View Announcement',
            ]);
        }
    }

    /**
     * Get type label.
     */
    public function getTypeLabelAttribute(): string
    {
        $labels = [
            self::TYPE_ADVISORY => 'Advisory',
            self::TYPE_REMINDER => 'Reminder',
            self::TYPE_ALERT => 'Alert',
            self::TYPE_NEWS => 'News',
            self::TYPE_POLICY => 'Policy Update',
            self::TYPE_HEALTH_TIP => 'Health Tip',
        ];

        return $labels[$this->type] ?? $this->type;
    }

    /**
     * Get priority label.
     */
    public function getPriorityLabelAttribute(): string
    {
        $labels = [
            self::PRIORITY_LOW => 'Low',
            self::PRIORITY_NORMAL => 'Normal',
            self::PRIORITY_HIGH => 'High',
            self::PRIORITY_URGENT => 'Urgent',
        ];

        return $labels[$this->priority] ?? $this->priority;
    }

    /**
     * Get audience label.
     */
    public function getAudienceLabelAttribute(): string
    {
        $labels = [
            self::AUDIENCE_ALL => 'All Residents',
            self::AUDIENCE_PATIENTS => 'Registered Patients',
            self::AUDIENCE_SENIOR_CITIZENS => 'Senior Citizens',
            self::AUDIENCE_CHILDREN => 'Children/Parents',
            self::AUDIENCE_PREGNANT => 'Pregnant Women',
            self::AUDIENCE_HEALTH_WORKERS => 'Health Workers',
            self::AUDIENCE_PROGRAM_SPECIFIC => 'Program Participants',
        ];

        return $labels[$this->target_audience] ?? $this->target_audience;
    }
}
