<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ActiveCrossRhuAccess extends Model
{
    use HasFactory;

    protected $table = 'active_cross_rhu_access';

    protected $fillable = [
        'request_id',
        'user_id',
        'patient_id',
        'access_type',
        'granted_at',
        'expires_at',
        'is_active',
    ];

    protected $casts = [
        'granted_at' => 'datetime',
        'expires_at' => 'datetime',
        'is_active' => 'boolean',
    ];

    // Relationships
    public function request()
    {
        return $this->belongsTo(CrossRhuAccessRequest::class, 'request_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function patient()
    {
        return $this->belongsTo(User::class, 'patient_id');
    }

    // Scopes
    public function scopeActive($query)
    {
        return $query->where('is_active', true)
            ->where('expires_at', '>', now());
    }

    public function scopeForUser($query, $userId)
    {
        return $query->where('user_id', $userId);
    }

    public function scopeForPatient($query, $patientId)
    {
        return $query->where('patient_id', $patientId);
    }

    // Methods
    public function isExpired()
    {
        return $this->expires_at->isPast();
    }

    public function revoke()
    {
        $this->update(['is_active' => false]);
    }

    // Static methods
    public static function cleanupExpired()
    {
        return self::where('expires_at', '<', now())
            ->where('is_active', true)
            ->update(['is_active' => false]);
    }

    public static function getActiveAccessForUser($userId)
    {
        return self::with(['patient', 'request'])
            ->where('user_id', $userId)
            ->where('is_active', true)
            ->where('expires_at', '>', now())
            ->get();
    }
}
