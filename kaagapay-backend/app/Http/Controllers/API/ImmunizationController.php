<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\ImmunizationRecord;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class ImmunizationController extends Controller
{
    /**
     * Display a listing of immunization records.
     */
    public function index(Request $request)
    {
        $user = Auth::user();
        $query = ImmunizationRecord::with(['patient:id,name', 'administrator:id,name']);

        if ($user->role !== 'super_admin') {
            $query->byRhu($user->rhu_assigned);
        }

        if ($request->patient_id) {
            $query->where('patient_id', $request->patient_id);
        }

        if ($request->vaccine_name) {
            $query->where('vaccine_name', $request->vaccine_name);
        }

        if ($request->start_date && $request->end_date) {
            $query->whereBetween('date_given', [$request->start_date, $request->end_date]);
        }

        $records = $query->orderBy('date_given', 'desc')
            ->paginate($request->per_page ?? 15);

        return response()->json([
            'success' => true,
            'data' => $records
        ]);
    }

    /**
     * Store a new immunization record.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'patient_id' => 'required|exists:users,id',
            'vaccine_name' => 'required|string|max:255',
            'vaccine_brand' => 'nullable|string|max:255',
            'lot_number' => 'nullable|string|max:100',
            'expiry_date' => 'nullable|date',
            'dose_number' => 'required|integer|min:1|max:10',
            'dose_series' => 'nullable|string|max:50',
            'route' => 'nullable|in:intramuscular,subcutaneous,intradermal,oral',
            'site' => 'nullable|string|max:100',
            'date_given' => 'required|date',
            'next_dose_date' => 'nullable|date|after:date_given',
            'adverse_reaction' => 'nullable|string|max:1000',
            'notes' => 'nullable|string|max:1000',
        ]);

        $user = Auth::user();
        $validated['administered_by'] = $user->id;
        $validated['rhu_assigned'] = $user->rhu_assigned;

        $record = ImmunizationRecord::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Immunization record created successfully',
            'data' => $record->load(['patient:id,name', 'administrator:id,name']),
        ], 201);
    }

    /**
     * Display the specified immunization record.
     */
    public function show(ImmunizationRecord $immunization)
    {
        $immunization->load(['patient:id,name,email', 'administrator:id,name']);

        return response()->json([
            'success' => true,
            'data' => $immunization,
        ]);
    }

    /**
     * Update the specified immunization record.
     */
    public function update(Request $request, ImmunizationRecord $immunization)
    {
        $validated = $request->validate([
            'vaccine_brand' => 'nullable|string|max:255',
            'lot_number' => 'nullable|string|max:100',
            'expiry_date' => 'nullable|date',
            'dose_series' => 'nullable|string|max:50',
            'route' => 'nullable|in:intramuscular,subcutaneous,intradermal,oral',
            'site' => 'nullable|string|max:100',
            'next_dose_date' => 'nullable|date',
            'adverse_reaction' => 'nullable|string|max:1000',
            'notes' => 'nullable|string|max:1000',
        ]);

        $immunization->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Immunization record updated successfully',
            'data' => $immunization->fresh(['patient:id,name', 'administrator:id,name']),
        ]);
    }

    /**
     * Remove the specified immunization record.
     */
    public function destroy(ImmunizationRecord $immunization)
    {
        $immunization->delete();

        return response()->json([
            'success' => true,
            'message' => 'Immunization record deleted successfully',
        ]);
    }

    /**
     * Get patient's immunization history.
     */
    public function patientHistory(Request $request, $patientId)
    {
        $records = ImmunizationRecord::where('patient_id', $patientId)
            ->with('administrator:id,name')
            ->orderBy('date_given', 'desc')
            ->get()
            ->groupBy('vaccine_name');

        return response()->json([
            'success' => true,
            'data' => $records,
        ]);
    }

    /**
     * Get upcoming immunization schedules.
     */
    public function upcomingSchedules(Request $request)
    {
        $user = Auth::user();
        $query = ImmunizationRecord::upcomingDoses($request->days ?? 7)
            ->with(['patient:id,name,phone_number']);

        if ($user->role !== 'super_admin') {
            $query->byRhu($user->rhu_assigned);
        }

        $schedules = $query->orderBy('next_dose_date', 'asc')->get();

        return response()->json([
            'success' => true,
            'data' => $schedules,
        ]);
    }

    /**
     * Get overdue immunizations.
     */
    public function overdue(Request $request)
    {
        $user = Auth::user();
        $query = ImmunizationRecord::overdueDoses()
            ->with(['patient:id,name,phone_number']);

        if ($user->role !== 'super_admin') {
            $query->byRhu($user->rhu_assigned);
        }

        $overdue = $query->orderBy('next_dose_date', 'asc')
            ->paginate($request->per_page ?? 15);

        return response()->json([
            'success' => true,
            'data' => $overdue,
        ]);
    }

    /**
     * Get immunization statistics.
     */
    public function statistics(Request $request)
    {
        $user = Auth::user();
        $query = ImmunizationRecord::query();

        if ($user->role !== 'super_admin') {
            $query->byRhu($user->rhu_assigned);
        }

        $startDate = $request->start_date ?? now()->startOfMonth();
        $endDate = $request->end_date ?? now();

        $stats = [
            'total_vaccinations' => $query->clone()
                ->whereBetween('date_given', [$startDate, $endDate])
                ->count(),
            'today_vaccinations' => $query->clone()
                ->whereDate('date_given', now())
                ->count(),
            'upcoming_schedules' => $query->clone()
                ->upcomingDoses(7)
                ->count(),
            'overdue_doses' => $query->clone()
                ->overdueDoses()
                ->count(),
            'by_vaccine' => $query->clone()
                ->whereBetween('date_given', [$startDate, $endDate])
                ->selectRaw('vaccine_name, COUNT(*) as count')
                ->groupBy('vaccine_name')
                ->pluck('count', 'vaccine_name'),
        ];

        return response()->json([
            'success' => true,
            'data' => $stats,
        ]);
    }

    /**
     * Get vaccine inventory (from EPI schedule).
     */
    public function vaccineList()
    {
        return response()->json([
            'success' => true,
            'data' => ImmunizationRecord::CHILD_VACCINES,
        ]);
    }
}
