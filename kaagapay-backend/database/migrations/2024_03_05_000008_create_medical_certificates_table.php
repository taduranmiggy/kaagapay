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
        Schema::create('medical_certificates', function (Blueprint $table) {
            $table->id();
            $table->string('certificate_number')->unique(); // Auto-generated
            $table->foreignId('patient_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('issued_by')->constrained('users'); // Doctor who issued
            $table->foreignId('approved_by')->nullable()->constrained('users')->onDelete('set null'); // MHO if needed
            $table->string('rhu_assigned');
            
            // Certificate Details
            $table->enum('certificate_type', [
                'fitness',           // Fit to work/study
                'medical',           // General medical certificate
                'employment',        // Pre-employment
                'travel',            // Fit to travel
                'sick_leave',        // Excuse from work/school
                'mental_health',     // Mental health clearance
                'sports',            // Fit for sports activities
                'clearance',         // Medical clearance
                'birth',             // Birth certificate (live birth)
                'death',             // Death certificate
                'other'
            ]);
            
            // Purpose
            $table->string('purpose');
            $table->text('purpose_details')->nullable();
            
            // Examination Findings
            $table->text('examination_findings')->nullable();
            $table->text('diagnosis')->nullable();
            $table->text('recommendations')->nullable();
            
            // For Sick Leave
            $table->date('illness_start_date')->nullable();
            $table->date('illness_end_date')->nullable();
            $table->integer('sick_days')->nullable();
            
            // Validity
            $table->date('date_issued');
            $table->date('valid_until')->nullable();
            
            // Status
            $table->enum('status', ['draft', 'pending_approval', 'approved', 'issued', 'cancelled'])->default('draft');
            $table->timestamp('approved_at')->nullable();
            $table->timestamp('issued_at')->nullable();
            $table->string('printed_by')->nullable();
            $table->timestamp('printed_at')->nullable();
            
            // Fees
            $table->decimal('fee_amount', 8, 2)->default(0);
            $table->boolean('fee_paid')->default(false);
            $table->string('or_number')->nullable(); // Official Receipt
            
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->softDeletes();
            
            $table->index('patient_id');
            $table->index('certificate_number');
            $table->index('certificate_type');
            $table->index('status');
            $table->index('rhu_assigned');
            $table->index('date_issued');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('medical_certificates');
    }
};
