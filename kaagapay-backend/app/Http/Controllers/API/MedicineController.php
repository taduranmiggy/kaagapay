<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Medicine;
use App\Models\MedicineTransaction;
use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

class MedicineController extends Controller
{
    /**
     * Get all medicines with filters.
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        
        $query = Medicine::with(['creator:id,name', 'updater:id,name'])
            ->withCount('transactions');

        // Filter by RHU
        if ($request->has('rhu')) {
            $query->forRhu($request->rhu);
        } elseif ($user->rhu_assigned && !$user->isSuperAdmin()) {
            $query->forRhu($user->rhu_assigned);
        }

        // Search
        if ($request->has('search')) {
            $query->search($request->search);
        }

        // Filter by category
        if ($request->has('category')) {
            $query->category($request->category);
        }

        // Filter by status
        if ($request->has('status')) {
            $query->where('status', $request->status);
        }

        // Filter by dosage form
        if ($request->has('dosage_form')) {
            $query->where('dosage_form', $request->dosage_form);
        }

        // Filter low stock
        if ($request->boolean('low_stock')) {
            $query->lowStock();
        }

        // Filter out of stock
        if ($request->boolean('out_of_stock')) {
            $query->outOfStock();
        }

        // Filter expired
        if ($request->boolean('expired')) {
            $query->expired();
        }

        // Filter expiring soon
        if ($request->boolean('expiring_soon')) {
            $query->expiringSoon();
        }

        // Sorting
        $sortBy = $request->get('sort_by', 'name');
        $sortOrder = $request->get('sort_order', 'asc');
        $query->orderBy($sortBy, $sortOrder);

        // Pagination
        $perPage = $request->get('per_page', 15);
        $medicines = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $medicines,
            'categories' => Medicine::getCategories(),
            'dosage_forms' => Medicine::getDosageForms(),
        ]);
    }

    /**
     * Store a new medicine.
     */
    public function store(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|max:255',
            'generic_name' => 'nullable|string|max:255',
            'brand_name' => 'nullable|string|max:255',
            'category' => 'required|string|in:' . implode(',', array_keys(Medicine::getCategories())),
            'dosage_form' => 'required|string|in:' . implode(',', array_keys(Medicine::getDosageForms())),
            'strength' => 'nullable|string|max:100',
            'description' => 'nullable|string|max:1000',
            'quantity' => 'required|integer|min:0',
            'minimum_stock' => 'required|integer|min:1',
            'unit' => 'required|string|max:50',
            'unit_price' => 'nullable|numeric|min:0',
            'expiry_date' => 'nullable|date|after:today',
            'batch_number' => 'nullable|string|max:100',
            'supplier' => 'nullable|string|max:255',
            'storage_location' => 'nullable|string|max:255',
            'requires_prescription' => 'boolean',
            'is_controlled' => 'boolean',
            'rhu_assigned' => 'nullable|in:RHU1,RHU2',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $user = $request->user();
        $data = $validator->validated();
        $data['created_by'] = $user->id;
        $data['updated_by'] = $user->id;
        
        // Set RHU if not provided
        if (!isset($data['rhu_assigned']) && $user->rhu_assigned) {
            $data['rhu_assigned'] = $user->rhu_assigned;
        }

        $medicine = Medicine::create($data);
        $medicine->updateStatus();

        // Create initial stock transaction
        if ($medicine->quantity > 0) {
            MedicineTransaction::create([
                'medicine_id' => $medicine->id,
                'type' => MedicineTransaction::TYPE_STOCK_IN,
                'quantity' => $medicine->quantity,
                'quantity_before' => 0,
                'quantity_after' => $medicine->quantity,
                'reason' => 'Initial stock',
                'batch_number' => $medicine->batch_number,
                'performed_by' => $user->id,
            ]);
        }

        // Log activity
        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'create',
            'model_type' => 'Medicine',
            'model_id' => $medicine->id,
            'description' => "Added new medicine: {$medicine->name}",
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Medicine added successfully',
            'data' => $medicine->load(['creator:id,name']),
        ], 201);
    }

    /**
     * Show a specific medicine.
     */
    public function show(Medicine $medicine): JsonResponse
    {
        $medicine->load([
            'creator:id,name',
            'updater:id,name',
            'transactions' => function ($query) {
                $query->with('performer:id,name')
                      ->orderBy('created_at', 'desc')
                      ->limit(20);
            },
        ]);

        return response()->json([
            'success' => true,
            'data' => $medicine,
        ]);
    }

    /**
     * Update a medicine.
     */
    public function update(Request $request, Medicine $medicine): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'name' => 'sometimes|required|string|max:255',
            'generic_name' => 'nullable|string|max:255',
            'brand_name' => 'nullable|string|max:255',
            'category' => 'sometimes|required|string|in:' . implode(',', array_keys(Medicine::getCategories())),
            'dosage_form' => 'sometimes|required|string|in:' . implode(',', array_keys(Medicine::getDosageForms())),
            'strength' => 'nullable|string|max:100',
            'description' => 'nullable|string|max:1000',
            'minimum_stock' => 'sometimes|required|integer|min:1',
            'unit' => 'sometimes|required|string|max:50',
            'unit_price' => 'nullable|numeric|min:0',
            'expiry_date' => 'nullable|date',
            'batch_number' => 'nullable|string|max:100',
            'supplier' => 'nullable|string|max:255',
            'storage_location' => 'nullable|string|max:255',
            'requires_prescription' => 'boolean',
            'is_controlled' => 'boolean',
            'rhu_assigned' => 'nullable|in:RHU1,RHU2',
            'status' => 'sometimes|in:available,low_stock,out_of_stock,expired,discontinued',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $user = $request->user();
        $data = $validator->validated();
        $data['updated_by'] = $user->id;

        $medicine->update($data);

        // Log activity
        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'update',
            'model_type' => 'Medicine',
            'model_id' => $medicine->id,
            'description' => "Updated medicine: {$medicine->name}",
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Medicine updated successfully',
            'data' => $medicine->fresh(['creator:id,name', 'updater:id,name']),
        ]);
    }

    /**
     * Delete a medicine.
     */
    public function destroy(Request $request, Medicine $medicine): JsonResponse
    {
        $user = $request->user();
        
        // Log activity before deletion
        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'delete',
            'model_type' => 'Medicine',
            'model_id' => $medicine->id,
            'description' => "Deleted medicine: {$medicine->name}",
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        $medicine->delete();

        return response()->json([
            'success' => true,
            'message' => 'Medicine deleted successfully',
        ]);
    }

    /**
     * Add stock to medicine.
     */
    public function addStock(Request $request, Medicine $medicine): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'quantity' => 'required|integer|min:1',
            'reason' => 'nullable|string|max:500',
            'batch_number' => 'nullable|string|max:100',
            'expiry_date' => 'nullable|date|after:today',
            'supplier' => 'nullable|string|max:255',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $user = $request->user();
        $data = $validator->validated();

        // Update expiry date and batch if provided
        if (isset($data['expiry_date'])) {
            $medicine->expiry_date = $data['expiry_date'];
        }
        if (isset($data['batch_number'])) {
            $medicine->batch_number = $data['batch_number'];
        }
        if (isset($data['supplier'])) {
            $medicine->supplier = $data['supplier'];
        }
        $medicine->save();

        $transaction = $medicine->addStock(
            $data['quantity'],
            $user->id,
            $data['reason'] ?? 'Stock replenishment',
            $data['batch_number'] ?? null
        );

        // Log activity
        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'stock_in',
            'model_type' => 'Medicine',
            'model_id' => $medicine->id,
            'description' => "Added {$data['quantity']} {$medicine->unit} to {$medicine->name}",
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Stock added successfully',
            'data' => [
                'medicine' => $medicine->fresh(),
                'transaction' => $transaction->load('performer:id,name'),
            ],
        ]);
    }

    /**
     * Remove stock from medicine.
     */
    public function removeStock(Request $request, Medicine $medicine): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'quantity' => 'required|integer|min:1|max:' . $medicine->quantity,
            'reason' => 'required|string|max:500',
            'type' => 'sometimes|in:stock_out,adjustment,expired,returned',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $user = $request->user();
        $data = $validator->validated();

        $transaction = $medicine->removeStock(
            $data['quantity'],
            $user->id,
            $data['type'] ?? MedicineTransaction::TYPE_STOCK_OUT,
            $data['reason']
        );

        // Log activity
        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'stock_out',
            'model_type' => 'Medicine',
            'model_id' => $medicine->id,
            'description' => "Removed {$data['quantity']} {$medicine->unit} from {$medicine->name}",
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Stock removed successfully',
            'data' => [
                'medicine' => $medicine->fresh(),
                'transaction' => $transaction->load('performer:id,name'),
            ],
        ]);
    }

    /**
     * Get medicine transactions.
     */
    public function transactions(Request $request, Medicine $medicine): JsonResponse
    {
        $query = $medicine->transactions()
            ->with('performer:id,name')
            ->orderBy('created_at', 'desc');

        // Filter by type
        if ($request->has('type')) {
            $query->ofType($request->type);
        }

        // Date range filter
        if ($request->has('start_date') && $request->has('end_date')) {
            $query->dateRange($request->start_date, $request->end_date);
        }

        $perPage = $request->get('per_page', 20);
        $transactions = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $transactions,
        ]);
    }

    /**
     * Get inventory statistics.
     */
    public function statistics(Request $request): JsonResponse
    {
        $user = $request->user();
        
        $query = Medicine::query();
        
        // Filter by RHU for non-super admins
        if ($request->has('rhu')) {
            $query->forRhu($request->rhu);
        } elseif ($user->rhu_assigned && !$user->isSuperAdmin()) {
            $query->forRhu($user->rhu_assigned);
        }

        $totalMedicines = (clone $query)->count();
        $totalValue = (clone $query)->selectRaw('SUM(quantity * unit_price) as total')->first()->total ?? 0;
        $lowStockCount = (clone $query)->lowStock()->count();
        $outOfStockCount = (clone $query)->outOfStock()->count();
        $expiredCount = (clone $query)->expired()->count();
        $expiringSoonCount = (clone $query)->expiringSoon()->count();

        // Category breakdown
        $categoryBreakdown = (clone $query)
            ->selectRaw('category, COUNT(*) as count, SUM(quantity) as total_quantity')
            ->groupBy('category')
            ->get();

        // Recent transactions
        $recentTransactions = MedicineTransaction::with(['medicine:id,name', 'performer:id,name'])
            ->orderBy('created_at', 'desc')
            ->limit(10)
            ->get();

        // Low stock alerts
        $lowStockMedicines = (clone $query)
            ->lowStock()
            ->select('id', 'name', 'quantity', 'minimum_stock', 'unit')
            ->orderBy('quantity')
            ->limit(10)
            ->get();

        // Expiring soon
        $expiringSoonMedicines = (clone $query)
            ->expiringSoon()
            ->select('id', 'name', 'expiry_date', 'quantity')
            ->orderBy('expiry_date')
            ->limit(10)
            ->get();

        return response()->json([
            'success' => true,
            'data' => [
                'overview' => [
                    'total_medicines' => $totalMedicines,
                    'total_value' => round($totalValue, 2),
                    'low_stock' => $lowStockCount,
                    'out_of_stock' => $outOfStockCount,
                    'expired' => $expiredCount,
                    'expiring_soon' => $expiringSoonCount,
                ],
                'category_breakdown' => $categoryBreakdown,
                'recent_transactions' => $recentTransactions,
                'low_stock_alerts' => $lowStockMedicines,
                'expiring_soon_alerts' => $expiringSoonMedicines,
            ],
        ]);
    }

    /**
     * Get all low stock medicines.
     */
    public function lowStockAlerts(Request $request): JsonResponse
    {
        $user = $request->user();
        
        $query = Medicine::lowStock()
            ->with('creator:id,name')
            ->orderBy('quantity');

        if ($user->rhu_assigned && !$user->isSuperAdmin()) {
            $query->forRhu($user->rhu_assigned);
        }

        $medicines = $query->get();

        return response()->json([
            'success' => true,
            'data' => $medicines,
        ]);
    }

    /**
     * Get all expiring medicines.
     */
    public function expiringAlerts(Request $request): JsonResponse
    {
        $user = $request->user();
        
        $query = Medicine::expiringSoon()
            ->with('creator:id,name')
            ->orderBy('expiry_date');

        if ($user->rhu_assigned && !$user->isSuperAdmin()) {
            $query->forRhu($user->rhu_assigned);
        }

        $medicines = $query->get();

        return response()->json([
            'success' => true,
            'data' => $medicines,
        ]);
    }

    /**
     * Search medicines for autocomplete.
     */
    public function search(Request $request): JsonResponse
    {
        $search = $request->get('q', '');
        
        if (strlen($search) < 2) {
            return response()->json([
                'success' => true,
                'data' => [],
            ]);
        }

        $medicines = Medicine::search($search)
            ->available()
            ->select('id', 'name', 'generic_name', 'strength', 'dosage_form', 'quantity', 'unit')
            ->limit(10)
            ->get();

        return response()->json([
            'success' => true,
            'data' => $medicines,
        ]);
    }
}
