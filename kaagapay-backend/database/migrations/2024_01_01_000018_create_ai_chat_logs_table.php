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
        Schema::create('ai_chat_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->onDelete('cascade');
            $table->uuid('session_id');
            
            // Message
            $table->enum('message_type', ['user', 'ai', 'system'])->default('user');
            $table->text('message_content');
            
            // Context
            $table->string('intent_detected', 100)->nullable(); // registration_help, queue_inquiry, program_info, etc.
            $table->json('entities_extracted')->nullable(); // Extracted entities from user message
            $table->string('language', 10)->default('en'); // en, tl (Tagalog)
            
            // AI Response Metadata
            $table->string('model_used', 50)->nullable(); // GPT-4, Claude, etc.
            $table->integer('response_time_ms')->nullable();
            $table->decimal('confidence_score', 5, 2)->nullable();
            $table->integer('tokens_used')->nullable();
            
            // Feedback
            $table->boolean('was_helpful')->nullable();
            $table->text('user_feedback')->nullable();
            
            // Error handling
            $table->boolean('had_error')->default(false);
            $table->text('error_message')->nullable();
            
            $table->timestamps();
            
            $table->index('user_id');
            $table->index('session_id');
            $table->index('intent_detected');
            $table->index('created_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('ai_chat_logs');
    }
};
