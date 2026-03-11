<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\PrenatalRecord;
use App\Models\PrenatalVisit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Carbon\Carbon;

class PrenatalController extends Controller
{
    /**
     * Display a listing of prenatal records.
     */
    public function index(Request $request)
    {
        $user = Auth::user();
        $query = PrenatalRecord::with(['patient:id,name', 'midwife:id,name']);

        if ($user->role !== 'super_admin') {
            $query->byRhu($user->rhu_assigned);
        }

        if ($request->status) {
            $query->where('status', $request->status);
        }

        if ($request->risk_category) {
            $query->where('risk_category', $request->risk_category);
        }

        if ($request->patient_id) {
            $query->where('patient_id', $request->patient_id);
        }

        $records = $query->withCount('visits')
            ->orderBy('edc', 'asc')
            ->paginate($request->per_page ?? 15);

        return response()->json([
            'success' => true,
            'data' => $records
        ]);
    }

    /**
     * Store a new prenatal record.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'patient_id' => 'required|exists:users,id',
            'lmp' => 'required|date|before:today',
            'gravidity' => 'required|integer|min:1',
            'parity' => 'required|integer|min:0',
            'abortion' => 'nullable|integer|min:0',
            'living_children' => 'nullable|integer|min:0',
            'risk_category' => 'nullable|in:low,high',
            'risk_factors' => 'nullable|string|max:1000',
            'planned_delivery_place' => 'nullable|in:hospital,lying_in,home,rhu',
            'planned_facility' => 'nullable|string|max:255',
            'planned_delivery_type' => 'nullable|in:normal,cesarean',
            'tt_doses_received' => 'nullable|integer|min:0|max:5',
            'last_tt_date' => 'nullable|date',
            'notes' => 'nullable|string|max:1000',
        ]);

        $user = Auth::user();
        $validated['attending_midwife'] = $user->id;
        $validated['rhu_assigned'] = $user->rhu_assigned;
        $validated['status'] = 'active';
        $validated['abortion'] = $validated['abortion'] ?? 0;
        $validated['living_children'] = $validated['living_children'] ?? 0;
        $validated['risk_category'] = $validated['risk_category'] ?? 'low';

        // Calculate EDC (Naegele's Rule: LMP + 280 days)
        $validated['edc'] = Carbon::parse($validated['lmp'])->addDays(280);

        $record = PrenatalRecord::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Prenatal record created successfully',
            'data' => $record->load(['patient:id,name', 'midwife:id,name']),
        ], 201);
    }

    /**
     * Display the specified prenatal record.
     */
    public function show(PrenatalRecord $prenatal)
    {
        $prenatal->load(['patient:id,name,email,phone_number', 'midwife:id,name', 'visits']);

        return response()->json([
            'success' => true,
            'data' => $prenatal,
        ]);
    }

