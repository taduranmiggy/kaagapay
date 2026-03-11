<?php

namespace App\Console\Commands;

use App\Services\QueueService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;

class ResetDailyQueues extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'queues:reset {--rhu= : Specific RHU number}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Reset daily queues and clear incomplete items from previous day';

    /**
     * Execute the console command.
     */
    public function handle(QueueService $queueService): int
    {
        $rhu = $this->option('rhu');

        $this->info("Resetting daily queues...");

        try {
            $rhus = $rhu ? [$rhu] : [1, 2]; // RHU 1 and RHU 2

            foreach ($rhus as $rhuNumber) {
                $queueService->resetDailyQueue($rhuNumber);
                $this->info("RHU {$rhuNumber}: Queue reset completed");
            }

            Log::info("Daily queues reset", ['rhus' => $rhus]);

            $this->info("Queue reset completed successfully!");

            return self::SUCCESS;
        } catch (\Exception $e) {
            $this->error("Error resetting queues: {$e->getMessage()}");
            Log::error("Queue reset failed", ['error' => $e->getMessage()]);
            return self::FAILURE;
        }
    }
}
