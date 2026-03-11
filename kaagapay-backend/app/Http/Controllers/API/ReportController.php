<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Services\ReportService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Carbon\Carbon;

class ReportController extends Controller
{
    protected ReportService $reportService;

    public function __construct(ReportService $reportService)
    {
        $this->reportService = $reportService;
    }

    /**
     * Get daily summary report.
     */
    public function dailySummary(Request $request)
    {
        $user = Auth::user();
        $rhu = $user->role === 'super_admin' ? $request->rhu : $user->rhu_assigned;
        $date = $request->date ? Carbon::parse($request->date) : now();

        $data = $this->reportService->generateDailySummary($rhu, $date);

        return response()->json([
            'success' => true,
            'data' => $data,
        ]);
    }

    /**
     * Get monthly summary report.
     */
    public function monthlySummary(Request $request)
    {
        $user = Auth::user();
        $rhu = $user->role === 'super_admin' ? $request->rhu : $user->rhu_assigned;

        $data = $this->reportService->generateMonthlySummary(
            $rhu,
            $request->month,
            $request->year
        );

        return response()->json([
            'success' => true,
            'data' => $data,
        ]);
    }

    /**
     * Get morbidity report.
     */
    public function morbidity(Request $request)
    {
        $request->validate([
            'start_date' => 'required|date',
            'end_date' => 'required|date|after_or_equal:start_date',
        ]);

        $user = Auth::user();
        $rhu = $user->role === 'super_admin' ? $request->rhu : $user->rhu_assigned;

        $data = $this->reportService->generateMorbidityReport(
            $rhu,
            Carbon::parse($request->start_date),
            Carbon::parse($request->end_date)
        );

        return response()->json([
            'success' => true,
            'data' => $data,
        ]);
    }

    /**
     * Get demographics report.
     */
    public function demographics(Request $request)
    {
        $user = Auth::user();
        $rhu = $user->role === 'super_admin' ? $request->rhu : $user->rhu_assigned;

        $data = $this->reportService->generateDemographicsReport($rhu);

        return response()->json([
            'success' => true,
            'data' => $data,
        ]);
    }

    /**
     * Get immunization/EPI report.
     */
    public function immunization(Request $request)
    {
        $request->validate([
            'start_date' => 'required|date',
            'end_date' => 'required|date|after_or_equal:start_date',
        ]);

        $user = Auth::user();
        $rhu = $user->role === 'super_admin' ? $request->rhu : $user->rhu_assigned;

        $data = $this->reportService->generateImmunizationReport(
            $rhu,
            Carbon::parse($request->start_date),
            Carbon::parse($request->end_date)
        );

        return response()->json([
            'success' => true,
            'data' => $data,
        ]);
    }

    /**
     * Get maternal health report.
     */
    public function maternal(Request $request)
    {
        $request->validate([
            'start_date' => 'required|date',
            'end_date' => 'required|date|after_or_equal:start_date',
        ]);

        $user = Auth::user();
        $rhu = $user->role === 'super_admin' ? $request->rhu : $user->rhu_assigned;

        $data = $this->reportService->generateMaternalReport(
            $rhu,
            Carbon::parse($request->start_date),
            Carbon::parse($request->end_date)
        );

        return response()->json([
            'success' => true,
            'data' => $data,
        ]);
    }

    /**
     * Get family planning report.
     */
    public function familyPlanning(Request $request)
    {
        $request->validate([
            'start_date' => 'required|date',
            'end_date' => 'required|date|after_or_equal:start_date',
        ]);

        $user = Auth::user();
        $rhu = $user->role === 'super_admin' ? $request->rhu : $user->rhu_assigned;

        $data = $this->reportService->generateFamilyPlanningReport(
            $rhu,
            Carbon::parse($request->start_date),
            Carbon::parse($request->end_date)
        );

        return response()->json([
            'success' => true,
            'data' => $data,
        ]);
    }
}
