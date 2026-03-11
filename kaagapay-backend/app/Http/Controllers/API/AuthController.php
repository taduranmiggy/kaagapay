<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Rules\Password as PasswordRules;

class AuthController extends Controller
{
    /**
     * Register a new user
     */
    public function register(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|unique:users',
            'phone_number' => 'nullable|string|max:20',
            'password' => ['required', 'string', 'confirmed', PasswordRules::min(8)->mixedCase()->numbers()],
            'rhu_assigned' => 'required|in:RHU1,RHU2',
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone_number' => $validated['phone_number'] ?? null,
            'password' => Hash::make($validated['password']),
            'role' => User::ROLE_USER,
            'rhu_assigned' => $validated['rhu_assigned'],
            'accessibility_settings' => User::DEFAULT_ACCESSIBILITY_SETTINGS,
        ]);

        // Log the registration
        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'user_registered',
            'description' => 'New user registered',
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'message' => 'User registered successfully. Please login to continue.',
            'user' => $user,
        ], 201);
    }

    /**
     * Login user with enhanced security
     */
    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => 'required|email',
            'password' => 'required',
            'remember' => 'boolean',
        ]);

        // Check rate limiting by IP and email combination
        $throttleKey = Str::lower($credentials['email']) . '|' . $request->ip();
        
        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $seconds = RateLimiter::availableIn($throttleKey);
            return response()->json([
                'message' => "Too many login attempts. Please try again in {$seconds} seconds.",
                'error' => 'rate_limit_exceeded',
                'retry_after' => $seconds,
            ], 429);
        }

        $user = User::where('email', $credentials['email'])->first();

        if (!$user || !Hash::check($credentials['password'], $user->password)) {
            RateLimiter::hit($throttleKey, 300); // Lock for 5 minutes
            
            // Log failed attempt
            ActivityLog::create([
                'user_id' => $user?->id,
                'action' => 'login_failed',
                'description' => 'Failed login attempt for: ' . $credentials['email'],
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
            ]);

            throw ValidationException::withMessages([
                'email' => ['The provided credentials are incorrect.'],
            ]);
        }

        if (!$user->is_active) {
            return response()->json([
                'message' => 'Your account has been deactivated. Please contact support.',
                'error' => 'account_inactive',
            ], 403);
        }

        // Clear rate limiter on successful login
        RateLimiter::clear($throttleKey);

        // Create token with expiration based on remember me
        $tokenExpiration = $credentials['remember'] ?? false ? now()->addDays(30) : now()->addHours(24);
        $token = $user->createToken('auth_token', ['*'], $tokenExpiration)->plainTextToken;

        // Log successful login
        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'login_success',
            'description' => 'User logged in successfully',
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'message' => 'Login successful',
            'user' => $user->makeHidden(['password']),
            'token' => $token,
            'accessibility_settings' => $user->getAccessibilitySettings(),
            'permissions' => [
                'can_manage_users' => $user->isAdmin(),
                'can_manage_admins' => $user->isSuperAdmin(),
                'is_staff_or_above' => $user->hasMinimumRole(User::ROLE_STAFF),
            ],
        ]);
    }

    /**
     * Logout user
     */
    public function logout(Request $request)
    {
        // Log logout
        ActivityLog::create([
            'user_id' => $request->user()->id,
            'action' => 'logout',
            'description' => 'User logged out',
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Logged out successfully']);
    }

    /**
     * Logout from all devices
     */
    public function logoutAll(Request $request)
    {
        ActivityLog::create([
            'user_id' => $request->user()->id,
            'action' => 'logout_all_devices',
            'description' => 'User logged out from all devices',
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        $request->user()->tokens()->delete();

        return response()->json(['message' => 'Logged out from all devices successfully']);
    }

    /**
     * Get current authenticated user
     */
    public function me(Request $request)
    {
        $user = $request->user();
        
        return response()->json([
            'user' => $user,
            'accessibility_settings' => $user->getAccessibilitySettings(),
            'permissions' => [
                'can_manage_users' => $user->isAdmin(),
                'can_manage_admins' => $user->isSuperAdmin(),
                'is_staff_or_above' => $user->hasMinimumRole(User::ROLE_STAFF),
            ],
        ]);
    }

    /**
     * Refresh user token
     */
    public function refresh(Request $request)
    {
        $user = $request->user();
        $request->user()->currentAccessToken()->delete();
        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'message' => 'Token refreshed successfully',
            'token' => $token,
        ]);
    }

    /**
     * Update user accessibility settings
     */
    public function updateAccessibilitySettings(Request $request)
    {
        $validated = $request->validate([
            'font_size' => 'sometimes|in:normal,large,extra-large',
            'high_contrast' => 'sometimes|boolean',
            'reduce_motion' => 'sometimes|boolean',
            'screen_reader_mode' => 'sometimes|boolean',
            'keyboard_navigation' => 'sometimes|boolean',
            'color_scheme' => 'sometimes|in:default,dark,high-contrast',
        ]);

        $user = $request->user();
        $settings = $user->updateAccessibilitySettings($validated);

        return response()->json([
            'message' => 'Accessibility settings updated successfully',
            'accessibility_settings' => $settings,
        ]);
    }

    /**
     * Change user password
     */
    public function changePassword(Request $request)
    {
        $validated = $request->validate([
            'current_password' => 'required|string',
            'password' => ['required', 'string', 'confirmed', PasswordRules::min(8)->mixedCase()->numbers()],
        ]);

        $user = $request->user();

        if (!Hash::check($validated['current_password'], $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => ['The current password is incorrect.'],
            ]);
        }

        $user->update([
            'password' => Hash::make($validated['password']),
        ]);

        // Revoke all other tokens for security
        $user->tokens()->where('id', '!=', $request->user()->currentAccessToken()->id)->delete();

        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'password_changed',
            'description' => 'User changed their password',
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'message' => 'Password changed successfully. All other sessions have been logged out.',
        ]);
    }

    /**
     * Send password reset link
     */
    public function forgotPassword(Request $request)
    {
        $request->validate([
            'email' => 'required|email|exists:users,email',
        ]);

        // For now, just return success message
        // In production, implement actual email sending
        ActivityLog::create([
            'user_id' => User::where('email', $request->email)->first()?->id,
            'action' => 'password_reset_requested',
            'description' => 'Password reset requested for: ' . $request->email,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'message' => 'If an account with that email exists, a password reset link will be sent.',
        ]);
    }

    /**
     * Reset password with token
     */
    public function resetPassword(Request $request)
    {
        $request->validate([
            'email' => 'required|email|exists:users,email',
            'token' => 'required|string',
            'password' => ['required', 'string', 'confirmed', PasswordRules::min(8)->mixedCase()->numbers()],
        ]);

        // For now, return a placeholder response
        // In production, validate the token and reset password
        return response()->json([
            'message' => 'Password reset functionality requires email configuration.',
        ], 501);
    }

    /**
     * Verify email address
     */
    public function verifyEmail(Request $request, $id, $hash)
    {
        $user = User::findOrFail($id);

        if (!hash_equals((string) $hash, sha1($user->getEmailForVerification()))) {
            return response()->json([
                'message' => 'Invalid verification link.',
            ], 400);
        }

        if ($user->hasVerifiedEmail()) {
            return response()->json([
                'message' => 'Email already verified.',
            ]);
        }

        $user->markEmailAsVerified();

        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'email_verified',
            'description' => 'User verified their email address',
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'message' => 'Email verified successfully.',
        ]);
    }
}
