<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     * Adds MHO/Super Admin approval fields to consultations and prescriptions.
     * This implements Process 4.0 (Consultation Approval) and Process 5.0 (Validate Prescription)
     * from the system DFD.
     */
    public function up(): void
    {
        // Add MHO approval fields to consultations
        Schema::table('consultations', function (Blueprint $table) {
            $table->foreignId('mho_reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('mho_reviewed_at')->nullable();
            $table->text('mho_approval_notes')->nullable();
            $table->text('mho_rejection_reason')->nullable();
        });

        // Add MHO validation fields to prescriptions
        Schema::table('prescriptions', function (Blueprint $table) {
            $table->foreignId('validated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('validated_at')->nullable();
            $table->text('validation_notes')->nullable();
            $table->text('rejection_reason')->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('consultations', function (Blueprint $table) {
            $table->dropForeign(['mho_reviewed_by']);
            $table->dropColumn(['mho_reviewed_by', 'mho_reviewed_at', 'mho_approval_notes', 'mho_rejection_reason']);
        });

        Schema::table('prescriptions', function (Blueprint $table) {
            $table->dropForeign(['validated_by']);
            $table->dropColumn(['validated_by', 'validated_at', 'validation_notes', 'rejection_reason']);
        });
    }
};
