<?php

namespace App\Services;

use App\Models\Notification;
use App\Models\User;
use App\Models\SmsLog;
use Illuminate\Support\Facades\Log;

class NotificationService
{
    protected $smsService;

    public function __construct(SmsService $smsService)
    {
        $this->smsService = $smsService;
    }

    /**
     * Send a notification to a user.
     */
    public function send(User $user, string $title, string $message, string $type = 'general', array $data = []): Notification
    {
        $notification = Notification::create([
            'user_id' => $user->id,
            'title' => $title,
            'message' => $message,
            'type' => $type,
            'data' => $data,
            'read_at' => null,
        ]);

        // Send SMS if phone number available and type requires SMS
        if ($user->phone_number && $this->shouldSendSms($type)) {
            $this->sendSms($user, $title, $message, $type);
        }

        return $notification;
    }

    /**
     * Send notification to multiple users.
     */
    public function sendBulk(array $userIds, string $title, string $message, string $type = 'general', array $data = []): int
    {
        $count = 0;
        $users = User::whereIn('id', $userIds)->get();

        foreach ($users as $user) {
            $this->send($user, $title, $message, $type, $data);
            $count++;
        }

        return $count;
    }

    /**
     * Send notification to all users with a specific role.
     */
    public function sendToRole(string $role, string $title, string $message, string $type = 'general', array $data = []): int
    {
        $users = User::where('role', $role)->get();
        return $this->sendToUsers($users, $title, $message, $type, $data);
    }

    /**
     * Send notification to all users in a specific RHU.
     */
    public function sendToRhu(int $rhu, string $title, string $message, string $type = 'general', array $data = []): int
    {
        $users = User::where('rhu_assigned', $rhu)->get();
        return $this->sendToUsers($users, $title, $message, $type, $data);
    }

    /**
     * Send notification to all staff in a specific RHU.
     */
    public function sendToStaff(int $rhu, string $title, string $message, string $type = 'general', array $data = []): int
    {
        $users = User::where('rhu_assigned', $rhu)
            ->whereIn('role', ['staff', 'admin'])
            ->get();
        return $this->sendToUsers($users, $title, $message, $type, $data);
    }

    /**
     * Send to a collection of users.
     */
    protected function sendToUsers($users, string $title, string $message, string $type, array $data): int
    {
        $count = 0;
        foreach ($users as $user) {
            $this->send($user, $title, $message, $type, $data);
            $count++;
        }
        return $count;
    }

    /**
     * Send appointment reminder notification.
     */
    public function sendAppointmentReminder(User $patient, $appointment): Notification
    {
        $title = 'Appointment Reminder';
        $message = "Reminder: You have an appointment on {$appointment->appointment_date->format('F j, Y')} at {$appointment->appointment_time->format('g:i A')}.";
        
        $data = [
            'appointment_id' => $appointment->id,
            'date' => $appointment->appointment_date->toDateString(),
            'time' => $appointment->appointment_time->format('H:i'),
        ];

        return $this->send($patient, $title, $message, 'appointment_reminder', $data);
    }

    /**
     * Send queue position notification.
     */
    public function sendQueueUpdate(User $patient, int $position, string $status): Notification
    {
        $title = 'Queue Update';
        
        $messages = [
            'waiting' => "You are #{$position} in the queue. Please be ready.",
            'next' => "You're next! Please proceed to the consultation room.",
            'serving' => "It's your turn now. Please proceed immediately.",
            'completed' => "Your consultation has been completed. Thank you for visiting.",
            'skipped' => "You were skipped in the queue. Please inform the staff if you need assistance.",
        ];

        $message = $messages[$status] ?? "Your queue position is #{$position}.";

        return $this->send($patient, $title, $message, 'queue_update', [
            'position' => $position,
            'status' => $status,
        ]);
    }

