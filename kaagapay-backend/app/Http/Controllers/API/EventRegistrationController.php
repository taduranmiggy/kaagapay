<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Event;
use App\Models\EventRegistration;
use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class EventRegistrationController extends Controller
{
    /**
     * List registrations for an event (Admin/Staff view)
     */
    public function index(Request $request, Event $event)
    {
        $user = Auth::user();

        // Check authorization
        if (!in_array($user->role, ['staff', 'admin', 'super_admin'])) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized',
            ], 403);
        }

        $query = $event->registrations()->with('user:id,name,email');

        // Filter by status
        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        // Order by priority (highest first for queue management)
        if ($request->boolean('by_priority', false)) {
            $query->byPriority();
        } else {
            $query->orderBy('created_at', 'desc');
        }

        $registrations = $query->paginate($request->input('per_page', 20));

        return response()->json([
            'success' => true,
            'data' => $registrations,
        ]);
    }

    /**
     * Get registration form data with auto-fill.
     * Process 3.3: Registration Form Preparation (Auto-Fill)
     */
    public function getRegistrationForm(Event $event)
    {
        $user = Auth::user();

        // Check if event is open for registration
        if (!$event->isOpenForRegistration()) {
            return response()->json([
                'success' => false,
                'message' => 'Event is not open for registration',
            ], 400);
        }

        // Check for existing registration
        $existingRegistration = EventRegistration::where('event_id', $event->id)
            ->where('user_id', $user->id)
            ->first();

        if ($existingRegistration) {
            return response()->json([
                'success' => true,
                'message' => 'Already registered',
                'data' => [
                    'already_registered' => true,
                    'registration' => $existingRegistration,
                ],
            ]);
        }

        // Get profile data for auto-fill (from Account Profile - D1)
        $profileData = [
            'full_name' => $user->name,
            'email' => $user->email,
            'phone_number' => $user->phone_number ?? '',
            'date_of_birth' => $user->date_of_birth ?? null,
            'address' => $user->address ?? '',
            'medical_conditions' => $user->medical_conditions ?? '',
        ];

        // Get previous registration data (from Registration Records - D4)
        $previousRegistration = EventRegistration::where('user_id', $user->id)
            ->orderBy('created_at', 'desc')
            ->first();

        if ($previousRegistration) {
            // Use previous registration data if profile is incomplete
            $profileData = array_merge([
                'phone_number' => $previousRegistration->phone_number,
                'date_of_birth' => $previousRegistration->date_of_birth,
                'address' => $previousRegistration->address,
                'medical_conditions' => $previousRegistration->medical_conditions,
            ], array_filter($profileData));
        }

        // Check if first-time registration
        $isFirstRegistration = EventRegistration::where('user_id', $user->id)->count() === 0;

        return response()->json([
            'success' => true,
            'data' => [
                'already_registered' => false,
                'event' => $event->only(['id', 'title', 'type', 'event_date', 'start_time', 'end_time', 'location', 'requirements']),
                'auto_fill_data' => $profileData,
                'is_first_registration' => $isFirstRegistration,
            ],
        ]);
    }

    /**
     * Register for an event.
     * Process 3.4: Validate Registration Submission
     * Process 3.5: Generate Priority Score
     * Process 3.6: Issue Queue Ticket
     */
    public function register(Request $request, Event $event)
    {
        $user = Auth::user();

        // Validate event is open
        if (!$event->isOpenForRegistration()) {
            return response()->json([
                'success' => false,
                'message' => 'Event is not open for registration',
            ], 400);
        }

        // Check for existing registration
        $existingRegistration = EventRegistration::where('event_id', $event->id)
            ->where('user_id', $user->id)
            ->first();

        if ($existingRegistration) {
            return response()->json([
                'success' => false,
                'message' => 'You are already registered for this event',
            ], 400);
        }

        // Validate registration data
        $validated = $request->validate([
            'full_name' => 'required|string|max:255',
            'date_of_birth' => 'nullable|date|before:today',
            'phone_number' => 'nullable|string|max:20',
            'address' => 'nullable|string|max:500',
            'medical_conditions' => 'nullable|string',
            'notes' => 'nullable|string|max:500',
        ]);

        // Check if first-time registration (for priority bonus)
        $isFirstRegistration = EventRegistration::where('user_id', $user->id)->count() === 0;

        DB::beginTransaction();
        try {
            // Process 3.5: Generate Priority Score using AI Queue Prioritization Engine
            $priorityResult = EventRegistration::calculatePriorityScore([
                ...$validated,
                'is_first_registration' => $isFirstRegistration,
            ], $event->type);

            // Process 3.6: Generate Queue Ticket
            $queueTicketNumber = EventRegistration::generateQueueTicketNumber($event->id, $priorityResult['score']);
            $queuePosition = EventRegistration::calculateQueuePosition($event->id, $priorityResult['score']);

            // Create registration
            $registration = EventRegistration::create([
                'event_id' => $event->id,
                'user_id' => $user->id,
                'status' => EventRegistration::STATUS_CONFIRMED,
                'full_name' => $validated['full_name'],
                'date_of_birth' => $validated['date_of_birth'] ?? null,
                'phone_number' => $validated['phone_number'] ?? null,
                'address' => $validated['address'] ?? null,
                'medical_conditions' => $validated['medical_conditions'] ?? null,
                'notes' => $validated['notes'] ?? null,
                'priority_score' => $priorityResult['score'],
                'age_group' => $priorityResult['age_group'],
                'has_medical_priority' => $priorityResult['has_medical_priority'],
                'priority_factors' => $priorityResult['factors'],
                'queue_ticket_number' => $queueTicketNumber,
                'queue_issued_at' => now(),
                'queue_position' => $queuePosition,
                'confirmed_at' => now(),
            ]);

            // Increment event participant count
            $event->increment('current_participants');

            // Log activity
            ActivityLog::create([
                'user_id' => $user->id,
                'action' => 'event_registration',
                'description' => "Registered for event: {$event->title}",
                'loggable_type' => EventRegistration::class,
                'loggable_id' => $registration->id,
                'properties' => [
                    'event_id' => $event->id,
                    'queue_ticket' => $queueTicketNumber,
                    'priority_score' => $priorityResult['score'],
                ],
            ]);

            DB::commit();

            // TODO: Send SMS/App Notification (D9) with queue ticket

            return response()->json([
                'success' => true,
                'message' => 'Registration successful! Queue ticket issued.',
                'data' => [
                    'registration' => $registration,
                    'queue_ticket' => [
                        'number' => $queueTicketNumber,
                        'position' => $queuePosition,
                        'priority_score' => $priorityResult['score'],
                        'priority_level' => $priorityResult['score'] >= 50 ? 'High' : ($priorityResult['score'] >= 20 ? 'Medium' : 'Standard'),
                        'factors' => $priorityResult['factors'],
                    ],
                ],
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'success' => false,
                'message' => 'Registration failed. Please try again.',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Get user's registrations.
     */
    public function myRegistrations(Request $request)
    {
        $user = Auth::user();

        $registrations = EventRegistration::with(['event:id,title,type,event_date,start_time,location,status'])
            ->where('user_id', $user->id)
            ->orderBy('created_at', 'desc')
            ->paginate($request->input('per_page', 10));

        return response()->json([
            'success' => true,
            'data' => $registrations,
        ]);
    }

    /**
     * View user's queue ticket for an event.
     */
    public function viewQueueTicket(Event $event)
    {
        $user = Auth::user();

        $registration = EventRegistration::where('event_id', $event->id)
            ->where('user_id', $user->id)
            ->first();

        if (!$registration) {
            return response()->json([
                'success' => false,
                'message' => 'No registration found',
            ], 404);
        }

        // Recalculate current position (may have changed)
        $currentPosition = EventRegistration::where('event_id', $event->id)
            ->whereIn('status', [EventRegistration::STATUS_PENDING, EventRegistration::STATUS_CONFIRMED])
            ->where('priority_score', '>', $registration->priority_score)
            ->count() + 1;

        return response()->json([
            'success' => true,
            'data' => [
                'event' => $event->only(['id', 'title', 'event_date', 'start_time', 'end_time', 'location']),
                'ticket' => [
                    'number' => $registration->queue_ticket_number,
                    'current_position' => $currentPosition,
                    'priority_score' => $registration->priority_score,
                    'priority_level' => $registration->priority_score >= 50 ? 'High Priority' : ($registration->priority_score >= 20 ? 'Medium Priority' : 'Standard'),
                    'priority_factors' => $registration->priority_factors,
                    'status' => $registration->status,
                    'issued_at' => $registration->queue_issued_at,
                ],
            ],
        ]);
    }

    /**
     * Cancel registration.
     */
    public function cancel(Event $event)
    {
        $user = Auth::user();

        $registration = EventRegistration::where('event_id', $event->id)
            ->where('user_id', $user->id)
            ->first();

        if (!$registration) {
            return response()->json([
                'success' => false,
                'message' => 'No registration found',
            ], 404);
        }

        if ($registration->status === EventRegistration::STATUS_CANCELLED) {
            return response()->json([
                'success' => false,
                'message' => 'Registration already cancelled',
            ], 400);
        }

        $registration->update(['status' => EventRegistration::STATUS_CANCELLED]);
        $event->decrement('current_participants');

        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'event_registration_cancelled',
            'description' => "Cancelled registration for: {$event->title}",
            'loggable_type' => EventRegistration::class,
            'loggable_id' => $registration->id,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Registration cancelled',
        ]);
    }

    /**
     * Mark attendance (Staff/Admin).
     */
    public function markAttendance(Request $request, EventRegistration $registration)
    {
        $user = Auth::user();

        if (!in_array($user->role, ['staff', 'admin', 'super_admin'])) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized',
            ], 403);
        }

        $validated = $request->validate([
            'status' => 'required|in:attended,no_show',
        ]);

        $registration->update([
            'status' => $validated['status'],
            'attended_at' => $validated['status'] === 'attended' ? now() : null,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Attendance marked',
            'data' => $registration,
        ]);
    }

    /**
     * Get queue statistics for an event.
     */
    public function queueStatistics(Event $event)
    {
        $stats = [
            'total_registered' => $event->registrations()->count(),
            'confirmed' => $event->registrations()->where('status', 'confirmed')->count(),
            'attended' => $event->registrations()->where('status', 'attended')->count(),
            'no_show' => $event->registrations()->where('status', 'no_show')->count(),
            'cancelled' => $event->registrations()->where('status', 'cancelled')->count(),
            'priority_breakdown' => [
                'high' => $event->registrations()->where('priority_score', '>=', 50)->count(),
                'medium' => $event->registrations()->where('priority_score', '>=', 20)->where('priority_score', '<', 50)->count(),
                'standard' => $event->registrations()->where('priority_score', '<', 20)->count(),
            ],
            'age_breakdown' => [
                'senior' => $event->registrations()->where('age_group', 'senior')->count(),
                'adult' => $event->registrations()->where('age_group', 'adult')->count(),
                'child' => $event->registrations()->where('age_group', 'child')->count(),
            ],
        ];

        return response()->json([
            'success' => true,
            'data' => $stats,
        ]);
    }
}
