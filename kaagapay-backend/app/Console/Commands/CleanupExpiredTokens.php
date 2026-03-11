<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;

class CleanupExpiredTokens extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'tokens:cleanup {--days=7 : Days to keep expired tokens}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Clean up expired personal access tokens and session data';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $days = (int) $this->option('days');
        $cutoffDate = Carbon::now()->subDays($days);

        $this->info("Cleaning up tokens older than {$days} days...");

        try {
            // Clean up expired personal access tokens (Sanctum)
            $tokensDeleted = DB::table('personal_access_tokens')
                ->where(function ($query) use ($cutoffDate) {
                    $query->whereNotNull('expires_at')
                        ->where('expires_at', '<', now());
                })
                ->orWhere('last_used_at', '<', $cutoffDate)
                ->orWhere(function ($query) use ($cutoffDate) {
                    $query->whereNull('last_used_at')
                        ->where('created_at', '<', $cutoffDate);
                })
                ->delete();

            $this->info("Personal access tokens deleted: {$tokensDeleted}");

            // Clean up old sessions
            $sessionsDeleted = 0;
            if (DB::getSchemaBuilder()->hasTable('sessions')) {
                $sessionsDeleted = DB::table('sessions')
                    ->where('last_activity', '<', $cutoffDate->timestamp)
                    ->delete();

                $this->info("Sessions deleted: {$sessionsDeleted}");
            }

            // Clean up old password reset tokens
            $passwordResetsDeleted = 0;
            if (DB::getSchemaBuilder()->hasTable('password_reset_tokens')) {
                $passwordResetsDeleted = DB::table('password_reset_tokens')
                    ->where('created_at', '<', $cutoffDate)
                    ->delete();

                $this->info("Password reset tokens deleted: {$passwordResetsDeleted}");
            }

            // Clean up old email verification tokens/notifications
            $notificationsDeleted = 0;
            if (DB::getSchemaBuilder()->hasTable('notifications')) {
                $notificationsDeleted = DB::table('notifications')
                    ->whereNotNull('read_at')
                    ->where('read_at', '<', Carbon::now()->subDays(30))
                    ->delete();

                $this->info("Old read notifications deleted: {$notificationsDeleted}");
            }

            // Clean up old activity logs (keep 90 days)
            $logsDeleted = 0;
            if (DB::getSchemaBuilder()->hasTable('activity_logs')) {
                $logsDeleted = DB::table('activity_logs')
                    ->where('created_at', '<', Carbon::now()->subDays(90))
                    ->delete();

                $this->info("Old activity logs deleted: {$logsDeleted}");
            }

            // Clean up old SMS logs (keep 60 days)
            $smsLogsDeleted = 0;
            if (DB::getSchemaBuilder()->hasTable('sms_logs')) {
                $smsLogsDeleted = DB::table('sms_logs')
                    ->where('created_at', '<', Carbon::now()->subDays(60))
                    ->delete();

                $this->info("Old SMS logs deleted: {$smsLogsDeleted}");
            }

            Log::info("Token cleanup completed", [
                'tokens_deleted' => $tokensDeleted,
                'sessions_deleted' => $sessionsDeleted,
                'password_resets_deleted' => $passwordResetsDeleted,
                'notifications_deleted' => $notificationsDeleted,
                'activity_logs_deleted' => $logsDeleted,
                'sms_logs_deleted' => $smsLogsDeleted,
            ]);

            $this->info("Cleanup completed successfully!");

            return self::SUCCESS;
        } catch (\Exception $e) {
            $this->error("Error during cleanup: {$e->getMessage()}");
            Log::error("Token cleanup failed", ['error' => $e->getMessage()]);
            return self::FAILURE;
        }
    }
}
