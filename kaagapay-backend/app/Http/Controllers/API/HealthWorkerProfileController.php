<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\HealthWorkerProfile;
use App\Models\User;
use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class HealthWorkerProfileController extends Controller
{
    /**
     * Get current user's health worker profile.
     */
    public function show(Request $request)
    {
        $user = $request->user();
        
        if (!$user->isStaff()) {
            return response()->json([
                'message' => 'Only staff members have health worker profiles',
            ], 403);
        }

        $profile = $user->healthWorkerProfile;

        if (!$profile) {
            return response()->json([
                'message' => 'Health worker profile not found.',
                'profile' => null,
            ], 200);
        }

        return response()->json([
            'profile' => $profile->load('verifiedByUser'),
        ]);
    }

    /**
     * Create or update health worker profile.
     */
    public function store(Request $request)
    {
        $user = $request->user();

        if (!$user->isStaff()) {
            return response()->json([
                'message' => 'Only staff members can have health worker profiles',
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'license_number' => 'nullable|string|max:50',
            'specialization' => 'nullable|string|max:100',
            'position' => 'required|in:doctor,nurse,midwife,bhw,dentist,lab_technician,pharmacist,it_personnel',
            'department' => 'nullable|string|max:100',
            'is_available_telemedicine' => 'boolean',
            'consultation_hours' => 'nullable|array',
            'max_daily_consultations' => 'nullable|integer|min:1|max:100',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $profile = HealthWorkerProfile::updateOrCreate(
            ['user_id' => $user->id],
            $validator->validated()
        );

        ActivityLog::create([
            'user_id' => $user->id,
            'action' => $profile->wasRecentlyCreated ? 'Created' : 'Updated',
            'description' => 'Health worker profile ' . ($profile->wasRecentlyCreated ? 'created' : 'updated'),
            'model_type' => 'HealthWorkerProfile',
            'model_id' => $profile->id,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'message' => 'Profile saved successfully',
            'profile' => $profile->fresh(),
        ]);
    }

    /**
     * Upload signature image.
     */
    public function uploadSignature(Request $request)
    {
        $user = $request->user();

        if (!$user->isStaff()) {
            return response()->json([
                'message' => 'Unauthorized',
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'signature' => 'required|image|mimes:png|max:1024', // PNG only, 1MB max
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $path = $request->file('signature')->store('signatures', 'public');
        $hash = hash_file('sha256', $request->file('signature')->getRealPath());

        $profile = HealthWorkerProfile::updateOrCreate(
            ['user_id' => $user->id],
            [
                'signature_image_path' => $path,
                'electronic_signature_hash' => $hash,
            ]
        );

        return response()->json([
            'message' => 'Signature uploaded successfully',
            'profile' => $profile,
        ]);
    }

    /**
     * Get available doctors for telemedicine.
     */
    public function availableDoctors(Request $request)
    {
        $rhu = $request->input('rhu');

        $query = HealthWorkerProfile::where('position', 'doctor')
            ->where('is_available_telemedicine', true)
            ->whereNotNull('verified_at')
            ->with('user:id,name,email,rhu_assigned');

        if ($rhu) {
            $query->whereHas('user', function ($q) use ($rhu) {
                $q->where('rhu_assigned', $rhu);
            });
        }

        $doctors = $query->get()->filter(function ($profile) {
            return $profile->isAvailableNow() && !$profile->hasReachedDailyLimit();
        })->values();

        return response()->json([
            'doctors' => $doctors->map(function ($profile) {
                return [
                    'id' => $profile->user_id,
                    'name' => $profile->user->name,
                    'specialization' => $profile->specialization,
                    'rhu' => $profile->user->rhu_assigned,
                    'today_consultations' => $profile->getTodayConsultationCount(),
                    'max_consultations' => $profile->max_daily_consultations,
                ];
            }),
        ]);
    }

    /**
     * Get available nurses for triage.
     */
    public function availableNurses(Request $request)
    {
        $rhu = $request->input('rhu');

        $query = HealthWorkerProfile::whereIn('position', ['nurse', 'midwife'])
            ->where('is_available_telemedicine', true)
            ->with('user:id,name,email,rhu_assigned');

        if ($rhu) {
            $query->whereHas('user', function ($q) use ($rhu) {
                $q->where('rhu_assigned', $rhu);
            });
        }

        $nurses = $query->get()->filter(function ($profile) {
            return $profile->isAvailableNow();
        })->values();

        return response()->json([
            'nurses' => $nurses->map(function ($profile) {
                return [
                    'id' => $profile->user_id,
                    'name' => $profile->user->name,
                    'position' => $profile->position_label,
                    'rhu' => $profile->user->rhu_assigned,
                ];
            }),
        ]);
    }

    /**
     * Get all health workers (admin only).
     */
    public function index(Request $request)
    {
        $user = $request->user();

        if (!$user->isAdmin()) {
            return response()->json([
                'message' => 'Unauthorized',
            ], 403);
        }

        $query = HealthWorkerProfile::with('user:id,name,email,role,rhu_assigned,is_active');

        // Filter by position
        if ($request->has('position')) {
            $query->where('position', $request->position);
        }

        // Filter by RHU
        if ($request->has('rhu')) {
            $query->whereHas('user', function ($q) use ($request) {
                $q->where('rhu_assigned', $request->rhu);
            });
        }

        // Filter by verification status
        if ($request->has('verified')) {
            if ($request->boolean('verified')) {
                $query->whereNotNull('verified_at');
            } else {
                $query->whereNull('verified_at');
            }
        }

        $profiles = $query->orderBy('created_at', 'desc')->paginate(20);

        return response()->json($profiles);
    }

    /**
     * Verify health worker (admin only).
     */
    public function verify(Request $request, $userId)
    {
        $admin = $request->user();

        if (!$admin->isAdmin()) {
            return response()->json([
                'message' => 'Unauthorized',
            ], 403);
        }

        $profile = HealthWorkerProfile::where('user_id', $userId)->first();

        if (!$profile) {
            return response()->json([
                'message' => 'Health worker profile not found',
            ], 404);
        }

        $profile->update([
            'verified_at' => now(),
            'verified_by' => $admin->id,
        ]);

        ActivityLog::create([
            'user_id' => $admin->id,
            'action' => 'Verified',
            'description' => "Verified health worker profile for user #{$userId}",
            'model_type' => 'HealthWorkerProfile',
            'model_id' => $profile->id,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'message' => 'Health worker verified successfully',
            'profile' => $profile->load(['user', 'verifiedByUser']),
        ]);
    }

    /**
     * Update telemedicine availability.
     */
    public function updateAvailability(Request $request)
    {
        $user = $request->user();

        if (!$user->isStaff()) {
            return response()->json([
                'message' => 'Unauthorized',
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'is_available_telemedicine' => 'required|boolean',
            'consultation_hours' => 'nullable|array',
            'max_daily_consultations' => 'nullable|integer|min:1|max:100',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $profile = HealthWorkerProfile::updateOrCreate(
            ['user_id' => $user->id],
            $validator->validated()
        );

        return response()->json([
            'message' => 'Availability updated successfully',
            'profile' => $profile,
        ]);
    }

    /**
     * Get health worker statistics.
     */
    public function statistics(Request $request, $userId = null)
    {
        $user = $request->user();
        $targetUserId = $userId ?? $user->id;

        // Users can only see their own stats, admins can see anyone's
        if ($targetUserId != $user->id && !$user->isAdmin()) {
            return response()->json([
                'message' => 'Unauthorized',
            ], 403);
        }

        $profile = HealthWorkerProfile::where('user_id', $targetUserId)
            ->with('user:id,name')
            ->first();

        if (!$profile) {
            return response()->json([
                'message' => 'Health worker profile not found',
            ], 404);
        }

        return response()->json([
            'statistics' => [
                'name' => $profile->user->name,
                'position' => $profile->position_label,
                'total_consultations' => $profile->total_consultations,
                'total_prescriptions' => $profile->total_prescriptions_issued,
                'average_duration' => $profile->average_consultation_duration,
                'today_consultations' => $profile->getTodayConsultationCount(),
                'is_available_now' => $profile->isAvailableNow(),
                'has_reached_limit' => $profile->hasReachedDailyLimit(),
            ],
        ]);
    }
}
