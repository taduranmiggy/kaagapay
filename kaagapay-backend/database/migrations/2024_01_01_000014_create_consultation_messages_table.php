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
        Schema::create('consultation_messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('consultation_id')->constrained('consultations')->onDelete('cascade');
            $table->foreignId('sender_id')->constrained('users')->onDelete('cascade');
            
            // Message Content
            $table->enum('message_type', ['text', 'image', 'file', 'voice_note', 'video', 'system'])->default('text');
            $table->text('message_content');
            $table->string('attachment_path')->nullable();
            $table->string('attachment_name')->nullable();
            $table->string('attachment_type')->nullable(); // MIME type
            $table->unsignedBigInteger('attachment_size')->nullable();
            
            // Read Status
            $table->boolean('is_read')->default(false);
            $table->timestamp('read_at')->nullable();
            
            // Metadata
            $table->json('metadata')->nullable(); // For additional info like image dimensions, duration, etc.
            
            $table->timestamps();
            
            $table->index('consultation_id');
            $table->index('sender_id');
            $table->index('created_at');
            $table->index(['consultation_id', 'is_read']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('consultation_messages');
    }
};
