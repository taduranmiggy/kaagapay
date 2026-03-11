<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Referral;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class ReferralController extends Controller
{
    /**
     * Display a listing of referrals.
     */
    public function index(Request $request)
    {
        $user = Auth::user();
        $query = Referral::with(['patient:id,name', 'referredByUser:id,name']);

        if ($user->role !== 'super_admin') {
            $query->byRhu($user->rhu_assigned);
        }

        if ($request->status) {
            $query->where('status', $request->status);
        }

        if ($request->referral_type) {
            $query->where('referral_type', $request->referral_type);
        }

        if ($request->urgency) {
            $query->byUrgency($request->urgency);
        }

        if ($request->patient_id) {
            $query->where('patient_id', $request->patient_id);
        }

        if ($request->start_date && $request->end_date) {
            $query->whereBetween('created_at', [$request->start_date, $request->end_date]);
        }

        $referrals = $query->orderBy('created_at', 'desc')
            ->paginate($request->per_page ?? 15);

        return response()->json([
            'success' => true,
            'data' => $referrals
        ]);
    }

    /**
     * Store a new referral.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'patient_id' => 'required|exists:users,id',
            'referral_type' => 'required|in:emergency,routine,specialist,diagnostic',
            'urgency' => 'required|in:immediate,urgent,routine',
            'referred_to_facility' => 'required|string|max:255',
            'referred_to_department' => 'nullable|string|max:255',
            'referred_to_physician' => 'nullable|string|max:255',
            'chief_complaint' => 'required|string|max:1000',
            'diagnosis' => 'nullable|string|max:1000',
            'clinical_findings' => 'nullable|string|max:2000',
            'treatment_given' => 'nullable|string|max:1000',
            'reason_for_referral' => 'required|string|max:1000',
            'systolic_bp' => 'nullable|integer|min:50|max:300',
            'diastolic_bp' => 'nullable|integer|min:30|max:200',
            'temperature' => 'nullable|numeric|min:30|max:45',
            'pulse_rate' => 'nullable|integer|min:30|max:250',
            'respiratory_rate' => 'nullable|integer|min:5|max:60',
            'transport_used' => 'nullable|in:ambulance,private,public,walked',
            'accompanied_by_staff' => 'boolean',
            'accompanying_staff_name' => 'nullable|string|max:255',
            'notes' => 'nullable|string|max:1000',
        ]);

        $user = Auth::user();
        $validated['referred_by'] = $user->id;
        $validated['rhu_assigned'] = $user->rhu_assigned;
        $validated['status'] = 'pending';
        $validated['accompanied_by_staff'] = $validated['accompanied_by_staff'] ?? false;

        $referral = Referral::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Referral created successfully',
            'data' => $referral->load(['patient:id,name', 'referredByUser:id,name']),
        ], 201);
    }

    /**
     * Display the specified referral.
     */
    public function show(Referral $referral)
    {
        $referral->load([
            'patient:id,name,email,phone_number',
            'referredByUser:id,name',
            'approvedByUser:id,name'
        ]);

        return response()->json([
            'success' => true,
            'data' => $referral,
        ]);
    }

    /**
     * Update the specified referral.
     */
    public function update(Request $request, Referral $referral)
    {
        if (!in_array($referral->status, ['pending', 'approved'])) {
            return response()->json([
                'success' => false,
                'message' => 'Cannot update referral in current status',
            ], 400);
        }

        $validated = $request->validate([
            'referred_to_facility' => 'nullable|string|max:255',
            'referred_to_department' => 'nullable|string|max:255',
            'referred_to_physician' => 'nullable|string|max:255',
            'diagnosis' => 'nullable|string|max:1000',
            'clinical_findings' => 'nullable|string|max:2000',
            'treatment_given' => 'nullable|string|max:1000',
            'transport_used' => 'nullable|in:ambulance,private,public,walked',
            'accompanied_by_staff' => 'boolean',
            'accompanying_staff_name' => 'nullable|string|max:255',
            'notes' => 'nullable|string|max:1000',
        ]);

        $referral->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Referral updated successfully',
            'data' => $referral->fresh(),
        ]);
    }

    /**
     * Approve the referral.
     */
    public function approve(Request $request, Referral $referral)
    {
        if ($referral->status !== 'pending') {
            return response()->json([
                'success' => false,
                'message' => 'Only pending referrals can be approved',
            ], 400);
        }

        $user = Auth::user();
        $referral->update([
            'status' => 'approved',
            'approved_by' => $user->id,
            'approved_at' => now(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Referral approved successfully',
            'data' => $referral->fresh(),
        ]);
    }

    /**
     * Mark referral as sent.
     */
    public function markSent(Request $request, Referral $referral)
    {
        if ($referral->status !== 'approved') {
            return response()->json([
                'success' => false,
                'message' => 'Only approved referrals can be marked as sent',
            ], 400);
        }

        $validated = $request->validate([
            'transport_used' => 'nullable|in:ambulance,private,public,walked',
            'accompanied_by_staff' => 'boolean',
            'accompanying_staff_name' => 'nullable|string|max:255',
        ]);

        $referral->update(array_merge($validated, [
            'status' => 'sent',
            'sent_at' => now(),
        ]));

        return response()->json([
            'success' => true,
            'message' => 'Referral marked as sent',
            'data' => $referral->fresh(),
        ]);
    }

    /**
     * Mark referral as received by facility.
     */
    public function markReceived(Referral $referral)
    {
        if ($referral->status !== 'sent') {
            return response()->json([
                'success' => false,
                'message' => 'Only sent referrals can be marked as received',
            ], 400);
        }

        $referral->update([
            'status' => 'received',
            'received_at' => now(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Referral marked as received',
            'data' => $referral->fresh(),
        ]);
    }

    /**
     * Complete the referral with feedback.
     */
    public function complete(Request $request, Referral $referral)
    {
        $validated = $request->validate([
            'feedback' => 'required|string|max:2000',
            'feedback_by' => 'nullable|string|max:255',
        ]);

        $referral->update([
            'status' => 'completed',
            'completed_at' => now(),
            'feedback' => $validated['feedback'],
            'feedback_by' => $validated['feedback_by'] ?? null,
            'feedback_at' => now(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Referral completed successfully',
            'data' => $referral->fresh(),
        ]);
    }

    /**
     * Cancel the referral.
     */
    public function cancel(Request $request, Referral $referral)
    {
        if (in_array($referral->status, ['completed', 'cancelled'])) {
            return response()->json([
                'success' => false,
                'message' => 'Cannot cancel this referral',
            ], 400);
        }

        $validated = $request->validate([
            'notes' => 'required|string|max:500',
        ]);

        $referral->update([
            'status' => 'cancelled',
            'notes' => $referral->notes . "\n\nCancellation reason: " . $validated['notes'],
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Referral cancelled',
            'data' => $referral->fresh(),
        ]);
    }

    /**
     * Get pending referrals for approval.
     */
    public function pending(Request $request)
    {
        $user = Auth::user();
        $query = Referral::pending()->with(['patient:id,name', 'referredByUser:id,name']);

        if ($user->role !== 'super_admin') {
            $query->byRhu($user->rhu_assigned);
        }

        $referrals = $query->orderBy('created_at', 'asc')
            ->paginate($request->per_page ?? 15);

        return response()->json([
            'success' => true,
            'data' => $referrals,
        ]);
    }

    /**
     * Get emergency referrals.
     */
    public function emergency(Request $request)
    {
        $user = Auth::user();
        $query = Referral::emergency()
            ->whereNotIn('status', ['completed', 'cancelled'])
            ->with(['patient:id,name,phone_number', 'referredByUser:id,name']);

        if ($user->role !== 'super_admin') {
            $query->byRhu($user->rhu_assigned);
        }

        $referrals = $query->orderBy('created_at', 'desc')->get();

        return response()->json([
            'success' => true,
            'data' => $referrals,
        ]);
    }

    /**
     * Get referral statistics.
     */
    public function statistics(Request $request)
    {
        $user = Auth::user();
        $query = Referral::query();

        if ($user->role !== 'super_admin') {
            $query->byRhu($user->rhu_assigned);
        }

        $startDate = $request->start_date ?? now()->startOfMonth();
        $endDate = $request->end_date ?? now();

        $stats = [
            'total_referrals' => $query->clone()
                ->whereBetween('created_at', [$startDate, $endDate])
                ->count(),
            'pending' => $query->clone()->pending()->count(),
            'emergency_active' => $query->clone()
                ->emergency()
                ->whereNotIn('status', ['completed', 'cancelled'])
                ->count(),
            'completed_this_month' => $query->clone()
                ->where('status', 'completed')
                ->whereMonth('completed_at', now()->month)
                ->count(),
            'by_type' => $query->clone()
                ->whereBetween('created_at', [$startDate, $endDate])
                ->selectRaw('referral_type, COUNT(*) as count')
                ->groupBy('referral_type')
                ->pluck('count', 'referral_type'),
            'by_status' => $query->clone()
                ->selectRaw('status, COUNT(*) as count')
                ->groupBy('status')
                ->pluck('count', 'status'),
            'top_facilities' => $query->clone()
                ->whereBetween('created_at', [$startDate, $endDate])
                ->selectRaw('referred_to_facility, COUNT(*) as count')
                ->groupBy('referred_to_facility')
                ->orderByDesc('count')
                ->limit(10)
                ->pluck('count', 'referred_to_facility'),
        ];

        return response()->json([
            'success' => true,
            'data' => $stats,
        ]);
    }
}
