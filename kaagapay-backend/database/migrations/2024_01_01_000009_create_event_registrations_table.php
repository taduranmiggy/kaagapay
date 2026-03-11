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
        Schema::create('event_registrations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('event_id')->constrained('events')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->enum('status', ['pending', 'confirmed', 'attended', 'no_show', 'cancelled'])->default('pending');
            
            // Auto-filled profile data (snapshot at registration time)
            $table->string('full_name');
            $table->date('date_of_birth')->nullable();
            $table->string('phone_number')->nullable();
            $table->string('address')->nullable();
            $table->text('medical_conditions')->nullable();
            
            // Priority Queue fields
            $table->integer('priority_score')->default(0);
            $table->enum('age_group', ['child', 'adult', 'senior'])->default('adult');
            $table->boolean('has_medical_priority')->default(false);
            $table->text('priority_factors')->nullable(); // JSON: reasons for priority
            
            // Queue ticket
            $table->string('queue_ticket_number')->nullable();
            $table->timestamp('queue_issued_at')->nullable();
            $table->integer('queue_position')->nullable();
            
            // Additional registration data
            $table->text('notes')->nullable();
            $table->timestamp('confirmed_at')->nullable();
            $table->timestamp('attended_at')->nullable();
            $table->timestamps();

            $table->unique(['event_id', 'user_id']); // One registration per user per event
            $table->index('status');
            $table->index('priority_score');
            $table->index('queue_ticket_number');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('event_registrations');
    }
};
