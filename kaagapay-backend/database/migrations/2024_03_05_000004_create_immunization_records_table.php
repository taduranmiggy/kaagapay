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
        Schema::create('immunization_records', function (Blueprint $table) {
            $table->id();
            $table->foreignId('patient_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('administered_by')->nullable()->constrained('users')->onDelete('set null');
            $table->string('rhu_assigned'); // RHU1 or RHU2
            
            // Vaccine Information
            $table->string('vaccine_name'); // BCG, Hepatitis B, OPV, IPV, Pentavalent, PCV, MMR, etc.
            $table->string('vaccine_brand')->nullable();
            $table->string('lot_number')->nullable();
            $table->date('expiry_date')->nullable();
            
            // Dose Information
            $table->integer('dose_number')->default(1); // 1st, 2nd, 3rd dose
            $table->string('dose_series')->nullable(); // e.g., "1 of 3"
            $table->enum('route', ['intramuscular', 'subcutaneous', 'intradermal', 'oral'])->nullable();
            $table->string('site')->nullable(); // Right arm, left thigh, etc.
            
            // Schedule
            $table->date('date_given');
            $table->date('next_dose_date')->nullable();
            
            // Reaction/Notes
            $table->text('adverse_reaction')->nullable();
            $table->text('notes')->nullable();
            
            $table->timestamps();
            
            $table->index('patient_id');
            $table->index('vaccine_name');
            $table->index('date_given');
            $table->index('rhu_assigned');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('immunization_records');
    }
};
