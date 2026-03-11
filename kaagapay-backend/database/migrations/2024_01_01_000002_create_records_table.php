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
        Schema::create('records', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->string('record_type'); // Type of record (health record, service request, etc.)
            $table->string('title');
            $table->longText('description')->nullable();
            $table->json('data')->nullable(); // Flexible storage for various data types
            $table->string('rhu_assigned'); // RHU1 or RHU2
            $table->enum('status', ['draft', 'submitted', 'approved', 'rejected'])->default('draft');
            $table->timestamp('submitted_at')->nullable();
            $table->timestamps();

            $table->index('user_id');
            $table->index('record_type');
            $table->index('status');
            $table->index('rhu_assigned');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('records');
    }
};
