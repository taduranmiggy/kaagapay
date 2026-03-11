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
        Schema::table('users', function (Blueprint $table) {
            $table->string('position')->nullable()->after('role'); // Doctor, Nurse, Midwife, BHW, Staff
            $table->string('license_number')->nullable()->after('position'); // PRC License for health workers
            $table->string('profile_photo')->nullable()->after('license_number');
            
            $table->index('position');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['position']);
            $table->dropColumn(['position', 'license_number', 'profile_photo']);
        });
    }
};
