<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Record extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'record_type',
        'title',
        'description',
        'data',
        'rhu_assigned',
        'status',
        'submitted_at',
    ];

    protected $casts = [
        'data' => 'json',
        'submitted_at' => 'datetime',
    ];

    const STATUS_DRAFT = 'draft';
    const STATUS_SUBMITTED = 'submitted';
    const STATUS_APPROVED = 'approved';
    const STATUS_REJECTED = 'rejected';

    /**
     * Get the user who created this record
     */
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get all attachments for this record
     */
    public function attachments()
    {
        return $this->hasMany(Attachment::class);
    }
}
