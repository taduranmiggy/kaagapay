<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Consultation;
use App\Models\ConsultationMessage;
use App\Models\HealthWorkerProfile;
use App\Models\Notification;
use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class ConsultationController extends Controller
{
    /**
     * Get all consultations for the authenticated user.
     */
    public function index(Request $request)
    {
        $user = $request->user();

        $query = Consultation::with(['patient:id,name,email', 'nurse:id,name', 'doctor:id,name']);

        // For regular users, show only their consultations
        if ($user->isUser()) {
            $query->where('patient_id', $user->id);
        } else {
            // For staff, filter by role
            if ($request->has('as_nurse')) {
                $query->where('nurse_id', $user->id);
            } elseif ($request->has('as_doctor')) {
                $query->where('doctor_id', $user->id);
            } elseif (!$user->isAdmin()) {
                // Show consultations where they are nurse or doctor
                $query->where(function ($q) use ($user) {
                    $q->where('nurse_id', $user->id)
                        ->orWhere('doctor_id', $user->id);
                });
            }

            // Filter by RHU
            if ($request->has('rhu') && $user->rhu_assigned) {
                $query->where('rhu_assigned', $request->rhu);
            } elseif ($user->rhu_assigned) {
                $query->where('rhu_assigned', $user->rhu_assigned);
            }
        }

        // Filter by status
        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        // Filter by priority
        if ($request->has('priority')) {
            $query->where('priority', $request->priority);
        }

        // Filter active only
        if ($request->boolean('active_only')) {
            $query->active();
        }

        $consultations = $query->orderBy('created_at', 'desc')->paginate(15);

        return response()->json($consultations);
    }

    /**
     * Create a new consultation request.
     */
    public function store(Request $request)
    {
        $user = $request->user();

        $validator = Validator::make($request->all(), [
            'chief_complaint' => 'required|string|max:2000',
            'symptoms' => 'nullable|string|max:2000',
            'medical_history' => 'nullable|string|max:2000',
            'consultation_type' => 'required|in:virtual,phone,chat,video',
            'rhu_assigned' => 'required|string|in:RHU1,RHU2',
            'priority' => 'nullable|in:low,normal,high,urgent',
            'scheduled_at' => 'nullable|date|after:now',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        // Check for existing active consultation
        $existingActive = Consultation::where('patient_id', $user->id)
            ->active()
            ->first();

        if ($existingActive) {
            return response()->json([
                'message' => 'You already have an active consultation. Please complete or cancel it before starting a new one.',
                'consultation' => $existingActive,
            ], 400);
        }

        $consultation = Consultation::create([
            'patient_id' => $user->id,
            'chief_complaint' => $request->chief_complaint,
            'symptoms' => $request->symptoms,
            'medical_history' => $request->medical_history,
            'consultation_type' => $request->consultation_type,
            'rhu_assigned' => $request->rhu_assigned,
            'priority' => $request->priority ?? 'normal',
            'scheduled_at' => $request->scheduled_at,
            'status' => Consultation::STATUS_PENDING,
        ]);

        // Create system message
        ConsultationMessage::createSystemMessage(
            $consultation,
            "Consultation request submitted. Waiting for nurse triage."
        );

        // Send notification
        Notification::create([
            'user_id' => $user->id,
            'type' => 'consultation_created',
            'category' => 'appointments',
            'title' => 'Consultation Request Submitted',
            'message' => "Your consultation request #{$consultation->consultation_number} has been submitted.",
            'data' => ['consultation_id' => $consultation->id],
            'action_url' => "/consultations/{$consultation->id}",
        ]);

        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'Created',
            'description' => 'Created new consultation request',
            'model_type' => 'Consultation',
            'model_id' => $consultation->id,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'message' => 'Consultation request submitted successfully',
            'consultation' => $consultation->load(['patient', 'messages']),
        ], 201);
    }

    /**
     * Get a specific consultation.
     */
    public function show(Request $request, $id)
    {
        $user = $request->user();

        $consultation = Consultation::with([
            'patient:id,name,email,phone_number',
            'patient.patientProfile',
            'nurse:id,name',
            'doctor:id,name',
            'messages.sender:id,name,role',
            'prescription',
        ])->findOrFail($id);

        // Check authorization
        if ($user->isUser() && $consultation->patient_id !== $user->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        return response()->json([
            'consultation' => $consultation,
        ]);
    }

    /**
     * Assign nurse for triage (staff only).
     */
    public function assignNurse(Request $request, $id)
    {
        $user = $request->user();

        if (!$user->isStaff()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $consultation = Consultation::findOrFail($id);

        if ($consultation->status !== Consultation::STATUS_PENDING) {
            return response()->json([
                'message' => 'Consultation is not in pending status',
            ], 400);
        }

        $nurseId = $request->input('nurse_id', $user->id);
        $nurse = \App\Models\User::findOrFail($nurseId);

        $consultation->assignNurse($nurse);

        ConsultationMessage::createSystemMessage(
            $consultation,
            "Nurse {$nurse->name} assigned for triage."
        );

        // Notify patient
        Notification::create([
            'user_id' => $consultation->patient_id,
            'type' => 'consultation_nurse_assigned',
            'category' => 'appointments',
            'title' => 'Nurse Assigned',
            'message' => "A nurse has been assigned to your consultation #{$consultation->consultation_number}.",
            'data' => ['consultation_id' => $consultation->id],
        ]);

        return response()->json([
            'message' => 'Nurse assigned successfully',
            'consultation' => $consultation->fresh(['nurse', 'patient']),
        ]);
    }

    /**
     * Complete triage (nurse only).
     */
    public function completeTriage(Request $request, $id)
    {
        $user = $request->user();

        if (!$user->isStaff()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $consultation = Consultation::findOrFail($id);

        if ($consultation->nurse_id !== $user->id && !$user->isAdmin()) {
            return response()->json(['message' => 'You are not assigned as nurse for this consultation'], 403);
        }

        $validator = Validator::make($request->all(), [
            'triage_notes' => 'required|string|max:5000',
            'vital_signs' => 'nullable|array',
            'priority' => 'nullable|in:low,normal,high,urgent',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $consultation->update([
            'triage_notes' => $request->triage_notes,
            'triage_completed_at' => now(),
            'vital_signs' => $request->vital_signs,
            'priority' => $request->priority ?? $consultation->priority,
        ]);

        ConsultationMessage::createSystemMessage(
            $consultation,
            "Triage completed by {$user->name}. Waiting for doctor assignment."
        );

        return response()->json([
            'message' => 'Triage completed successfully',
            'consultation' => $consultation->fresh(),
        ]);
    }

    /**
     * Assign doctor (staff only).
     */
    public function assignDoctor(Request $request, $id)
    {
        $user = $request->user();

        if (!$user->isStaff()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $consultation = Consultation::findOrFail($id);

        $validator = Validator::make($request->all(), [
            'doctor_id' => 'required|exists:users,id',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $doctor = \App\Models\User::findOrFail($request->doctor_id);

        // Verify doctor is available
        $profile = HealthWorkerProfile::where('user_id', $doctor->id)->first();
        if (!$profile || !$profile->isDoctor()) {
            return response()->json([
                'message' => 'Selected user is not a verified doctor',
            ], 400);
        }

        if ($profile->hasReachedDailyLimit()) {
            return response()->json([
                'message' => 'Doctor has reached daily consultation limit',
            ], 400);
        }

        $consultation->assignDoctor($doctor);

        ConsultationMessage::createSystemMessage(
            $consultation,
            "Dr. {$doctor->name} has been assigned to this consultation."
        );

        // Notify patient
        Notification::create([
            'user_id' => $consultation->patient_id,
            'type' => 'consultation_doctor_assigned',
            'category' => 'appointments',
            'title' => 'Doctor Assigned',
            'message' => "Dr. {$doctor->name} has been assigned to your consultation.",
            'data' => ['consultation_id' => $consultation->id],
        ]);

        // Notify doctor
        Notification::create([
            'user_id' => $doctor->id,
            'type' => 'consultation_assigned',
            'category' => 'appointments',
            'title' => 'New Consultation Assigned',
            'message' => "You have been assigned to consultation #{$consultation->consultation_number}.",
            'data' => ['consultation_id' => $consultation->id],
            'priority' => $consultation->priority,
        ]);

        return response()->json([
            'message' => 'Doctor assigned successfully',
            'consultation' => $consultation->fresh(['doctor', 'patient']),
        ]);
    }

    /**
     * Start consultation (doctor only).
     */
    public function start(Request $request, $id)
    {
        $user = $request->user();

        $consultation = Consultation::findOrFail($id);

        if ($consultation->doctor_id !== $user->id) {
            return response()->json(['message' => 'You are not assigned as doctor for this consultation'], 403);
        }

        if ($consultation->status !== Consultation::STATUS_DOCTOR_ASSIGNED) {
            return response()->json([
                'message' => 'Consultation cannot be started in current status',
            ], 400);
        }

        $consultation->startConsultation();

        ConsultationMessage::createSystemMessage(
            $consultation,
            "Consultation started with Dr. {$user->name}."
        );

        // Notify patient
        Notification::create([
            'user_id' => $consultation->patient_id,
            'type' => 'consultation_started',
            'category' => 'appointments',
            'title' => 'Consultation Started',
            'message' => "Your consultation with Dr. {$user->name} has started.",
            'data' => ['consultation_id' => $consultation->id],
            'priority' => 'high',
        ]);

        return response()->json([
            'message' => 'Consultation started',
            'consultation' => $consultation->fresh(),
        ]);
    }

    /**
     * Complete consultation (doctor only).
     */
    public function complete(Request $request, $id)
    {
        $user = $request->user();

        $consultation = Consultation::findOrFail($id);

        if ($consultation->doctor_id !== $user->id) {
            return response()->json(['message' => 'You are not assigned as doctor for this consultation'], 403);
        }

        $validator = Validator::make($request->all(), [
            'doctor_assessment' => 'required|string|max:5000',
            'diagnosis' => 'required|string|max:2000',
            'treatment_plan' => 'nullable|string|max:5000',
            'requires_physical_visit' => 'boolean',
            'follow_up_date' => 'nullable|date|after:today',
            'follow_up_notes' => 'nullable|string|max:1000',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $consultation->complete([
            'doctor_assessment' => $request->doctor_assessment,
            'diagnosis' => $request->diagnosis,
            'treatment_plan' => $request->treatment_plan,
            'requires_physical_visit' => $request->boolean('requires_physical_visit'),
            'follow_up_date' => $request->follow_up_date,
            'follow_up_notes' => $request->follow_up_notes,
        ]);

        ConsultationMessage::createSystemMessage(
            $consultation,
            "Consultation completed by Dr. {$user->name}."
        );

        // Notify patient
        Notification::create([
            'user_id' => $consultation->patient_id,
            'type' => 'consultation_completed',
            'category' => 'appointments',
            'title' => 'Consultation Completed',
            'message' => "Your consultation #{$consultation->consultation_number} has been completed.",
            'data' => ['consultation_id' => $consultation->id],
        ]);

        return response()->json([
            'message' => 'Consultation completed successfully',
            'consultation' => $consultation->fresh(['prescription']),
        ]);
    }

    /**
     * Cancel consultation.
     */
    public function cancel(Request $request, $id)
    {
        $user = $request->user();

        $consultation = Consultation::findOrFail($id);

        // Patient can cancel their own, staff can cancel any
        if ($user->isUser() && $consultation->patient_id !== $user->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        if (!$consultation->canBeCancelled()) {
            return response()->json([
                'message' => 'This consultation cannot be cancelled',
            ], 400);
        }

        $validator = Validator::make($request->all(), [
            'reason' => 'required|string|max:500',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $consultation->cancel($user, $request->reason);

        ConsultationMessage::createSystemMessage(
            $consultation,
            "Consultation cancelled by {$user->name}. Reason: {$request->reason}"
        );

        return response()->json([
            'message' => 'Consultation cancelled successfully',
            'consultation' => $consultation->fresh(),
        ]);
    }

    /**
     * Send a message in consultation.
     */
    public function sendMessage(Request $request, $id)
    {
        $user = $request->user();

        $consultation = Consultation::findOrFail($id);

        // Check authorization
        $isParticipant = in_array($user->id, [
            $consultation->patient_id,
            $consultation->nurse_id,
            $consultation->doctor_id,
        ]);

        if (!$isParticipant && !$user->isAdmin()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $validator = Validator::make($request->all(), [
            'message' => 'required|string|max:5000',
            'message_type' => 'nullable|in:text,image,file',
            'attachment' => 'nullable|file|max:10240', // 10MB
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $messageData = [
            'consultation_id' => $consultation->id,
            'sender_id' => $user->id,
            'message_type' => $request->message_type ?? 'text',
            'message_content' => $request->message,
        ];

        // Handle file upload
        if ($request->hasFile('attachment')) {
            $file = $request->file('attachment');
            $path = $file->store('consultation-attachments', 'public');
            
            $messageData['attachment_path'] = $path;
            $messageData['attachment_name'] = $file->getClientOriginalName();
            $messageData['attachment_type'] = $file->getMimeType();
            $messageData['attachment_size'] = $file->getSize();
        }

        $message = ConsultationMessage::create($messageData);

        return response()->json([
            'message' => 'Message sent',
            'data' => $message->load('sender:id,name,role'),
        ]);
    }

    /**
     * Get messages for a consultation.
     */
    public function getMessages(Request $request, $id)
    {
        $user = $request->user();

        $consultation = Consultation::findOrFail($id);

        // Check authorization
        $isParticipant = in_array($user->id, [
            $consultation->patient_id,
            $consultation->nurse_id,
            $consultation->doctor_id,
        ]);

        if (!$isParticipant && !$user->isAdmin()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $messages = $consultation->messages()
            ->with('sender:id,name,role')
            ->orderBy('created_at', 'asc')
            ->get();

        // Mark messages as read
        ConsultationMessage::where('consultation_id', $id)
            ->where('sender_id', '!=', $user->id)
            ->where('is_read', false)
            ->update(['is_read' => true, 'read_at' => now()]);

        return response()->json([
            'messages' => $messages,
        ]);
    }

    /**
     * Get pending consultations (for staff dashboard).
     */
    public function pending(Request $request)
    {
        $user = $request->user();

        if (!$user->isStaff()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $query = Consultation::pending()
            ->with(['patient:id,name', 'patient.patientProfile:user_id,barangay,age_group']);

        if ($user->rhu_assigned) {
            $query->where('rhu_assigned', $user->rhu_assigned);
        }

        $consultations = $query->orderBy('priority', 'desc')
            ->orderBy('created_at', 'asc')
            ->get();

        return response()->json([
            'consultations' => $consultations,
        ]);
    }

    /**
     * Get consultation statistics.
     */
    public function statistics(Request $request)
    {
        $user = $request->user();

        if (!$user->isStaff()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $rhu = $request->input('rhu', $user->rhu_assigned);

        $query = Consultation::query();
        if ($rhu) {
            $query->where('rhu_assigned', $rhu);
        }

        $today = now()->startOfDay();
        $thisWeek = now()->startOfWeek();
        $thisMonth = now()->startOfMonth();

        $stats = [
            'total' => $query->count(),
            'today' => (clone $query)->where('created_at', '>=', $today)->count(),
            'this_week' => (clone $query)->where('created_at', '>=', $thisWeek)->count(),
            'this_month' => (clone $query)->where('created_at', '>=', $thisMonth)->count(),
            'pending' => (clone $query)->where('status', Consultation::STATUS_PENDING)->count(),
            'in_progress' => (clone $query)->whereIn('status', [
                Consultation::STATUS_NURSE_REVIEW,
                Consultation::STATUS_DOCTOR_ASSIGNED,
                Consultation::STATUS_IN_CONSULTATION,
            ])->count(),
            'completed_today' => (clone $query)
                ->where('status', Consultation::STATUS_COMPLETED)
                ->where('completed_at', '>=', $today)
                ->count(),
            'by_type' => (clone $query)
                ->selectRaw('consultation_type, COUNT(*) as count')
                ->groupBy('consultation_type')
                ->pluck('count', 'consultation_type'),
            'by_priority' => (clone $query)
                ->selectRaw('priority, COUNT(*) as count')
                ->groupBy('priority')
                ->pluck('count', 'priority'),
        ];

        return response()->json($stats);
    }

    /**
     * Get consultations pending MHO/Super Admin approval.
     */
    public function pendingMhoApproval(Request $request)
    {
        $user = $request->user();

        $query = Consultation::with(['patient:id,name,email', 'nurse:id,name', 'doctor:id,name'])
            ->pendingMhoApproval();

        // Filter by RHU if regular admin
        if ($user->hasRole('admin') && !$user->isSuperAdmin() && $user->rhu_assigned) {
            $query->where('rhu_assigned', $user->rhu_assigned);
        }

        $consultations = $query->orderBy('completed_at', 'asc')->get();

        return response()->json([
            'consultations' => $consultations,
        ]);
    }

    /**
     * Approve consultation by MHO/Super Admin.
     */
    public function mhoApprove(Request $request, $id)
    {
        $user = $request->user();

        $consultation = Consultation::findOrFail($id);

        if (!$consultation->isPendingMhoApproval()) {
            return response()->json([
                'message' => 'This consultation is not pending MHO approval',
            ], 400);
        }

        $validator = Validator::make($request->all(), [
            'approval_notes' => 'nullable|string|max:1000',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $consultation->mhoApprove($user, $request->approval_notes);

        ConsultationMessage::createSystemMessage(
            $consultation,
            "Consultation approved by MHO/Super Admin: {$user->name}."
        );

        // Notify patient
        Notification::create([
            'user_id' => $consultation->patient_id,
            'type' => 'consultation_mho_approved',
            'category' => 'appointments',
            'title' => 'Consultation Approved by MHO',
            'message' => "Your consultation #{$consultation->consultation_number} has been reviewed and approved.",
            'data' => ['consultation_id' => $consultation->id],
        ]);

        // Notify doctor
        if ($consultation->doctor_id) {
            Notification::create([
                'user_id' => $consultation->doctor_id,
                'type' => 'consultation_mho_approved',
                'category' => 'appointments',
                'title' => 'Consultation Approved',
                'message' => "Consultation #{$consultation->consultation_number} has been approved by MHO.",
                'data' => ['consultation_id' => $consultation->id],
            ]);
        }

        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'MHO Approved',
            'description' => "MHO approved consultation #{$consultation->consultation_number}",
            'model_type' => 'Consultation',
            'model_id' => $consultation->id,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'message' => 'Consultation approved successfully',
            'consultation' => $consultation->fresh(['patient', 'doctor', 'mhoReviewer']),
        ]);
    }

    /**
     * Reject consultation by MHO/Super Admin.
     */
    public function mhoReject(Request $request, $id)
    {
        $user = $request->user();

        $consultation = Consultation::findOrFail($id);

        if (!$consultation->isPendingMhoApproval()) {
            return response()->json([
                'message' => 'This consultation is not pending MHO approval',
            ], 400);
        }

        $validator = Validator::make($request->all(), [
            'rejection_reason' => 'required|string|max:1000',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $consultation->mhoReject($user, $request->rejection_reason);

        ConsultationMessage::createSystemMessage(
            $consultation,
            "Consultation requires revision. Reason: {$request->rejection_reason}"
        );

        // Notify doctor
        if ($consultation->doctor_id) {
            Notification::create([
                'user_id' => $consultation->doctor_id,
                'type' => 'consultation_mho_rejected',
                'category' => 'appointments',
                'title' => 'Consultation Requires Revision',
                'message' => "Consultation #{$consultation->consultation_number} requires revision: {$request->rejection_reason}",
                'data' => ['consultation_id' => $consultation->id],
                'priority' => 'high',
            ]);
        }

        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'MHO Rejected',
            'description' => "MHO rejected consultation #{$consultation->consultation_number}",
            'model_type' => 'Consultation',
            'model_id' => $consultation->id,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'message' => 'Consultation marked for revision',
            'consultation' => $consultation->fresh(['patient', 'doctor', 'mhoReviewer']),
        ]);
    }

    /**
     * Submit consultation for MHO approval (after doctor completes).
     */
    public function submitForMhoApproval(Request $request, $id)
    {
        $user = $request->user();

        $consultation = Consultation::findOrFail($id);

        if ($consultation->status !== Consultation::STATUS_COMPLETED) {
            return response()->json([
                'message' => 'Only completed consultations can be submitted for MHO approval',
            ], 400);
        }

        if ($consultation->doctor_id !== $user->id && !$user->isAdmin()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $consultation->submitForMhoApproval();

        ConsultationMessage::createSystemMessage(
            $consultation,
            "Consultation submitted for MHO/Super Admin approval."
        );

        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'Submitted for MHO Approval',
            'description' => "Submitted consultation #{$consultation->consultation_number} for MHO approval",
            'model_type' => 'Consultation',
            'model_id' => $consultation->id,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'message' => 'Consultation submitted for MHO approval',
            'consultation' => $consultation->fresh(),
        ]);
    }
}
