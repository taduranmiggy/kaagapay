<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use App\Models\User;
use App\Models\ActiveCrossRhuAccess;
use App\Models\PhiAccessLog;
use Symfony\Component\HttpFoundation\Response;

class RhuAccessMiddleware
{
    /**
     * Handle an incoming request.
     * 
     * This middleware enforces RHU-based access control:
     * - Super admins can access all patients
     * - Staff with rhu_assigned = 'both' can access all patients
     * - Staff can only access patients from their assigned RHU
     * - Cross-RHU access requires an approved access request
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        
        if (!$user) {
            return $next($request);
        }

        // Super admins bypass RHU restrictions
        if ($user->role === 'super_admin') {
            return $next($request);
        }

        // Regular patients can only access their own data
        if ($user->role === 'user') {
            return $next($request);
        }

        // Check if request involves a specific patient
        $patientId = $this->extractPatientId($request);
        
        if (!$patientId) {
            return $next($request);
        }

        $patient = User::find($patientId);
        
        if (!$patient || $patient->role !== 'user') {
            return $next($request);
        }

        // Check if staff has access to this patient's RHU
        if ($this->hasRhuAccess($user, $patient)) {
            // Log the access
            $this->logAccess($request, $user, $patient);
            return $next($request);
        }

        // Check for cross-RHU access
        if ($this->hasCrossRhuAccess($user, $patient)) {
            $this->logAccess($request, $user, $patient, true);
            return $next($request);
        }

        return response()->json([
            'success' => false,
            'message' => 'Access denied. This patient is assigned to a different RHU. Please request cross-RHU access.',
            'patient_rhu' => $patient->rhu_assigned,
            'your_rhu' => $user->rhu_assigned,
        ], 403);
    }

    /**
     * Extract patient ID from the request
     */
    private function extractPatientId(Request $request): ?int
    {
        // Check route parameters
        $patientId = $request->route('patient_id') 
            ?? $request->route('patient') 
            ?? $request->route('user_id')
            ?? $request->route('user');

        if ($patientId) {
            return (int) $patientId;
        }

        // Check query parameters
        if ($request->has('patient_id')) {
            return (int) $request->patient_id;
        }

        // Check request body
        if ($request->has('patient_id')) {
            return (int) $request->input('patient_id');
        }

        return null;
    }

    /**
     * Check if staff has direct RHU access to patient
     */
    private function hasRhuAccess(User $staff, User $patient): bool
    {
        // Staff assigned to 'both' can access all patients
        if ($staff->rhu_assigned === 'both') {
            return true;
        }

        // Staff can access patients in their assigned RHU
        if ($staff->rhu_assigned && $staff->rhu_assigned === $patient->rhu_assigned) {
            return true;
        }

        // Patients without RHU assignment can be accessed by all staff
        if (!$patient->rhu_assigned) {
            return true;
        }

        return false;
    }

    /**
     * Check if staff has approved cross-RHU access
     */
    private function hasCrossRhuAccess(User $staff, User $patient): bool
    {
        return ActiveCrossRhuAccess::where('user_id', $staff->id)
            ->where('patient_id', $patient->id)
            ->where('is_active', true)
            ->where('expires_at', '>', now())
            ->exists();
    }

    /**
     * Log PHI access
     */
    private function logAccess(Request $request, User $staff, User $patient, bool $isCrossRhu = false): void
    {
        // Determine access type from request method
        $accessType = match ($request->method()) {
            'GET' => PhiAccessLog::ACCESS_VIEW,
            'POST' => PhiAccessLog::ACCESS_CREATE,
            'PUT', 'PATCH' => PhiAccessLog::ACCESS_UPDATE,
            'DELETE' => PhiAccessLog::ACCESS_DELETE,
            default => PhiAccessLog::ACCESS_VIEW,
        };

        // Determine resource type from route
        $resourceType = $this->determineResourceType($request);

        PhiAccessLog::log(
            $staff->id,
            $patient->id,
            $accessType,
            $resourceType,
            $request->route('id'),
            [
                'access_location' => $staff->rhu_assigned,
                'is_cross_rhu' => $isCrossRhu,
            ]
        );
    }

    /**
     * Determine resource type from the request route
     */
    private function determineResourceType(Request $request): string
    {
        $routeName = $request->route()->getName() ?? '';
        $uri = $request->path();

        if (str_contains($uri, 'records') || str_contains($routeName, 'records')) {
            return PhiAccessLog::RESOURCE_RECORD;
        }
        if (str_contains($uri, 'appointments') || str_contains($routeName, 'appointments')) {
            return PhiAccessLog::RESOURCE_APPOINTMENT;
        }
        if (str_contains($uri, 'prescriptions') || str_contains($routeName, 'prescriptions')) {
            return PhiAccessLog::RESOURCE_PRESCRIPTION;
        }
        if (str_contains($uri, 'consultations') || str_contains($routeName, 'consultations')) {
            return PhiAccessLog::RESOURCE_CONSULTATION;
        }
        if (str_contains($uri, 'profile') || str_contains($routeName, 'profile')) {
            return PhiAccessLog::RESOURCE_PROFILE;
        }

        return 'general';
    }
}
