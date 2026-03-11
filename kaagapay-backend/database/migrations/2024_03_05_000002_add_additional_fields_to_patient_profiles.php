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
        Schema::table('patient_profiles', function (Blueprint $table) {
            // Additional Demographics
            $table->string('occupation')->nullable()->after('civil_status');
            $table->string('religion')->nullable()->after('occupation');
            $table->string('nationality')->default('Filipino')->after('religion');
            
            // Government Program Beneficiary
            $table->boolean('is_4ps_member')->default(false)->after('philhealth_category');
            $table->string('4ps_id_number')->nullable()->after('is_4ps_member');
            
            // PWD & Senior Citizen
            $table->string('pwd_id')->nullable()->after('4ps_id_number');
            $table->enum('pwd_type', ['visual', 'hearing', 'speech', 'physical', 'mental', 'psychosocial', 'learning', 'multiple'])->nullable()->after('pwd_id');
            $table->string('senior_citizen_id')->nullable()->after('pwd_type');
            
            // Additional indices
            $table->index('is_4ps_member');
            $table->index('pwd_id');
            $table->index('senior_citizen_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('patient_profiles', function (Blueprint $table) {
            $table->dropIndex(['is_4ps_member']);
            $table->dropIndex(['pwd_id']);
            $table->dropIndex(['senior_citizen_id']);
            $table->dropColumn([
                'occupation',
                'religion',
                'nationality',
                'is_4ps_member',
                '4ps_id_number',
                'pwd_id',
                'pwd_type',
                'senior_citizen_id'
            ]);
        });
    }
};
