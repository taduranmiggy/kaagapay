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
        Schema::table('queues', function (Blueprint $table) {
            $table->integer('priority_score')->default(50)->after('position');
            $table->integer('age')->nullable()->after('priority_score');
            $table->string('chief_complaint')->nullable()->after('age');
            $table->json('vital_signs')->nullable()->after('chief_complaint');
            $table->json('medical_history')->nullable()->after('vital_signs');
            $table->boolean('is_emergency')->default(false)->after('medical_history');
            $table->boolean('is_pwd')->default(false)->after('is_emergency'); // Person with Disability
            $table->boolean('is_senior')->default(false)->after('is_pwd'); // Senior Citizen
            $table->boolean('is_pregnant')->default(false)->after('is_senior');
            $table->text('ai_recommendation')->nullable()->after('is_pregnant');
            $table->timestamp('triage_completed_at')->nullable()->after('ai_recommendation');
            
            // Add index for priority-based queries
            $table->index(['priority_score', 'created_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('queues', function (Blueprint $table) {
            $table->dropColumn([
                'priority_score',
                'age',
                'chief_complaint',
                'vital_signs',
                'medical_history',
                'is_emergency',
                'is_pwd',
                'is_senior',
                'is_pregnant',
                'ai_recommendation',
                'triage_completed_at'
            ]);
        });
    }
};
