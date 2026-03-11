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
        Schema::create('announcements', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->text('content');
            $table->text('summary')->nullable(); // Short version for SMS
            
            // Type & Priority
            $table->enum('type', ['advisory', 'reminder', 'alert', 'news', 'policy', 'health_tip'])->default('advisory');
            $table->enum('priority', ['low', 'normal', 'high', 'urgent'])->default('normal');
            
            // Targeting
            $table->string('rhu_assigned', 10)->nullable(); // NULL = both RHUs
            $table->enum('target_audience', ['all', 'patients', 'senior_citizens', 'children', 'pregnant', 'health_workers', 'program_specific'])->default('all');
            $table->string('target_program')->nullable(); // Specific program name if program_specific
            $table->json('target_barangays')->nullable(); // Specific barangays if any
            
            // Status
            $table->enum('status', ['draft', 'pending_approval', 'approved', 'published', 'archived'])->default('draft');
            $table->timestamp('published_at')->nullable();
            $table->timestamp('expires_at')->nullable();
            
            // Approval
            $table->foreignId('approved_by')->nullable()->constrained('users')->onDelete('set null');
            $table->timestamp('approved_at')->nullable();
            $table->text('rejection_reason')->nullable();
            
            // Visibility
            $table->boolean('is_pinned')->default(false);
            $table->boolean('is_featured')->default(false);
            $table->boolean('send_push_notification')->default(true);
            $table->boolean('send_sms')->default(false);
            
            // Media
            $table->string('image_url')->nullable();
            $table->json('attachments')->nullable();
            
            // Metadata
            $table->foreignId('created_by')->constrained('users')->onDelete('cascade');
            $table->integer('views_count')->default(0);
            
            $table->timestamps();
            
            $table->index('status');
            $table->index('published_at');
            $table->index('rhu_assigned');
            $table->index('priority');
            $table->index('type');
            $table->index('target_audience');
            $table->index('is_pinned');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('announcements');
    }
};
