<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('prescriptions', function (Blueprint $table) {
            $table->id();
            $table->string('prescription_number', 50)->unique(); // e.g., RX-2026-00001
            
            // Relationships
            $table->foreignId('consultation_id')->nullable()->constrained('consultations')->onDelete('set null');
            $table->foreignId('patient_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('prescribed_by')->constrained('users')->onDelete('restrict');
            
            // Prescription Details
            $table->text('diagnosis')->nullable();
            $table->json('medications'); // Array of {drug_name, dosage, frequency, duration, form, route, quantity, instructions}
            $table->text('special_instructions')->nullable();
            
            // OCR Processing (for handwritten prescriptions)
            $table->string('handwritten_image_path')->nullable();
            $table->boolean('ocr_processed')->default(false);
            $table->decimal('ocr_accuracy_score', 5, 2)->nullable();
            $table->text('ocr_raw_text')->nullable();
            
            // Status
            $table->enum('status', ['draft', 'issued', 'dispensed', 'expired', 'cancelled'])->default('draft');
            $table->timestamp('issued_at')->nullable();
            $table->timestamp('dispensed_at')->nullable();
            $table->timestamp('expires_at')->nullable();
            
            // Digital Signature
            $table->string('doctor_signature_path')->nullable();
            $table->string('electronic_signature_hash')->nullable();
            $table->boolean('is_digitally_signed')->default(false);
            
            // PDF Generation
            $table->string('pdf_path')->nullable();
            $table->timestamp('pdf_generated_at')->nullable();
            
            // Pharmacy Information (if dispensed)
            $table->string('dispensed_by')->nullable();
            $table->string('pharmacy_name')->nullable();
            $table->text('dispensing_notes')->nullable();
            
            // RHU Assignment
            $table->string('rhu_assigned', 10); // RHU1 or RHU2
            
            // Notes
            $table->text('notes')->nullable();
            
            $table->timestamps();
            
            $table->index('prescription_number');
            $table->index('consultation_id');
            $table->index('patient_id');
            $table->index('prescribed_by');
            $table->index('status');
            $table->index('issued_at');
            $table->index('rhu_assigned');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('prescriptions');
    }
};
