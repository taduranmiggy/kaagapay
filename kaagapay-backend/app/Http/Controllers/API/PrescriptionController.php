<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Prescription;
use App\Models\Consultation;
use App\Models\HealthWorkerProfile;
use App\Models\Notification;
use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Barryvdh\DomPDF\Facade\Pdf;

class PrescriptionController extends Controller
{
    /**
     * Get all prescriptions.
     */
    public function index(Request $request)
    {
        $user = $request->user();

        $query = Prescription::with(['patient:id,name,email', 'prescribedByDoctor:id,name']);

        // For regular users, show only their prescriptions
        if ($user->isUser()) {
            $query->where('patient_id', $user->id);
        } else {
            // For doctors, show prescriptions they issued
            if ($request->has('issued_by_me')) {
                $query->where('prescribed_by', $user->id);
            }

            // Filter by RHU
            if ($request->has('rhu')) {
                $query->where('rhu_assigned', $request->rhu);
            } elseif ($user->rhu_assigned) {
                $query->where('rhu_assigned', $user->rhu_assigned);
            }
        }

        // Filter by status
        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        // Filter by patient
        if ($request->has('patient_id') && !$user->isUser()) {
            $query->where('patient_id', $request->patient_id);
        }

        $prescriptions = $query->orderBy('created_at', 'desc')->paginate(15);

        return response()->json($prescriptions);
    }

