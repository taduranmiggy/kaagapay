<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\ConsentRecord;
use App\Models\PhiAccessLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class PrivacyController extends Controller
{
    /**
     * Get privacy notice and consent form data
     */
    public function getPrivacyNotice()
    {
        return response()->json([
            'success' => true,
            'data' => [
                'notice_version' => '1.0',
                'effective_date' => '2024-01-01',
                'privacy_notice' => $this->getPrivacyNoticeText(),
                'consent_types' => ConsentRecord::TYPES,
                'consent_texts' => ConsentRecord::CONSENT_TEXTS,
            ]
        ]);
    }

    /**
     * Get user's consent status
     */
    public function getMyConsents()
    {
        $user = Auth::user();
        
        $consents = ConsentRecord::where('user_id', $user->id)
            ->orderBy('created_at', 'desc')
            ->get()
            ->groupBy('consent_type')
            ->map(function ($group) {
                return $group->first();
            });

        $consentStatus = [];
        foreach (ConsentRecord::TYPES as $type => $label) {
            $consent = $consents->get($type);
            $consentStatus[$type] = [
                'label' => $label,
                'is_granted' => $consent ? $consent->isActive() : false,
                'consented_at' => $consent?->consented_at,
                'version' => $consent?->consent_version,
            ];
        }

        return response()->json([
            'success' => true,
            'data' => $consentStatus,
        ]);
    }

    /**
     * Grant consent
     */
    public function grantConsent(Request $request)
    {
        $request->validate([
            'consent_types' => 'required|array',
            'consent_types.*' => 'required|string|in:' . implode(',', array_keys(ConsentRecord::TYPES)),
        ]);

        $user = Auth::user();
        $granted = [];

        foreach ($request->consent_types as $consentType) {
            // Check if already has active consent
            if (!ConsentRecord::hasActiveConsent($user->id, $consentType)) {
                $consent = ConsentRecord::grantConsent($user->id, $consentType, $request);
                $granted[] = $consentType;
            }
        }

        return response()->json([
            'success' => true,
            'message' => 'Consent granted successfully',
            'data' => [
                'granted' => $granted,
            ]
        ]);
    }

    /**
     * Revoke consent
     */
    public function revokeConsent(Request $request)
    {
        $request->validate([
            'consent_type' => 'required|string|in:' . implode(',', array_keys(ConsentRecord::TYPES)),
            'reason' => 'nullable|string|max:500',
        ]);

        $user = Auth::user();
        
        // Data collection consent cannot be revoked while account is active
        if ($request->consent_type === ConsentRecord::TYPE_DATA_COLLECTION) {
            return response()->json([
                'success' => false,
                'message' => 'Data collection consent cannot be revoked while your account is active. Please contact the RHU to delete your account.',
            ], 400);
        }

        $consent = ConsentRecord::where('user_id', $user->id)
            ->where('consent_type', $request->consent_type)
            ->where('is_granted', true)
            ->whereNull('revoked_at')
            ->first();

        if (!$consent) {
            return response()->json([
                'success' => false,
                'message' => 'No active consent found for this type',
            ], 404);
        }

        $consent->revoke($request->reason);

        return response()->json([
            'success' => true,
            'message' => 'Consent revoked successfully',
        ]);
    }

    /**
     * Get PHI access logs for the authenticated patient
     */
    public function getMyAccessLogs(Request $request)
    {
        $user = Auth::user();
        
        $logs = PhiAccessLog::with(['accessor:id,name,role'])
            ->where('patient_id', $user->id)
            ->orderBy('accessed_at', 'desc')
            ->paginate($request->per_page ?? 20);

        return response()->json([
            'success' => true,
            'data' => $logs,
        ]);
    }

    /**
     * Get all PHI access logs (admin only)
     */
    public function getAllAccessLogs(Request $request)
    {
        $query = PhiAccessLog::with(['accessor:id,name,role', 'patient:id,name']);

        // Filters
        if ($request->patient_id) {
            $query->where('patient_id', $request->patient_id);
        }
        if ($request->accessed_by) {
            $query->where('accessed_by', $request->accessed_by);
        }
        if ($request->access_type) {
            $query->where('access_type', $request->access_type);
        }
        if ($request->resource_type) {
            $query->where('resource_type', $request->resource_type);
        }
        if ($request->start_date && $request->end_date) {
            $query->whereBetween('accessed_at', [$request->start_date, $request->end_date]);
        }
        if ($request->emergency_only) {
            $query->where('is_emergency_access', true);
        }

        $logs = $query->orderBy('accessed_at', 'desc')
            ->paginate($request->per_page ?? 50);

        return response()->json([
            'success' => true,
            'data' => $logs,
        ]);
    }

    /**
     * Get access statistics (admin only)
     */
    public function getAccessStatistics(Request $request)
    {
        $startDate = $request->start_date ?? now()->subDays(30);
        $endDate = $request->end_date ?? now();

        $stats = [
            'total_accesses' => PhiAccessLog::whereBetween('accessed_at', [$startDate, $endDate])->count(),
            'emergency_accesses' => PhiAccessLog::whereBetween('accessed_at', [$startDate, $endDate])
                ->where('is_emergency_access', true)->count(),
            'by_access_type' => PhiAccessLog::whereBetween('accessed_at', [$startDate, $endDate])
                ->selectRaw('access_type, COUNT(*) as count')
                ->groupBy('access_type')
                ->pluck('count', 'access_type'),
            'by_resource_type' => PhiAccessLog::whereBetween('accessed_at', [$startDate, $endDate])
                ->selectRaw('resource_type, COUNT(*) as count')
                ->groupBy('resource_type')
                ->pluck('count', 'resource_type'),
            'top_accessors' => PhiAccessLog::whereBetween('accessed_at', [$startDate, $endDate])
                ->with('accessor:id,name,role')
                ->selectRaw('accessed_by, COUNT(*) as count')
                ->groupBy('accessed_by')
                ->orderByDesc('count')
                ->limit(10)
                ->get(),
        ];

        return response()->json([
            'success' => true,
            'data' => $stats,
        ]);
    }

    /**
     * Get the privacy notice text
     */
    private function getPrivacyNoticeText()
    {
        return [
            'title' => 'Privacy Notice - Ka-Agapay Health Service Hub',
            'sections' => [
                [
                    'heading' => 'Data Controller',
                    'content' => 'The Rural Health Units 1 & 2 of Malasiqui, Pangasinan, through the Ka-Agapay Health Service Hub, is the data controller responsible for your personal and health information.',
                ],
                [
                    'heading' => 'Personal Data We Collect',
                    'content' => 'We collect and process the following personal data: Full name, date of birth, address, contact information (phone, email), health records, medical history, prescriptions, laboratory results, appointment history, and health insurance information.',
                ],
                [
                    'heading' => 'Purpose of Data Collection',
                    'content' => 'Your personal data is collected for: Healthcare service delivery, Appointment scheduling and management, Medical record keeping, Health monitoring and follow-up, Compliance with DOH reporting requirements, Public health surveillance and research (anonymized data only).',
                ],
                [
                    'heading' => 'Legal Basis',
                    'content' => 'The collection and processing of your data is based on: Your explicit consent, Performance of healthcare services, Compliance with legal obligations under the Department of Health regulations, Protection of your vital interests in emergency situations.',
                ],
                [
                    'heading' => 'Data Sharing',
                    'content' => 'Your data may be shared with: Healthcare providers within RHU 1 & 2, Referral hospitals (with your consent), Department of Health (for required reporting), PhilHealth (for insurance claims). We do not sell or share your data with third parties for commercial purposes.',
                ],
                [
                    'heading' => 'Data Retention',
                    'content' => 'Medical records are retained for a minimum of 10 years as required by DOH regulations. Appointment history is retained for 5 years. Access logs are retained for 3 years.',
                ],
                [
                    'heading' => 'Your Rights',
                    'content' => 'Under the Data Privacy Act of 2012 (RA 10173), you have the right to: Be informed about how your data is used, Access your personal data, Correct inaccurate information, Object to certain processing activities, Erase or block your data (subject to legal requirements), Data portability, Lodge complaints with the National Privacy Commission.',
                ],
                [
                    'heading' => 'Security Measures',
                    'content' => 'We implement appropriate technical and organizational security measures to protect your personal data against unauthorized access, alteration, disclosure, or destruction.',
                ],
                [
                    'heading' => 'Contact Information',
                    'content' => 'For privacy concerns or to exercise your rights, contact: Data Protection Officer, RHU 1 & 2 Malasiqui, Pangasinan. Phone: (075) 522-6095/6096',
                ],
            ],
        ];
    }
}
