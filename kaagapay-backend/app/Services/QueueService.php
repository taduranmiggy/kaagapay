<?php

namespace App\Services;

use App\Models\Queue;
use App\Models\Appointment;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class QueueService
{
    protected NotificationService $notificationService;

    public function __construct(NotificationService $notificationService)
    {
        $this->notificationService = $notificationService;
    }

    /**
     * Add patient to queue.
     */
    public function addToQueue(User $patient, int $rhu, ?int $appointmentId = null, string $priority = 'regular'): Queue
    {
        // Get current max queue number for today
        $maxNumber = Queue::where('rhu_assigned', $rhu)
            ->whereDate('created_at', now())
            ->max('queue_number') ?? 0;

        $queue = Queue::create([
            'patient_id' => $patient->id,
            'appointment_id' => $appointmentId,
            'rhu_assigned' => $rhu,
            'queue_number' => $maxNumber + 1,
            'priority' => $priority,
            'status' => 'waiting',
            'check_in_time' => now(),
        ]);

        // Calculate estimated wait time
        $estimatedWait = $this->calculateEstimatedWaitTime($queue);
        $queue->update(['estimated_wait_minutes' => $estimatedWait]);

        // Send notification
        $this->notificationService->sendQueueUpdate($patient, $queue->queue_number, 'waiting');

        return $queue;
    }

    /**
     * Check in patient for appointment.
     */
    public function checkInAppointment(Appointment $appointment): Queue
    {
        // Check if already in queue
        $existing = Queue::where('appointment_id', $appointment->id)
            ->whereDate('created_at', now())
            ->first();

        if ($existing) {
            return $existing;
        }

        // Check for priority (seniors, PWD, pregnant)
        $priority = $this->determinePriority($appointment->patient);

        return $this->addToQueue(
            $appointment->patient,
            $appointment->rhu_assigned,
            $appointment->id,
            $priority
        );
    }

    /**
     * Call next patient in queue.
     */
    public function callNext(int $rhu): ?Queue
    {
        $next = Queue::where('rhu_assigned', $rhu)
            ->where('status', 'waiting')
            ->whereDate('created_at', now())
            ->orderByRaw("CASE priority WHEN 'emergency' THEN 1 WHEN 'priority' THEN 2 WHEN 'regular' THEN 3 END")
            ->orderBy('queue_number')
            ->first();

        if ($next) {
            $next->update([
                'status' => 'serving',
                'served_at' => now(),
            ]);

            // Notify the patient
            if ($next->patient) {
                $this->notificationService->sendQueueUpdate($next->patient, $next->queue_number, 'serving');
            }

            // Notify next in line
            $this->notifyNextInLine($rhu);
        }

        return $next;
    }

    /**
     * Mark current patient as completed.
     */
    public function complete(Queue $queue, ?int $consultationId = null): Queue
    {
        $queue->update([
            'status' => 'completed',
            'completed_at' => now(),
            'consultation_id' => $consultationId,
        ]);

        // Calculate actual wait time
        if ($queue->check_in_time && $queue->served_at) {
            $actualWait = $queue->check_in_time->diffInMinutes($queue->served_at);
            $queue->update(['actual_wait_minutes' => $actualWait]);
        }

        // Notify patient
        if ($queue->patient) {
            $this->notificationService->sendQueueUpdate($queue->patient, $queue->queue_number, 'completed');
        }

        return $queue->fresh();
    }

    /**
     * Skip a patient in the queue.
     */
    public function skip(Queue $queue, ?string $reason = null): Queue
    {
        $queue->update([
            'status' => 'skipped',
            'notes' => $reason,
        ]);

        // Notify patient
        if ($queue->patient) {
            $this->notificationService->sendQueueUpdate($queue->patient, $queue->queue_number, 'skipped');
        }

        return $queue->fresh();
    }

    /**
     * Return skipped patient to queue.
     */
    public function returnToQueue(Queue $queue): Queue
    {
        if ($queue->status !== 'skipped') {
            throw new \Exception('Only skipped patients can be returned to queue');
        }

        $queue->update([
            'status' => 'waiting',
            'notes' => ($queue->notes ?? '') . ' [Returned to queue]',
        ]);

        return $queue->fresh();
    }

    /**
     * Get current queue for an RHU.
     */
    public function getCurrentQueue(int $rhu): array
    {
        $today = now()->toDateString();

        $waiting = Queue::with('patient:id,name')
            ->where('rhu_assigned', $rhu)
            ->where('status', 'waiting')
            ->whereDate('created_at', $today)
            ->orderByRaw("CASE priority WHEN 'emergency' THEN 1 WHEN 'priority' THEN 2 WHEN 'regular' THEN 3 END")
            ->orderBy('queue_number')
            ->get();

        $serving = Queue::with('patient:id,name')
            ->where('rhu_assigned', $rhu)
            ->where('status', 'serving')
            ->whereDate('created_at', $today)
            ->first();

        return [
            'current' => $serving,
            'waiting' => $waiting,
            'total_waiting' => $waiting->count(),
            'estimated_wait' => $this->getAverageWaitTime($rhu),
        ];
    }

    /**
     * Get patient's position in queue.
     */
    public function getPosition(Queue $queue): int
    {
        if ($queue->status !== 'waiting') {
            return 0;
        }

        return Queue::where('rhu_assigned', $queue->rhu_assigned)
            ->where('status', 'waiting')
            ->whereDate('created_at', now())
            ->where(function($q) use ($queue) {
                $q->where(function($q2) use ($queue) {
                    // Higher priority comes first
                    $priorities = ['emergency' => 1, 'priority' => 2, 'regular' => 3];
                    $currentPriority = $priorities[$queue->priority] ?? 3;
                    
                    $q2->whereRaw("CASE priority WHEN 'emergency' THEN 1 WHEN 'priority' THEN 2 WHEN 'regular' THEN 3 END < ?", [$currentPriority]);
                })->orWhere(function($q2) use ($queue) {
                    // Same priority, lower queue number
                    $q2->where('priority', $queue->priority)
                       ->where('queue_number', '<', $queue->queue_number);
                });
            })
            ->count() + 1;
    }

    /**
     * Calculate estimated wait time for a queue item.
     */
    public function calculateEstimatedWaitTime(Queue $queue): int
    {
        $position = $this->getPosition($queue);
        $averageServiceTime = $this->getAverageServiceTime($queue->rhu_assigned);
        
        return $position * $averageServiceTime;
    }

    /**
     * Get average service time (minutes per consultation).
     */
    public function getAverageServiceTime(int $rhu, int $days = 7): int
    {
        $avgMinutes = Queue::where('rhu_assigned', $rhu)
            ->where('status', 'completed')
            ->where('created_at', '>=', now()->subDays($days))
            ->whereNotNull('served_at')
            ->whereNotNull('completed_at')
            ->selectRaw('AVG(TIMESTAMPDIFF(MINUTE, served_at, completed_at)) as avg_time')
            ->value('avg_time');

        return max((int) round($avgMinutes ?? 10), 5); // Minimum 5 minutes
    }

    /**
     * Get average wait time.
     */
    public function getAverageWaitTime(int $rhu, int $days = 7): int
    {
        $avgMinutes = Queue::where('rhu_assigned', $rhu)
            ->where('status', 'completed')
            ->where('created_at', '>=', now()->subDays($days))
            ->whereNotNull('check_in_time')
            ->whereNotNull('served_at')
            ->selectRaw('AVG(TIMESTAMPDIFF(MINUTE, check_in_time, served_at)) as avg_time')
            ->value('avg_time');

        return (int) round($avgMinutes ?? 15);
    }

    /**
     * Determine patient priority.
     */
    protected function determinePriority(User $patient): string
    {
        // Check if senior citizen, PWD, or pregnant
        $profile = $patient->patientProfile;
        
        if ($profile) {
            if ($profile->senior_citizen || $profile->pwd) {
                return 'priority';
            }
        }

        // Check for active pregnancy
        $hasActivePregnancy = $patient->prenatalRecords()
            ->where('status', 'active')
            ->exists();

        if ($hasActivePregnancy) {
            return 'priority';
        }

        return 'regular';
    }

    /**
     * Notify next in line that they're almost up.
     */
    protected function notifyNextInLine(int $rhu): void
    {
        $nextTwo = Queue::with('patient')
            ->where('rhu_assigned', $rhu)
            ->where('status', 'waiting')
            ->whereDate('created_at', now())
            ->orderByRaw("CASE priority WHEN 'emergency' THEN 1 WHEN 'priority' THEN 2 WHEN 'regular' THEN 3 END")
            ->orderBy('queue_number')
            ->take(2)
            ->get();

        foreach ($nextTwo as $index => $queue) {
            if ($queue->patient) {
                $position = $index + 1;
                $this->notificationService->sendQueueUpdate(
                    $queue->patient,
                    $queue->queue_number,
                    $position === 1 ? 'next' : 'waiting'
                );
            }
        }
    }

    /**
     * Reset queue for a new day.
     */
    public function resetDailyQueue(int $rhu): void
    {
        // Auto-complete or cancel yesterday's remaining queue
        Queue::where('rhu_assigned', $rhu)
            ->whereDate('created_at', now()->subDay())
            ->whereIn('status', ['waiting', 'serving'])
            ->update(['status' => 'cancelled', 'notes' => 'Auto-cancelled: Day ended']);
    }

    /**
     * Get queue statistics for an RHU.
     */
    public function getStatistics(int $rhu): array
    {
        $today = now()->toDateString();

        $todayQuery = Queue::where('rhu_assigned', $rhu)
            ->whereDate('created_at', $today);

        return [
            'today' => [
                'total' => $todayQuery->clone()->count(),
                'waiting' => $todayQuery->clone()->where('status', 'waiting')->count(),
                'serving' => $todayQuery->clone()->where('status', 'serving')->count(),
                'completed' => $todayQuery->clone()->where('status', 'completed')->count(),
                'skipped' => $todayQuery->clone()->where('status', 'skipped')->count(),
            ],
            'priority_breakdown' => [
                'emergency' => $todayQuery->clone()->where('priority', 'emergency')->count(),
                'priority' => $todayQuery->clone()->where('priority', 'priority')->count(),
                'regular' => $todayQuery->clone()->where('priority', 'regular')->count(),
            ],
            'average_wait_time' => $this->getAverageWaitTime($rhu),
            'average_service_time' => $this->getAverageServiceTime($rhu),
        ];
    }
}
