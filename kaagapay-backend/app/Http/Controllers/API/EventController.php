<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Event;
use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;

class EventController extends Controller
{
    /**
     * Display a listing of events.
     * - Users see approved/upcoming events
     * - Staff see events by their RHU
     * - Admin/Super Admin see all events
     */
    public function index(Request $request)
    {
        $user = Auth::user();
        $query = Event::with(['creator:id,name', 'approver:id,name']);

        // Filter by status
        if ($request->has('status')) {
            $query->where('status', $request->status);
        } else {
            // Default: show approved events for regular users
            if ($user->role === 'user') {
                $query->where('status', Event::STATUS_APPROVED);
            }
        }

        // Filter by RHU
        if ($request->has('rhu')) {
            $query->where('rhu_assigned', $request->rhu);
        } elseif (!in_array($user->role, ['admin', 'super_admin'])) {
            // Staff/users see only their assigned RHU
            if ($user->rhu_assigned) {
                $query->where('rhu_assigned', $user->rhu_assigned);
            }
        }

        // Filter by type
        if ($request->has('type')) {
            $query->where('type', $request->type);
        }

        // Filter upcoming only
        if ($request->boolean('upcoming', false)) {
            $query->upcoming();
        }

        // Filter featured
        if ($request->boolean('featured', false)) {
            $query->where('is_featured', true);
        }

        // Pending approval (for super admin)
        if ($request->boolean('pending_approval', false) && $user->role === 'super_admin') {
            $query->where('status', Event::STATUS_PENDING);
        }

        $events = $query->orderBy('event_date', 'desc')
                        ->withCount('registrations')
                        ->paginate($request->input('per_page', 15));

        return response()->json([
            'success' => true,
            'data' => $events,
        ]);
    }

    /**
     * Store a newly created event (Staff/Admin creates draft).
     * Process 3.1: Create Events/Programs
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'required|string',
            'type' => ['required', Rule::in(['program', 'event', 'health_campaign', 'vaccination', 'checkup'])],
            'event_date' => 'required|date|after_or_equal:today',
            'start_time' => 'required|date_format:H:i',
            'end_time' => 'required|date_format:H:i|after:start_time',
            'location' => 'required|string|max:255',
            'rhu_assigned' => ['required', Rule::in(['RHU1', 'RHU2'])],
            'max_participants' => 'nullable|integer|min:1',
            'requirements' => 'nullable|array',
            'requires_registration' => 'boolean',
            'is_featured' => 'boolean',
            'image_url' => 'nullable|url',
        ]);

        $user = Auth::user();

        // Staff can only create for their assigned RHU
        if ($user->role === 'staff' && $user->rhu_assigned) {
            $validated['rhu_assigned'] = $user->rhu_assigned;
        }

        $event = Event::create([
            ...$validated,
            'status' => Event::STATUS_DRAFT,
            'created_by' => $user->id,
        ]);

        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'event_created',
            'description' => "Created event: {$event->title}",
            'loggable_type' => Event::class,
            'loggable_id' => $event->id,
            'properties' => ['event_id' => $event->id, 'title' => $event->title],
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Event created successfully',
            'data' => $event->load(['creator:id,name']),
        ], 201);
    }

    /**
     * Display the specified event.
     * Process 3.2: Retrieve Program Details
     */
    public function show(Event $event)
    {
        $user = Auth::user();

        // Users can only see approved events
        if ($user->role === 'user' && $event->status !== Event::STATUS_APPROVED) {
            return response()->json([
                'success' => false,
                'message' => 'Event not found',
            ], 404);
        }

        $event->load(['creator:id,name,email', 'approver:id,name']);
        $event->loadCount(['registrations', 'confirmedRegistrations']);

        // Check if current user is registered
        $event->user_registration = $event->registrations()
            ->where('user_id', $user->id)
            ->first();

        return response()->json([
            'success' => true,
            'data' => $event,
        ]);
    }

