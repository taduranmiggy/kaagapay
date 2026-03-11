<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class MinimumRoleMiddleware
{
    /**
     * Handle an incoming request.
     *
     * Check if user has minimum required role level.
     * Role hierarchy: super_admin > admin > staff > user
     * 
     * Usage in routes:
     * - middleware('role.minimum:staff') - requires staff or higher (admin, super_admin)
     * - middleware('role.minimum:admin') - requires admin or super_admin
     */
    public function handle(Request $request, Closure $next, string $minimumRole): Response
    {
        $user = $request->user();

        if (!$user) {
            return response()->json([
                'message' => 'Unauthenticated.',
                'error' => 'authentication_required'
            ], 401);
        }

        if (!$user->is_active) {
            return response()->json([
                'message' => 'Your account has been deactivated. Please contact support.',
                'error' => 'account_inactive'
            ], 403);
        }

        if (!$user->hasMinimumRole($minimumRole)) {
            return response()->json([
                'message' => 'You do not have sufficient permissions to perform this action.',
                'error' => 'insufficient_role_level',
                'minimum_required' => $minimumRole,
                'your_role' => $user->role,
            ], 403);
        }

        return $next($request);
    }
}
