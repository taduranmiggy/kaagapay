<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Event extends Model
{
    use HasFactory;

    protected $fillable = [
        'title',
        'description',
        'type',
        'event_date',
        'start_time',
        'end_time',
        'location',
        'rhu_assigned',
        'max_participants',
        'current_participants',
        'status',
        'created_by',
        'approved_by',
        'approved_at',
        'rejection_reason',
        'requirements',
        'requires_registration',
        'is_featured',
        'image_url',
    ];

    protected $casts = [
        'event_date' => 'date',
        'approved_at' => 'datetime',
        'requires_registration' => 'boolean',
        'is_featured' => 'boolean',
        'requirements' => 'array',
    ];

    // Status constants
    const STATUS_DRAFT = 'draft';
    const STATUS_PENDING = 'pending_approval';
    const STATUS_APPROVED = 'approved';
    const STATUS_REJECTED = 'rejected';
    const STATUS_ONGOING = 'ongoing';
    const STATUS_COMPLETED = 'completed';
    const STATUS_CANCELLED = 'cancelled';

    // Type constants
    const TYPE_PROGRAM = 'program';
    const TYPE_EVENT = 'event';
    const TYPE_HEALTH_CAMPAIGN = 'health_campaign';
    const TYPE_VACCINATION = 'vaccination';
    const TYPE_CHECKUP = 'checkup';

    /**
     * Get the user who created this event
     */
    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * Get the super admin who approved this event
     */
    public function approver()
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    /**
     * Get all registrations for this event
     */
    public function registrations()
    {
        return $this->hasMany(EventRegistration::class);
    }

    /**
     * Get confirmed registrations
     */
    public function confirmedRegistrations()
    {
        return $this->registrations()->where('status', 'confirmed');
    }

    /**
     * Check if event is full
     */
    public function isFull()
    {
        if (!$this->max_participants) {
            return false;
        }
        return $this->current_participants >= $this->max_participants;
    }

    /**
     * Check if event is open for registration
     */
    public function isOpenForRegistration()
    {
        return $this->status === self::STATUS_APPROVED 
            && $this->requires_registration 
            && !$this->isFull()
            && $this->event_date >= now()->toDateString();
    }

    /**
     * Scope for approved events
     */
    public function scopeApproved($query)
    {
        return $query->where('status', self::STATUS_APPROVED);
    }

    /**
     * Scope for pending approval
     */
    public function scopePendingApproval($query)
    {
        return $query->where('status', self::STATUS_PENDING);
    }

    /**
     * Scope for upcoming events
     */
    public function scopeUpcoming($query)
    {
        return $query->where('event_date', '>=', now()->toDateString())
                     ->orderBy('event_date', 'asc');
    }

    /**
     * Scope by RHU
     */
    public function scopeByRhu($query, $rhu)
    {
        return $query->where('rhu_assigned', $rhu);
    }
}
