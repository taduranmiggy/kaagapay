<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Data Privacy Act (RA 10173) Compliance Tables
     * 
     * This migration creates tables for:
     * 1. Consent records - Track patient consent for data collection
     * 2. PHI access logs - Audit trail for Protected Health Information access
     * 3. Data retention policies - Define retention periods per data type
     */
    public function up(): void
    {
        // Consent Records - Track all consent given by patients
        Schema::create('consent_records', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->string('consent_type'); // data_collection, data_sharing, sms_notifications, research
            $table->text('consent_text'); // The exact text the user agreed to
            $table->string('consent_version')->default('1.0'); // Version of consent form
            $table->boolean('is_granted')->default(true);
            $table->ipAddress('ip_address')->nullable();
            $table->string('user_agent')->nullable();
            $table->timestamp('consented_at');
            $table->timestamp('revoked_at')->nullable();
            $table->text('revocation_reason')->nullable();
            $table->timestamps();
            
            $table->index(['user_id', 'consent_type']);
            $table->index('consent_type');
        });

        // PHI Access Logs - Audit trail for all access to Protected Health Information
        Schema::create('phi_access_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('accessed_by')->constrained('users')->onDelete('cascade'); // Who accessed
            $table->foreignId('patient_id')->constrained('users')->onDelete('cascade'); // Whose data was accessed
            $table->string('access_type'); // view, create, update, delete, export, print
            $table->string('resource_type'); // record, appointment, prescription, lab_result, etc.
            $table->unsignedBigInteger('resource_id')->nullable(); // ID of the specific resource
            $table->text('fields_accessed')->nullable(); // JSON array of fields that were accessed
            $table->text('reason')->nullable(); // Reason for access (required for sensitive data)
            $table->ipAddress('ip_address')->nullable();
            $table->string('user_agent')->nullable();
            $table->string('access_location')->nullable(); // rhu_1, rhu_2, remote
            $table->boolean('is_emergency_access')->default(false); // Break-the-glass access
            $table->timestamp('accessed_at');
            $table->timestamps();
            
            $table->index(['patient_id', 'accessed_at']);
            $table->index(['accessed_by', 'accessed_at']);
            $table->index('resource_type');
            $table->index('access_type');
        });

        // Data Retention Policies - Define how long different data types are kept
        Schema::create('data_retention_policies', function (Blueprint $table) {
            $table->id();
            $table->string('data_type')->unique(); // medical_records, appointments, logs, etc.
            $table->string('description');
            $table->integer('retention_days'); // Number of days to retain
            $table->string('legal_basis')->nullable(); // RA 10173, DOH AO, etc.
            $table->boolean('requires_consent_for_extension')->default(false);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // Privacy Notice Acknowledgments - Track who has read the privacy notice
        Schema::create('privacy_notice_acknowledgments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->string('notice_version'); // Version of privacy notice
            $table->timestamp('acknowledged_at');
            $table->ipAddress('ip_address')->nullable();
            $table->timestamps();
            
            $table->unique(['user_id', 'notice_version']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('privacy_notice_acknowledgments');
        Schema::dropIfExists('data_retention_policies');
        Schema::dropIfExists('phi_access_logs');
        Schema::dropIfExists('consent_records');
    }
};
