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
        Schema::create('screening_results', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->onDelete('cascade');
            $table->string('email')->nullable();
            $table->string('phone_number')->nullable();
            
            // Health screening questions
            $table->boolean('has_symptoms')->default(false); // Current COVID-19 like symptoms
            $table->text('symptom_list')->nullable(); // List of symptoms if has_symptoms=true
            $table->boolean('recent_travel')->default(false); // Traveled in last 14 days
            $table->boolean('close_contact')->default(false); // Close contact with confirmed case
            $table->boolean('chronic_conditions')->default(false); // Has chronic medical conditions
            $table->json('chronic_conditions_list')->nullable(); // List of chronic conditions
            
            // Demographics
            $table->integer('age')->nullable();
            $table->enum('gender', ['male', 'female', 'other'])->nullable();
            $table->boolean('is_pregnant')->default(false);
            $table->boolean('is_senior')->default(false); // 60+
            $table->boolean('is_pwd')->default(false);
            
            // Risk assessment
            $table->enum('risk_level', ['low', 'medium', 'high', 'urgent'])->default('low');
            $table->text('recommendation')->nullable();
            $table->boolean('cleared_for_registration')->default(true);
            
            // Timestamps
            $table->timestamp('screened_at')->useCurrent();
            $table->timestamps();

            $table->index('user_id');
            $table->index('email');
            $table->index('risk_level');
            $table->index('screened_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('screening_results');
    }
};
