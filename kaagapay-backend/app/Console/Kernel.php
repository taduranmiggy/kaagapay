<?php

namespace App\Console;

use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Foundation\Console\Kernel as ConsoleKernel;

class Kernel extends ConsoleKernel
{
    /**
     * Define the application's command schedule.
     */
    protected function schedule(Schedule $schedule): void
    {
        // ==========================================
        // APPOINTMENT & NOTIFICATION REMINDERS
        // ==========================================

        // Send appointment reminders (run every morning at 6 AM)
        $schedule->command('appointments:remind --days=1')
                 ->dailyAt('06:00')
                 ->withoutOverlapping()
                 ->appendOutputTo(storage_path('logs/appointment-reminders.log'));

        // Send same-day reminders (run at 7 AM)
        $schedule->command('appointments:remind --days=0')
                 ->dailyAt('07:00')
                 ->withoutOverlapping()
                 ->appendOutputTo(storage_path('logs/appointment-reminders.log'));

        // Legacy notification reminders
        $schedule->command('notifications:send-reminders --hours=24')
                 ->dailyAt('06:00')
                 ->withoutOverlapping()
                 ->appendOutputTo(storage_path('logs/reminders.log'));

        $schedule->command('notifications:send-reminders --hours=1')
                 ->hourly()
                 ->withoutOverlapping()
                 ->appendOutputTo(storage_path('logs/reminders.log'));

        // Process scheduled notifications (run every minute)
        $schedule->command('notifications:process-pending')
                 ->everyMinute()
                 ->withoutOverlapping();

        // ==========================================
        // MEDICINE INVENTORY CHECKS
        // ==========================================

        // Check for expiring medicines (run every morning at 7 AM)
        $schedule->command('medicines:check-expiry --days=30')
                 ->dailyAt('07:00')
                 ->withoutOverlapping()
                 ->appendOutputTo(storage_path('logs/medicine-expiry.log'));

        // Check for urgent expiry (7 days, run weekly on Mondays)
        $schedule->command('medicines:check-expiry --days=7')
                 ->weeklyOn(1, '08:00')
                 ->withoutOverlapping()
                 ->appendOutputTo(storage_path('logs/medicine-expiry.log'));

        // ==========================================
        // REPORTS
        // ==========================================

        // Generate daily reports (run at 11 PM for previous day's data)
        $schedule->command('reports:generate-daily')
                 ->dailyAt('23:00')
                 ->withoutOverlapping()
                 ->appendOutputTo(storage_path('logs/daily-reports.log'));

        // ==========================================
        // QUEUE MANAGEMENT
        // ==========================================

        // Reset daily queues (run at midnight)
        $schedule->command('queues:reset')
                 ->dailyAt('00:00')
                 ->withoutOverlapping()
                 ->appendOutputTo(storage_path('logs/queue-reset.log'));

        // ==========================================
        // CLEANUP TASKS
        // ==========================================

        // Clean up expired tokens (run every Sunday at 2 AM)
        $schedule->command('tokens:cleanup --days=7')
                 ->weeklyOn(0, '02:00')
                 ->withoutOverlapping()
                 ->appendOutputTo(storage_path('logs/token-cleanup.log'));

        // Clean old sanctum tokens (Laravel built-in, run weekly)
        $schedule->command('sanctum:prune-expired --hours=168')
                 ->weekly()
                 ->withoutOverlapping();
    }

    /**
     * Register the commands for the application.
     */
    protected function commands(): void
    {
        $this->load(__DIR__.'/Commands');

        // require base_path('routes/console.php');
    }
}
