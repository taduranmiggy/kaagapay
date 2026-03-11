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
        Schema::create('family_planning_records', function (Blueprint $table) {
            $table->id();
            $table->foreignId('patient_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('spouse_id')->nullable()->constrained('users')->onDelete('set null');
            $table->foreignId('counseled_by')->nullable()->constrained('users')->onDelete('set null');
            $table->string('rhu_assigned'); // RHU1 or RHU2
            
            // Client Information
            $table->enum('client_type', ['new_acceptor', 'current_user', 'changing_method', 'dropout_restart'])->default('new_acceptor');
            $table->date('date_of_enrollment');
            
            // Method Information
            $table->enum('method', [
                'pills', 
                'iud', 
                'injectables', 
                'implant', 
                'condom', 
                'bbt', // Basal Body Temperature
                'cmm', // Cervical Mucus Method
                'sdm', // Standard Days Method
                'lam', // Lactational Amenorrhea Method
                'btl', // Bilateral Tubal Ligation
                'vasectomy',
                'other'
            ]);
            $table->string('method_brand')->nullable(); // Brand name if applicable
            
            // For IUD/Implant
            $table->date('insertion_date')->nullable();
            $table->date('removal_date')->nullable();
            $table->date('expiry_date')->nullable();
            
            // Medical Eligibility
            $table->text('medical_conditions')->nullable();
            $table->boolean('medically_eligible')->default(true);
            $table->text('side_effects_experienced')->nullable();
            
            // Status
            $table->enum('status', ['active', 'discontinued', 'shifted_method', 'pregnant'])->default('active');
            $table->text('discontinuation_reason')->nullable();
            $table->date('discontinuation_date')->nullable();
            
            $table->text('notes')->nullable();
            $table->timestamps();
            
            $table->index('patient_id');
            $table->index('method');
            $table->index('status');
            $table->index('rhu_assigned');
        });

        // FP Service/Supply Records
        Schema::create('family_planning_services', function (Blueprint $table) {
            $table->id();
            $table->foreignId('fp_record_id')->constrained('family_planning_records')->onDelete('cascade');
            $table->foreignId('provided_by')->nullable()->constrained('users')->onDelete('set null');
            
            $table->date('service_date');
            $table->enum('service_type', ['counseling', 'supply', 'checkup', 'insertion', 'removal', 'followup']);
            
            // Supply Details (for Pills, Condoms, Injectables)
            $table->integer('quantity_given')->nullable();
            $table->string('supply_brand')->nullable();
            $table->date('next_service_date')->nullable();
            
            // Vital Signs during visit
            $table->integer('systolic_bp')->nullable();
            $table->integer('diastolic_bp')->nullable();
            $table->decimal('weight', 5, 2)->nullable();
            
            $table->text('findings')->nullable();
            $table->text('remarks')->nullable();
            
            $table->timestamps();
            
            $table->index('fp_record_id');
            $table->index('service_date');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('family_planning_services');
        Schema::dropIfExists('family_planning_records');
    }
};