    /**
     * Send immunization reminder.
     */
    public function sendImmunizationReminder(User $patient, $immunization): Notification
    {
        $title = 'Immunization Reminder';
        $message = "Reminder: {$immunization->vaccine_name} (Dose {$immunization->dose_number}) is due on {$immunization->next_dose_date->format('F j, Y')}.";
        
        return $this->send($patient, $title, $message, 'immunization_reminder', [
            'immunization_id' => $immunization->id,
            'vaccine' => $immunization->vaccine_name,
            'due_date' => $immunization->next_dose_date->toDateString(),
        ]);
    }

    /**
     * Send prenatal checkup reminder.
     */
    public function sendPrenatalReminder(User $patient, $visit): Notification
    {
        $title = 'Prenatal Checkup Reminder';
        $message = "Reminder: Your prenatal checkup is scheduled on {$visit->next_visit_date->format('F j, Y')}.";
        
        return $this->send($patient, $title, $message, 'prenatal_reminder', [
            'visit_id' => $visit->id,
            'date' => $visit->next_visit_date->toDateString(),
        ]);
    }

    /**
     * Send family planning follow-up reminder.
     */
    public function sendFPReminder(User $patient, $service): Notification
    {
        $title = 'Family Planning Follow-up';
        $message = "Reminder: Your family planning follow-up is scheduled on {$service->next_service_date->format('F j, Y')}.";
        
        return $this->send($patient, $title, $message, 'fp_reminder', [
            'service_id' => $service->id,
            'date' => $service->next_service_date->toDateString(),
        ]);
    }

    /**
     * Send referral status notification.
     */
    public function sendReferralUpdate(User $patient, $referral, string $status): Notification
    {
        $statusMessages = [
            'approved' => 'Your referral has been approved.',
            'sent' => 'Your referral has been sent to the receiving facility.',
            'received' => 'The receiving facility has acknowledged your referral.',
            'completed' => 'Your referral process has been completed.',
        ];

        $title = 'Referral Update';
        $message = $statusMessages[$status] ?? "Your referral status has been updated to: {$status}.";

        return $this->send($patient, $title, $message, 'referral_update', [
            'referral_id' => $referral->id,
            'referral_number' => $referral->referral_number,
            'status' => $status,
        ]);
    }

    /**
     * Send medical certificate ready notification.
     */
    public function sendCertificateReady(User $patient, $certificate): Notification
    {
        $title = 'Medical Certificate Ready';
        $message = "Your medical certificate ({$certificate->certificate_number}) is ready for pickup.";
        
        return $this->send($patient, $title, $message, 'certificate_ready', [
            'certificate_id' => $certificate->id,
            'certificate_number' => $certificate->certificate_number,
        ]);
    }

    /**
     * Mark notification as read.
     */
    public function markAsRead(Notification $notification): Notification
    {
        $notification->update(['read_at' => now()]);
        return $notification;
    }

    /**
     * Mark all notifications as read for a user.
     */
    public function markAllAsRead(User $user): int
    {
        return Notification::where('user_id', $user->id)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);
    }

    /**
     * Get unread notifications count for a user.
     */
    public function getUnreadCount(User $user): int
    {
        return Notification::where('user_id', $user->id)
            ->whereNull('read_at')
            ->count();
    }

    /**
     * Determine if notification type should trigger SMS.
     */
    protected function shouldSendSms(string $type): bool
    {
        $smsTypes = [
            'appointment_reminder',
            'queue_update',
            'immunization_reminder',
            'prenatal_reminder',
            'referral_update',
            'emergency',
        ];

        return in_array($type, $smsTypes);
    }

    /**
     * Send SMS notification.
     */
    protected function sendSms(User $user, string $title, string $message, string $type): void
    {
        try {
            $this->smsService->send($user->phone_number, "[KAAGAPAY] {$message}");
        } catch (\Exception $e) {
            Log::error("Failed to send SMS notification", [
                'user_id' => $user->id,
                'type' => $type,
                'error' => $e->getMessage(),
            ]);
        }
    }
}
