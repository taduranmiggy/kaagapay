<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Support\Str;

class Notification extends Model
{
    use HasUuids;

    protected $keyType = 'string';
    public $incrementing = false;

    protected $fillable = [
        'user_id',
        'type',
        'category',
        'title',
        'message',
        'data',
        'send_sms',
        'send_email',
        'send_push',
        'sms_sent',
        'sms_sent_at',
        'email_sent',
        'email_sent_at',
        'push_sent',
        'push_sent_at',
        'read_at',
        'priority',
        'scheduled_at',
        'is_processed',
        'action_url',
        'action_text',
    ];

    protected $casts = [
        'data' => 'array',
        'send_sms' => 'boolean',
        'send_email' => 'boolean',
        'send_push' => 'boolean',
        'sms_sent' => 'boolean',
        'email_sent' => 'boolean',
        'push_sent' => 'boolean',
        'is_processed' => 'boolean',
        'read_at' => 'datetime',
        'sms_sent_at' => 'datetime',
        'email_sent_at' => 'datetime',
        'push_sent_at' => 'datetime',
        'scheduled_at' => 'datetime',
    ];

    // Notification types
    const TYPE_APPOINTMENT_REMINDER = 'appointment_reminder';
    const TYPE_APPOINTMENT_CONFIRMED = 'appointment_confirmed';
    const TYPE_APPOINTMENT_CANCELLED = 'appointment_cancelled';
    const TYPE_QUEUE_UPDATE = 'queue_update';
    const TYPE_QUEUE_CALLED = 'queue_called';
    const TYPE_EVENT_REMINDER = 'event_reminder';
    const TYPE_EVENT_REGISTRATION = 'event_registration';
    const TYPE_RECORD_UPDATE = 'record_update';
    const TYPE_SYSTEM = 'system';
    const TYPE_WELCOME = 'welcome';

    // Categories
    const CATEGORY_APPOINTMENTS = 'appointments';
    const CATEGORY_QUEUE = 'queue';
    const CATEGORY_EVENTS = 'events';
    const CATEGORY_RECORDS = 'records';
    const CATEGORY_SYSTEM = 'system';

    // Priorities
    const PRIORITY_LOW = 'low';
    const PRIORITY_NORMAL = 'normal';
    const PRIORITY_HIGH = 'high';
    const PRIORITY_URGENT = 'urgent';

    /**
     * Default notification preferences for users
     */
    const DEFAULT_PREFERENCES = [
        'sms_appointments' => true,
        'sms_queue' => true,
        'email_updates' => false,
        'push_notifications' => true,
        'quiet_hours' => false,
        'quiet_start' => '22:00',
        'quiet_end' => '07:00',
    ];

    /**
     * Get the user this notification belongs to
     */
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Scope for unread notifications
     */
    public function scopeUnread($query)
    {
        return $query->whereNull('read_at');
    }

    /**
     * Scope for read notifications
     */
    public function scopeRead($query)
    {
        return $query->whereNotNull('read_at');
    }

    /**
     * Scope for specific category
     */
    public function scopeCategory($query, $category)
    {
        return $query->where('category', $category);
    }

    /**
     * Scope for pending notifications (scheduled but not processed)
     */
    public function scopePending($query)
    {
        return $query->where('is_processed', false)
                     ->where(function ($q) {
                         $q->whereNull('scheduled_at')
                           ->orWhere('scheduled_at', '<=', now());
                     });
    }

    /**
     * Mark notification as read
     */
    public function markAsRead()
    {
        if (is_null($this->read_at)) {
            $this->update(['read_at' => now()]);
        }
    }

    /**
     * Mark notification as unread
     */
    public function markAsUnread()
    {
        $this->update(['read_at' => null]);
    }

    /**
     * Check if notification is read
     */
    public function isRead()
    {
        return !is_null($this->read_at);
    }

    /**
     * Get time ago format
     */
    public function getTimeAgoAttribute()
    {
        return $this->created_at->diffForHumans();
    }

    /**
     * Create and send a notification to a user
     */
    public static function sendTo(User $user, array $data)
    {
        $preferences = $user->getNotificationPreferences();
        
        // Check quiet hours
        if ($preferences['quiet_hours'] ?? false) {
            $now = now()->format('H:i');
            $start = $preferences['quiet_start'] ?? '22:00';
            $end = $preferences['quiet_end'] ?? '07:00';
            
            // During quiet hours, only push is disabled
            if (self::isInQuietHours($now, $start, $end)) {
                $data['send_push'] = false;
            }
        }

        // Apply user preferences based on category
        $category = $data['category'] ?? self::CATEGORY_SYSTEM;
        
        if ($category === self::CATEGORY_APPOINTMENTS) {
            $data['send_sms'] = $preferences['sms_appointments'] ?? true;
        } elseif ($category === self::CATEGORY_QUEUE) {
            $data['send_sms'] = $preferences['sms_queue'] ?? true;
        }
        
        $data['send_email'] = $preferences['email_updates'] ?? false;
        $data['send_push'] = $preferences['push_notifications'] ?? true;

        $notification = self::create(array_merge([
            'user_id' => $user->id,
        ], $data));

        // Process notification (send SMS, email, push)
        $notification->process();

        return $notification;
    }

    /**
     * Process the notification (send via channels)
     */
    public function process()
    {
        // Send SMS if enabled
        if ($this->send_sms && !$this->sms_sent) {
            $this->sendSms();
        }

        // Send Email if enabled
        if ($this->send_email && !$this->email_sent) {
            $this->sendEmail();
        }

        // Send Push if enabled
        if ($this->send_push && !$this->push_sent) {
            $this->sendPush();
        }

        $this->update(['is_processed' => true]);
    }

