<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ScreeningResult extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'email',
        'phone_number',
        'has_symptoms',
        'symptom_list',
        'recent_travel',
        'close_contact',
        'chronic_conditions',
        'chronic_conditions_list',
        'age',
        'gender',
        'is_pregnant',
        'is_senior',
        'is_pwd',
        'risk_level',
        'recommendation',
        'cleared_for_registration',
        'screened_at',
    ];

    protected $casts = [
        'has_symptoms' => 'boolean',
        'recent_travel' => 'boolean',
        'close_contact' => 'boolean',
        'chronic_conditions' => 'boolean',
        'chronic_conditions_list' => 'array',
        'is_pregnant' => 'boolean',
        'is_senior' => 'boolean',
        'is_pwd' => 'boolean',
        'cleared_for_registration' => 'boolean',
        'screened_at' => 'datetime',
    ];

    /**
     * Get the user that owns the screening result.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Calculate risk level based on screening answers
     */
    public static function calculateRiskLevel(array $data): string
    {
        $riskScore = 0;

        // Immediate high risk indicators
        if ($data['has_symptoms'] ?? false) {
            $symptoms = strtolower($data['symptom_list'] ?? '');
            $urgentSymptoms = ['chest pain', 'difficulty breathing', 'severe headache', 'confusion', 'unconscious'];
            
            foreach ($urgentSymptoms as $symptom) {
                if (str_contains($symptoms, $symptom)) {
                    return 'urgent';
                }
            }
            
            $riskScore += 20;
        }

        if ($data['close_contact'] ?? false) {
            $riskScore += 15;
        }

        if ($data['recent_travel'] ?? false) {
            $riskScore += 10;
        }

        // Vulnerable populations
        if ($data['is_senior'] ?? false) {
            $riskScore += 10;
        }

        if ($data['is_pregnant'] ?? false) {
            $riskScore += 8;
        }

        if ($data['is_pwd'] ?? false) {
            $riskScore += 8;
        }

        if ($data['chronic_conditions'] ?? false) {
            $conditions = $data['chronic_conditions_list'] ?? [];
            $highRiskConditions = ['diabetes', 'hypertension', 'heart_disease', 'cancer', 'kidney_disease'];
            
            foreach ($conditions as $condition) {
                if (in_array($condition, $highRiskConditions)) {
                    $riskScore += 5;
                }
            }
        }

        // Determine risk level
        if ($riskScore >= 30) {
            return 'high';
        } elseif ($riskScore >= 15) {
            return 'medium';
        }

        return 'low';
    }

    /**
     * Generate recommendation based on risk level
     */
    public static function generateRecommendation(string $riskLevel, array $data): string
    {
        return match($riskLevel) {
            'urgent' => 'URGENT: Please proceed to the emergency room immediately or call 911. Your symptoms require immediate medical attention.',
            'high' => 'High risk detected. We strongly recommend visiting the RHU for in-person evaluation as soon as possible. Please call ahead before your visit.',
            'medium' => 'Moderate risk detected. Please schedule an appointment with the RHU for proper assessment. Monitor your symptoms closely.',
            'low' => 'Low risk detected. You may proceed with registration. Please practice proper health protocols and report any symptoms immediately.',
            default => 'Please proceed with registration.',
        };
    }
}
