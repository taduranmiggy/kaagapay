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
        Schema::create('appointments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->string('appointment_type'); // Type of appointment
            $table->string('title');
            $table->longText('description')->nullable();
            $table->date('scheduled_date');
            $table->time('scheduled_time');
            $table->string('rhu_assigned'); // RHU1 or RHU2
            $table->enum('status', ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show'])->default('pending');
            $table->unsignedInteger('queue_number')->nullable();
            $table->longText('notes')->nullable();
            $table->timestamps();

            $table->index('user_id');
            $table->index('appointment_type');
            $table->index('status');
            $table->index('rhu_assigned');
            $table->index('scheduled_date');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('appointments');
    }
};
