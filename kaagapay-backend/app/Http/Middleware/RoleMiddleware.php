<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class RoleMiddleware
{
    /**
     * Handle an incoming request.
     *
     * Check if user has required role(s).
     * Supports single role or array of roles.
     * 
     * Usage in routes:
     * - middleware('role:admin') - requires admin role
     * - middleware('role:admin,staff') - requires admin OR staff role
     * - middleware('role.minimum:staff') - requires staff or higher
     */
    public function handle(Request $request, Closure $next, string ...$roles): Response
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

        // Check if user has any of the required roles
        if (!$user->hasAnyRole($roles)) {
            return response()->json([
                'message' => 'You do not have permission to perform this action.',
                'error' => 'insufficient_permissions',
                'required_roles' => $roles,
                'your_role' => $user->role,
            ], 403);
        }

        return $next($request);
    }
}
