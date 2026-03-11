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
        Schema::create('referrals', function (Blueprint $table) {
            $table->id();
            $table->string('referral_number')->unique(); // Auto-generated reference number
            $table->foreignId('patient_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('referred_by')->constrained('users')->onDelete('cascade');
            $table->foreignId('approved_by')->nullable()->constrained('users')->onDelete('set null'); // MHO approval
            $table->string('rhu_assigned'); // Originating RHU
            
            // Referral Details
            $table->enum('referral_type', ['emergency', 'routine', 'specialist', 'diagnostic']);
            $table->enum('urgency', ['immediate', 'urgent', 'routine'])->default('routine');
            
            // Destination
            $table->string('referred_to_facility'); // Hospital/Clinic name
            $table->string('referred_to_department')->nullable();
            $table->string('referred_to_physician')->nullable();
            
            // Clinical Information
            $table->text('chief_complaint');
            $table->text('diagnosis')->nullable();
            $table->text('clinical_findings')->nullable();
            $table->text('treatment_given')->nullable();
            $table->text('reason_for_referral');
            
            // Vital Signs at Referral
            $table->integer('systolic_bp')->nullable();
            $table->integer('diastolic_bp')->nullable();
            $table->decimal('temperature', 4, 1)->nullable();
            $table->integer('pulse_rate')->nullable();
            $table->integer('respiratory_rate')->nullable();
            
            // Status Tracking
            $table->enum('status', ['pending', 'approved', 'sent', 'received', 'completed', 'cancelled'])->default('pending');
            $table->timestamp('approved_at')->nullable();
            $table->timestamp('sent_at')->nullable();
            $table->timestamp('received_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            
            // Feedback from receiving facility
            $table->text('feedback')->nullable();
            $table->string('feedback_by')->nullable();
            $table->timestamp('feedback_at')->nullable();
            
            // Transportation
            $table->enum('transport_used', ['ambulance', 'private', 'public', 'walked'])->nullable();
            $table->boolean('accompanied_by_staff')->default(false);
            $table->string('accompanying_staff_name')->nullable();
            
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->softDeletes();
            
            $table->index('patient_id');
            $table->index('referral_number');
            $table->index('status');
            $table->index('referral_type');
            $table->index('rhu_assigned');
            $table->index('created_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('referrals');
    }
};
