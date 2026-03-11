<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class UserController extends Controller
{
    /**
     * Get current user profile
     */
    public function me(Request $request)
    {
        return response()->json([
            'user' => $request->user(),
            'accessibility_settings' => $request->user()->getAccessibilitySettings(),
        ]);
    }

    /**
     * Update current user profile
     */
    public function updateSelf(Request $request)
    {
        $user = $request->user();
        
        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'email' => 'sometimes|string|email|unique:users,email,' . $user->id,
            'phone_number' => 'nullable|string|max:20',
            'password' => 'sometimes|string|min:8|confirmed',
        ]);

        if (isset($validated['password'])) {
            $validated['password'] = Hash::make($validated['password']);
        }

        $user->update($validated);

        return response()->json([
            'message' => 'Profile updated successfully',
            'user' => $user->fresh(),
        ]);
    }

    /**
     * Get all users (Staff and above)
     */
    public function index(Request $request)
    {
        $query = User::query();
        $currentUser = $request->user();

        // Staff can only see users in their RHU
        if ($currentUser->hasRole(User::ROLE_STAFF)) {
            $query->where('rhu_assigned', $currentUser->rhu_assigned);
        }

        // Regular admin can see all except super_admins
        if ($currentUser->hasRole(User::ROLE_ADMIN) && !$currentUser->isSuperAdmin()) {
            $query->where('role', '!=', User::ROLE_SUPER_ADMIN);
        }

        // Apply filters
        if ($request->has('role')) {
            $query->where('role', $request->role);
        }

        if ($request->has('rhu_assigned')) {
            $query->where('rhu_assigned', $request->rhu_assigned);
        }

        if ($request->has('is_active')) {
            $query->where('is_active', $request->boolean('is_active'));
        }

        if ($request->has('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%");
            });
        }

        // Sorting
        $sortBy = $request->get('sort_by', 'created_at');
        $sortOrder = $request->get('sort_order', 'desc');
        $query->orderBy($sortBy, $sortOrder);

        return response()->json([
            'users' => $query->paginate($request->get('per_page', 15)),
        ]);
    }

    /**
     * Get a specific user
     */
    public function show(User $user, Request $request)
    {
        $currentUser = $request->user();
        
        // User can view their own profile
        if ($currentUser->id === $user->id) {
            return response()->json(['user' => $user]);
        }

        // Staff can only view users in their RHU
        if ($currentUser->hasRole(User::ROLE_STAFF) && 
            $user->rhu_assigned !== $currentUser->rhu_assigned) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        // Admin cannot view super_admin profiles
        if (!$currentUser->isSuperAdmin() && $user->isSuperAdmin()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        return response()->json(['user' => $user]);
    }

    /**
     * Update user profile (Admin only)
     */
    public function update(User $user, Request $request)
    {
        $currentUser = $request->user();

        // Check permission hierarchy
        if (!$currentUser->canManageUser($user)) {
            return response()->json([
                'message' => 'You do not have permission to modify this user',
            ], 403);
        }

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'email' => 'sometimes|string|email|unique:users,email,' . $user->id,
            'phone_number' => 'nullable|string|max:20',
            'password' => 'sometimes|string|min:8|confirmed',
            'rhu_assigned' => 'sometimes|in:RHU1,RHU2',
        ]);

        if (isset($validated['password'])) {
            $validated['password'] = Hash::make($validated['password']);
        }

        $user->update($validated);

        ActivityLog::create([
            'user_id' => $currentUser->id,
            'action' => 'updated_user',
            'description' => "Updated user profile: {$user->email}",
            'properties' => ['affected_user_id' => $user->id],
        ]);

        return response()->json([
            'message' => 'User updated successfully',
            'user' => $user->fresh(),
        ]);
    }

    /**
     * Delete user (Admin only)
     */
    public function destroy(User $user, Request $request)
    {
        $currentUser = $request->user();

        // Cannot delete yourself
        if ($currentUser->id === $user->id) {
            return response()->json([
                'message' => 'You cannot delete your own account',
            ], 403);
        }

        // Check permission hierarchy
        if (!$currentUser->canManageUser($user)) {
            return response()->json([
                'message' => 'You do not have permission to delete this user',
            ], 403);
        }

        ActivityLog::create([
            'user_id' => $currentUser->id,
            'action' => 'deleted_user',
            'description' => "Deleted user: {$user->email}",
            'properties' => ['deleted_user_id' => $user->id, 'deleted_user_email' => $user->email],
        ]);

        $user->delete();

        return response()->json(['message' => 'User deleted successfully']);
    }

    /**
     * Toggle user active status (Admin only)
     */
    public function toggleActive(User $user, Request $request)
    {
        $currentUser = $request->user();

        // Cannot deactivate yourself
        if ($currentUser->id === $user->id) {
            return response()->json([
                'message' => 'You cannot deactivate your own account',
            ], 403);
        }

        // Check permission hierarchy
        if (!$currentUser->canManageUser($user)) {
            return response()->json([
                'message' => 'You do not have permission to modify this user',
            ], 403);
        }

        $user->update(['is_active' => !$user->is_active]);

        ActivityLog::create([
            'user_id' => $currentUser->id,
            'action' => $user->is_active ? 'activated_user' : 'deactivated_user',
            'description' => ($user->is_active ? 'Activated' : 'Deactivated') . " user: {$user->email}",
            'properties' => ['affected_user_id' => $user->id],
        ]);

        return response()->json([
            'message' => 'User status updated',
            'user' => $user->fresh(),
        ]);
    }

    /**
     * Update user role (Admin only)
     */
    public function updateRole(User $user, Request $request)
    {
        $currentUser = $request->user();

        // Cannot change your own role
        if ($currentUser->id === $user->id) {
            return response()->json([
                'message' => 'You cannot change your own role',
            ], 403);
        }

        // Get assignable roles for current user
        $assignableRoles = User::getAssignableRolesFor($currentUser);
        
        if (empty($assignableRoles)) {
            return response()->json([
                'message' => 'You do not have permission to assign roles',
            ], 403);
        }

        $validated = $request->validate([
            'role' => 'required|in:' . implode(',', $assignableRoles),
        ]);

        // Check if current user can manage the target user
        if (!$currentUser->canManageUser($user)) {
            return response()->json([
                'message' => 'You do not have permission to modify this user\'s role',
            ], 403);
        }

        $oldRole = $user->role;
        $user->update(['role' => $validated['role']]);

        ActivityLog::create([
            'user_id' => $currentUser->id,
            'action' => 'changed_user_role',
            'description' => "Changed role for {$user->email} from {$oldRole} to {$validated['role']}",
            'properties' => [
                'affected_user_id' => $user->id,
                'old_role' => $oldRole,
                'new_role' => $validated['role'],
            ],
        ]);

        return response()->json([
            'message' => 'User role updated',
            'user' => $user->fresh(),
            'assignable_roles' => $assignableRoles,
        ]);
    }
}
