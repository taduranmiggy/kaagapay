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
        Schema::create('notifications', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            
            // Notification type and category
            $table->string('type'); // appointment_reminder, queue_update, event_reminder, system, etc.
            $table->string('category')->default('general'); // appointments, queue, events, records, system
            
            // Content
            $table->string('title');
            $table->text('message');
            $table->json('data')->nullable(); // Additional data (appointment_id, event_id, etc.)
            
            // Delivery channels
            $table->boolean('send_sms')->default(false);
            $table->boolean('send_email')->default(false);
            $table->boolean('send_push')->default(true);
            
            // Delivery status
            $table->boolean('sms_sent')->default(false);
            $table->timestamp('sms_sent_at')->nullable();
            $table->boolean('email_sent')->default(false);
            $table->timestamp('email_sent_at')->nullable();
            $table->boolean('push_sent')->default(false);
            $table->timestamp('push_sent_at')->nullable();
            
            // Read status
            $table->timestamp('read_at')->nullable();
            
            // Priority and scheduling
            $table->enum('priority', ['low', 'normal', 'high', 'urgent'])->default('normal');
            $table->timestamp('scheduled_at')->nullable(); // For scheduled notifications
            $table->boolean('is_processed')->default(false);
            
            // Action links
            $table->string('action_url')->nullable();
            $table->string('action_text')->nullable();
            
            $table->timestamps();
            
            // Indexes for efficient querying
            $table->index(['user_id', 'read_at']);
            $table->index(['user_id', 'category']);
            $table->index(['is_processed', 'scheduled_at']);
            $table->index('type');
        });

        // Add notification preferences to users table
        Schema::table('users', function (Blueprint $table) {
            $table->json('notification_preferences')->nullable()->after('accessibility_settings');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('notifications');
        
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('notification_preferences');
        });
    }
};
