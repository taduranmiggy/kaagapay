<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\ScreeningResult;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class ScreeningController extends Controller
{
    /**
     * Submit screening questionnaire
     */
    public function submit(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'nullable|email',
            'phone_number' => 'nullable|string',
            'has_symptoms' => 'required|boolean',
            'symptom_list' => 'nullable|string|max:1000',
            'recent_travel' => 'required|boolean',
            'close_contact' => 'required|boolean',
            'chronic_conditions' => 'required|boolean',
            'chronic_conditions_list' => 'nullable|array',
            'age' => 'required|integer|min:0|max:150',
            'gender' => 'required|in:male,female,other',
            'is_pregnant' => 'boolean',
            'is_senior' => 'boolean',
            'is_pwd' => 'boolean',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $data = $validator->validated();

        // Auto-detect special populations based on age
        if ($data['age'] >= 60) {
            $data['is_senior'] = true;
        }

        // Pregnant only applicable to females
        if ($data['gender'] !== 'female') {
            $data['is_pregnant'] = false;
        }

        // Calculate risk level
        $riskLevel = ScreeningResult::calculateRiskLevel($data);
        $recommendation = ScreeningResult::generateRecommendation($riskLevel, $data);

        // Determine if cleared for registration
        // Urgent cases should go to ER first
        $clearedForRegistration = $riskLevel !== 'urgent';

        // Create screening result
        $screening = ScreeningResult::create([
            ...$data,
            'user_id' => $request->user()?->id,
            'risk_level' => $riskLevel,
            'recommendation' => $recommendation,
            'cleared_for_registration' => $clearedForRegistration,
            'screened_at' => now(),
        ]);

        return response()->json([
            'message' => 'Screening completed successfully',
            'screening' => $screening,
            'risk_level' => $riskLevel,
            'recommendation' => $recommendation,
            'cleared_for_registration' => $clearedForRegistration,
        ], 201);
    }

    /**
     * Get screening history for user
     */
    public function history(Request $request)
    {
        $user = $request->user();

        if (!$user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        $screenings = ScreeningResult::where('user_id', $user->id)
            ->orderBy('screened_at', 'desc')
            ->paginate(10);

        return response()->json($screenings);
    }

    /**
     * Get all screening results (Staff/Admin only)
     */
    public function index(Request $request)
    {
        $user = $request->user();

        if (!$user || !$user->isStaff()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $query = ScreeningResult::with('user:id,name,email')
            ->orderBy('screened_at', 'desc');

        // Filter by risk level
        if ($request->has('risk_level')) {
            $query->where('risk_level', $request->risk_level);
        }

        // Filter by date range
        if ($request->has('from_date')) {
            $query->whereDate('screened_at', '>=', $request->from_date);
        }

        if ($request->has('to_date')) {
            $query->whereDate('screened_at', '<=', $request->to_date);
        }

        $screenings = $query->paginate(15);

        return response()->json($screenings);
    }

    /**
     * Get screening statistics (Staff/Admin only)
     */
    public function statistics(Request $request)
    {
        $user = $request->user();

        if (!$user || !$user->isStaff()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $total = ScreeningResult::count();
        $today = ScreeningResult::whereDate('screened_at', today())->count();
        $thisWeek = ScreeningResult::whereBetween('screened_at', [now()->startOfWeek(), now()->endOfWeek()])->count();

        $byRiskLevel = ScreeningResult::selectRaw('risk_level, COUNT(*) as count')
            ->groupBy('risk_level')
            ->get()
            ->pluck('count', 'risk_level');

        $highRiskToday = ScreeningResult::whereIn('risk_level', ['high', 'urgent'])
            ->whereDate('screened_at', today())
            ->count();

        return response()->json([
            'total_screenings' => $total,
            'today' => $today,
            'this_week' => $thisWeek,
            'by_risk_level' => $byRiskLevel,
            'high_risk_today' => $highRiskToday,
        ]);
    }
}
