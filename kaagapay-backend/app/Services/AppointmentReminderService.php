<?php

namespace App\Services;

use App\Models\Appointment;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Facades\Log;

class AppointmentReminderService
{
    protected NotificationService $notificationService;
    protected SmsService $smsService;

    public function __construct(NotificationService $notificationService, SmsService $smsService)
    {
        $this->notificationService = $notificationService;
        $this->smsService = $smsService;
    }

    /**
     * Send reminders for upcoming appointments.
     */
    public function sendReminders(int $daysAhead = 1): array
    {
        $targetDate = now()->addDays($daysAhead)->toDateString();
        
        $appointments = Appointment::with('patient')
            ->whereDate('appointment_date', $targetDate)
            ->whereIn('status', ['pending', 'confirmed'])
            ->whereNull('reminder_sent_at')
            ->get();

        $sent = 0;
        $failed = 0;

        foreach ($appointments as $appointment) {
            try {
                $this->sendReminder($appointment);
                $sent++;
            } catch (\Exception $e) {
                Log::error("Failed to send appointment reminder", [
                    'appointment_id' => $appointment->id,
                    'error' => $e->getMessage(),
                ]);
                $failed++;
            }
        }

        return [
            'sent' => $sent,
            'failed' => $failed,
            'target_date' => $targetDate,
        ];
    }

    /**
     * Send a reminder for a specific appointment.
     */
    public function sendReminder(Appointment $appointment): void
    {
        if (!$appointment->patient) {
            throw new \Exception('Patient not found for appointment');
        }

        $patient = $appointment->patient;

        // Create in-app notification
        $this->notificationService->sendAppointmentReminder($patient, $appointment);

        // Send SMS if phone number available
        if ($patient->phone_number) {
            $this->sendSmsReminder($patient, $appointment);
        }

        // Mark as reminded
        $appointment->update(['reminder_sent_at' => now()]);

        Log::info("Appointment reminder sent", [
            'appointment_id' => $appointment->id,
            'patient_id' => $patient->id,
        ]);
    }

    /**
     * Send SMS reminder.
     */
    protected function sendSmsReminder(User $patient, Appointment $appointment): void
    {
        $dateFormatted = $appointment->appointment_date->format('M j, Y');
        $timeFormatted = $appointment->appointment_time->format('g:i A');
        
        $message = "[KAAGAPAY RHU {$appointment->rhu_assigned}] Reminder: You have an appointment on {$dateFormatted} at {$timeFormatted}. Please arrive 15 minutes early.";

        try {
            $this->smsService->send($patient->phone_number, $message);
        } catch (\Exception $e) {
            Log::warning("SMS reminder failed", [
                'appointment_id' => $appointment->id,
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Send follow-up reminders (for missed appointments or follow-up care).
     */
    public function sendFollowUpReminders(): array
    {
        $appointments = Appointment::with('patient')
            ->whereNotNull('followup_date')
            ->whereDate('followup_date', now()->addDays(3)->toDateString())
            ->whereDoesntHave('followUpAppointment')
            ->get();

        $sent = 0;

        foreach ($appointments as $appointment) {
            if (!$appointment->patient) continue;

            $this->notificationService->send(
                $appointment->patient,
                'Follow-up Reminder',
                "Your follow-up appointment is due on {$appointment->followup_date->format('M j, Y')}. Please schedule your appointment.",
                'followup_reminder',
                ['original_appointment_id' => $appointment->id]
            );
            
            $sent++;
        }

        return ['sent' => $sent];
    }

    /**
     * Send morning reminders for today's appointments.
     */
    public function sendTodayReminders(): array
    {
        $appointments = Appointment::with('patient')
            ->whereDate('appointment_date', now()->toDateString())
            ->whereIn('status', ['pending', 'confirmed'])
            ->whereTime('appointment_time', '>=', now()->format('H:i:s'))
            ->get();

        $sent = 0;

        foreach ($appointments as $appointment) {
            if (!$appointment->patient) continue;

            $timeFormatted = $appointment->appointment_time->format('g:i A');
            
            $this->notificationService->send(
                $appointment->patient,
                'Appointment Today',
                "Reminder: Your appointment is today at {$timeFormatted}. Please arrive 15 minutes early.",
                'appointment_today',
                ['appointment_id' => $appointment->id]
            );

            $sent++;
        }

        return ['sent' => $sent];
    }

    /**
     * Get appointments needing reminders.
     */
    public function getUpcomingAppointmentsForReminder(int $daysAhead = 1): \Illuminate\Database\Eloquent\Collection
    {
        return Appointment::with(['patient:id,name,phone_number'])
            ->whereDate('appointment_date', now()->addDays($daysAhead)->toDateString())
            ->whereIn('status', ['pending', 'confirmed'])
            ->whereNull('reminder_sent_at')
            ->orderBy('appointment_time')
            ->get();
    }

    /**
     * Check for no-show appointments and update status.
     */
    public function markNoShows(): int
    {
        $cutoffTime = now()->subHours(2);
        
        $updated = Appointment::whereDate('appointment_date', now()->toDateString())
            ->whereIn('status', ['pending', 'confirmed'])
            ->whereTime('appointment_time', '<', $cutoffTime->format('H:i:s'))
            ->whereDoesntHave('queue', function($q) {
                $q->whereIn('status', ['waiting', 'serving', 'completed']);
            })
            ->update(['status' => 'no_show']);

        return $updated;
    }

    /**
     * Get reminder statistics.
     */
    public function getReminderStats(?int $rhu = null): array
    {
        $query = Appointment::query();
        
        if ($rhu) {
            $query->where('rhu_assigned', $rhu);
        }

        $today = now()->toDateString();
        $tomorrow = now()->addDay()->toDateString();

        return [
            'pending_today' => $query->clone()
                ->whereDate('appointment_date', $today)
                ->whereIn('status', ['pending', 'confirmed'])
                ->count(),
            'pending_tomorrow' => $query->clone()
                ->whereDate('appointment_date', $tomorrow)
                ->whereIn('status', ['pending', 'confirmed'])
                ->count(),
            'reminders_sent_today' => $query->clone()
                ->whereDate('reminder_sent_at', $today)
                ->count(),
            'no_shows_today' => $query->clone()
                ->whereDate('appointment_date', $today)
                ->where('status', 'no_show')
                ->count(),
        ];
    }
}
