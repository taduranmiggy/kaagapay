<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\CrossRhuAccessRequest;
use App\Models\ActiveCrossRhuAccess;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class CrossRhuAccessController extends Controller
{
    /**
     * Get pending access requests (for admins to review)
     */
    public function pendingRequests(Request $request)
    {
        $user = Auth::user();
        
        $query = CrossRhuAccessRequest::with(['requester:id,name,role,rhu_assigned', 'patient:id,name,rhu_assigned'])
            ->where('status', 'pending');

        // Filter by RHU if not super_admin
        if ($user->role !== 'super_admin' && $user->rhu_assigned) {
            $query->where('patient_rhu', $user->rhu_assigned);
        }

        $requests = $query->orderBy('created_at', 'desc')
            ->paginate($request->per_page ?? 20);

        return response()->json([
            'success' => true,
            'data' => $requests,
        ]);
    }

    /**
     * Get all access requests history
     */
    public function allRequests(Request $request)
    {
        $user = Auth::user();
        
        $query = CrossRhuAccessRequest::with([
            'requester:id,name,role,rhu_assigned', 
            'patient:id,name,rhu_assigned',
            'reviewer:id,name'
        ]);

        // Filters
        if ($request->status) {
            $query->where('status', $request->status);
        }
        if ($request->requester_id) {
            $query->where('requester_id', $request->requester_id);
        }
        if ($request->patient_rhu) {
            $query->where('patient_rhu', $request->patient_rhu);
        }

        // Filter by RHU if not super_admin
        if ($user->role !== 'super_admin' && $user->rhu_assigned) {
            $query->where(function ($q) use ($user) {
                $q->where('patient_rhu', $user->rhu_assigned)
                    ->orWhere('requester_rhu', $user->rhu_assigned);
            });
        }

        $requests = $query->orderBy('created_at', 'desc')
            ->paginate($request->per_page ?? 20);

        return response()->json([
            'success' => true,
            'data' => $requests,
        ]);
    }

    /**
     * Get my access requests (as requester)
     */
    public function myRequests(Request $request)
    {
        $user = Auth::user();
        
        $requests = CrossRhuAccessRequest::with(['patient:id,name', 'reviewer:id,name'])
            ->where('requester_id', $user->id)
            ->orderBy('created_at', 'desc')
            ->paginate($request->per_page ?? 20);

        return response()->json([
            'success' => true,
            'data' => $requests,
        ]);
    }

    /**
     * Get my active cross-RHU accesses
     */
    public function myActiveAccess()
    {
        $user = Auth::user();
        
        $accesses = ActiveCrossRhuAccess::with(['patient:id,name', 'request'])
            ->where('user_id', $user->id)
            ->where('is_active', true)
            ->where('expires_at', '>', now())
            ->get();

        return response()->json([
            'success' => true,
            'data' => $accesses,
        ]);
    }

    /**
     * Request access to a patient from another RHU
     */
    public function requestAccess(Request $request)
    {
        $request->validate([
            'patient_id' => 'required|exists:users,id',
            'reason' => 'required|string|min:10|max:500',
            'access_type' => 'required|in:view_only,full_access,emergency',
            'duration_hours' => 'nullable|integer|min:1|max:168', // Max 7 days
        ]);

        $user = Auth::user();
        $patient = User::findOrFail($request->patient_id);

        // Check if user is trying to access patient from the same RHU
        if ($user->rhu_assigned === $patient->rhu_assigned || $user->rhu_assigned === 'both') {
            return response()->json([
                'success' => false,
                'message' => 'Cross-RHU access request not needed. You have access to patients in your RHU.',
            ], 400);
        }

        // Check for existing pending or active request
        $existing = CrossRhuAccessRequest::where('requester_id', $user->id)
            ->where('patient_id', $request->patient_id)
            ->whereIn('status', ['pending', 'approved'])
            ->where(function ($q) {
                $q->whereNull('access_granted_until')
                    ->orWhere('access_granted_until', '>', now());
            })
            ->first();

        if ($existing) {
            return response()->json([
                'success' => false,
                'message' => 'You already have a pending or active access request for this patient.',
                'data' => $existing,
            ], 400);
        }

        // For emergency access, auto-approve but log it
        if ($request->access_type === 'emergency') {
            $accessRequest = CrossRhuAccessRequest::create([
                'requester_id' => $user->id,
                'patient_id' => $request->patient_id,
                'requester_rhu' => $user->rhu_assigned ?? 'rhu_1',
                'patient_rhu' => $patient->rhu_assigned ?? 'rhu_1',
                'reason' => $request->reason . ' [EMERGENCY ACCESS]',
                'access_type' => 'emergency',
                'duration_hours' => 4, // Emergency access limited to 4 hours
                'status' => 'approved',
                'reviewed_by' => $user->id, // Self-approved for emergency
                'reviewed_at' => now(),
                'review_notes' => 'Auto-approved emergency access',
                'access_granted_until' => now()->addHours(4),
            ]);

            // Create active access
            ActiveCrossRhuAccess::create([
                'request_id' => $accessRequest->id,
                'user_id' => $user->id,
                'patient_id' => $request->patient_id,
                'access_type' => 'emergency',
                'granted_at' => now(),
                'expires_at' => now()->addHours(4),
                'is_active' => true,
            ]);

            // TODO: Send notification to admins about emergency access

            return response()->json([
                'success' => true,
                'message' => 'Emergency access granted for 4 hours. This has been logged for review.',
                'data' => $accessRequest,
            ]);
        }

        // Create regular access request
        $accessRequest = CrossRhuAccessRequest::requestAccess(
            $user->id,
            $request->patient_id,
            $request->reason,
            $request->access_type,
            $request->duration_hours ?? 24
        );

        return response()->json([
            'success' => true,
            'message' => 'Access request submitted successfully. You will be notified once it is reviewed.',
            'data' => $accessRequest,
        ]);
    }

    /**
     * Approve an access request (admin only)
     */
    public function approveRequest(Request $request, $id)
    {
        $request->validate([
            'notes' => 'nullable|string|max:500',
        ]);

        $user = Auth::user();
        $accessRequest = CrossRhuAccessRequest::findOrFail($id);

        if ($accessRequest->status !== 'pending') {
            return response()->json([
                'success' => false,
                'message' => 'This request has already been processed.',
            ], 400);
        }

        // Check if admin has authority over this RHU
        if ($user->role !== 'super_admin' && $user->rhu_assigned !== $accessRequest->patient_rhu) {
            return response()->json([
                'success' => false,
                'message' => 'You do not have authority to approve this request.',
            ], 403);
        }

        $accessRequest->approve($user->id, $request->notes);

        // TODO: Notify requester

        return response()->json([
            'success' => true,
            'message' => 'Access request approved.',
            'data' => $accessRequest->fresh(['requester', 'patient', 'reviewer']),
        ]);
    }

    /**
     * Deny an access request (admin only)
     */
    public function denyRequest(Request $request, $id)
    {
        $request->validate([
            'notes' => 'required|string|min:10|max:500',
        ]);

        $user = Auth::user();
        $accessRequest = CrossRhuAccessRequest::findOrFail($id);

        if ($accessRequest->status !== 'pending') {
            return response()->json([
                'success' => false,
                'message' => 'This request has already been processed.',
            ], 400);
        }

        // Check if admin has authority over this RHU
        if ($user->role !== 'super_admin' && $user->rhu_assigned !== $accessRequest->patient_rhu) {
            return response()->json([
                'success' => false,
                'message' => 'You do not have authority to deny this request.',
            ], 403);
        }

        $accessRequest->deny($user->id, $request->notes);

        // TODO: Notify requester

        return response()->json([
            'success' => true,
            'message' => 'Access request denied.',
            'data' => $accessRequest->fresh(['requester', 'patient', 'reviewer']),
        ]);
    }

    /**
     * Revoke an approved access (admin only)
     */
    public function revokeAccess(Request $request, $id)
    {
        $request->validate([
            'notes' => 'required|string|min:10|max:500',
        ]);

        $user = Auth::user();
        $accessRequest = CrossRhuAccessRequest::findOrFail($id);

        if ($accessRequest->status !== 'approved') {
            return response()->json([
                'success' => false,
                'message' => 'Only approved access can be revoked.',
            ], 400);
        }

        $accessRequest->revoke($user->id, $request->notes);

        // TODO: Notify requester

        return response()->json([
            'success' => true,
            'message' => 'Access has been revoked.',
        ]);
    }

    /**
     * Check if user has access to a specific patient
     */
    public function checkAccess($patientId)
    {
        $user = Auth::user();
        $patient = User::findOrFail($patientId);

        // Super admins have access to all
        if ($user->role === 'super_admin') {
            return response()->json([
                'success' => true,
                'has_access' => true,
                'access_type' => 'full_access',
                'reason' => 'Super admin access',
            ]);
        }

        // Check if same RHU
        if ($user->rhu_assigned === $patient->rhu_assigned || $user->rhu_assigned === 'both') {
            return response()->json([
                'success' => true,
                'has_access' => true,
                'access_type' => 'full_access',
                'reason' => 'Same RHU assignment',
            ]);
        }

        // Check for cross-RHU access
        $activeAccess = ActiveCrossRhuAccess::where('user_id', $user->id)
            ->where('patient_id', $patientId)
            ->where('is_active', true)
            ->where('expires_at', '>', now())
            ->first();

        if ($activeAccess) {
            return response()->json([
                'success' => true,
                'has_access' => true,
                'access_type' => $activeAccess->access_type,
                'expires_at' => $activeAccess->expires_at,
                'reason' => 'Cross-RHU access granted',
            ]);
        }

        return response()->json([
            'success' => true,
            'has_access' => false,
            'reason' => 'No access to this patient. Request cross-RHU access if needed.',
        ]);
    }

    /**
     * Get access statistics
     */
    public function statistics()
    {
        $stats = [
            'pending_requests' => CrossRhuAccessRequest::where('status', 'pending')->count(),
            'approved_today' => CrossRhuAccessRequest::where('status', 'approved')
                ->whereDate('reviewed_at', today())->count(),
            'denied_today' => CrossRhuAccessRequest::where('status', 'denied')
                ->whereDate('reviewed_at', today())->count(),
            'active_accesses' => ActiveCrossRhuAccess::where('is_active', true)
                ->where('expires_at', '>', now())->count(),
            'emergency_accesses_week' => CrossRhuAccessRequest::where('access_type', 'emergency')
                ->where('created_at', '>=', now()->subWeek())->count(),
            'by_rhu' => [
                'rhu_1_requests' => CrossRhuAccessRequest::where('patient_rhu', 'rhu_1')
                    ->where('created_at', '>=', now()->subMonth())->count(),
                'rhu_2_requests' => CrossRhuAccessRequest::where('patient_rhu', 'rhu_2')
                    ->where('created_at', '>=', now()->subMonth())->count(),
            ],
        ];

        return response()->json([
            'success' => true,
            'data' => $stats,
        ]);
    }
}
