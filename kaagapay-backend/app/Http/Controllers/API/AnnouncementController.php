<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Announcement;
use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class AnnouncementController extends Controller
{
    /**
     * Get all published announcements.
     */
    public function index(Request $request)
    {
        $user = $request->user();

        $query = Announcement::with('creator:id,name');

        // For regular users, show only published announcements
        if (!$user || $user->isUser()) {
            $query->published();
        } else {
            // For staff, show based on filters
            if ($request->has('status')) {
                $query->where('status', $request->status);
            }

            // Created by current user
            if ($request->boolean('my_announcements')) {
                $query->where('created_by', $user->id);
            }
        }

        // Filter by RHU
        if ($request->has('rhu')) {
            $query->byRhu($request->rhu);
        } elseif ($user && $user->rhu_assigned) {
            $query->byRhu($user->rhu_assigned);
        }

        // Filter by type
        if ($request->has('type')) {
            $query->where('type', $request->type);
        }

        // Filter by priority
        if ($request->has('priority')) {
            $query->where('priority', $request->priority);
        }

        // Get pinned first, then by date
        $announcements = $query
            ->orderBy('is_pinned', 'desc')
            ->orderBy('priority', 'desc')
            ->orderBy('published_at', 'desc')
            ->paginate(15);

        return response()->json($announcements);
    }

    /**
     * Get featured announcements (for homepage).
     */
    public function featured(Request $request)
    {
        $rhu = $request->input('rhu');

        $announcements = Announcement::published()
            ->featured()
            ->byRhu($rhu)
            ->orderBy('published_at', 'desc')
            ->limit(5)
            ->get();

        return response()->json([
            'announcements' => $announcements,
        ]);
    }

    /**
     * Create a new announcement.
     */
    public function store(Request $request)
    {
        $user = $request->user();

        if (!$user->isStaff()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $validator = Validator::make($request->all(), [
            'title' => 'required|string|max:255',
            'content' => 'required|string|max:10000',
            'summary' => 'nullable|string|max:300',
            'type' => 'required|in:advisory,reminder,alert,news,policy,health_tip',
            'priority' => 'nullable|in:low,normal,high,urgent',
            'rhu_assigned' => 'nullable|string|in:RHU1,RHU2',
            'target_audience' => 'nullable|in:all,patients,senior_citizens,children,pregnant,health_workers,program_specific',
            'target_program' => 'nullable|string|max:100',
            'target_barangays' => 'nullable|array',
            'expires_at' => 'nullable|date|after:now',
            'is_pinned' => 'boolean',
            'is_featured' => 'boolean',
            'send_push_notification' => 'boolean',
            'send_sms' => 'boolean',
            'image_url' => 'nullable|url|max:500',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $data = $validator->validated();
        $data['created_by'] = $user->id;
        $data['status'] = Announcement::STATUS_DRAFT;

        $announcement = Announcement::create($data);

        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'Created',
            'description' => "Created announcement: {$announcement->title}",
            'model_type' => 'Announcement',
            'model_id' => $announcement->id,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'message' => 'Announcement created successfully',
            'announcement' => $announcement,
        ], 201);
    }

    /**
     * Get a specific announcement.
     */
    public function show(Request $request, $id)
    {
        $user = $request->user();

        $announcement = Announcement::with(['creator:id,name', 'approver:id,name'])
            ->findOrFail($id);

        // For regular users, only show published announcements
        if (!$user || $user->isUser()) {
            if ($announcement->status !== Announcement::STATUS_PUBLISHED) {
                return response()->json(['message' => 'Announcement not found'], 404);
            }

            // Increment view count
            $announcement->incrementViews();
        }

        return response()->json([
            'announcement' => $announcement,
        ]);
    }

    /**
     * Update announcement.
     */
    public function update(Request $request, $id)
    {
        $user = $request->user();

        $announcement = Announcement::findOrFail($id);

        // Only creator or admin can update
        if ($announcement->created_by !== $user->id && !$user->isAdmin()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        // Can't edit published announcements (archive and create new)
        if ($announcement->status === Announcement::STATUS_PUBLISHED && !$user->isAdmin()) {
            return response()->json([
                'message' => 'Published announcements cannot be edited. Please archive and create a new one.',
            ], 400);
        }

        $validator = Validator::make($request->all(), [
            'title' => 'sometimes|string|max:255',
            'content' => 'sometimes|string|max:10000',
            'summary' => 'nullable|string|max:300',
            'type' => 'sometimes|in:advisory,reminder,alert,news,policy,health_tip',
            'priority' => 'nullable|in:low,normal,high,urgent',
            'rhu_assigned' => 'nullable|string|in:RHU1,RHU2',
            'target_audience' => 'nullable|in:all,patients,senior_citizens,children,pregnant,health_workers,program_specific',
            'target_program' => 'nullable|string|max:100',
            'target_barangays' => 'nullable|array',
            'expires_at' => 'nullable|date|after:now',
            'is_pinned' => 'boolean',
            'is_featured' => 'boolean',
            'send_push_notification' => 'boolean',
            'send_sms' => 'boolean',
            'image_url' => 'nullable|url|max:500',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $announcement->update($validator->validated());

        return response()->json([
            'message' => 'Announcement updated successfully',
            'announcement' => $announcement->fresh(),
        ]);
    }

    /**
     * Submit announcement for approval.
     */
    public function submitForApproval(Request $request, $id)
    {
        $user = $request->user();

        $announcement = Announcement::findOrFail($id);

        if ($announcement->created_by !== $user->id && !$user->isAdmin()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        if ($announcement->status !== Announcement::STATUS_DRAFT) {
            return response()->json([
                'message' => 'Only draft announcements can be submitted for approval',
            ], 400);
        }

        $announcement->submitForApproval();

        return response()->json([
            'message' => 'Announcement submitted for approval',
            'announcement' => $announcement->fresh(),
        ]);
    }

    /**
     * Approve announcement (admin only).
     */
    public function approve(Request $request, $id)
    {
        $user = $request->user();

        if (!$user->isAdmin()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $announcement = Announcement::findOrFail($id);

        if ($announcement->status !== Announcement::STATUS_PENDING_APPROVAL) {
            return response()->json([
                'message' => 'This announcement is not pending approval',
            ], 400);
        }

        $announcement->approve($user);

        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'Approved',
            'description' => "Approved announcement: {$announcement->title}",
            'model_type' => 'Announcement',
            'model_id' => $announcement->id,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'message' => 'Announcement approved',
            'announcement' => $announcement->fresh(),
        ]);
    }

    /**
     * Reject announcement (admin only).
     */
    public function reject(Request $request, $id)
    {
        $user = $request->user();

        if (!$user->isAdmin()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $announcement = Announcement::findOrFail($id);

        $validator = Validator::make($request->all(), [
            'reason' => 'required|string|max:500',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $announcement->reject($user, $request->reason);

        return response()->json([
            'message' => 'Announcement rejected',
            'announcement' => $announcement->fresh(),
        ]);
    }

    /**
     * Publish announcement.
     */
    public function publish(Request $request, $id)
    {
        $user = $request->user();

        if (!$user->isAdmin()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $announcement = Announcement::findOrFail($id);

        if (!in_array($announcement->status, [Announcement::STATUS_APPROVED, Announcement::STATUS_DRAFT])) {
            return response()->json([
                'message' => 'This announcement cannot be published',
            ], 400);
        }

        $announcement->publish();

        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'Published',
            'description' => "Published announcement: {$announcement->title}",
            'model_type' => 'Announcement',
            'model_id' => $announcement->id,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'message' => 'Announcement published',
            'announcement' => $announcement->fresh(),
        ]);
    }

    /**
     * Archive announcement.
     */
    public function archive(Request $request, $id)
    {
        $user = $request->user();

        $announcement = Announcement::findOrFail($id);

        if ($announcement->created_by !== $user->id && !$user->isAdmin()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $announcement->archive();

        return response()->json([
            'message' => 'Announcement archived',
            'announcement' => $announcement->fresh(),
        ]);
    }

    /**
     * Delete announcement (admin only).
     */
    public function destroy(Request $request, $id)
    {
        $user = $request->user();

        if (!$user->isAdmin()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $announcement = Announcement::findOrFail($id);

        $title = $announcement->title;
        $announcement->delete();

        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'Deleted',
            'description' => "Deleted announcement: {$title}",
            'model_type' => 'Announcement',
            'model_id' => $id,
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'message' => 'Announcement deleted',
        ]);
    }

    /**
     * Get pending approvals (admin only).
     */
    public function pendingApprovals(Request $request)
    {
        $user = $request->user();

        if (!$user->isAdmin()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $announcements = Announcement::where('status', Announcement::STATUS_PENDING_APPROVAL)
            ->with('creator:id,name')
            ->orderBy('created_at', 'asc')
            ->get();

        return response()->json([
            'announcements' => $announcements,
        ]);
    }

    /**
     * Upload image for announcement.
     */
    public function uploadImage(Request $request)
    {
        $user = $request->user();

        if (!$user->isStaff()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $validator = Validator::make($request->all(), [
            'image' => 'required|image|mimes:jpeg,png,jpg,gif|max:5120', // 5MB
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $path = $request->file('image')->store('announcement-images', 'public');
        $url = asset('storage/' . $path);

        return response()->json([
            'message' => 'Image uploaded successfully',
            'url' => $url,
            'path' => $path,
        ]);
    }

    /**
     * Get announcement statistics.
     */
    public function statistics(Request $request)
    {
        $user = $request->user();

        if (!$user->isStaff()) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $rhu = $request->input('rhu', $user->rhu_assigned);

        $query = Announcement::query();
        if ($rhu) {
            $query->byRhu($rhu);
        }

        $stats = [
            'total' => $query->count(),
            'published' => (clone $query)->where('status', Announcement::STATUS_PUBLISHED)->count(),
            'pending_approval' => (clone $query)->where('status', Announcement::STATUS_PENDING_APPROVAL)->count(),
            'drafts' => (clone $query)->where('status', Announcement::STATUS_DRAFT)->count(),
            'archived' => (clone $query)->where('status', Announcement::STATUS_ARCHIVED)->count(),
            'total_views' => (clone $query)->sum('views_count'),
            'by_type' => (clone $query)
                ->where('status', Announcement::STATUS_PUBLISHED)
                ->selectRaw('type, COUNT(*) as count')
                ->groupBy('type')
                ->pluck('count', 'type'),
        ];

        return response()->json($stats);
    }
}
