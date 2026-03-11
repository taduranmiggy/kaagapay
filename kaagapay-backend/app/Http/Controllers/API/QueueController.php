<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Queue;
use App\Services\AIPrioritizationService;
use Illuminate\Http\Request;

class QueueController extends Controller
{
    protected $aiPrioritization;

    public function __construct(AIPrioritizationService $aiPrioritization)
    {
        $this->aiPrioritization = $aiPrioritization;
    }

    /**
     * Get queue for a specific RHU (sorted by priority)
     */
    public function index(Request $request)
    {
        $validated = $request->validate([
            'rhu_assigned' => 'required|in:RHU1,RHU2',
        ]);

        $queues = Queue::where('rhu_assigned', $validated['rhu_assigned'])
            ->where('status', '!=', Queue::STATUS_CANCELLED)
            ->with('appointment.user')
            ->orderBy('priority_score', 'desc')
            ->orderBy('created_at', 'asc')
            ->get();

        return response()->json([
            'queues' => $queues,
            'total_waiting' => $queues->where('status', Queue::STATUS_WAITING)->count(),
            'total_serving' => $queues->where('status', Queue::STATUS_SERVING)->count(),
        ]);
    }

    /**
     * Create queue entry with AI priority scoring
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'appointment_id' => 'nullable|exists:appointments,id',
            'rhu_assigned' => 'required|in:RHU1,RHU2',
            'age' => 'required|integer|min:0|max:150',
            'chief_complaint' => 'required|string|max:500',
            'vital_signs' => 'nullable|array',
            'vital_signs.blood_pressure_systolic' => 'nullable|integer|min:0|max:300',
            'vital_signs.blood_pressure_diastolic' => 'nullable|integer|min:0|max:200',
            'vital_signs.temperature' => 'nullable|numeric|min:30|max:45',
            'vital_signs.heart_rate' => 'nullable|integer|min:0|max:300',
            'vital_signs.oxygen_saturation' => 'nullable|integer|min:0|max:100',
            'medical_history' => 'nullable|array',
            'is_emergency' => 'boolean',
            'is_pwd' => 'boolean',
            'is_senior' => 'boolean',
            'is_pregnant' => 'boolean',
        ]);

        // Get next queue number
        $today = now()->format('Y-m-d');
        $count = Queue::where('rhu_assigned', $validated['rhu_assigned'])
            ->whereDate('created_at', $today)
            ->count();

        $queueNumber = $validated['rhu_assigned'][3] . '-' . str_pad($count + 1, 3, '0', STR_PAD_LEFT);

        // Create queue entry
        $queue = Queue::create([
            'appointment_id' => $validated['appointment_id'] ?? null,
            'queue_number' => $queueNumber,
            'rhu_assigned' => $validated['rhu_assigned'],
            'age' => $validated['age'],
            'chief_complaint' => $validated['chief_complaint'],
            'vital_signs' => $validated['vital_signs'] ?? null,
            'medical_history' => $validated['medical_history'] ?? null,
            'is_emergency' => $validated['is_emergency'] ?? false,
            'is_pwd' => $validated['is_pwd'] ?? false,
            'is_senior' => $validated['is_senior'] ?? false,
            'is_pregnant' => $validated['is_pregnant'] ?? false,
            'status' => Queue::STATUS_WAITING,
            'priority_score' => 50, // Default, will be recalculated
        ]);

        // Calculate AI priority score
        $priorityScore = $this->aiPrioritization->calculatePriorityScore($queue);
        $aiRecommendation = $this->aiPrioritization->generateRecommendation($queue);

        $queue->update([
            'priority_score' => $priorityScore,
            'ai_recommendation' => $aiRecommendation,
            'triage_completed_at' => now(),
        ]);

        // Reorder queue based on priority
        $this->aiPrioritization->reorderQueue($validated['rhu_assigned']);

        return response()->json([
            'message' => 'Added to queue successfully',
            'queue' => $queue->fresh(),
            'priority_category' => $this->getPriorityCategory($priorityScore),
        ], 201);
    }

    /**
     * Update queue status (Staff only)
     */
    public function updateStatus(Queue $queue, Request $request)
    {
        if (!$request->user()->isStaff()) {
            return response()->json(['message' => 'Only staff can update queue status'], 403);
        }

        $validated = $request->validate([
            'status' => 'required|in:waiting,serving,completed,cancelled',
        ]);

        $queue->update([
            'status' => $validated['status'],
            'service_start_time' => $validated['status'] === Queue::STATUS_SERVING ? now() : $queue->service_start_time,
            'service_end_time' => $validated['status'] === Queue::STATUS_COMPLETED ? now() : null,
        ]);

        return response()->json([
            'message' => 'Queue status updated',
            'queue' => $queue,
        ]);
    }

    /**
     * Get next queue number
     */
    public function getNextQueueNumber(Request $request)
    {
        $validated = $request->validate([
            'rhu_assigned' => 'required|in:RHU1,RHU2',
            'service_type' => 'required|string',
        ]);

        $today = now()->format('Y-m-d');
        $count = Queue::where('rhu_assigned', $validated['rhu_assigned'])
            ->whereDate('created_at', $today)
            ->count();

        $queueNumber = $validated['rhu_assigned'][3] . '-' . str_pad($count + 1, 3, '0', STR_PAD_LEFT);

        return response()->json([
            'queue_number' => $queueNumber,
        ]);
    }

    /**
     * Get priority category label
     */
    private function getPriorityCategory($score)
    {
        if ($score >= 90) return 'URGENT';
        if ($score >= 75) return 'HIGH';
        if ($score >= 60) return 'MODERATE';
        if ($score >= 40) return 'STANDARD';
        return 'ROUTINE';
    }
}
