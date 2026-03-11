<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\VideoCall;
use App\Models\Consultation;
use App\Models\ActivityLog;
use App\Models\Notification;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Validator;

class VideoCallController extends Controller
{
    /**
     * Get video calls for a consultation.
     */
    public function index(Request $request, Consultation $consultation): JsonResponse
    {
        $user = $request->user();

        // Check access
        if (!$this->canAccessConsultation($user, $consultation)) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized access to consultation',
            ], 403);
        }

        $calls = VideoCall::forConsultation($consultation->id)
            ->with(['initiator:id,name,role', 'patient:id,name', 'doctor:id,name', 'nurse:id,name'])
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $calls,
        ]);
    }

    /**
     * Initiate a video call.
     */
    public function initiate(Request $request, Consultation $consultation): JsonResponse
    {
        $user = $request->user();

        // Check if consultation is in progress
        if (!in_array($consultation->status, [
            Consultation::STATUS_IN_CONSULTATION,
            Consultation::STATUS_DOCTOR_ASSIGNED,
            Consultation::STATUS_NURSE_REVIEW,
        ])) {
            return response()->json([
                'success' => false,
                'message' => 'Consultation is not in a state that allows video calls',
            ], 400);
        }

        // Check access
        if (!$this->canAccessConsultation($user, $consultation)) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized access to consultation',
            ], 403);
        }

        // Check for existing active call
        $activeCall = VideoCall::forConsultation($consultation->id)
            ->active()
            ->first();

        if ($activeCall) {
            return response()->json([
                'success' => true,
                'message' => 'Active call exists',
                'data' => $activeCall->load(['initiator:id,name,role', 'patient:id,name', 'doctor:id,name']),
            ]);
        }

        $validator = Validator::make($request->all(), [
            'call_type' => 'sometimes|in:video,voice',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        // Create video call
        $videoCall = VideoCall::create([
            'consultation_id' => $consultation->id,
            'initiated_by' => $user->id,
            'patient_id' => $consultation->patient_id,
            'doctor_id' => $consultation->doctor_id,
            'nurse_id' => $consultation->nurse_id,
            'call_type' => $request->get('call_type', 'video'),
            'rhu_assigned' => $consultation->rhu_assigned,
            'status' => VideoCall::STATUS_RINGING,
            'started_at' => now(),
        ]);

        // Update consultation with room ID
        $consultation->video_call_room_id = $videoCall->room_id;
        $consultation->save();

        // Add initiator as participant
        $videoCall->addParticipant($user->id, $user->role);

        // Notify other participants
        $this->notifyCallParticipants($videoCall, $user);

        // Log activity
        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'video_call_initiated',
            'model_type' => 'VideoCall',
            'model_id' => $videoCall->id,
            'description' => "Initiated video call for consultation {$consultation->consultation_number}",
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Video call initiated',
            'data' => $videoCall->load(['initiator:id,name,role', 'patient:id,name', 'doctor:id,name']),
        ], 201);
    }

    /**
     * Join a video call.
     */
    public function join(Request $request, VideoCall $videoCall): JsonResponse
    {
        $user = $request->user();

        if (!$videoCall->canJoin($user)) {
            return response()->json([
                'success' => false,
                'message' => 'Cannot join this call',
            ], 403);
        }

        // If call is ringing, mark as connected
        if ($videoCall->status === VideoCall::STATUS_RINGING) {
            $videoCall->connect();
        }

        // Add participant
        $videoCall->addParticipant($user->id, $user->role);

        // Log activity
        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'video_call_joined',
            'model_type' => 'VideoCall',
            'model_id' => $videoCall->id,
            'description' => "Joined video call {$videoCall->room_id}",
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Joined call successfully',
            'data' => $videoCall->fresh()->load([
                'initiator:id,name,role',
                'patient:id,name',
                'doctor:id,name',
                'consultation:id,consultation_number,chief_complaint',
            ]),
        ]);
    }

    /**
     * Leave a video call.
     */
    public function leave(Request $request, VideoCall $videoCall): JsonResponse
    {
        $user = $request->user();

        // Mark participant as left
        $videoCall->participantLeft($user->id);

        // Determine end reason based on who left
        $endReason = VideoCall::END_COMPLETED;
        if ($user->id === $videoCall->patient_id) {
            $endReason = VideoCall::END_PATIENT_LEFT;
        } elseif ($user->id === $videoCall->doctor_id) {
            $endReason = VideoCall::END_DOCTOR_LEFT;
        }

        // Check if all participants left
        $activeParticipants = collect($videoCall->participants ?? [])
            ->filter(fn($p) => !isset($p['left_at']))
            ->count();

        if ($activeParticipants <= 1) {
            $videoCall->end($endReason);
        }

        // Log activity
        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'video_call_left',
            'model_type' => 'VideoCall',
            'model_id' => $videoCall->id,
            'description' => "Left video call {$videoCall->room_id}",
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Left call successfully',
            'data' => $videoCall->fresh(),
        ]);
    }

    /**
     * End a video call.
     */
    public function end(Request $request, VideoCall $videoCall): JsonResponse
    {
        $user = $request->user();

        // Only participants or admin can end
        if (!$videoCall->canJoin($user) && !$user->isAdmin()) {
            return response()->json([
                'success' => false,
                'message' => 'Cannot end this call',
            ], 403);
        }

        $videoCall->end(VideoCall::END_COMPLETED);

        // Log activity
        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'video_call_ended',
            'model_type' => 'VideoCall',
            'model_id' => $videoCall->id,
            'description' => "Ended video call {$videoCall->room_id} (Duration: {$videoCall->getFormattedDuration()})",
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Call ended',
            'data' => $videoCall->fresh(),
        ]);
    }

    /**
     * Decline a video call.
     */
    public function decline(Request $request, VideoCall $videoCall): JsonResponse
    {
        $user = $request->user();

        // Only participants can decline
        if ($user->id !== $videoCall->patient_id && 
            $user->id !== $videoCall->doctor_id && 
            $user->id !== $videoCall->nurse_id) {
            return response()->json([
                'success' => false,
                'message' => 'Cannot decline this call',
            ], 403);
        }

        if ($videoCall->status !== VideoCall::STATUS_RINGING) {
            return response()->json([
                'success' => false,
                'message' => 'Call is not ringing',
            ], 400);
        }

        $videoCall->decline();

        // Notify initiator
        Notification::create([
            'user_id' => $videoCall->initiated_by,
            'title' => 'Call Declined',
            'message' => "{$user->name} declined the video call",
            'type' => 'video_call',
            'data' => [
                'video_call_id' => $videoCall->id,
                'consultation_id' => $videoCall->consultation_id,
            ],
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Call declined',
        ]);
    }

    /**
     * Get call status.
     */
    public function status(Request $request, VideoCall $videoCall): JsonResponse
    {
        $user = $request->user();

        if (!$videoCall->canJoin($user) && !$user->isAdmin()) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized',
            ], 403);
        }

        return response()->json([
            'success' => true,
            'data' => [
                'status' => $videoCall->status,
                'room_id' => $videoCall->room_id,
                'duration' => $videoCall->getFormattedDuration(),
                'participants' => $videoCall->participants,
                'is_active' => $videoCall->isActive(),
            ],
        ]);
    }

    /**
     * Get user's call history.
     */
    public function history(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = VideoCall::forUser($user->id)
            ->with([
                'consultation:id,consultation_number,chief_complaint',
                'patient:id,name',
                'doctor:id,name',
            ])
            ->orderBy('created_at', 'desc');

        // Filter by status
        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        // Date range
        if ($request->has('start_date') && $request->has('end_date')) {
            $query->whereBetween('created_at', [$request->start_date, $request->end_date]);
        }

        $perPage = $request->get('per_page', 15);
        $calls = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $calls,
        ]);
    }

    /**
     * Get video call statistics.
     */
    public function statistics(Request $request): JsonResponse
    {
        $user = $request->user();
        
        $query = VideoCall::query();

        // Filter by RHU for non-super admins
        if ($user->rhu_assigned && !$user->isSuperAdmin()) {
            $query->where('rhu_assigned', $user->rhu_assigned);
        }

        // Date range
        $startDate = $request->get('start_date', now()->startOfMonth());
        $endDate = $request->get('end_date', now()->endOfMonth());
        $query->whereBetween('created_at', [$startDate, $endDate]);

        $totalCalls = (clone $query)->count();
        $completedCalls = (clone $query)->where('status', VideoCall::STATUS_ENDED)->count();
        $missedCalls = (clone $query)->where('status', VideoCall::STATUS_MISSED)->count();
        $declinedCalls = (clone $query)->where('status', VideoCall::STATUS_DECLINED)->count();
        
        $avgDuration = (clone $query)
            ->where('status', VideoCall::STATUS_ENDED)
            ->whereNotNull('duration_seconds')
            ->avg('duration_seconds');

        // Daily breakdown
        $dailyBreakdown = (clone $query)
            ->selectRaw('DATE(created_at) as date, COUNT(*) as count')
            ->groupByRaw('DATE(created_at)')
            ->orderBy('date')
            ->get();

        return response()->json([
            'success' => true,
            'data' => [
                'total_calls' => $totalCalls,
                'completed' => $completedCalls,
                'missed' => $missedCalls,
                'declined' => $declinedCalls,
                'average_duration_seconds' => round($avgDuration ?? 0),
                'average_duration_formatted' => $avgDuration 
                    ? sprintf('%d:%02d', floor($avgDuration / 60), $avgDuration % 60)
                    : '0:00',
                'completion_rate' => $totalCalls > 0 
                    ? round(($completedCalls / $totalCalls) * 100, 1) 
                    : 0,
                'daily_breakdown' => $dailyBreakdown,
            ],
        ]);
    }

    /**
     * Get active calls for staff dashboard.
     */
    public function activeCalls(Request $request): JsonResponse
    {
        $user = $request->user();

        if (!$user->isStaff()) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized',
            ], 403);
        }

        $query = VideoCall::active()
            ->with([
                'consultation:id,consultation_number',
                'patient:id,name',
                'doctor:id,name',
                'nurse:id,name',
            ]);

        if ($user->rhu_assigned && !$user->isSuperAdmin()) {
            $query->where('rhu_assigned', $user->rhu_assigned);
        }

        $calls = $query->get();

        return response()->json([
            'success' => true,
            'data' => $calls,
        ]);
    }

    /**
     * Check if user can access consultation.
     */
    private function canAccessConsultation($user, Consultation $consultation): bool
    {
        return $user->id === $consultation->patient_id ||
               $user->id === $consultation->doctor_id ||
               $user->id === $consultation->nurse_id ||
               $user->isAdmin();
    }

    /**
     * Notify call participants.
     */
    private function notifyCallParticipants(VideoCall $videoCall, $initiator): void
    {
        $participantIds = array_filter([
            $videoCall->patient_id,
            $videoCall->doctor_id,
            $videoCall->nurse_id,
        ]);

        foreach ($participantIds as $userId) {
            if ($userId === $initiator->id) {
                continue;
            }

            Notification::create([
                'user_id' => $userId,
                'title' => 'Incoming Video Call',
                'message' => "{$initiator->name} is calling you",
                'type' => 'video_call',
                'data' => [
                    'video_call_id' => $videoCall->id,
                    'room_id' => $videoCall->room_id,
                    'consultation_id' => $videoCall->consultation_id,
                    'initiator_name' => $initiator->name,
                    'call_type' => $videoCall->call_type,
                ],
                'priority' => 'high',
            ]);
        }
    }
}
