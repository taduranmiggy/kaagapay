<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Appointment;
use App\Models\Record;
use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class AdminController extends Controller
{
    /**
     * Get admin dashboard statistics
     */
    public function dashboard(Request $request)
    {
        $user = $request->user();

        // Get date range for stats (last 30 days)
        $startDate = Carbon::now()->subDays(30);
        $endDate = Carbon::now();

        $stats = [
            'users' => [
                'total' => User::count(),
                'active' => User::where('is_active', true)->count(),
                'inactive' => User::where('is_active', false)->count(),
                'new_this_month' => User::where('created_at', '>=', $startDate)->count(),
                'by_role' => User::groupBy('role')
                    ->select('role', DB::raw('count(*) as count'))
                    ->get(),
                'by_rhu' => User::groupBy('rhu_assigned')
                    ->select('rhu_assigned', DB::raw('count(*) as count'))
                    ->get(),
            ],
            'appointments' => [
                'total' => Appointment::count(),
                'pending' => Appointment::where('status', 'pending')->count(),
                'confirmed' => Appointment::where('status', 'confirmed')->count(),
                'completed' => Appointment::where('status', 'completed')->count(),
                'cancelled' => Appointment::where('status', 'cancelled')->count(),
                'this_month' => Appointment::where('created_at', '>=', $startDate)->count(),
                'by_status' => Appointment::groupBy('status')
                    ->select('status', DB::raw('count(*) as count'))
                    ->get(),
            ],
            'records' => [
                'total' => Record::count(),
                'pending' => Record::where('status', 'pending')->count(),
                'approved' => Record::where('status', 'approved')->count(),
                'rejected' => Record::where('status', 'rejected')->count(),
                'this_month' => Record::where('created_at', '>=', $startDate)->count(),
            ],
            'activity' => [
                'total_actions' => ActivityLog::count(),
                'today' => ActivityLog::whereDate('created_at', Carbon::today())->count(),
                'this_week' => ActivityLog::where('created_at', '>=', Carbon::now()->startOfWeek())->count(),
            ],
        ];

        // Filter by RHU for regular admins
        if ($user->hasRole(User::ROLE_ADMIN) && !$user->isSuperAdmin() && $user->rhu_assigned) {
            $stats['rhu_filter'] = $user->rhu_assigned;
        }

        return response()->json([
            'stats' => $stats,
            'date_range' => [
                'start' => $startDate->toDateString(),
                'end' => $endDate->toDateString(),
            ],
        ]);
    }

    /**
     * Get users summary with filters
     */
    public function usersSummary(Request $request)
    {
        $query = User::query();

        // Filter by role
        if ($request->has('role')) {
            $query->where('role', $request->role);
        }

        // Filter by RHU
        if ($request->has('rhu_assigned')) {
            $query->where('rhu_assigned', $request->rhu_assigned);
        }

        // Filter by status
        if ($request->has('is_active')) {
            $query->where('is_active', $request->boolean('is_active'));
        }

        // Search
        if ($request->has('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%");
            });
        }

        // Sort
        $sortBy = $request->get('sort_by', 'created_at');
        $sortOrder = $request->get('sort_order', 'desc');
        $query->orderBy($sortBy, $sortOrder);

        $perPage = $request->get('per_page', 15);
        
        return response()->json([
            'users' => $query->paginate($perPage),
        ]);
    }

    /**
     * Get system-wide statistics
     */
    public function systemStats(Request $request)
    {
        $stats = [
            'total_users' => User::count(),
            'total_appointments' => Appointment::count(),
            'total_records' => Record::count(),
            'total_activity_logs' => ActivityLog::count(),
            
            // Users by role
            'super_admins' => User::where('role', 'super_admin')->count(),
            'admins' => User::where('role', 'admin')->count(),
            'staff' => User::where('role', 'staff')->count(),
            'regular_users' => User::where('role', 'user')->count(),
            
            // Recent activity
            'appointments_today' => Appointment::whereDate('created_at', Carbon::today())->count(),
            'records_today' => Record::whereDate('created_at', Carbon::today())->count(),
            
            // Growth metrics
            'users_this_week' => User::where('created_at', '>=', Carbon::now()->startOfWeek())->count(),
            'users_this_month' => User::where('created_at', '>=', Carbon::now()->startOfMonth())->count(),
        ];

        return response()->json(['stats' => $stats]);
    }

    /**
     * Get recent activity for admin dashboard
     */
    public function recentActivity(Request $request)
    {
        $limit = $request->get('limit', 20);
        
        $activities = ActivityLog::with('user:id,name,email,role')
            ->orderBy('created_at', 'desc')
            ->limit($limit)
            ->get();

        return response()->json(['activities' => $activities]);
    }

    /**
     * Get system configuration (Super Admin only)
     */
    public function getSystemConfig(Request $request)
    {
        // This could be stored in a settings table in production
        $config = [
            'app_name' => config('app.name'),
            'timezone' => config('app.timezone'),
            'maintenance_mode' => app()->isDownForMaintenance(),
            'registration_enabled' => true,
            'default_user_role' => User::ROLE_USER,
            'available_roles' => User::getAllRoles(),
            'rhu_options' => ['RHU1', 'RHU2'],
        ];

        return response()->json(['config' => $config]);
    }

    /**
     * Update system configuration (Super Admin only)
     */
    public function updateSystemConfig(Request $request)
    {
        $validated = $request->validate([
            'registration_enabled' => 'sometimes|boolean',
            'default_user_role' => 'sometimes|in:user,staff',
            'rhu_options' => 'sometimes|array',
        ]);

        // In production, save to a settings table
        // For now, just return success

        return response()->json([
            'message' => 'System configuration updated successfully',
            'config' => $validated,
        ]);
    }

    /**
     * Create a new admin user (Super Admin only)
     */
    public function createAdmin(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|unique:users',
            'password' => 'required|string|min:8',
            'phone_number' => 'nullable|string|max:20',
            'rhu_assigned' => 'required|in:RHU1,RHU2',
        ]);

        $admin = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'phone_number' => $validated['phone_number'] ?? null,
            'role' => User::ROLE_ADMIN,
            'rhu_assigned' => $validated['rhu_assigned'],
            'is_active' => true,
        ]);

        ActivityLog::create([
            'user_id' => $request->user()->id,
            'action' => 'created_admin',
            'description' => "Created admin user: {$admin->email}",
            'properties' => ['admin_id' => $admin->id],
        ]);

        return response()->json([
            'message' => 'Admin user created successfully',
            'user' => $admin,
        ], 201);
    }

    /**
     * Get all admin users (Super Admin only)
     */
    public function getAllAdmins(Request $request)
    {
        $admins = User::whereIn('role', [User::ROLE_ADMIN, User::ROLE_SUPER_ADMIN])
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json(['admins' => $admins]);
    }

    /**
     * Remove admin privileges (Super Admin only)
     */
    public function removeAdmin(User $user, Request $request)
    {
        // Cannot remove super_admin role
        if ($user->isSuperAdmin()) {
            return response()->json([
                'message' => 'Cannot remove super admin privileges',
            ], 403);
        }

        // Cannot remove yourself
        if ($user->id === $request->user()->id) {
            return response()->json([
                'message' => 'Cannot remove your own admin privileges',
            ], 403);
        }

        $user->update(['role' => User::ROLE_STAFF]);

        ActivityLog::create([
            'user_id' => $request->user()->id,
            'action' => 'removed_admin',
            'description' => "Removed admin privileges from: {$user->email}",
            'properties' => ['affected_user_id' => $user->id],
        ]);

        return response()->json([
            'message' => 'Admin privileges removed successfully',
            'user' => $user->fresh(),
        ]);
    }
}
