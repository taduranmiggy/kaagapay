<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use Illuminate\Http\Request;

class ActivityLogController extends Controller
{
    /**
     * Get all activity logs (Admin only)
     */
    public function index(Request $request)
    {
        // Only admins can view all activity logs
        if (!$request->user()->isAdmin()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $query = ActivityLog::query();

        if ($request->has('user_id')) {
            $query->where('user_id', $request->user_id);
        }

        if ($request->has('action')) {
            $query->where('action', $request->action);
        }

        if ($request->has('model_type')) {
            $query->where('model_type', $request->model_type);
        }

        if ($request->has('date_from') && $request->has('date_to')) {
            $query->whereBetween('created_at', [$request->date_from, $request->date_to]);
        }

        return response()->json([
            'logs' => $query->with('user')->orderBy('created_at', 'desc')->paginate($request->get('per_page', 20)),
        ]);
    }

    /**
     * Get user's own activity logs
     */
    public function myLogs(Request $request)
    {
        $logs = ActivityLog::where('user_id', $request->user()->id)
            ->orderBy('created_at', 'desc')
            ->paginate($request->get('per_page', 20));

        return response()->json(['logs' => $logs]);
    }

    /**
     * Get a specific activity log
     */
    public function show(ActivityLog $log, Request $request)
    {
        if (!$request->user()->isAdmin() && $log->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        return response()->json(['log' => $log]);
    }

    /**
     * Get dashboard statistics for admins
     */
    public function getDashboardStats(Request $request)
    {
        if (!$request->user()->isAdmin()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $stats = [
            'total_users' => \App\Models\User::count(),
            'total_appointments' => \App\Models\Appointment::count(),
            'total_records' => \App\Models\Record::count(),
            'pending_appointments' => \App\Models\Appointment::where('status', 'pending')->count(),
            'pending_records' => \App\Models\Record::where('status', 'submitted')->count(),
            'users_by_rhu' => \App\Models\User::selectRaw('rhu_assigned, count(*) as count')
                ->groupBy('rhu_assigned')
                ->get(),
            'appointments_by_status' => \App\Models\Appointment::selectRaw('status, count(*) as count')
                ->groupBy('status')
                ->get(),
        ];

        return response()->json(['stats' => $stats]);
    }
}
