<?php

namespace App\Console\Commands;

use App\Models\Appointment;
use App\Models\Event;
use App\Models\EventRegistration;
use App\Models\Notification;
use Carbon\Carbon;
use Illuminate\Console\Command;

class SendAppointmentReminders extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'notifications:send-reminders 
                            {--hours=24 : Hours ahead to check for appointments}
                            {--dry-run : Preview without sending}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Send appointment and event reminders to users';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $hoursAhead = (int) $this->option('hours');
        $isDryRun = $this->option('dry-run');

        $this->info("🔔 Sending reminders for appointments in the next {$hoursAhead} hours...");
        
        if ($isDryRun) {
            $this->warn('DRY RUN MODE - No notifications will be sent');
        }

        $appointmentCount = $this->sendAppointmentReminders($hoursAhead, $isDryRun);
        $eventCount = $this->sendEventReminders($hoursAhead, $isDryRun);

        $this->newLine();
        $this->info("✅ Done!");
        $this->table(
            ['Type', 'Reminders Sent'],
            [
                ['Appointments', $appointmentCount],
                ['Events', $eventCount],
            ]
        );

        return Command::SUCCESS;
    }

    /**
     * Send appointment reminders
     */
    protected function sendAppointmentReminders(int $hoursAhead, bool $isDryRun): int
    {
        $targetDate = Carbon::now()->addHours($hoursAhead);
        
        // Find appointments scheduled for the target date that:
        // 1. Are confirmed or pending
        // 2. Haven't already received a reminder for this timeframe
        $appointments = Appointment::with('user')
            ->where('scheduled_date', $targetDate->toDateString())
            ->whereIn('status', [
                Appointment::STATUS_PENDING,
                Appointment::STATUS_CONFIRMED,
            ])
            ->get();

        $sentCount = 0;

        foreach ($appointments as $appointment) {
            // Check if reminder was already sent
            $existingReminder = Notification::where('user_id', $appointment->user_id)
                ->where('type', Notification::TYPE_APPOINTMENT_REMINDER)
                ->whereJsonContains('data->appointment_id', $appointment->id)
                ->whereJsonContains('data->hours_ahead', $hoursAhead)
                ->exists();

            if ($existingReminder) {
                $this->line("  ⏭️  Skipping appointment #{$appointment->id} - reminder already sent");
                continue;
            }

            $user = $appointment->user;
            
            if (!$user) {
                continue;
            }

            $this->line("  📧 Sending reminder to {$user->email} for appointment #{$appointment->id}");

            if (!$isDryRun) {
                Notification::appointmentReminder($appointment, $hoursAhead);
            }

            $sentCount++;
        }

        return $sentCount;
    }

    /**
     * Send event reminders
     */
    protected function sendEventReminders(int $hoursAhead, bool $isDryRun): int
    {
        $targetDate = Carbon::now()->addHours($hoursAhead);

        // Find events happening on target date
        $events = Event::with(['registrations.user'])
            ->where('event_date', $targetDate->toDateString())
            ->where('status', Event::STATUS_APPROVED)
            ->get();

        $sentCount = 0;

        foreach ($events as $event) {
            foreach ($event->registrations as $registration) {
                // Only send to confirmed registrations
                if (!in_array($registration->status, ['confirmed', 'registered'])) {
                    continue;
                }

                // Check if reminder was already sent
                $existingReminder = Notification::where('user_id', $registration->user_id)
                    ->where('type', Notification::TYPE_EVENT_REMINDER)
                    ->whereJsonContains('data->registration_id', $registration->id)
                    ->exists();

                if ($existingReminder) {
                    continue;
                }

                $user = $registration->user;
                
                if (!$user) {
                    continue;
                }

                $this->line("  📧 Sending event reminder to {$user->email} for event #{$event->id}");

                if (!$isDryRun) {
                    Notification::eventReminder($event, $registration);
                }

                $sentCount++;
            }
        }

        return $sentCount;
    }
}
