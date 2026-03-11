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
        Schema::create('vital_signs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('patient_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('recorded_by')->nullable()->constrained('users')->onDelete('set null');
            $table->foreignId('appointment_id')->nullable()->constrained('appointments')->onDelete('set null');
            $table->string('rhu_assigned'); // RHU1 or RHU2
            
            // Blood Pressure
            $table->integer('systolic_bp')->nullable(); // mmHg
            $table->integer('diastolic_bp')->nullable(); // mmHg
            
            // Other Vital Signs
            $table->decimal('temperature', 4, 1)->nullable(); // Celsius (e.g., 36.5)
            $table->integer('pulse_rate')->nullable(); // beats per minute
            $table->integer('respiratory_rate')->nullable(); // breaths per minute
            $table->integer('oxygen_saturation')->nullable(); // SpO2 percentage
            
            // Anthropometric
            $table->decimal('weight', 5, 2)->nullable(); // kg
            $table->decimal('height', 5, 2)->nullable(); // cm
            $table->decimal('bmi', 4, 2)->nullable(); // calculated
            $table->decimal('waist_circumference', 5, 2)->nullable(); // cm
            
            // Blood Sugar (for diabetic monitoring)
            $table->decimal('blood_sugar', 5, 2)->nullable(); // mg/dL
            $table->enum('blood_sugar_type', ['fasting', 'random', 'postprandial'])->nullable();
            
            // Additional Notes
            $table->text('notes')->nullable();
            $table->timestamp('recorded_at')->useCurrent();
            $table->timestamps();
            
            $table->index('patient_id');
            $table->index('recorded_at');
            $table->index('rhu_assigned');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('vital_signs');
    }
};
