<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Appointment extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'appointment_type',
        'title',
        'description',
        'scheduled_date',
        'scheduled_time',
        'rhu_assigned',
        'status',
        'queue_number',
        'notes',
    ];

    protected $casts = [
        'scheduled_date' => 'date',
    ];

    const STATUS_PENDING = 'pending';
    const STATUS_CONFIRMED = 'confirmed';
    const STATUS_IN_PROGRESS = 'in_progress';
    const STATUS_COMPLETED = 'completed';
    const STATUS_CANCELLED = 'cancelled';
    const STATUS_NO_SHOW = 'no_show';

    /**
     * Get the user for this appointment
     */
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get queue information for this appointment
     */
    public function queue()
    {
        return $this->hasOne(Queue::class);
    }
}
