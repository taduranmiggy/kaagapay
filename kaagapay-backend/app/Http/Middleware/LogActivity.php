<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class LogActivity
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        // Log activity for authenticated requests with modifying methods
        $modifyingMethods = ['POST', 'PUT', 'PATCH', 'DELETE'];
        
        if ($request->user() && in_array(strtoupper($request->method()), $modifyingMethods)) {
            \App\Models\ActivityLog::create([
                'user_id' => $request->user()->id,
                'action' => $request->method(),
                'description' => $request->path(),
                'model_type' => $this->getModelType($request->path()),
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
            ]);
        }

        return $response;
    }

    private function getModelType($path)
    {
        if (str_contains($path, 'users')) return 'User';
        if (str_contains($path, 'appointments')) return 'Appointment';
        if (str_contains($path, 'records')) return 'Record';
        if (str_contains($path, 'queues')) return 'Queue';

        return null;
    }
}
