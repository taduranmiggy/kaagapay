<?php

namespace App\Services;

use App\Models\Queue;

class AIPrioritizationService
{
    /**
     * Calculate AI-based priority score for a queue entry
     * Score range: 0-100 (higher = more urgent)
     * 
     * Based on diagram 6.2: AI Queue Prioritization Engine
     * Uses demographics & medical data from D4 Registration Records
     */
    public function calculatePriorityScore(Queue $queue): int
    {
        $score = 50; // Base score
        
        // EMERGENCY CASES - Highest Priority
        if ($queue->is_emergency) {
            return 100; // Immediate attention
        }
        
        // AGE-BASED PRIORITY (based on Philippine health priorities)
        if ($queue->age) {
            if ($queue->age >= 60 || $queue->age <= 5) {
                $score += 20; // Senior citizens and infants
            } elseif ($queue->age <= 12) {
                $score += 15; // Children
            } elseif ($queue->age >= 50) {
                $score += 10; // Middle-aged
            }
        }
        
        // SPECIAL POPULATIONS (RA 7277, RA 9994, RA 11210)
        if ($queue->is_pwd) {
            $score += 15; // PWD priority lane
        }
        if ($queue->is_senior) {
            $score += 15; // Senior citizen priority
        }
        if ($queue->is_pregnant) {
            $score += 20; // Pregnant women priority
        }
        
        // CHIEF COMPLAINT ANALYSIS
        if ($queue->chief_complaint) {
            $urgentSymptoms = [
                'chest pain', 'difficulty breathing', 'severe bleeding',
                'unconscious', 'seizure', 'stroke', 'heart attack',
                'severe pain', 'high fever', 'difficulty in breathing'
            ];
            
            $complaint = strtolower($queue->chief_complaint);
            foreach ($urgentSymptoms as $symptom) {
                if (str_contains($complaint, $symptom)) {
                    $score += 25;
                    break;
                }
            }
            
            $moderateSymptoms = [
                'fever', 'cough', 'headache', 'vomiting', 'diarrhea',
                'abdominal pain', 'wound', 'injury'
            ];
            
            foreach ($moderateSymptoms as $symptom) {
                if (str_contains($complaint, $symptom)) {
                    $score += 10;
                    break;
                }
            }
        }
        
        // VITAL SIGNS ANALYSIS
        if ($queue->vital_signs) {
            $vitals = is_array($queue->vital_signs) 
                ? $queue->vital_signs 
                : json_decode($queue->vital_signs, true);
            
            // Blood Pressure
            if (isset($vitals['systolic']) && isset($vitals['diastolic'])) {
                if ($vitals['systolic'] >= 180 || $vitals['systolic'] <= 90 ||
                    $vitals['diastolic'] >= 110 || $vitals['diastolic'] <= 60) {
                    $score += 15; // Hypertensive crisis or hypotension
                }
            }
            
            // Temperature
            if (isset($vitals['temperature'])) {
                if ($vitals['temperature'] >= 39 || $vitals['temperature'] <= 35) {
                    $score += 15; // High fever or hypothermia
                }
            }
            
            // Heart Rate
            if (isset($vitals['heart_rate'])) {
                if ($vitals['heart_rate'] >= 120 || $vitals['heart_rate'] <= 50) {
                    $score += 10; // Tachycardia or bradycardia
                }
            }
            
            // Oxygen Saturation
            if (isset($vitals['oxygen_saturation'])) {
                if ($vitals['oxygen_saturation'] < 90) {
                    $score += 20; // Hypoxia
                }
            }
        }
        
        // MEDICAL HISTORY ANALYSIS
        if ($queue->medical_history) {
            $history = is_array($queue->medical_history) 
                ? $queue->medical_history 
                : json_decode($queue->medical_history, true);
            
            $highRiskConditions = [
                'diabetes', 'hypertension', 'heart disease', 'asthma',
                'cancer', 'kidney disease', 'liver disease', 'copd'
            ];
            
            if (isset($history['conditions'])) {
                $conditions = is_array($history['conditions']) 
                    ? $history['conditions'] 
                    : explode(',', strtolower($history['conditions']));
                
                foreach ($highRiskConditions as $condition) {
                    foreach ($conditions as $patientCondition) {
                        if (str_contains(strtolower($patientCondition), $condition)) {
                            $score += 10;
                            break 2;
                        }
                    }
                }
            }
        }
        
        // WAITING TIME ADJUSTMENT (prevent starvation)
        $waitingMinutes = $queue->created_at->diffInMinutes(now());
        if ($waitingMinutes > 120) {
            $score += 15; // Waited over 2 hours
        } elseif ($waitingMinutes > 60) {
            $score += 10; // Waited over 1 hour
        } elseif ($waitingMinutes > 30) {
            $score += 5; // Waited over 30 minutes
        }
        
        // Cap score at 100
        return min($score, 100);
    }
    
    /**
     * Generate AI recommendation based on the queue data
     */
    public function generateRecommendation(Queue $queue): string
    {
        $score = $queue->priority_score ?? $this->calculatePriorityScore($queue);
        
        if ($score >= 90) {
            return "URGENT: Immediate medical attention required. Fast-track to doctor.";
        } elseif ($score >= 75) {
            return "HIGH PRIORITY: Patient requires prompt medical attention. Minimal wait time recommended.";
        } elseif ($score >= 60) {
            return "MODERATE PRIORITY: Patient should be seen within 30-60 minutes.";
        } elseif ($score >= 40) {
            return "STANDARD PRIORITY: Patient can wait in regular queue. Estimated wait time based on queue length.";
        } else {
            return "ROUTINE: Non-urgent consultation. Patient can be scheduled for next available slot.";
        }
    }
    
    /**
     * Reorder queue based on priority scores
     */
    public function reorderQueue(string $rhu): void
    {
        $queues = Queue::where('rhu_assigned', $rhu)
            ->where('status', Queue::STATUS_WAITING)
            ->orderBy('priority_score', 'desc')
            ->orderBy('created_at', 'asc')
            ->get();
        
        $position = 1;
        foreach ($queues as $queue) {
            $queue->update(['position' => $position++]);
        }
    }
}
