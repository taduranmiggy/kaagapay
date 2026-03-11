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
        Schema::create('sms_logs', function (Blueprint $table) {
            $table->id();
            
            // Related records
            $table->uuid('notification_id')->nullable();
            $table->foreignId('announcement_id')->nullable()->constrained('announcements')->onDelete('set null');
            $table->foreignId('user_id')->nullable()->constrained('users')->onDelete('set null');
            
            // Recipient
            $table->string('recipient_phone', 20);
            $table->string('recipient_name')->nullable();
            
            // Message
            $table->text('message_content');
            $table->enum('message_type', ['notification', 'announcement', 'reminder', 'verification', 'emergency'])->default('notification');
            
            // Provider Details (Semaphore API)
            $table->string('provider', 50)->default('Semaphore');
            $table->string('provider_message_id', 100)->nullable();
            $table->string('provider_status')->nullable();
            
            // Status
            $table->enum('status', ['pending', 'queued', 'sent', 'delivered', 'failed', 'cancelled'])->default('pending');
            $table->timestamp('queued_at')->nullable();
            $table->timestamp('sent_at')->nullable();
            $table->timestamp('delivered_at')->nullable();
            $table->text('failed_reason')->nullable();
            
            // Cost tracking
            $table->decimal('cost', 8, 4)->nullable();
            $table->string('currency', 3)->default('PHP');
            
            // Retry handling
            $table->integer('retry_count')->default(0);
            $table->integer('max_retries')->default(3);
            $table->timestamp('next_retry_at')->nullable();
            
            $table->timestamps();
            
            // Add foreign key for notifications (UUID)
            $table->foreign('notification_id')
                ->references('id')
                ->on('notifications')
                ->onDelete('set null');
            
            $table->index('recipient_phone');
            $table->index('status');
            $table->index('message_type');
            $table->index('sent_at');
            $table->index('notification_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('sms_logs');
    }
};
