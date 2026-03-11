<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\FamilyPlanningRecord;
use App\Models\FamilyPlanningService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class FamilyPlanningController extends Controller
{
    /**
     * Display a listing of FP records.
     */
    public function index(Request $request)
    {
        $user = Auth::user();
        $query = FamilyPlanningRecord::with(['patient:id,name', 'counselor:id,name']);

        if ($user->role !== 'super_admin') {
            $query->byRhu($user->rhu_assigned);
        }

        if ($request->status) {
            $query->where('status', $request->status);
        }

        if ($request->input('method')) {
            $query->byMethod($request->input('method'));
        }

        if ($request->patient_id) {
            $query->where('patient_id', $request->patient_id);
        }

        $records = $query->withCount('services')
            ->orderBy('created_at', 'desc')
            ->paginate($request->per_page ?? 15);

        return response()->json([
            'success' => true,
            'data' => $records
        ]);
    }

    /**
     * Store a new FP record.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'patient_id' => 'required|exists:users,id',
            'spouse_id' => 'nullable|exists:users,id',
            'client_type' => 'required|in:new_acceptor,current_user,changing_method,dropout_restart',
            'date_of_enrollment' => 'required|date',
            'method' => 'required|in:pills,iud,injectables,implant,condom,bbt,cmm,sdm,lam,btl,vasectomy,other',
            'method_brand' => 'nullable|string|max:255',
            'insertion_date' => 'nullable|date',
            'expiry_date' => 'nullable|date|after:insertion_date',
            'medical_conditions' => 'nullable|string|max:1000',
            'medically_eligible' => 'boolean',
            'notes' => 'nullable|string|max:1000',
        ]);

        $user = Auth::user();
        $validated['counseled_by'] = $user->id;
        $validated['rhu_assigned'] = $user->rhu_assigned;
        $validated['status'] = 'active';
        $validated['medically_eligible'] = $validated['medically_eligible'] ?? true;

        $record = FamilyPlanningRecord::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Family planning record created successfully',
            'data' => $record->load(['patient:id,name', 'counselor:id,name']),
        ], 201);
    }

    /**
     * Display the specified FP record.
     */
    public function show(FamilyPlanningRecord $familyPlanning)
    {
        $familyPlanning->load(['patient:id,name,email,phone_number', 'spouse:id,name', 'counselor:id,name', 'services']);

        return response()->json([
            'success' => true,
            'data' => $familyPlanning,
        ]);
    }

    /**
     * Update the specified FP record.
     */
    public function update(Request $request, FamilyPlanningRecord $familyPlanning)
    {
        $validated = $request->validate([
            'method' => 'nullable|in:pills,iud,injectables,implant,condom,bbt,cmm,sdm,lam,btl,vasectomy,other',
            'method_brand' => 'nullable|string|max:255',
            'expiry_date' => 'nullable|date',
            'medical_conditions' => 'nullable|string|max:1000',
            'medically_eligible' => 'boolean',
            'side_effects_experienced' => 'nullable|string|max:1000',
            'notes' => 'nullable|string|max:1000',
        ]);

        $familyPlanning->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Family planning record updated successfully',
            'data' => $familyPlanning->fresh(['patient:id,name', 'counselor:id,name']),
        ]);
    }

    /**
     * Discontinue the FP method.
     */
    public function discontinue(Request $request, FamilyPlanningRecord $familyPlanning)
    {
        $validated = $request->validate([
            'discontinuation_reason' => 'required|string|max:1000',
            'status' => 'required|in:discontinued,shifted_method,pregnant',
        ]);

        $familyPlanning->update([
            'status' => $validated['status'],
            'discontinuation_reason' => $validated['discontinuation_reason'],
            'discontinuation_date' => now(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Family planning method discontinued',
            'data' => $familyPlanning->fresh(),
        ]);
    }

    /**
     * Add a service/supply record.
     */
    public function addService(Request $request, FamilyPlanningRecord $familyPlanning)
    {
        $validated = $request->validate([
            'service_date' => 'required|date',
            'service_type' => 'required|in:counseling,supply,checkup,insertion,removal,followup',
            'quantity_given' => 'nullable|integer|min:1',
            'supply_brand' => 'nullable|string|max:255',
            'next_service_date' => 'nullable|date|after:service_date',
            'systolic_bp' => 'nullable|integer|min:50|max:300',
            'diastolic_bp' => 'nullable|integer|min:30|max:200',
            'weight' => 'nullable|numeric|min:30|max:200',
            'findings' => 'nullable|string|max:1000',
            'remarks' => 'nullable|string|max:1000',
        ]);

        $user = Auth::user();
        $validated['fp_record_id'] = $familyPlanning->id;
        $validated['provided_by'] = $user->id;

        $service = FamilyPlanningService::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Service record added successfully',
            'data' => $service,
        ], 201);
    }

    /**
     * Get services for an FP record.
     */
    public function services(FamilyPlanningRecord $familyPlanning)
    {
        $services = $familyPlanning->services()->with('provider:id,name')->get();

        return response()->json([
            'success' => true,
            'data' => $services,
        ]);
    }

    /**
     * Get upcoming follow-ups.
     */
    public function upcomingFollowups(Request $request)
    {
        $user = Auth::user();
        $days = $request->days ?? 7;

        $services = FamilyPlanningService::whereNotNull('next_service_date')
            ->whereBetween('next_service_date', [now(), now()->addDays($days)])
            ->with(['fpRecord.patient:id,name,phone_number'])
            ->orderBy('next_service_date', 'asc')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $services,
        ]);
    }

    /**
     * Get FP statistics.
     */
    public function statistics(Request $request)
    {
        $user = Auth::user();
        $query = FamilyPlanningRecord::query();

        if ($user->role !== 'super_admin') {
            $query->byRhu($user->rhu_assigned);
        }

        $stats = [
            'total_active' => $query->clone()->active()->count(),
            'new_acceptors_this_month' => $query->clone()
                ->where('client_type', 'new_acceptor')
                ->whereMonth('date_of_enrollment', now()->month)
                ->count(),
            'modern_method_users' => $query->clone()->active()->modernMethod()->count(),
            'by_method' => $query->clone()->active()
                ->selectRaw('method, COUNT(*) as count')
                ->groupBy('method')
                ->pluck('count', 'method'),
            'dropouts_this_month' => $query->clone()
                ->where('status', 'discontinued')
                ->whereMonth('discontinuation_date', now()->month)
                ->count(),
            'by_client_type' => $query->clone()
                ->selectRaw('client_type, COUNT(*) as count')
                ->groupBy('client_type')
                ->pluck('count', 'client_type'),
        ];

        return response()->json([
            'success' => true,
            'data' => $stats,
        ]);
    }

    /**
     * Get available FP methods.
     */
    public function methods()
    {
        $methods = [
            'modern' => [
                ['id' => 'pills', 'name' => 'Oral Contraceptive Pills', 'description' => 'Daily oral pills'],
                ['id' => 'iud', 'name' => 'IUD (Intrauterine Device)', 'description' => 'Inserted in uterus, long-acting'],
                ['id' => 'injectables', 'name' => 'Injectables (DMPA)', 'description' => 'Injection every 3 months'],
                ['id' => 'implant', 'name' => 'Subdermal Implant', 'description' => 'Implant under skin, 3-5 years'],
                ['id' => 'condom', 'name' => 'Condom', 'description' => 'Male/female barrier method'],
                ['id' => 'btl', 'name' => 'BTL (Bilateral Tubal Ligation)', 'description' => 'Female sterilization'],
                ['id' => 'vasectomy', 'name' => 'Vasectomy', 'description' => 'Male sterilization'],
            ],
            'natural' => [
                ['id' => 'bbt', 'name' => 'Basal Body Temperature', 'description' => 'Track temperature changes'],
                ['id' => 'cmm', 'name' => 'Cervical Mucus Method', 'description' => 'Track cervical mucus'],
                ['id' => 'sdm', 'name' => 'Standard Days Method', 'description' => 'Avoid days 8-19 of cycle'],
                ['id' => 'lam', 'name' => 'LAM (Lactational Amenorrhea)', 'description' => 'For breastfeeding mothers'],
            ],
        ];

        return response()->json([
            'success' => true,
            'data' => $methods,
        ]);
    }
}
