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
        Schema::create('consultations', function (Blueprint $table) {
            $table->id();
            $table->string('consultation_number', 50)->unique(); // e.g., CONS-2026-00001
            
            // Participants
            $table->foreignId('patient_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('nurse_id')->nullable()->constrained('users')->onDelete('set null');
            $table->foreignId('doctor_id')->nullable()->constrained('users')->onDelete('set null');
            
            // Consultation Details
            $table->text('chief_complaint');
            $table->text('symptoms')->nullable();
            $table->text('medical_history')->nullable();
            $table->json('vital_signs')->nullable(); // {bp, temp, pulse, weight, height, etc.}
            
            // Triage & Assessment
            $table->text('triage_notes')->nullable();
            $table->timestamp('triage_completed_at')->nullable();
            $table->text('doctor_assessment')->nullable();
            $table->text('diagnosis')->nullable();
            $table->text('treatment_plan')->nullable();
            
            // Consultation Type
            $table->enum('consultation_type', ['virtual', 'phone', 'chat', 'video', 'walk_in'])->default('chat');
            
            // Status Workflow
            $table->enum('status', [
                'pending',
                'nurse_review',
                'doctor_assigned',
                'in_consultation',
                'completed',
                'cancelled',
                'follow_up_needed',
                'referred'
            ])->default('pending');
            
            // RHU Assignment
            $table->string('rhu_assigned', 10); // RHU1 or RHU2
            
            // Scheduling
            $table->timestamp('scheduled_at')->nullable();
            $table->timestamp('started_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            
            // Follow-up
            $table->boolean('requires_physical_visit')->default(false);
            $table->date('follow_up_date')->nullable();
            $table->text('follow_up_notes')->nullable();
            
            // Priority
            $table->enum('priority', ['low', 'normal', 'high', 'urgent'])->default('normal');
            
            // Attachments (lab results, images, etc.)
            $table->json('attachments')->nullable();
            
            // Cancellation
            $table->text('cancellation_reason')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->foreignId('cancelled_by')->nullable()->constrained('users')->onDelete('set null');
            
            $table->timestamps();
            
            $table->index('consultation_number');
            $table->index('patient_id');
            $table->index('nurse_id');
            $table->index('doctor_id');
            $table->index('status');
            $table->index('rhu_assigned');
            $table->index('scheduled_at');
            $table->index('priority');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('consultations');
    }
};
