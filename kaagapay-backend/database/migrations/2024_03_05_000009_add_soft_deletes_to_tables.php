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
        // Add soft deletes to records table
        if (!Schema::hasColumn('records', 'deleted_at')) {
            Schema::table('records', function (Blueprint $table) {
                $table->softDeletes();
            });
        }

        // Add soft deletes and additional fields to appointments table
        Schema::table('appointments', function (Blueprint $table) {
            if (!Schema::hasColumn('appointments', 'deleted_at')) {
                $table->softDeletes();
            }
            if (!Schema::hasColumn('appointments', 'reminder_sent_at')) {
                $table->timestamp('reminder_sent_at')->nullable();
            }
            if (!Schema::hasColumn('appointments', 'cancellation_reason')) {
                $table->text('cancellation_reason')->nullable();
            }
            if (!Schema::hasColumn('appointments', 'followup_date')) {
                $table->date('followup_date')->nullable();
            }
        });

        // Add soft deletes to prescriptions table
        if (!Schema::hasColumn('prescriptions', 'deleted_at')) {
            Schema::table('prescriptions', function (Blueprint $table) {
                $table->softDeletes();
            });
        }

        // Note: medicines table already has soft deletes

        // Add soft deletes to consultations table
        if (!Schema::hasColumn('consultations', 'deleted_at')) {
            Schema::table('consultations', function (Blueprint $table) {
                $table->softDeletes();
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('records', function (Blueprint $table) {
            $table->dropSoftDeletes();
        });

        Schema::table('appointments', function (Blueprint $table) {
            $table->dropSoftDeletes();
            $table->dropColumn(['reminder_sent_at', 'cancellation_reason', 'followup_date']);
        });

        Schema::table('prescriptions', function (Blueprint $table) {
            $table->dropSoftDeletes();
        });

        // Note: medicines table soft deletes not modified

        Schema::table('consultations', function (Blueprint $table) {
            $table->dropSoftDeletes();
        });
    }
};