    /**
     * Update the specified prenatal record.
     */
    public function update(Request $request, PrenatalRecord $prenatal)
    {
        $validated = $request->validate([
            'risk_category' => 'nullable|in:low,high',
            'risk_factors' => 'nullable|string|max:1000',
            'planned_delivery_place' => 'nullable|in:hospital,lying_in,home,rhu',
            'planned_facility' => 'nullable|string|max:255',
            'planned_delivery_type' => 'nullable|in:normal,cesarean',
            'tt_doses_received' => 'nullable|integer|min:0|max:5',
            'last_tt_date' => 'nullable|date',
            'notes' => 'nullable|string|max:1000',
        ]);

        $prenatal->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Prenatal record updated successfully',
            'data' => $prenatal->fresh(['patient:id,name', 'midwife:id,name']),
        ]);
    }

    /**
     * Record delivery outcome.
     */
    public function recordDelivery(Request $request, PrenatalRecord $prenatal)
    {
        $validated = $request->validate([
            'delivery_date' => 'required|date',
            'delivery_outcome' => 'required|in:live_birth,stillbirth,miscarriage',
            'notes' => 'nullable|string|max:1000',
        ]);

        $status = $validated['delivery_outcome'] === 'miscarriage' ? 'miscarriage' : 'delivered';
        
        $prenatal->update([
            'status' => $status,
            'delivery_date' => $validated['delivery_date'],
            'delivery_outcome' => $validated['delivery_outcome'],
            'notes' => $validated['notes'] ?? $prenatal->notes,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Delivery recorded successfully',
            'data' => $prenatal->fresh(['patient:id,name']),
        ]);
    }

    /**
     * Add a prenatal visit.
     */
    public function addVisit(Request $request, PrenatalRecord $prenatal)
    {
        $validated = $request->validate([
            'visit_date' => 'required|date',
            'aog_weeks' => 'nullable|integer|min:1|max:45',
            'systolic_bp' => 'nullable|integer|min:50|max:300',
            'diastolic_bp' => 'nullable|integer|min:30|max:200',
            'weight' => 'nullable|numeric|min:30|max:200',
            'fundic_height' => 'nullable|integer|min:10|max:50',
            'fetal_heart_tone' => 'nullable|string|max:100',
            'fetal_presentation' => 'nullable|string|max:100',
            'urinalysis_result' => 'nullable|string|max:255',
            'hemoglobin' => 'nullable|numeric|min:5|max:20',
            'iron_given' => 'boolean',
            'folic_acid_given' => 'boolean',
            'calcium_given' => 'boolean',
            'findings' => 'nullable|string|max:1000',
            'recommendations' => 'nullable|string|max:1000',
            'next_visit_date' => 'nullable|date|after:visit_date',
        ]);

        $user = Auth::user();
        $validated['prenatal_record_id'] = $prenatal->id;
        $validated['attended_by'] = $user->id;
        $validated['visit_number'] = $prenatal->visits()->count() + 1;

        // Calculate AOG if not provided
        if (!isset($validated['aog_weeks']) && $prenatal->lmp) {
            $validated['aog_weeks'] = Carbon::parse($prenatal->lmp)->diffInWeeks($validated['visit_date']);
        }

        $visit = PrenatalVisit::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Prenatal visit recorded successfully',
            'data' => $visit,
        ], 201);
    }

    /**
     * Get visits for a prenatal record.
     */
    public function visits(PrenatalRecord $prenatal)
    {
        $visits = $prenatal->visits()->with('attendedBy:id,name')->get();

        return response()->json([
            'success' => true,
            'data' => $visits,
        ]);
    }

    /**
     * Get high risk pregnancies.
     */
    public function highRisk(Request $request)
    {
        $user = Auth::user();
        $query = PrenatalRecord::highRisk()->active()
            ->with(['patient:id,name,phone_number', 'midwife:id,name']);

        if ($user->role !== 'super_admin') {
            $query->byRhu($user->rhu_assigned);
        }

        $records = $query->orderBy('edc', 'asc')
            ->paginate($request->per_page ?? 15);

        return response()->json([
            'success' => true,
            'data' => $records,
        ]);
    }

    /**
     * Get pregnancies due soon.
     */
    public function dueSoon(Request $request)
    {
        $user = Auth::user();
        $days = $request->days ?? 30;
        
        $query = PrenatalRecord::dueWithin($days)
            ->with(['patient:id,name,phone_number', 'midwife:id,name']);

        if ($user->role !== 'super_admin') {
            $query->byRhu($user->rhu_assigned);
        }

        $records = $query->orderBy('edc', 'asc')->get();

        return response()->json([
            'success' => true,
            'data' => $records,
        ]);
    }

    /**
     * Get prenatal statistics.
     */
    public function statistics(Request $request)
    {
        $user = Auth::user();
        $query = PrenatalRecord::query();

        if ($user->role !== 'super_admin') {
            $query->byRhu($user->rhu_assigned);
        }

        $stats = [
            'active_pregnancies' => $query->clone()->active()->count(),
            'high_risk' => $query->clone()->active()->highRisk()->count(),
            'low_risk' => $query->clone()->active()->where('risk_category', 'low')->count(),
            'due_this_month' => $query->clone()->dueWithin(30)->count(),
            'due_this_week' => $query->clone()->dueWithin(7)->count(),
            'deliveries_this_month' => $query->clone()
                ->where('status', 'delivered')
                ->whereMonth('delivery_date', now()->month)
                ->count(),
            'by_trimester' => [
                'first' => $query->clone()->active()->get()->filter(fn($p) => $p->trimester === 1)->count(),
                'second' => $query->clone()->active()->get()->filter(fn($p) => $p->trimester === 2)->count(),
                'third' => $query->clone()->active()->get()->filter(fn($p) => $p->trimester === 3)->count(),
            ],
        ];

        return response()->json([
            'success' => true,
            'data' => $stats,
        ]);
    }
}
