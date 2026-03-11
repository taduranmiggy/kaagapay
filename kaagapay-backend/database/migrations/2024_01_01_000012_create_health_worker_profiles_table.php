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
        Schema::create('health_worker_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained('users')->onDelete('cascade');
            
            // Professional Details
            $table->string('license_number', 50)->nullable();
            $table->string('specialization', 100)->nullable();
            $table->enum('position', ['doctor', 'nurse', 'midwife', 'bhw', 'dentist', 'lab_technician', 'pharmacist', 'it_personnel'])->default('nurse');
            $table->string('department', 100)->nullable();
            
            // Digital Signature
            $table->string('signature_image_path')->nullable();
            $table->string('electronic_signature_hash')->nullable();
            
            // Telemedicine Availability
            $table->boolean('is_available_telemedicine')->default(true);
            $table->json('consultation_hours')->nullable(); // {monday: [{start: '08:00', end: '12:00'}], ...}
            $table->integer('max_daily_consultations')->default(20);
            
            // Statistics
            $table->integer('total_consultations')->default(0);
            $table->integer('total_prescriptions_issued')->default(0);
            $table->integer('average_consultation_duration')->nullable(); // in minutes
            
            // Verification
            $table->timestamp('verified_at')->nullable();
            $table->foreignId('verified_by')->nullable()->constrained('users')->onDelete('set null');
            
            $table->timestamps();
            
            $table->index('user_id');
            $table->index('license_number');
            $table->index('position');
            $table->index('is_available_telemedicine');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('health_worker_profiles');
    }
};
