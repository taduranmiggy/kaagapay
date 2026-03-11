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
        Schema::create('prenatal_records', function (Blueprint $table) {
            $table->id();
            $table->foreignId('patient_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('attending_midwife')->nullable()->constrained('users')->onDelete('set null');
            $table->string('rhu_assigned'); // RHU1 or RHU2
            
            // Pregnancy Information
            $table->date('lmp')->nullable(); // Last Menstrual Period
            $table->date('edc')->nullable(); // Expected Date of Confinement
            $table->integer('gravidity')->default(1); // Number of pregnancies
            $table->integer('parity')->default(0); // Number of deliveries
            $table->integer('abortion')->default(0);
            $table->integer('living_children')->default(0);
            
            // Risk Assessment
            $table->enum('risk_category', ['low', 'high'])->default('low');
            $table->text('risk_factors')->nullable();
            
            // Birth Plan
            $table->enum('planned_delivery_place', ['hospital', 'lying_in', 'home', 'rhu'])->nullable();
            $table->string('planned_facility')->nullable();
            $table->enum('planned_delivery_type', ['normal', 'cesarean'])->nullable();
            
            // Status
            $table->enum('status', ['active', 'delivered', 'miscarriage', 'transferred'])->default('active');
            $table->date('delivery_date')->nullable();
            $table->enum('delivery_outcome', ['live_birth', 'stillbirth', 'miscarriage'])->nullable();
            
            // TT Vaccination
            $table->integer('tt_doses_received')->default(0);
            $table->date('last_tt_date')->nullable();
            
            $table->text('notes')->nullable();
            $table->timestamps();
            
            $table->index('patient_id');
            $table->index('status');
            $table->index('risk_category');
            $table->index('rhu_assigned');
            $table->index('edc');
        });

        // Prenatal Checkup Visits
        Schema::create('prenatal_visits', function (Blueprint $table) {
            $table->id();
            $table->foreignId('prenatal_record_id')->constrained('prenatal_records')->onDelete('cascade');
            $table->foreignId('attended_by')->nullable()->constrained('users')->onDelete('set null');
            
            // Visit Information
            $table->date('visit_date');
            $table->integer('aog_weeks')->nullable(); // Age of Gestation in weeks
            $table->integer('visit_number')->default(1);
            
            // Vital Signs
            $table->integer('systolic_bp')->nullable();
            $table->integer('diastolic_bp')->nullable();
            $table->decimal('weight', 5, 2)->nullable();
            
            // Fetal Assessment
            $table->integer('fundic_height')->nullable(); // cm
            $table->string('fetal_heart_tone')->nullable();
            $table->string('fetal_presentation')->nullable(); // Cephalic, Breech, Transverse
            
            // Laboratory
            $table->string('urinalysis_result')->nullable();
            $table->decimal('hemoglobin', 4, 1)->nullable();
            
            // Supplements Given
            $table->boolean('iron_given')->default(false);
            $table->boolean('folic_acid_given')->default(false);
            $table->boolean('calcium_given')->default(false);
            
            $table->text('findings')->nullable();
            $table->text('recommendations')->nullable();
            $table->date('next_visit_date')->nullable();
            
            $table->timestamps();
            
            $table->index('prenatal_record_id');
            $table->index('visit_date');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('prenatal_visits');
        Schema::dropIfExists('prenatal_records');
    }
};
