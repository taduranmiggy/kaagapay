<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\MedicalCertificate;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class MedicalCertificateController extends Controller
{
    /**
     * Display a listing of medical certificates.
     */
    public function index(Request $request)
    {
        $user = Auth::user();
        $query = MedicalCertificate::with(['patient:id,name', 'issuedByUser:id,name']);

        if ($user->role !== 'super_admin') {
            $query->byRhu($user->rhu_assigned);
        }

        // Users can only see their own certificates
        if ($user->role === 'user') {
            $query->where('patient_id', $user->id);
        }

        if ($request->status) {
            $query->where('status', $request->status);
        }

        if ($request->certificate_type) {
            $query->byType($request->certificate_type);
        }

        if ($request->patient_id && $user->role !== 'user') {
            $query->where('patient_id', $request->patient_id);
        }

        if ($request->start_date && $request->end_date) {
            $query->whereBetween('date_issued', [$request->start_date, $request->end_date]);
        }

        $certificates = $query->orderBy('created_at', 'desc')
            ->paginate($request->per_page ?? 15);

        return response()->json([
            'success' => true,
            'data' => $certificates
        ]);
    }

    /**
     * Store a new medical certificate.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'patient_id' => 'required|exists:users,id',
            'certificate_type' => 'required|in:fitness,medical,employment,travel,sick_leave,mental_health,sports,clearance,birth,death,other',
            'purpose' => 'required|string|max:255',
            'purpose_details' => 'nullable|string|max:1000',
            'examination_findings' => 'nullable|string|max:2000',
            'diagnosis' => 'nullable|string|max:1000',
            'recommendations' => 'nullable|string|max:1000',
            'illness_start_date' => 'nullable|date',
            'illness_end_date' => 'nullable|date|after_or_equal:illness_start_date',
            'date_issued' => 'required|date',
            'valid_until' => 'nullable|date|after:date_issued',
            'fee_amount' => 'nullable|numeric|min:0',
            'notes' => 'nullable|string|max:1000',
        ]);

        $user = Auth::user();
        $validated['issued_by'] = $user->id;
        $validated['rhu_assigned'] = $user->rhu_assigned;
        $validated['status'] = 'draft';

        // Calculate sick days if applicable
        if ($validated['illness_start_date'] && $validated['illness_end_date']) {
            $validated['sick_days'] = \Carbon\Carbon::parse($validated['illness_start_date'])
                ->diffInDays($validated['illness_end_date']) + 1;
        }

        $certificate = MedicalCertificate::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Medical certificate created successfully',
            'data' => $certificate->load(['patient:id,name', 'issuedByUser:id,name']),
        ], 201);
    }

    /**
     * Display the specified medical certificate.
     */
    public function show(MedicalCertificate $certificate)
    {
        $user = Auth::user();

        // Users can only view their own certificates
        if ($user->role === 'user' && $certificate->patient_id !== $user->id) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized',
            ], 403);
        }

        $certificate->load([
            'patient:id,name,email,phone_number',
            'issuedByUser:id,name',
            'approvedByUser:id,name'
        ]);

        return response()->json([
            'success' => true,
            'data' => $certificate,
        ]);
    }

    /**
     * Update the specified medical certificate.
     */
    public function update(Request $request, MedicalCertificate $certificate)
    {
        if (!in_array($certificate->status, ['draft', 'pending_approval'])) {
            return response()->json([
                'success' => false,
                'message' => 'Cannot update certificate in current status',
            ], 400);
        }

        $validated = $request->validate([
            'purpose' => 'nullable|string|max:255',
            'purpose_details' => 'nullable|string|max:1000',
            'examination_findings' => 'nullable|string|max:2000',
            'diagnosis' => 'nullable|string|max:1000',
            'recommendations' => 'nullable|string|max:1000',
            'illness_start_date' => 'nullable|date',
            'illness_end_date' => 'nullable|date|after_or_equal:illness_start_date',
            'valid_until' => 'nullable|date',
            'fee_amount' => 'nullable|numeric|min:0',
            'notes' => 'nullable|string|max:1000',
        ]);

        // Recalculate sick days if applicable
        $startDate = $validated['illness_start_date'] ?? $certificate->illness_start_date;
        $endDate = $validated['illness_end_date'] ?? $certificate->illness_end_date;
        if ($startDate && $endDate) {
            $validated['sick_days'] = \Carbon\Carbon::parse($startDate)->diffInDays($endDate) + 1;
        }

        $certificate->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Medical certificate updated successfully',
            'data' => $certificate->fresh(),
        ]);
    }

    /**
     * Submit certificate for approval.
     */
    public function submitForApproval(MedicalCertificate $certificate)
    {
        if ($certificate->status !== 'draft') {
            return response()->json([
                'success' => false,
                'message' => 'Only draft certificates can be submitted for approval',
            ], 400);
        }

        $certificate->update(['status' => 'pending_approval']);

        return response()->json([
            'success' => true,
            'message' => 'Certificate submitted for approval',
            'data' => $certificate->fresh(),
        ]);
    }

    /**
     * Approve the certificate.
     */
    public function approve(MedicalCertificate $certificate)
    {
        if ($certificate->status !== 'pending_approval') {
            return response()->json([
                'success' => false,
                'message' => 'Certificate is not pending approval',
            ], 400);
        }

        $user = Auth::user();
        $certificate->update([
            'status' => 'approved',
            'approved_by' => $user->id,
            'approved_at' => now(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Certificate approved successfully',
            'data' => $certificate->fresh(),
        ]);
    }

    /**
     * Issue the certificate (mark as issued after payment if required).
     */
    public function issue(Request $request, MedicalCertificate $certificate)
    {
        if ($certificate->status !== 'approved') {
            return response()->json([
                'success' => false,
                'message' => 'Only approved certificates can be issued',
            ], 400);
        }

        // Check payment if fee is required
        if ($certificate->fee_amount > 0 && !$certificate->fee_paid) {
            $validated = $request->validate([
                'or_number' => 'required|string|max:100',
            ]);
            $certificate->fee_paid = true;
            $certificate->or_number = $validated['or_number'];
        }

        $certificate->update([
            'status' => 'issued',
            'issued_at' => now(),
            'fee_paid' => $certificate->fee_paid,
            'or_number' => $certificate->or_number,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Certificate issued successfully',
            'data' => $certificate->fresh(),
        ]);
    }

    /**
     * Record payment.
     */
    public function recordPayment(Request $request, MedicalCertificate $certificate)
    {
        $validated = $request->validate([
            'or_number' => 'required|string|max:100',
        ]);

        $certificate->update([
            'fee_paid' => true,
            'or_number' => $validated['or_number'],
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Payment recorded successfully',
            'data' => $certificate->fresh(),
        ]);
    }

    /**
     * Download certificate as PDF.
     */
    public function download(MedicalCertificate $certificate)
    {
        if ($certificate->status !== 'issued') {
            return response()->json([
                'success' => false,
                'message' => 'Only issued certificates can be downloaded',
            ], 400);
        }

        $certificate->load(['patient', 'issuedByUser', 'approvedByUser']);

        // Mark as printed
        if (!$certificate->printed_at) {
            $certificate->update([
                'printed_by' => Auth::user()->name,
                'printed_at' => now(),
            ]);
        }

        // Check if DomPDF is available
        if (class_exists('Barryvdh\DomPDF\Facade\Pdf')) {
            $pdf = \Barryvdh\DomPDF\Facade\Pdf::loadView('certificates.medical', [
                'certificate' => $certificate,
            ]);

            return $pdf->download("medical-certificate-{$certificate->certificate_number}.pdf");
        }

        // Fallback: Return certificate data for frontend PDF generation
        return response()->json([
            'success' => true,
            'data' => $certificate,
            'message' => 'PDF package not installed. Use frontend PDF generation.',
        ]);
    }

    /**
     * Cancel the certificate.
     */
    public function cancel(Request $request, MedicalCertificate $certificate)
    {
        if (in_array($certificate->status, ['issued', 'cancelled'])) {
            return response()->json([
                'success' => false,
                'message' => 'Cannot cancel this certificate',
            ], 400);
        }

        $validated = $request->validate([
            'notes' => 'required|string|max:500',
        ]);

        $certificate->update([
            'status' => 'cancelled',
            'notes' => $certificate->notes . "\n\nCancellation reason: " . $validated['notes'],
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Certificate cancelled',
            'data' => $certificate->fresh(),
        ]);
    }

    /**
     * Get pending approvals.
     */
    public function pendingApprovals(Request $request)
    {
        $user = Auth::user();
        $query = MedicalCertificate::pendingApproval()
            ->with(['patient:id,name', 'issuedByUser:id,name']);

        if ($user->role !== 'super_admin') {
            $query->byRhu($user->rhu_assigned);
        }

        $certificates = $query->orderBy('created_at', 'asc')
            ->paginate($request->per_page ?? 15);

        return response()->json([
            'success' => true,
            'data' => $certificates,
        ]);
    }

    /**
     * Get unpaid certificates.
     */
    public function unpaid(Request $request)
    {
        $user = Auth::user();
        $query = MedicalCertificate::unpaid()
            ->where('status', 'approved')
            ->with(['patient:id,name']);

        if ($user->role !== 'super_admin') {
            $query->byRhu($user->rhu_assigned);
        }

        $certificates = $query->orderBy('created_at', 'asc')
            ->paginate($request->per_page ?? 15);

        return response()->json([
            'success' => true,
            'data' => $certificates,
        ]);
    }

    /**
     * Get certificate statistics.
     */
    public function statistics(Request $request)
    {
        $user = Auth::user();
        $query = MedicalCertificate::query();

        if ($user->role !== 'super_admin') {
            $query->byRhu($user->rhu_assigned);
        }

        $startDate = $request->start_date ?? now()->startOfMonth();
        $endDate = $request->end_date ?? now();

        $stats = [
            'total_issued' => $query->clone()
                ->where('status', 'issued')
                ->whereBetween('issued_at', [$startDate, $endDate])
                ->count(),
            'pending_approval' => $query->clone()->pendingApproval()->count(),
            'unpaid' => $query->clone()->unpaid()->where('status', 'approved')->count(),
            'total_revenue' => $query->clone()
                ->where('fee_paid', true)
                ->whereBetween('issued_at', [$startDate, $endDate])
                ->sum('fee_amount'),
            'by_type' => $query->clone()
                ->where('status', 'issued')
                ->whereBetween('issued_at', [$startDate, $endDate])
                ->selectRaw('certificate_type, COUNT(*) as count')
                ->groupBy('certificate_type')
                ->pluck('count', 'certificate_type'),
            'today_issued' => $query->clone()
                ->where('status', 'issued')
                ->whereDate('issued_at', now())
                ->count(),
        ];

        return response()->json([
            'success' => true,
            'data' => $stats,
        ]);
    }

    /**
     * Get certificate types with fees.
     */
    public function types()
    {
        $types = [];
        foreach (MedicalCertificate::STANDARD_FEES as $type => $fee) {
            $types[] = [
                'id' => $type,
                'name' => (new MedicalCertificate(['certificate_type' => $type]))->certificate_type_label,
                'fee' => $fee,
            ];
        }

        return response()->json([
            'success' => true,
            'data' => $types,
        ]);
    }
}
