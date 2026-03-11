<?php

namespace App\Console\Commands;

use App\Models\Medicine;
use App\Models\User;
use App\Services\NotificationService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;

class CheckMedicineExpiry extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'medicines:check-expiry {--days=30 : Days before expiry to send alerts}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Check for expiring medicines and send alerts to staff';

    /**
     * Execute the console command.
     */
    public function handle(NotificationService $notificationService): int
    {
        $days = (int) $this->option('days');
        $expiryDate = Carbon::now()->addDays($days);

        $this->info("Checking for medicines expiring within {$days} days...");

        try {
            // Find expiring medicines
            $expiringMedicines = Medicine::where('expiry_date', '<=', $expiryDate)
                ->where('expiry_date', '>', now())
                ->where('is_active', true)
                ->get();

            // Find already expired medicines
            $expiredMedicines = Medicine::where('expiry_date', '<=', now())
                ->where('is_active', true)
                ->get();

            $this->info("Expiring soon: {$expiringMedicines->count()}");
            $this->info("Already expired: {$expiredMedicines->count()}");

            // Group by RHU
            $byRhu = $expiringMedicines->groupBy('rhu_assigned');
            $expiredByRhu = $expiredMedicines->groupBy('rhu_assigned');

            foreach ($byRhu as $rhu => $medicines) {
                $medicineList = $medicines->pluck('generic_name')->implode(', ');
                
                // Send notification to RHU staff
                $notificationService->sendToStaff(
                    $rhu,
                    'Medicine Expiry Alert',
                    "{$medicines->count()} medicine(s) will expire within {$days} days: {$medicineList}",
                    'medicine_expiry',
                    ['medicines' => $medicines->pluck('id')->toArray()]
                );

                $this->info("RHU {$rhu}: {$medicines->count()} expiring medicines, notified staff");
            }

            // Handle already expired
            foreach ($expiredByRhu as $rhu => $medicines) {
                $medicineList = $medicines->pluck('generic_name')->implode(', ');
                
                $notificationService->sendToStaff(
                    $rhu,
                    'URGENT: Expired Medicines',
                    "{$medicines->count()} medicine(s) have already expired and need disposal: {$medicineList}",
                    'medicine_expired',
                    ['medicines' => $medicines->pluck('id')->toArray()]
                );

                $this->warn("RHU {$rhu}: {$medicines->count()} EXPIRED medicines!");
            }

            // Check for low stock
            $lowStock = Medicine::where('current_stock', '<=', \DB::raw('reorder_level'))
                ->where('is_active', true)
                ->get();

            $lowStockByRhu = $lowStock->groupBy('rhu_assigned');

            foreach ($lowStockByRhu as $rhu => $medicines) {
                $medicineList = $medicines->pluck('generic_name')->implode(', ');
                
                $notificationService->sendToStaff(
                    $rhu,
                    'Low Stock Alert',
                    "{$medicines->count()} medicine(s) are below reorder level: {$medicineList}",
                    'low_stock',
                    ['medicines' => $medicines->pluck('id')->toArray()]
                );

                $this->info("RHU {$rhu}: {$medicines->count()} low stock medicines");
            }

            Log::info("Medicine expiry check completed", [
                'expiring_soon' => $expiringMedicines->count(),
                'already_expired' => $expiredMedicines->count(),
                'low_stock' => $lowStock->count(),
            ]);

            return self::SUCCESS;
        } catch (\Exception $e) {
            $this->error("Error checking medicine expiry: {$e->getMessage()}");
            Log::error("Medicine expiry check failed", ['error' => $e->getMessage()]);
            return self::FAILURE;
        }
    }
}
