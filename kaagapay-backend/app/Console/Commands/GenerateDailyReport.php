<?php

namespace App\Console\Commands;

use App\Services\ReportService;
use App\Models\User;
use App\Services\NotificationService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Carbon\Carbon;

class GenerateDailyReport extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'reports:generate-daily {--date= : Date to generate report for (YYYY-MM-DD)} {--rhu= : Specific RHU number}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Generate daily summary reports for RHU operations';

    /**
     * Execute the console command.
     */
    public function handle(ReportService $reportService, NotificationService $notificationService): int
    {
        $date = $this->option('date') ? Carbon::parse($this->option('date')) : now()->subDay();
        $rhu = $this->option('rhu');

        $this->info("Generating daily report for {$date->toDateString()}...");

        try {
            $rhus = $rhu ? [$rhu] : [1, 2]; // RHU 1 and RHU 2

            foreach ($rhus as $rhuNumber) {
                $this->info("Processing RHU {$rhuNumber}...");

                $report = $reportService->generateDailySummary($rhuNumber, $date);

                // Save report to storage
                $filename = "reports/daily/rhu{$rhuNumber}/{$date->format('Y-m')}/{$date->format('Y-m-d')}.json";
                Storage::put($filename, json_encode($report, JSON_PRETTY_PRINT));

                $this->info("Report saved to: {$filename}");

                // Generate summary text
                $summary = $this->generateSummaryText($report);

                // Notify admins
                $admins = User::where('role', 'admin')
                    ->where('rhu_assigned', $rhuNumber)
                    ->get();

                foreach ($admins as $admin) {
                    $notificationService->send(
                        $admin,
                        "Daily Report - {$date->format('M j, Y')}",
                        $summary,
                        'daily_report',
                        ['report' => $report]
                    );
                }

                $this->info("Notified {$admins->count()} admin(s) for RHU {$rhuNumber}");
            }

            // Also generate overall summary for super admin
            $overallReport = $reportService->generateDailySummary(null, $date);
            $overallFilename = "reports/daily/overall/{$date->format('Y-m')}/{$date->format('Y-m-d')}.json";
            Storage::put($overallFilename, json_encode($overallReport, JSON_PRETTY_PRINT));

            // Notify super admins
            $superAdmins = User::where('role', 'super_admin')->get();
            $overallSummary = $this->generateSummaryText($overallReport);

            foreach ($superAdmins as $superAdmin) {
                $notificationService->send(
                    $superAdmin,
                    "Daily System Report - {$date->format('M j, Y')}",
                    $overallSummary,
                    'daily_report',
                    ['report' => $overallReport]
                );
            }

            Log::info("Daily reports generated", [
                'date' => $date->toDateString(),
                'rhus_processed' => count($rhus),
            ]);

            $this->info("Daily report generation completed successfully!");

            return self::SUCCESS;
        } catch (\Exception $e) {
            $this->error("Error generating daily report: {$e->getMessage()}");
            Log::error("Daily report generation failed", ['error' => $e->getMessage()]);
            return self::FAILURE;
        }
    }

    /**
     * Generate a human-readable summary text.
     */
    protected function generateSummaryText(array $report): string
    {
        $lines = [];
        $lines[] = "Appointments: {$report['appointments']['completed']}/{$report['appointments']['total']} completed";
        $lines[] = "Consultations: {$report['consultations']['total']}";
        $lines[] = "Immunizations: {$report['immunizations']['total']}";
        $lines[] = "Referrals: {$report['referrals']['total']} (Emergency: {$report['referrals']['emergency']})";
        $lines[] = "Certificates issued: {$report['certificates']['issued']}";
        $lines[] = "Revenue: ₱" . number_format($report['certificates']['revenue'], 2);
        
        if ($report['queue']['average_wait_time']) {
            $lines[] = "Avg wait time: {$report['queue']['average_wait_time']} mins";
        }

        return implode("\n", $lines);
    }
}
