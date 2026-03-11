<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PhiAccessLog extends Model
{
    use HasFactory;

    protected $fillable = [
        'accessed_by',
        'patient_id',
        'access_type',
        'resource_type',
        'resource_id',
        'fields_accessed',
        'reason',
        'ip_address',
        'user_agent',
        'access_location',
        'is_emergency_access',
        'accessed_at',
    ];

    protected $casts = [
        'fields_accessed' => 'array',
        'is_emergency_access' => 'boolean',
        'accessed_at' => 'datetime',
    ];

    // Access Types
    const ACCESS_VIEW = 'view';
    const ACCESS_CREATE = 'create';
    const ACCESS_UPDATE = 'update';
    const ACCESS_DELETE = 'delete';
    const ACCESS_EXPORT = 'export';
    const ACCESS_PRINT = 'print';

    const ACCESS_TYPES = [
        self::ACCESS_VIEW => 'Viewed',
        self::ACCESS_CREATE => 'Created',
        self::ACCESS_UPDATE => 'Updated',
        self::ACCESS_DELETE => 'Deleted',
        self::ACCESS_EXPORT => 'Exported',
        self::ACCESS_PRINT => 'Printed',
    ];

    // Resource Types
    const RESOURCE_RECORD = 'record';
    const RESOURCE_APPOINTMENT = 'appointment';
    const RESOURCE_PRESCRIPTION = 'prescription';
    const RESOURCE_LAB_RESULT = 'lab_result';
    const RESOURCE_CONSULTATION = 'consultation';
    const RESOURCE_PROFILE = 'profile';
    const RESOURCE_VITAL_SIGNS = 'vital_signs';

    const RESOURCE_TYPES = [
        self::RESOURCE_RECORD => 'Medical Record',
        self::RESOURCE_APPOINTMENT => 'Appointment',
        self::RESOURCE_PRESCRIPTION => 'Prescription',
        self::RESOURCE_LAB_RESULT => 'Laboratory Result',
        self::RESOURCE_CONSULTATION => 'Consultation',
        self::RESOURCE_PROFILE => 'Patient Profile',
        self::RESOURCE_VITAL_SIGNS => 'Vital Signs',
    ];

    // Relationships
    public function accessor()
    {
        return $this->belongsTo(User::class, 'accessed_by');
    }

    public function patient()
    {
        return $this->belongsTo(User::class, 'patient_id');
    }

    // Scopes
    public function scopeForPatient($query, $patientId)
    {
        return $query->where('patient_id', $patientId);
    }

    public function scopeByAccessor($query, $userId)
    {
        return $query->where('accessed_by', $userId);
    }

    public function scopeOfType($query, $accessType)
    {
        return $query->where('access_type', $accessType);
    }

    public function scopeForResource($query, $resourceType)
    {
        return $query->where('resource_type', $resourceType);
    }

    public function scopeEmergencyAccess($query)
    {
        return $query->where('is_emergency_access', true);
    }

    public function scopeBetweenDates($query, $startDate, $endDate)
    {
        return $query->whereBetween('accessed_at', [$startDate, $endDate]);
    }

    // Static methods
    public static function log($accessedBy, $patientId, $accessType, $resourceType, $resourceId = null, $options = [])
    {
        return self::create([
            'accessed_by' => $accessedBy,
            'patient_id' => $patientId,
            'access_type' => $accessType,
            'resource_type' => $resourceType,
            'resource_id' => $resourceId,
            'fields_accessed' => $options['fields'] ?? null,
            'reason' => $options['reason'] ?? null,
            'ip_address' => $options['ip_address'] ?? request()->ip(),
            'user_agent' => $options['user_agent'] ?? request()->userAgent(),
            'access_location' => $options['access_location'] ?? null,
            'is_emergency_access' => $options['is_emergency'] ?? false,
            'accessed_at' => now(),
        ]);
    }

    // Get human-readable description
    public function getDescription()
    {
        $accessorName = $this->accessor->name ?? 'Unknown';
        $patientName = $this->patient->name ?? 'Unknown';
        $action = self::ACCESS_TYPES[$this->access_type] ?? $this->access_type;
        $resource = self::RESOURCE_TYPES[$this->resource_type] ?? $this->resource_type;
        
        return "{$accessorName} {$action} {$resource} of {$patientName}";
    }
}
