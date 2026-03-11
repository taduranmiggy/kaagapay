<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\PatientProfile;
use App\Models\User;
use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Storage;

class PatientProfileController extends Controller
{
    /**
     * Get current user's patient profile.
     */
    public function show(Request $request)
    {
        $user = $request->user();
        $profile = $user->patientProfile;

        if (!$profile) {
            return response()->json([
                'message' => 'Patient profile not found. Please complete your profile.',
                'profile' => null,
            ], 200);
        }

        return response()->json([
            'profile' => $profile->load('verifiedByUser'),
        ]);
    }

    /**
     * Create or update patient profile.
     */
    public function store(Request $request)
    {
        $user = $request->user();

        $validator = Validator::make($request->all(), [
            'sex' => 'nullable|in:male,female',
            'date_of_birth' => 'nullable|date|before:today',
            'civil_status' => 'nullable|in:single,married,widowed,separated',
            'barangay' => 'nullable|string|max:100',
            'municipality' => 'nullable|string|max:100',
            'province' => 'nullable|string|max:100',
            'complete_address' => 'nullable|string|max:500',
            'emergency_contact_name' => 'nullable|string|max:100',
            'emergency_contact_phone' => 'nullable|string|max:20',
            'emergency_contact_relationship' => 'nullable|string|max:50',
            'blood_type' => 'nullable|in:A+,A-,B+,B-,AB+,AB-,O+,O-,Unknown',
            'allergies' => 'nullable|string|max:1000',
            'chronic_conditions' => 'nullable|string|max:1000',
            'current_medications' => 'nullable|string|max:1000',
            'philhealth_number' => 'nullable|string|max:20',
            'philhealth_category' => 'nullable|string|max:50',
            'id_type' => 'nullable|string|max:50',
            'id_number' => 'nullable|string|max:100',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $profile = PatientProfile::updateOrCreate(
            ['user_id' => $user->id],
            $validator->validated()
        );

        ActivityLog::create([
            'user_id' => $user->id,
            'action' => $profile->wasRecentlyCreated ? 'Created' : 'Updated',
            'description' => 'Patient profile ' . ($profile->wasRecentlyCreated ? 'created' : 'updated'),
            'model_type' => 'PatientProfile',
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
     * Upload ID image for verification.
     */
    public function uploadId(Request $request)
    {
        $user = $request->user();

        $validator = Validator::make($request->all(), [
            'id_type' => 'required|string|max:50',
            'id_number' => 'required|string|max:100',
            'id_image' => 'required|image|mimes:jpeg,png,jpg|max:5120', // 5MB max
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        // Store the image
        $path = $request->file('id_image')->store('id-documents', 'public');

        $profile = PatientProfile::updateOrCreate(
            ['user_id' => $user->id],
            [
                'id_type' => $request->id_type,
                'id_number' => $request->id_number,
                'id_image_path' => $path,
                'id_verified' => false, // Reset verification when new ID uploaded
                'verified_at' => null,
                'verified_by' => null,
            ]
        );

        return response()->json([
            'message' => 'ID uploaded successfully. Pending verification.',
            'profile' => $profile,
        ]);
    }

    /**
     * Verify patient ID (admin/staff only).
     */
    public function verifyId(Request $request, $userId)
    {
        $admin = $request->user();

        if (!$admin->isStaff()) {
            return response()->json([
                'message' => 'Unauthorized',
            ], 403);
        }

        $profile = PatientProfile::where('user_id', $userId)->first();

        if (!$profile) {
            return response()->json([
                'message' => 'Patient profile not found',
            ], 404);
        }

        if (!$profile->id_image_path) {
            return response()->json([
                'message' => 'No ID image uploaded for this patient',
            ], 400);
        }

        $profile->update([
            'id_verified' => true,
            'verified_at' => now(),
            'verified_by' => $admin->id,
        ]);

        ActivityLog::create([
            'user_id' => $admin->id,
            'action' => 'Verified',
            'description' => "Verified patient ID for user #{$userId}",
            'model_type' => 'PatientProfile',
            'model_id' => $profile->id,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'message' => 'Patient ID verified successfully',
            'profile' => $profile->load('verifiedByUser'),
        ]);
    }

    /**
     * Get list of patients pending verification (admin/staff only).
     */
    public function pendingVerification(Request $request)
    {
        $user = $request->user();

        if (!$user->isStaff()) {
            return response()->json([
                'message' => 'Unauthorized',
            ], 403);
        }

        $profiles = PatientProfile::whereNotNull('id_image_path')
            ->where('id_verified', false)
            ->with('user:id,name,email,phone_number')
            ->orderBy('created_at', 'asc')
            ->paginate(20);

        return response()->json($profiles);
    }

    /**
     * Get patient profile by user ID (admin/staff only).
     */
    public function getByUserId(Request $request, $userId)
    {
        $admin = $request->user();

        if (!$admin->isStaff()) {
            return response()->json([
                'message' => 'Unauthorized',
            ], 403);
        }

        $profile = PatientProfile::where('user_id', $userId)
            ->with(['user:id,name,email,phone_number', 'verifiedByUser:id,name'])
            ->first();

        if (!$profile) {
            return response()->json([
                'message' => 'Patient profile not found',
            ], 404);
        }

        return response()->json([
            'profile' => $profile,
        ]);
    }

    /**
     * Search patients (admin/staff only).
     */
    public function search(Request $request)
    {
        $user = $request->user();

        if (!$user->isStaff()) {
            return response()->json([
                'message' => 'Unauthorized',
            ], 403);
        }

        $query = PatientProfile::with('user:id,name,email,phone_number');

        // Search by name, phone, or PhilHealth
        if ($request->has('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('philhealth_number', 'like', "%{$search}%")
                    ->orWhere('barangay', 'like', "%{$search}%")
                    ->orWhereHas('user', function ($uq) use ($search) {
                        $uq->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%")
                            ->orWhere('phone_number', 'like', "%{$search}%");
                    });
            });
        }

        // Filter by barangay
        if ($request->has('barangay')) {
            $query->where('barangay', $request->barangay);
        }

        // Filter by verification status
        if ($request->has('verified')) {
            $query->where('id_verified', $request->boolean('verified'));
        }

        $profiles = $query->orderBy('created_at', 'desc')->paginate(20);

        return response()->json($profiles);
    }

    /**
     * Get list of barangays with patient counts.
     */
    public function barangayStats(Request $request)
    {
        $user = $request->user();

        if (!$user->isStaff()) {
            return response()->json([
                'message' => 'Unauthorized',
            ], 403);
        }

        $stats = PatientProfile::whereNotNull('barangay')
            ->selectRaw('barangay, COUNT(*) as patient_count')
            ->groupBy('barangay')
            ->orderBy('patient_count', 'desc')
            ->get();

        return response()->json([
            'barangays' => $stats,
        ]);
    }
}
