<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Modify the role enum to include super_admin
        // First, we need to drop the enum constraint and recreate it
        Schema::table('users', function (Blueprint $table) {
            // For MySQL, we need to modify the column
            if (DB::getDriverName() === 'mysql') {
                DB::statement("ALTER TABLE users MODIFY COLUMN role ENUM('super_admin', 'admin', 'staff', 'user') DEFAULT 'user'");
            } else {
                // For other databases (PostgreSQL, SQLite), we'll handle differently
                $table->string('role', 20)->default('user')->change();
            }

            // Add accessibility settings JSON column
            $table->json('accessibility_settings')->nullable()->after('is_active');
        });

        // Add index for faster role lookups
        Schema::table('users', function (Blueprint $table) {
            // Index already exists, skip if needed
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('accessibility_settings');
            
            if (DB::getDriverName() === 'mysql') {
                DB::statement("ALTER TABLE users MODIFY COLUMN role ENUM('admin', 'staff', 'user') DEFAULT 'user'");
            }
        });
    }
};
