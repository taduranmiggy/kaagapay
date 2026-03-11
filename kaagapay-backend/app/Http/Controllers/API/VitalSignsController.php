<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\VitalSign;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class VitalSignsController extends Controller
{
    /**
     * Display a listing of vital signs.
     */
    public function index(Request $request)
    {
        $user = Auth::user();
        $query = VitalSign::with(['patient:id,name', 'recorder:id,name']);

        // Filter by RHU for staff
        if ($user->role !== 'super_admin') {
            $query->byRhu($user->rhu_assigned);
        }

        // Filter by patient
        if ($request->patient_id) {
            $query->where('patient_id', $request->patient_id);
        }

        // Filter by date range
        if ($request->start_date && $request->end_date) {
            $query->dateRange($request->start_date, $request->end_date);
        }

        // Filter by date
        if ($request->date) {
            $query->whereDate('recorded_at', $request->date);
        }

        $vitalSigns = $query->orderBy('recorded_at', 'desc')
            ->paginate($request->per_page ?? 15);

        return response()->json([
            'success' => true,
            'data' => $vitalSigns
        ]);
    }

    /**
     * Store a newly created vital sign record.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'patient_id' => 'required|exists:users,id',
            'appointment_id' => 'nullable|exists:appointments,id',
            'systolic_bp' => 'nullable|integer|min:50|max:300',
            'diastolic_bp' => 'nullable|integer|min:30|max:200',
            'temperature' => 'nullable|numeric|min:30|max:45',
            'pulse_rate' => 'nullable|integer|min:30|max:250',
            'respiratory_rate' => 'nullable|integer|min:5|max:60',
            'oxygen_saturation' => 'nullable|integer|min:50|max:100',
            'weight' => 'nullable|numeric|min:0.5|max:500',
            'height' => 'nullable|numeric|min:20|max:300',
            'waist_circumference' => 'nullable|numeric|min:20|max:300',
            'blood_sugar' => 'nullable|numeric|min:20|max:800',
            'blood_sugar_type' => 'nullable|in:fasting,random,postprandial',
            'notes' => 'nullable|string|max:1000',
        ]);

        $user = Auth::user();
        $validated['recorded_by'] = $user->id;
        $validated['rhu_assigned'] = $user->rhu_assigned;
        $validated['recorded_at'] = now();

        // Auto-calculate BMI
        if ($validated['weight'] && $validated['height']) {
            $validated['bmi'] = VitalSign::calculateBmi($validated['weight'], $validated['height']);
        }

        $vitalSign = VitalSign::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Vital signs recorded successfully',
            'data' => $vitalSign->load(['patient:id,name', 'recorder:id,name']),
        ], 201);
    }

    /**
     * Display the specified vital sign record.
     */
    public function show(VitalSign $vitalSign)
    {
        $vitalSign->load(['patient:id,name,email', 'recorder:id,name', 'appointment']);

        return response()->json([
            'success' => true,
            'data' => $vitalSign,
        ]);
    }

    /**
     * Update the specified vital sign record.
     */
    public function update(Request $request, VitalSign $vitalSign)
    {
        $validated = $request->validate([
            'systolic_bp' => 'nullable|integer|min:50|max:300',
            'diastolic_bp' => 'nullable|integer|min:30|max:200',
            'temperature' => 'nullable|numeric|min:30|max:45',
            'pulse_rate' => 'nullable|integer|min:30|max:250',
            'respiratory_rate' => 'nullable|integer|min:5|max:60',
            'oxygen_saturation' => 'nullable|integer|min:50|max:100',
            'weight' => 'nullable|numeric|min:0.5|max:500',
            'height' => 'nullable|numeric|min:20|max:300',
            'waist_circumference' => 'nullable|numeric|min:20|max:300',
            'blood_sugar' => 'nullable|numeric|min:20|max:800',
            'blood_sugar_type' => 'nullable|in:fasting,random,postprandial',
            'notes' => 'nullable|string|max:1000',
        ]);

        // Recalculate BMI if weight or height changed
        $weight = $validated['weight'] ?? $vitalSign->weight;
        $height = $validated['height'] ?? $vitalSign->height;
        if ($weight && $height) {
            $validated['bmi'] = VitalSign::calculateBmi($weight, $height);
        }

        $vitalSign->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Vital signs updated successfully',
            'data' => $vitalSign->fresh(['patient:id,name', 'recorder:id,name']),
        ]);
    }

    /**
     * Remove the specified vital sign record.
     */
    public function destroy(VitalSign $vitalSign)
    {
        $vitalSign->delete();

        return response()->json([
            'success' => true,
            'message' => 'Vital sign record deleted successfully',
        ]);
    }

    /**
     * Get patient's vital signs history.
     */
    public function patientHistory(Request $request, $patientId)
    {
        $vitalSigns = VitalSign::where('patient_id', $patientId)
            ->with('recorder:id,name')
            ->orderBy('recorded_at', 'desc')
            ->paginate($request->per_page ?? 20);

        return response()->json([
            'success' => true,
            'data' => $vitalSigns,
        ]);
    }

    /**
     * Get latest vital signs for a patient.
     */
    public function latest($patientId)
    {
        $latest = VitalSign::where('patient_id', $patientId)
            ->with('recorder:id,name')
            ->orderBy('recorded_at', 'desc')
            ->first();

        return response()->json([
            'success' => true,
            'data' => $latest,
        ]);
    }

    /**
     * Get vital signs statistics.
     */
    public function statistics(Request $request)
    {
        $user = Auth::user();
        $query = VitalSign::query();

        if ($user->role !== 'super_admin') {
            $query->byRhu($user->rhu_assigned);
        }

        $startDate = $request->start_date ?? now()->startOfMonth();
        $endDate = $request->end_date ?? now();

        $stats = [
            'total_records' => $query->clone()->dateRange($startDate, $endDate)->count(),
            'today_records' => $query->clone()->whereDate('recorded_at', now())->count(),
            'hypertensive_readings' => $query->clone()
                ->dateRange($startDate, $endDate)
                ->where(function($q) {
                    $q->where('systolic_bp', '>=', 140)
                      ->orWhere('diastolic_bp', '>=', 90);
                })->count(),
            'elevated_bp_readings' => $query->clone()
                ->dateRange($startDate, $endDate)
                ->where(function($q) {
                    $q->whereBetween('systolic_bp', [120, 139])
                      ->orWhereBetween('diastolic_bp', [80, 89]);
                })->count(),
            'underweight_count' => $query->clone()
                ->dateRange($startDate, $endDate)
                ->where('bmi', '<', 18.5)
                ->whereNotNull('bmi')
                ->count(),
            'obese_count' => $query->clone()
                ->dateRange($startDate, $endDate)
                ->where('bmi', '>=', 30)
                ->whereNotNull('bmi')
                ->count(),
        ];

        return response()->json([
            'success' => true,
            'data' => $stats,
        ]);
    }
}
