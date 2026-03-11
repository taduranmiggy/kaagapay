<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Cross-RHU Access Control Tables
     * 
     * This migration creates tables for:
     * 1. Cross-RHU access requests - Request access to patients from other RHUs
     * 2. RHU assignments for patients - Track which RHU a patient belongs to
     */
    public function up(): void
    {
        // Add rhu_assigned to users if not exists (for patients)
        if (!Schema::hasColumn('users', 'rhu_assigned')) {
            Schema::table('users', function (Blueprint $table) {
                $table->enum('rhu_assigned', ['rhu_1', 'rhu_2', 'both'])->nullable()->after('role');
            });
        }

        // Cross-RHU Access Requests
        Schema::create('cross_rhu_access_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('requester_id')->constrained('users')->onDelete('cascade'); // Staff requesting access
            $table->foreignId('patient_id')->constrained('users')->onDelete('cascade'); // Patient to access
            $table->string('requester_rhu'); // rhu_1 or rhu_2
            $table->string('patient_rhu'); // rhu_1 or rhu_2
            $table->text('reason'); // Why access is needed
            $table->string('access_type'); // view_only, full_access, emergency
            $table->integer('duration_hours')->default(24); // How long access is granted
            $table->enum('status', ['pending', 'approved', 'denied', 'expired', 'revoked'])->default('pending');
            $table->foreignId('reviewed_by')->nullable()->constrained('users')->onDelete('set null');
            $table->timestamp('reviewed_at')->nullable();
            $table->text('review_notes')->nullable();
            $table->timestamp('access_granted_until')->nullable();
            $table->timestamps();
            
            $table->index(['requester_id', 'status']);
            $table->index(['patient_id', 'status']);
            $table->index('status');
        });

        // Track active cross-RHU access grants
        Schema::create('active_cross_rhu_access', function (Blueprint $table) {
            $table->id();
            $table->foreignId('request_id')->constrained('cross_rhu_access_requests')->onDelete('cascade');
            $table->foreignId('user_id')->constrained()->onDelete('cascade'); // Staff with access
            $table->foreignId('patient_id')->constrained('users')->onDelete('cascade');
            $table->string('access_type'); // view_only, full_access
            $table->timestamp('granted_at')->useCurrent();
            $table->timestamp('expires_at')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            
            $table->index(['user_id', 'patient_id', 'is_active']);
            $table->index('expires_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('active_cross_rhu_access');
        Schema::dropIfExists('cross_rhu_access_requests');
        
        if (Schema::hasColumn('users', 'rhu_assigned')) {
            Schema::table('users', function (Blueprint $table) {
                $table->dropColumn('rhu_assigned');
            });
        }
    }
};
