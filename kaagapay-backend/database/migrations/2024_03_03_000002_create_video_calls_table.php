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
        Schema::create('video_calls', function (Blueprint $table) {
            $table->id();
            $table->string('room_id')->unique();
            $table->foreignId('consultation_id')->constrained()->onDelete('cascade');
            $table->foreignId('initiated_by')->constrained('users')->onDelete('cascade');
            $table->foreignId('patient_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('doctor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('nurse_id')->nullable()->constrained('users')->nullOnDelete();
            $table->enum('status', ['pending', 'ringing', 'connected', 'ended', 'missed', 'declined', 'failed'])->default('pending');
            $table->enum('call_type', ['video', 'voice'])->default('video');
            $table->timestamp('started_at')->nullable();
            $table->timestamp('connected_at')->nullable();
            $table->timestamp('ended_at')->nullable();
            $table->integer('duration_seconds')->nullable();
            $table->enum('end_reason', ['completed', 'patient_left', 'doctor_left', 'connection_lost', 'declined', 'timeout'])->nullable();
            $table->json('participants')->nullable(); // Track who joined/left
            $table->json('call_quality_metrics')->nullable(); // For monitoring
            $table->text('notes')->nullable();
            $table->enum('rhu_assigned', ['RHU1', 'RHU2'])->nullable();
            $table->timestamps();

            $table->index(['consultation_id', 'status']);
            $table->index('started_at');
            $table->index('doctor_id');
        });

        // Add video call support to consultations
        Schema::table('consultations', function (Blueprint $table) {
            if (!Schema::hasColumn('consultations', 'video_call_enabled')) {
                $table->boolean('video_call_enabled')->default(true)->after('consultation_type');
            }
            if (!Schema::hasColumn('consultations', 'video_call_room_id')) {
                $table->string('video_call_room_id')->nullable()->after('video_call_enabled');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('consultations', function (Blueprint $table) {
            $table->dropColumn(['video_call_enabled', 'video_call_room_id']);
        });
        Schema::dropIfExists('video_calls');
    }
};
