<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Notification;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    /**
     * Get all notifications for the authenticated user
     */
    public function index(Request $request)
    {
        $user = $request->user();
        $perPage = $request->input('per_page', 20);
        $category = $request->input('category');
        $unreadOnly = $request->boolean('unread_only', false);

        $query = $user->notifications();

        if ($category) {
            $query->where('category', $category);
        }

        if ($unreadOnly) {
            $query->unread();
        }

        $notifications = $query->paginate($perPage);

        return response()->json([
            'data' => $notifications,
            'unread_count' => $user->unreadNotificationsCount(),
        ]);
    }

    /**
     * Get unread notification count
     */
    public function unreadCount(Request $request)
    {
        $user = $request->user();
        
        return response()->json([
            'count' => $user->unreadNotificationsCount(),
            'by_category' => [
                'appointments' => $user->notifications()->unread()->category(Notification::CATEGORY_APPOINTMENTS)->count(),
                'queue' => $user->notifications()->unread()->category(Notification::CATEGORY_QUEUE)->count(),
                'events' => $user->notifications()->unread()->category(Notification::CATEGORY_EVENTS)->count(),
                'system' => $user->notifications()->unread()->category(Notification::CATEGORY_SYSTEM)->count(),
            ],
        ]);
    }

    /**
     * Get recent notifications (for dropdown)
     */
    public function recent(Request $request)
    {
        $user = $request->user();
        $limit = min($request->input('limit', 10), 20);

        $notifications = $user->notifications()
            ->with('user:id,name')
            ->take($limit)
            ->get();

        return response()->json([
            'data' => $notifications,
            'unread_count' => $user->unreadNotificationsCount(),
        ]);
    }

    /**
     * Mark a notification as read
     */
    public function markAsRead(Request $request, Notification $notification)
    {
        // Ensure user owns this notification
        if ($notification->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $notification->markAsRead();

        return response()->json([
            'message' => 'Notification marked as read',
            'notification' => $notification->fresh(),
        ]);
    }

    /**
     * Mark all notifications as read
     */
    public function markAllAsRead(Request $request)
    {
        $user = $request->user();
        $category = $request->input('category');

        $query = $user->notifications()->unread();

        if ($category) {
            $query->where('category', $category);
        }

        $count = $query->update(['read_at' => now()]);

        return response()->json([
            'message' => "{$count} notifications marked as read",
            'marked_count' => $count,
        ]);
    }

    /**
     * Delete a notification
     */
    public function destroy(Request $request, Notification $notification)
    {
        // Ensure user owns this notification
        if ($notification->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $notification->delete();

        return response()->json([
            'message' => 'Notification deleted',
        ]);
    }

    /**
     * Delete all read notifications
     */
    public function clearRead(Request $request)
    {
        $user = $request->user();
        
        $count = $user->notifications()->read()->delete();

        return response()->json([
            'message' => "{$count} read notifications cleared",
            'deleted_count' => $count,
        ]);
    }

    /**
     * Get notification preferences
     */
    public function getPreferences(Request $request)
    {
        $user = $request->user();

        return response()->json([
            'preferences' => $user->getNotificationPreferences(),
        ]);
    }

    /**
     * Update notification preferences
     */
    public function updatePreferences(Request $request)
    {
        $validated = $request->validate([
            'sms_appointments' => 'boolean',
            'sms_queue' => 'boolean',
            'email_updates' => 'boolean',
            'push_notifications' => 'boolean',
            'quiet_hours' => 'boolean',
            'quiet_start' => 'string|date_format:H:i',
            'quiet_end' => 'string|date_format:H:i',
        ]);

        $user = $request->user();
        $preferences = $user->updateNotificationPreferences($validated);

        return response()->json([
            'message' => 'Notification preferences updated',
            'preferences' => $preferences,
        ]);
    }

    /**
     * Test notification sending (for development)
     */
    public function sendTestNotification(Request $request)
    {
        $user = $request->user();

        $notification = Notification::sendTo($user, [
            'type' => Notification::TYPE_SYSTEM,
            'category' => Notification::CATEGORY_SYSTEM,
            'title' => 'Test Notification',
            'message' => 'This is a test notification to verify the system is working correctly. Have a great day!',
            'priority' => Notification::PRIORITY_NORMAL,
            'action_url' => '/settings',
            'action_text' => 'Go to Settings',
        ]);

        return response()->json([
            'message' => 'Test notification sent',
            'notification' => $notification,
        ]);
    }
}
