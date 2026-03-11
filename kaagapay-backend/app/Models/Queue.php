<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Queue extends Model
{
    use HasFactory;

    protected $fillable = [
        'appointment_id',
        'queue_number',
        'position',
        'priority_score',
        'age',
        'chief_complaint',
        'vital_signs',
        'medical_history',
        'is_emergency',
        'is_pwd',
        'is_senior',
        'is_pregnant',
        'ai_recommendation',
        'triage_completed_at',
        'status',
        'service_start_time',
        'service_end_time',
        'rhu_assigned',
    ];

    protected $casts = [
        'service_start_time' => 'datetime',
        'service_end_time' => 'datetime',
        'triage_completed_at' => 'datetime',
        'vital_signs' => 'array',
        'medical_history' => 'array',
        'is_emergency' => 'boolean',
        'is_pwd' => 'boolean',
        'is_senior' => 'boolean',
        'is_pregnant' => 'boolean',
    ];

    const STATUS_WAITING = 'waiting';
    const STATUS_SERVING = 'serving';
    const STATUS_COMPLETED = 'completed';
    const STATUS_CANCELLED = 'cancelled';

    /**
     * Get the appointment for this queue entry
     */
    public function appointment()
    {
        return $this->belongsTo(Appointment::class);
    }
}
