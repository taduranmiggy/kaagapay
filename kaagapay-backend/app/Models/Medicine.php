<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Medicine extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = [
        'name',
        'generic_name',
        'brand_name',
        'category',
        'dosage_form',
        'strength',
        'description',
        'quantity',
        'minimum_stock',
        'unit',
        'unit_price',
        'expiry_date',
        'batch_number',
        'supplier',
        'storage_location',
        'requires_prescription',
        'is_controlled',
        'rhu_assigned',
        'status',
        'created_by',
        'updated_by',
    ];

    protected $casts = [
        'quantity' => 'integer',
        'minimum_stock' => 'integer',
        'unit_price' => 'decimal:2',
        'expiry_date' => 'date',
        'requires_prescription' => 'boolean',
        'is_controlled' => 'boolean',
    ];

    // Categories
    const CATEGORY_ANTIBIOTICS = 'antibiotics';
    const CATEGORY_ANALGESICS = 'analgesics';
    const CATEGORY_ANTIPYRETICS = 'antipyretics';
    const CATEGORY_ANTIHYPERTENSIVES = 'antihypertensives';
    const CATEGORY_ANTIDIABETICS = 'antidiabetics';
    const CATEGORY_VITAMINS = 'vitamins';
    const CATEGORY_SUPPLEMENTS = 'supplements';
    const CATEGORY_ANTIHISTAMINES = 'antihistamines';
    const CATEGORY_ANTACIDS = 'antacids';
    const CATEGORY_VACCINES = 'vaccines';
    const CATEGORY_CONTRACEPTIVES = 'contraceptives';
    const CATEGORY_RESPIRATORY = 'respiratory';
    const CATEGORY_DERMATOLOGICAL = 'dermatological';
    const CATEGORY_OPHTHALMIC = 'ophthalmic';
    const CATEGORY_OTHER = 'other';

    // Dosage Forms
    const FORM_TABLET = 'tablet';
    const FORM_CAPSULE = 'capsule';
    const FORM_SYRUP = 'syrup';
    const FORM_SUSPENSION = 'suspension';
    const FORM_INJECTION = 'injection';
    const FORM_CREAM = 'cream';
    const FORM_OINTMENT = 'ointment';
    const FORM_DROPS = 'drops';
    const FORM_INHALER = 'inhaler';
    const FORM_SUPPOSITORY = 'suppository';
    const FORM_PATCH = 'patch';
    const FORM_POWDER = 'powder';

    // Status
    const STATUS_AVAILABLE = 'available';
    const STATUS_LOW_STOCK = 'low_stock';
    const STATUS_OUT_OF_STOCK = 'out_of_stock';
    const STATUS_EXPIRED = 'expired';
    const STATUS_DISCONTINUED = 'discontinued';

    /**
     * Get all categories.
     */
    public static function getCategories(): array
    {
        return [
            self::CATEGORY_ANTIBIOTICS => 'Antibiotics',
            self::CATEGORY_ANALGESICS => 'Analgesics/Pain Relievers',
            self::CATEGORY_ANTIPYRETICS => 'Antipyretics/Fever Reducers',
            self::CATEGORY_ANTIHYPERTENSIVES => 'Antihypertensives',
            self::CATEGORY_ANTIDIABETICS => 'Antidiabetics',
            self::CATEGORY_VITAMINS => 'Vitamins',
            self::CATEGORY_SUPPLEMENTS => 'Supplements',
            self::CATEGORY_ANTIHISTAMINES => 'Antihistamines',
            self::CATEGORY_ANTACIDS => 'Antacids',
            self::CATEGORY_VACCINES => 'Vaccines',
            self::CATEGORY_CONTRACEPTIVES => 'Contraceptives',
            self::CATEGORY_RESPIRATORY => 'Respiratory',
            self::CATEGORY_DERMATOLOGICAL => 'Dermatological',
            self::CATEGORY_OPHTHALMIC => 'Ophthalmic',
            self::CATEGORY_OTHER => 'Other',
        ];
    }

    /**
     * Get all dosage forms.
     */
    public static function getDosageForms(): array
    {
        return [
            self::FORM_TABLET => 'Tablet',
            self::FORM_CAPSULE => 'Capsule',
            self::FORM_SYRUP => 'Syrup',
            self::FORM_SUSPENSION => 'Suspension',
            self::FORM_INJECTION => 'Injectable',
            self::FORM_CREAM => 'Cream',
            self::FORM_OINTMENT => 'Ointment',
            self::FORM_DROPS => 'Drops',
            self::FORM_INHALER => 'Inhaler',
            self::FORM_SUPPOSITORY => 'Suppository',
            self::FORM_PATCH => 'Patch',
            self::FORM_POWDER => 'Powder',
        ];
    }

    /**
     * Get transactions for this medicine.
     */
    public function transactions(): HasMany
    {
        return $this->hasMany(MedicineTransaction::class);
    }

    /**
     * Get the user who created this medicine.
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * Get the user who last updated this medicine.
     */
    public function updater(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    /**
     * Check if medicine is low on stock.
     */
    public function isLowStock(): bool
    {
        return $this->quantity <= $this->minimum_stock && $this->quantity > 0;
    }

    /**
     * Check if medicine is out of stock.
     */
    public function isOutOfStock(): bool
    {
        return $this->quantity <= 0;
    }

    /**
     * Check if medicine is expired.
     */
    public function isExpired(): bool
    {
        return $this->expiry_date && $this->expiry_date->isPast();
    }

    /**
     * Check if medicine is expiring soon (within 30 days).
     */
    public function isExpiringSoon(): bool
    {
        return $this->expiry_date && 
               $this->expiry_date->isFuture() && 
               $this->expiry_date->diffInDays(now()) <= 30;
    }

    /**
     * Update status based on current state.
     */
    public function updateStatus(): void
    {
        if ($this->isExpired()) {
            $this->status = self::STATUS_EXPIRED;
        } elseif ($this->isOutOfStock()) {
            $this->status = self::STATUS_OUT_OF_STOCK;
        } elseif ($this->isLowStock()) {
            $this->status = self::STATUS_LOW_STOCK;
        } else {
            $this->status = self::STATUS_AVAILABLE;
        }
        $this->save();
    }

    /**
     * Add stock to medicine.
     */
    public function addStock(int $quantity, int $userId, ?string $reason = null, ?string $batchNumber = null): MedicineTransaction
    {
        $beforeQuantity = $this->quantity;
        $this->quantity += $quantity;
        $this->save();
        $this->updateStatus();

        return MedicineTransaction::create([
            'medicine_id' => $this->id,
            'type' => MedicineTransaction::TYPE_STOCK_IN,
            'quantity' => $quantity,
            'quantity_before' => $beforeQuantity,
            'quantity_after' => $this->quantity,
            'reason' => $reason,
            'batch_number' => $batchNumber ?? $this->batch_number,
            'performed_by' => $userId,
        ]);
    }

    /**
     * Remove stock from medicine.
     */
    public function removeStock(int $quantity, int $userId, string $type = 'stock_out', ?string $reason = null, ?string $referenceType = null, ?int $referenceId = null): MedicineTransaction
    {
        $beforeQuantity = $this->quantity;
        $this->quantity = max(0, $this->quantity - $quantity);
        $this->save();
        $this->updateStatus();

        return MedicineTransaction::create([
            'medicine_id' => $this->id,
            'type' => $type,
            'quantity' => -$quantity,
            'quantity_before' => $beforeQuantity,
            'quantity_after' => $this->quantity,
            'reason' => $reason,
            'reference_type' => $referenceType,
            'reference_id' => $referenceId,
            'performed_by' => $userId,
        ]);
    }

    /**
     * Dispense medicine for a prescription.
     */
    public function dispense(int $quantity, int $userId, int $prescriptionId): MedicineTransaction
    {
        return $this->removeStock(
            $quantity,
            $userId,
            MedicineTransaction::TYPE_DISPENSED,
            'Dispensed for prescription',
            'prescription',
            $prescriptionId
        );
    }

    /**
     * Scope for available medicines.
     */
    public function scopeAvailable($query)
    {
        return $query->where('status', self::STATUS_AVAILABLE)
                     ->orWhere('status', self::STATUS_LOW_STOCK);
    }

    /**
     * Scope for low stock medicines.
     */
    public function scopeLowStock($query)
    {
        return $query->whereColumn('quantity', '<=', 'minimum_stock')
                     ->where('quantity', '>', 0);
    }

    /**
     * Scope for out of stock medicines.
     */
    public function scopeOutOfStock($query)
    {
        return $query->where('quantity', '<=', 0);
    }

    /**
     * Scope for expired medicines.
     */
    public function scopeExpired($query)
    {
        return $query->whereNotNull('expiry_date')
                     ->where('expiry_date', '<', now());
    }

    /**
     * Scope for expiring soon (within 30 days).
     */
    public function scopeExpiringSoon($query)
    {
        return $query->whereNotNull('expiry_date')
                     ->where('expiry_date', '>', now())
                     ->where('expiry_date', '<=', now()->addDays(30));
    }

    /**
     * Scope filter by RHU.
     */
    public function scopeForRhu($query, $rhu)
    {
        return $query->where('rhu_assigned', $rhu);
    }

    /**
     * Scope filter by category.
     */
    public function scopeCategory($query, $category)
    {
        return $query->where('category', $category);
    }

    /**
     * Search medicines by name.
     */
    public function scopeSearch($query, $search)
    {
        return $query->where(function ($q) use ($search) {
            $q->where('name', 'like', "%{$search}%")
              ->orWhere('generic_name', 'like', "%{$search}%")
              ->orWhere('brand_name', 'like', "%{$search}%");
        });
    }
}