    /**
     * Send SMS notification
     * Currently simulated - integrate with Semaphore/Twilio in production
     */
    protected function sendSms()
    {
        $user = $this->user;
        
        if (!$user->phone_number) {
            return;
        }

        // TODO: Integrate with Semaphore API for Philippines
        // $semaphore = new SemaphoreClient(config('services.semaphore.api_key'));
        // $semaphore->send($user->phone_number, $this->message);

        // For now, log the SMS
        \Log::info("SMS notification sent to {$user->phone_number}: {$this->message}");

        $this->update([
            'sms_sent' => true,
            'sms_sent_at' => now(),
        ]);
    }

    /**
     * Send Email notification
     */
    protected function sendEmail()
    {
        $user = $this->user;
        
        if (!$user->email) {
            return;
        }

        // TODO: Implement actual email sending
        // Mail::to($user)->send(new NotificationMail($this));

        \Log::info("Email notification sent to {$user->email}: {$this->title}");

        $this->update([
            'email_sent' => true,
            'email_sent_at' => now(),
        ]);
    }

    /**
     * Send Push notification
     */
    protected function sendPush()
    {
        // TODO: Integrate with Firebase Cloud Messaging
        // Firebase::sendNotification($this->user, $this->title, $this->message);

        \Log::info("Push notification sent to user {$this->user_id}: {$this->title}");

        $this->update([
            'push_sent' => true,
            'push_sent_at' => now(),
        ]);
    }

    /**
     * Check if current time is in quiet hours
     */
    protected static function isInQuietHours($now, $start, $end)
    {
        if ($start < $end) {
            return $now >= $start && $now < $end;
        }
        // Quiet hours cross midnight (e.g., 22:00 to 07:00)
        return $now >= $start || $now < $end;
    }

    /**
     * Helper to create appointment reminder
     */
    public static function appointmentReminder(Appointment $appointment, $hoursAhead = 24)
    {
        $user = $appointment->user;
        $dateFormatted = $appointment->scheduled_date->format('F j, Y');
        $timeFormatted = \Carbon\Carbon::parse($appointment->scheduled_time)->format('g:i A');

        return self::sendTo($user, [
            'type' => self::TYPE_APPOINTMENT_REMINDER,
            'category' => self::CATEGORY_APPOINTMENTS,
            'title' => 'Appointment Reminder',
            'message' => "Reminder: You have a {$appointment->appointment_type} appointment tomorrow ({$dateFormatted}) at {$timeFormatted} at {$appointment->rhu_assigned}. Please don't forget to bring necessary documents.",
            'data' => [
                'appointment_id' => $appointment->id,
                'hours_ahead' => $hoursAhead,
            ],
            'priority' => self::PRIORITY_HIGH,
            'action_url' => "/appointments/{$appointment->id}",
            'action_text' => 'View Appointment',
        ]);
    }

    /**
     * Helper to create queue update notification
     */
    public static function queueUpdate(Appointment $appointment, $queuePosition)
    {
        $user = $appointment->user;

        return self::sendTo($user, [
            'type' => self::TYPE_QUEUE_UPDATE,
            'category' => self::CATEGORY_QUEUE,
            'title' => 'Queue Update',
            'message' => "Your queue position is now #{$queuePosition}. Please prepare to be called soon.",
            'data' => [
                'appointment_id' => $appointment->id,
                'queue_position' => $queuePosition,
            ],
            'priority' => $queuePosition <= 3 ? self::PRIORITY_URGENT : self::PRIORITY_NORMAL,
            'action_url' => "/appointments",
            'action_text' => 'View Queue',
        ]);
    }

    /**
     * Helper to create queue called notification
     */
    public static function queueCalled(Appointment $appointment)
    {
        $user = $appointment->user;

        return self::sendTo($user, [
            'type' => self::TYPE_QUEUE_CALLED,
            'category' => self::CATEGORY_QUEUE,
            'title' => 'You Are Being Called!',
            'message' => "It's your turn! Please proceed to the service counter at {$appointment->rhu_assigned}.",
            'data' => [
                'appointment_id' => $appointment->id,
            ],
            'priority' => self::PRIORITY_URGENT,
            'action_url' => "/appointments",
            'action_text' => 'View Details',
        ]);
    }

    /**
     * Helper to create event reminder notification
     */
    public static function eventReminder(Event $event, EventRegistration $registration)
    {
        $user = $registration->user;
        $dateFormatted = $event->event_date->format('F j, Y');

        return self::sendTo($user, [
            'type' => self::TYPE_EVENT_REMINDER,
            'category' => self::CATEGORY_EVENTS,
            'title' => 'Event Reminder',
            'message' => "Reminder: {$event->title} is tomorrow ({$dateFormatted}) at {$event->start_time}. Your queue ticket: {$registration->queue_ticket_number}",
            'data' => [
                'event_id' => $event->id,
                'registration_id' => $registration->id,
                'queue_ticket' => $registration->queue_ticket_number,
            ],
            'priority' => self::PRIORITY_HIGH,
            'action_url' => "/events",
            'action_text' => 'View Event',
        ]);
    }

    /**
     * Send welcome notification to new user
     */
    public static function welcomeUser(User $user)
    {
        return self::sendTo($user, [
            'type' => self::TYPE_WELCOME,
            'category' => self::CATEGORY_SYSTEM,
            'title' => 'Welcome to Ka-Agapay!',
            'message' => "Welcome {$user->name}! Your health service account is ready. You can now book appointments, view events, and access your health records.",
            'data' => [],
            'priority' => self::PRIORITY_NORMAL,
            'action_url' => "/dashboard",
            'action_text' => 'Explore Dashboard',
            'send_sms' => false, // Don't SMS for welcome
        ]);
    }
}