    /**
     * Create a new prescription.
     */
    public function store(Request $request)
    {
        $user = $request->user();

        // Check if user can prescribe
        $profile = HealthWorkerProfile::where('user_id', $user->id)->first();
        if (!$profile || !$profile->canPrescribe()) {
            return response()->json([
                'message' => 'You are not authorized to issue prescriptions',
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'consultation_id' => 'nullable|exists:consultations,id',
            'patient_id' => 'required|exists:users,id',
            'diagnosis' => 'required|string|max:2000',
            'medications' => 'required|array|min:1',
            'medications.*.drug_name' => 'required|string|max:200',
            'medications.*.dosage' => 'required|string|max:100',
            'medications.*.frequency' => 'required|string|max:100',
            'medications.*.duration' => 'required|string|max:100',
            'medications.*.quantity' => 'nullable|string|max:50',
            'medications.*.instructions' => 'nullable|string|max:500',
            'special_instructions' => 'nullable|string|max:2000',
            'rhu_assigned' => 'required|string|in:RHU1,RHU2',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $prescription = Prescription::create([
            'consultation_id' => $request->consultation_id,
            'patient_id' => $request->patient_id,
            'prescribed_by' => $user->id,
            'diagnosis' => $request->diagnosis,
            'medications' => $request->medications,
            'special_instructions' => $request->special_instructions,
            'rhu_assigned' => $request->rhu_assigned,
            'status' => Prescription::STATUS_DRAFT,
        ]);

        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'Created',
            'description' => "Created prescription #{$prescription->prescription_number}",
            'model_type' => 'Prescription',
            'model_id' => $prescription->id,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'message' => 'Prescription created successfully',
            'prescription' => $prescription->load(['patient', 'prescribedByDoctor']),
        ], 201);
    }

    /**
     * Get a specific prescription.
     */
    public function show(Request $request, $id)
    {
        $user = $request->user();

        $prescription = Prescription::with([
            'patient:id,name,email,phone_number',
            'patient.patientProfile',
            'prescribedByDoctor:id,name',
            'prescribedByDoctor.healthWorkerProfile',
            'consultation',
        ])->findOrFail($id);

        // Check authorization
        if ($user->isUser() && $prescription->patient_id !== $user->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        return response()->json([
            'prescription' => $prescription,
        ]);
    }

    /**
     * Update prescription (draft only).
     */
    public function update(Request $request, $id)
    {
        $user = $request->user();

        $prescription = Prescription::findOrFail($id);

        if ($prescription->prescribed_by !== $user->id && !$user->isAdmin()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        if ($prescription->status !== Prescription::STATUS_DRAFT) {
            return response()->json([
                'message' => 'Only draft prescriptions can be edited',
            ], 400);
        }

        $validator = Validator::make($request->all(), [
            'diagnosis' => 'sometimes|string|max:2000',
            'medications' => 'sometimes|array|min:1',
            'medications.*.drug_name' => 'required|string|max:200',
            'medications.*.dosage' => 'required|string|max:100',
            'medications.*.frequency' => 'required|string|max:100',
            'medications.*.duration' => 'required|string|max:100',
            'medications.*.quantity' => 'nullable|string|max:50',
            'medications.*.instructions' => 'nullable|string|max:500',
            'special_instructions' => 'nullable|string|max:2000',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $prescription->update($validator->validated());

        return response()->json([
            'message' => 'Prescription updated successfully',
            'prescription' => $prescription->fresh(),
        ]);
    }

    /**
     * Issue prescription (makes it official).
     */
    public function issue(Request $request, $id)
    {
        $user = $request->user();

        $prescription = Prescription::findOrFail($id);

        if ($prescription->prescribed_by !== $user->id && !$user->isAdmin()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        if ($prescription->status !== Prescription::STATUS_DRAFT) {
            return response()->json([
                'message' => 'Prescription has already been issued',
            ], 400);
        }

        // Check for digital signature
        $profile = HealthWorkerProfile::where('user_id', $user->id)->first();
        if ($profile && $profile->signature_image_path) {
            $prescription->signDigitally(
                $profile->signature_image_path,
                $profile->electronic_signature_hash
            );
        }

        $prescription->issue();

        // Notify patient
        Notification::create([
            'user_id' => $prescription->patient_id,
            'type' => 'prescription_issued',
            'category' => 'records',
            'title' => 'New Prescription Issued',
            'message' => "A new prescription #{$prescription->prescription_number} has been issued for you.",
            'data' => ['prescription_id' => $prescription->id],
            'action_url' => "/prescriptions/{$prescription->id}",
            'send_sms' => true,
        ]);

        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'Issued',
            'description' => "Issued prescription #{$prescription->prescription_number}",
            'model_type' => 'Prescription',
            'model_id' => $prescription->id,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'message' => 'Prescription issued successfully',
            'prescription' => $prescription->fresh(),
        ]);
    }

    /**
     * Mark prescription as dispensed.
     */
    public function dispense(Request $request, $id)
    {
        $user = $request->user();

        if (!$user->isStaff()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $prescription = Prescription::findOrFail($id);

        if ($prescription->status !== Prescription::STATUS_ISSUED) {
            return response()->json([
                'message' => 'Only issued prescriptions can be dispensed',
            ], 400);
        }

        $validator = Validator::make($request->all(), [
            'dispensed_by' => 'nullable|string|max:100',
            'pharmacy_name' => 'nullable|string|max:200',
            'notes' => 'nullable|string|max:1000',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $prescription->markAsDispensed(
            $request->dispensed_by ?? $user->name,
            $request->pharmacy_name,
            $request->notes
        );

        // Notify patient
        Notification::create([
            'user_id' => $prescription->patient_id,
            'type' => 'prescription_dispensed',
            'category' => 'records',
            'title' => 'Prescription Dispensed',
            'message' => "Your prescription #{$prescription->prescription_number} has been dispensed.",
            'data' => ['prescription_id' => $prescription->id],
        ]);

        return response()->json([
            'message' => 'Prescription marked as dispensed',
            'prescription' => $prescription->fresh(),
        ]);
    }

    /**
     * Cancel prescription.
     */
    public function cancel(Request $request, $id)
    {
        $user = $request->user();

        $prescription = Prescription::findOrFail($id);

        if ($prescription->prescribed_by !== $user->id && !$user->isAdmin()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        if (in_array($prescription->status, [Prescription::STATUS_DISPENSED, Prescription::STATUS_CANCELLED])) {
            return response()->json([
                'message' => 'This prescription cannot be cancelled',
            ], 400);
        }

        $prescription->cancel();

        return response()->json([
            'message' => 'Prescription cancelled',
            'prescription' => $prescription->fresh(),
        ]);
    }

    /**
     * Download prescription as PDF.
     */
    public function downloadPdf(Request $request, $id)
    {
        $user = $request->user();

        $prescription = Prescription::with([
            'patient:id,name',
            'patient.patientProfile',
            'prescribedByDoctor:id,name',
            'prescribedByDoctor.healthWorkerProfile',
        ])->findOrFail($id);

        // Check authorization
        if ($user->isUser() && $prescription->patient_id !== $user->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        if ($prescription->status === Prescription::STATUS_DRAFT) {
            return response()->json([
                'message' => 'Cannot download draft prescriptions',
            ], 400);
        }

        // Generate PDF data
        $data = [
            'prescription' => $prescription,
            'patient' => $prescription->patient,
            'patient_profile' => $prescription->patient->patientProfile,
            'doctor' => $prescription->prescribedByDoctor,
            'doctor_profile' => $prescription->prescribedByDoctor->healthWorkerProfile,
            'medications' => $prescription->formatted_medications,
            'generated_at' => now()->format('F j, Y g:i A'),
        ];

        // For now, return JSON data (PDF generation requires additional setup)
        return response()->json([
            'message' => 'PDF data generated',
            'data' => $data,
        ]);
    }

    /**
     * Upload handwritten prescription for OCR processing.
     */
    public function uploadHandwritten(Request $request, $id = null)
    {
        $user = $request->user();

        if (!$user->isStaff()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $validator = Validator::make($request->all(), [
            'image' => 'required|image|mimes:jpeg,png,jpg|max:10240', // 10MB
            'patient_id' => 'required_without:id|exists:users,id',
            'rhu_assigned' => 'required_without:id|string|in:RHU1,RHU2',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $path = $request->file('image')->store('handwritten-prescriptions', 'public');

        if ($id) {
            // Update existing prescription
            $prescription = Prescription::findOrFail($id);
            $prescription->update([
                'handwritten_image_path' => $path,
                'ocr_processed' => false,
            ]);
        } else {
            // Create new prescription for OCR
            $prescription = Prescription::create([
                'patient_id' => $request->patient_id,
                'prescribed_by' => $user->id,
                'rhu_assigned' => $request->rhu_assigned,
                'handwritten_image_path' => $path,
                'ocr_processed' => false,
                'status' => Prescription::STATUS_DRAFT,
                'diagnosis' => 'Pending OCR processing',
                'medications' => [],
            ]);
        }

        // TODO: Trigger OCR processing job here
        // For now, just return the uploaded image path

        return response()->json([
            'message' => 'Handwritten prescription uploaded. OCR processing pending.',
            'prescription' => $prescription,
        ]);
    }

    /**
     * Get prescription statistics.
     */
    public function statistics(Request $request)
    {
        $user = $request->user();

        if (!$user->isStaff()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $rhu = $request->input('rhu', $user->rhu_assigned);

        $query = Prescription::query();
        if ($rhu) {
            $query->where('rhu_assigned', $rhu);
        }

        $today = now()->startOfDay();
        $thisMonth = now()->startOfMonth();

        $stats = [
            'total' => $query->count(),
            'issued_today' => (clone $query)
                ->where('status', Prescription::STATUS_ISSUED)
                ->where('issued_at', '>=', $today)
                ->count(),
            'issued_this_month' => (clone $query)
                ->where('status', Prescription::STATUS_ISSUED)
                ->where('issued_at', '>=', $thisMonth)
                ->count(),
            'dispensed_today' => (clone $query)
                ->where('status', Prescription::STATUS_DISPENSED)
                ->where('dispensed_at', '>=', $today)
                ->count(),
            'pending_dispensing' => (clone $query)
                ->where('status', Prescription::STATUS_ISSUED)
                ->count(),
            'by_status' => (clone $query)
                ->selectRaw('status, COUNT(*) as count')
                ->groupBy('status')
                ->pluck('count', 'status'),
        ];

        return response()->json($stats);
    }

    /**
     * Get prescriptions pending MHO/Super Admin validation.
     */
    public function pendingValidation(Request $request)
    {
        $user = $request->user();

        $query = Prescription::with(['patient:id,name,email', 'prescribedByDoctor:id,name'])
            ->pendingValidation();

        // Filter by RHU if regular admin
        if ($user->hasRole('admin') && !$user->isSuperAdmin() && $user->rhu_assigned) {
            $query->where('rhu_assigned', $user->rhu_assigned);
        }

        $prescriptions = $query->orderBy('created_at', 'asc')->get();

        return response()->json([
            'prescriptions' => $prescriptions,
        ]);
    }

    /**
     * Validate prescription by MHO/Super Admin (Process 5.0).
     */
    public function validatePrescription(Request $request, $id)
    {
        $user = $request->user();

        $prescription = Prescription::findOrFail($id);

        if (!$prescription->isPendingValidation()) {
            return response()->json([
                'message' => 'This prescription is not pending validation',
            ], 400);
        }

        $validatorRules = Validator::make($request->all(), [
            'validation_notes' => 'nullable|string|max:1000',
        ]);

        if ($validatorRules->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validatorRules->errors(),
            ], 422);
        }

        $prescription->validate($user, $request->validation_notes);

        // Notify doctor
        Notification::create([
            'user_id' => $prescription->prescribed_by,
            'type' => 'prescription_validated',
            'category' => 'records',
            'title' => 'Prescription Validated',
            'message' => "Prescription #{$prescription->prescription_number} has been validated by MHO.",
            'data' => ['prescription_id' => $prescription->id],
        ]);

        // Notify patient
        Notification::create([
            'user_id' => $prescription->patient_id,
            'type' => 'prescription_validated',
            'category' => 'records',
            'title' => 'Prescription Ready',
            'message' => "Your prescription #{$prescription->prescription_number} has been validated and is ready.",
            'data' => ['prescription_id' => $prescription->id],
            'send_sms' => true,
        ]);

        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'Validated',
            'description' => "MHO validated prescription #{$prescription->prescription_number}",
            'model_type' => 'Prescription',
            'model_id' => $prescription->id,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'message' => 'Prescription validated successfully',
            'prescription' => $prescription->fresh(['patient', 'prescribedByDoctor', 'validator']),
        ]);
    }

    /**
     * Reject prescription by MHO/Super Admin.
     */
    public function rejectPrescription(Request $request, $id)
    {
        $user = $request->user();

        $prescription = Prescription::findOrFail($id);

        if (!$prescription->isPendingValidation()) {
            return response()->json([
                'message' => 'This prescription is not pending validation',
            ], 400);
        }

        $validatorRules = Validator::make($request->all(), [
            'rejection_reason' => 'required|string|max:1000',
        ]);

        if ($validatorRules->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validatorRules->errors(),
            ], 422);
        }

        $prescription->reject($user, $request->rejection_reason);

        // Notify doctor
        Notification::create([
            'user_id' => $prescription->prescribed_by,
            'type' => 'prescription_rejected',
            'category' => 'records',
            'title' => 'Prescription Rejected',
            'message' => "Prescription #{$prescription->prescription_number} was rejected: {$request->rejection_reason}",
            'data' => ['prescription_id' => $prescription->id],
            'priority' => 'high',
        ]);

        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'Rejected',
            'description' => "MHO rejected prescription #{$prescription->prescription_number}",
            'model_type' => 'Prescription',
            'model_id' => $prescription->id,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'message' => 'Prescription rejected',
            'prescription' => $prescription->fresh(['patient', 'prescribedByDoctor', 'validator']),
        ]);
    }

    /**
     * Submit prescription for MHO validation (Process 5.0).
     */
    public function submitForValidation(Request $request, $id)
    {
        $user = $request->user();

        $prescription = Prescription::findOrFail($id);

        if ($prescription->status !== Prescription::STATUS_DRAFT) {
            return response()->json([
                'message' => 'Only draft prescriptions can be submitted for validation',
            ], 400);
        }

        if ($prescription->prescribed_by !== $user->id && !$user->isAdmin()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $prescription->submitForValidation();

        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'Submitted for Validation',
            'description' => "Submitted prescription #{$prescription->prescription_number} for MHO validation",
            'model_type' => 'Prescription',
            'model_id' => $prescription->id,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'message' => 'Prescription submitted for MHO validation',
            'prescription' => $prescription->fresh(),
        ]);
    }
}