    /**
     * Update the specified event.
     */
    public function update(Request $request, Event $event)
    {
        $user = Auth::user();

        // Only creator, admin, or super_admin can update
        if ($event->created_by !== $user->id && !in_array($user->role, ['admin', 'super_admin'])) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized to update this event',
            ], 403);
        }

        // Can't update approved/completed events (except by super_admin)
        if (in_array($event->status, [Event::STATUS_APPROVED, Event::STATUS_COMPLETED]) && $user->role !== 'super_admin') {
            return response()->json([
                'success' => false,
                'message' => 'Cannot update events that are already approved or completed',
            ], 403);
        }

        $validated = $request->validate([
            'title' => 'sometimes|string|max:255',
            'description' => 'sometimes|string',
            'type' => ['sometimes', Rule::in(['program', 'event', 'health_campaign', 'vaccination', 'checkup'])],
            'event_date' => 'sometimes|date|after_or_equal:today',
            'start_time' => 'sometimes|date_format:H:i',
            'end_time' => 'sometimes|date_format:H:i',
            'location' => 'sometimes|string|max:255',
            'max_participants' => 'nullable|integer|min:1',
            'requirements' => 'nullable|array',
            'requires_registration' => 'boolean',
            'is_featured' => 'boolean',
            'image_url' => 'nullable|url',
        ]);

        $event->update($validated);

        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'event_updated',
            'description' => "Updated event: {$event->title}",
            'loggable_type' => Event::class,
            'loggable_id' => $event->id,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Event updated successfully',
            'data' => $event->fresh(['creator:id,name']),
        ]);
    }

    /**
     * Submit event for Super Admin approval.
     * Process 3.1: Send Approval Request to Super Admin
     */
    public function submitForApproval(Event $event)
    {
        $user = Auth::user();

        // Only creator or admin can submit
        if ($event->created_by !== $user->id && !in_array($user->role, ['admin', 'super_admin'])) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized',
            ], 403);
        }

        if ($event->status !== Event::STATUS_DRAFT && $event->status !== Event::STATUS_REJECTED) {
            return response()->json([
                'success' => false,
                'message' => 'Event is not in draft or rejected status',
            ], 400);
        }

        $event->update([
            'status' => Event::STATUS_PENDING,
            'rejection_reason' => null, // Clear any previous rejection
        ]);

        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'event_submitted_for_approval',
            'description' => "Submitted event for approval: {$event->title}",
            'loggable_type' => Event::class,
            'loggable_id' => $event->id,
        ]);

        // TODO: Send notification to Super Admin

        return response()->json([
            'success' => true,
            'message' => 'Event submitted for approval',
            'data' => $event,
        ]);
    }

    /**
     * Approve event (Super Admin only).
     * Process 3.1: Super Admin Approval Decision
     */
    public function approve(Event $event)
    {
        $user = Auth::user();

        if ($user->role !== 'super_admin') {
            return response()->json([
                'success' => false,
                'message' => 'Only Super Admin can approve events',
            ], 403);
        }

        if ($event->status !== Event::STATUS_PENDING) {
            return response()->json([
                'success' => false,
                'message' => 'Event is not pending approval',
            ], 400);
        }

        $event->update([
            'status' => Event::STATUS_APPROVED,
            'approved_by' => $user->id,
            'approved_at' => now(),
        ]);

        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'event_approved',
            'description' => "Approved event: {$event->title}",
            'loggable_type' => Event::class,
            'loggable_id' => $event->id,
        ]);

        // TODO: Send SMS/Push notification to users about new event

        return response()->json([
            'success' => true,
            'message' => 'Event approved successfully',
            'data' => $event->load(['creator:id,name', 'approver:id,name']),
        ]);
    }

    /**
     * Reject event (Super Admin only).
     * Process 3.1: Super Admin Approval Decision
     */
    public function reject(Request $request, Event $event)
    {
        $user = Auth::user();

        if ($user->role !== 'super_admin') {
            return response()->json([
                'success' => false,
                'message' => 'Only Super Admin can reject events',
            ], 403);
        }

        if ($event->status !== Event::STATUS_PENDING) {
            return response()->json([
                'success' => false,
                'message' => 'Event is not pending approval',
            ], 400);
        }

        $validated = $request->validate([
            'rejection_reason' => 'required|string|max:500',
        ]);

        $event->update([
            'status' => Event::STATUS_REJECTED,
            'rejection_reason' => $validated['rejection_reason'],
        ]);

        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'event_rejected',
            'description' => "Rejected event: {$event->title}. Reason: {$validated['rejection_reason']}",
            'loggable_type' => Event::class,
            'loggable_id' => $event->id,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Event rejected',
            'data' => $event,
        ]);
    }

    /**
     * Cancel an event.
     */
    public function cancel(Event $event)
    {
        $user = Auth::user();

        // Only admin or super_admin can cancel
        if (!in_array($user->role, ['admin', 'super_admin'])) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized',
            ], 403);
        }

        if (in_array($event->status, [Event::STATUS_COMPLETED, Event::STATUS_CANCELLED])) {
            return response()->json([
                'success' => false,
                'message' => 'Cannot cancel completed or already cancelled events',
            ], 400);
        }

        $event->update(['status' => Event::STATUS_CANCELLED]);

        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'event_cancelled',
            'description' => "Cancelled event: {$event->title}",
            'loggable_type' => Event::class,
            'loggable_id' => $event->id,
        ]);

        // TODO: Notify registered users about cancellation

        return response()->json([
            'success' => true,
            'message' => 'Event cancelled',
            'data' => $event,
        ]);
    }

    /**
     * Delete an event.
     */
    public function destroy(Event $event)
    {
        $user = Auth::user();

        // Only super_admin can delete, or creator can delete drafts
        if ($user->role !== 'super_admin' && !($event->created_by === $user->id && $event->status === Event::STATUS_DRAFT)) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized',
            ], 403);
        }

        $title = $event->title;
        $event->delete();

        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'event_deleted',
            'description' => "Deleted event: {$title}",
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Event deleted successfully',
        ]);
    }

    /**
     * Get statistics for events (admin dashboard)
     */
    public function statistics(Request $request)
    {
        $user = Auth::user();
        $query = Event::query();

        // Filter by RHU for non-admin users
        if (!in_array($user->role, ['admin', 'super_admin']) && $user->rhu_assigned) {
            $query->where('rhu_assigned', $user->rhu_assigned);
        }

        $stats = [
            'total' => (clone $query)->count(),
            'draft' => (clone $query)->where('status', Event::STATUS_DRAFT)->count(),
            'pending_approval' => (clone $query)->where('status', Event::STATUS_PENDING)->count(),
            'approved' => (clone $query)->where('status', Event::STATUS_APPROVED)->count(),
            'upcoming' => (clone $query)->approved()->upcoming()->count(),
            'completed' => (clone $query)->where('status', Event::STATUS_COMPLETED)->count(),
            'by_type' => [
                'program' => (clone $query)->where('type', 'program')->count(),
                'event' => (clone $query)->where('type', 'event')->count(),
                'health_campaign' => (clone $query)->where('type', 'health_campaign')->count(),
                'vaccination' => (clone $query)->where('type', 'vaccination')->count(),
                'checkup' => (clone $query)->where('type', 'checkup')->count(),
            ],
        ];

        return response()->json([
            'success' => true,
            'data' => $stats,
        ]);
    }
}
