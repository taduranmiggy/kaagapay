<?php

namespace App\Services;

use App\Models\SmsLog;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class SmsService
{
    protected $apiKey;
    protected $senderId;
    protected $provider; // 'semaphore' or 'twilio'
    
    public function __construct()
    {
        $this->provider = config('services.sms.provider', 'semaphore');
        $this->apiKey = config('services.sms.api_key');
        $this->senderId = config('services.sms.sender_id', 'KAAGAPAY');
    }

    /**
     * Send SMS notification
     */
    public function send(string $phoneNumber, string $message, ?int $userId = null): bool
    {
        try {
            // Clean phone number (remove spaces, dashes, etc.)
            $cleanNumber = $this->cleanPhoneNumber($phoneNumber);
            
            // Validate Philippine phone number
            if (!$this->isValidPhilippineNumber($cleanNumber)) {
                throw new \Exception("Invalid Philippine phone number: {$phoneNumber}");
            }

            // Send based on provider
            $success = match($this->provider) {
                'semaphore' => $this->sendViaSemaphore($cleanNumber, $message),
                'twilio' => $this->sendViaTwilio($cleanNumber, $message),
                default => throw new \Exception("Unsupported SMS provider: {$this->provider}")
            };

            // Log SMS
            SmsLog::create([
                'user_id' => $userId,
                'phone_number' => $cleanNumber,
                'message' => $message,
                'provider' => $this->provider,
                'status' => $success ? 'sent' : 'failed',
                'sent_at' => $success ? now() : null,
            ]);

            return $success;
        } catch (\Exception $e) {
            Log::error('SMS send failed', [
                'phone' => $phoneNumber,
                'error' => $e->getMessage(),
            ]);

            // Log failed attempt
            SmsLog::create([
                'user_id' => $userId,
                'phone_number' => $phoneNumber,
                'message' => $message,
                'provider' => $this->provider,
                'status' => 'failed',
                'error_message' => $e->getMessage(),
            ]);

            return false;
        }
    }

    /**
     * Send via Semaphore (Philippine SMS provider)
     */
    protected function sendViaSemaphore(string $phoneNumber, string $message): bool
    {
        if (!$this->apiKey) {
            Log::warning('Semaphore API key not configured - SMS not sent');
            return false;
        }

        $response = Http::post('https://api.semaphore.co/api/v4/messages', [
            'apikey' => $this->apiKey,
            'number' => $phoneNumber,
            'message' => $message,
            'sendername' => $this->senderId,
        ]);

        return $response->successful();
    }

    /**
     * Send via Twilio
     */
    protected function sendViaTwilio(string $phoneNumber, string $message): bool
    {
        if (!$this->apiKey) {
            Log::warning('Twilio credentials not configured - SMS not sent');
            return false;
        }

        $accountSid = config('services.sms.twilio_account_sid');
        $authToken = $this->apiKey;
        $twilioNumber = config('services.sms.twilio_number');

        $response = Http::withBasicAuth($accountSid, $authToken)
            ->asForm()
            ->post("https://api.twilio.com/2010-04-01/Accounts/{$accountSid}/Messages.json", [
                'From' => $twilioNumber,
                'To' => $phoneNumber,
                'Body' => $message,
            ]);

        return $response->successful();
    }

    /**
     * Send queue notification
     */
    public function sendQueueNotification(string $phoneNumber, string $queueNumber, string $status, ?int $userId = null): bool
    {
        $message = match($status) {
            'waiting' => "KAAGAPAY: Your queue number is {$queueNumber}. Please wait for your turn. Thank you!",
            'serving' => "KAAGAPAY: Queue number {$queueNumber} - Please proceed to the consultation area. Thank you!",
            'next' => "KAAGAPAY: Queue number {$queueNumber} - You're next! Please prepare for your consultation. Thank you!",
            default => "KAAGAPAY: Your queue status has been updated to {$status}. Queue number: {$queueNumber}",
        };

        return $this->send($phoneNumber, $message, $userId);
    }

    /**
     * Send appointment reminder
     */
    public function sendAppointmentReminder(string $phoneNumber, string $date, string $time, ?int $userId = null): bool
    {
        $message = "KAAGAPAY: Reminder - You have an appointment on {$date} at {$time}. Please arrive 15 minutes early. Thank you!";
        return $this->send($phoneNumber, $message, $userId);
    }

    /**
     * Send prescription ready notification
     */
    public function sendPrescriptionReady(string $phoneNumber, string $patientName, ?int $userId = null): bool
    {
        $message = "KAAGAPAY: Hello {$patientName}, your prescription is ready for pickup at the RHU. Please bring a valid ID. Thank you!";
        return $this->send($phoneNumber, $message, $userId);
    }

    /**
     * Send emergency alert
     */
    public function sendEmergencyAlert(string $phoneNumber, string $message, ?int $userId = null): bool
    {
        $emergencyMessage = "🚨 KAAGAPAY EMERGENCY ALERT: {$message}";
        return $this->send($phoneNumber, $emergencyMessage, $userId);
    }

    /**
     * Clean phone number
     */
    protected function cleanPhoneNumber(string $phoneNumber): string
    {
        // Remove all non-numeric characters
        $cleaned = preg_replace('/[^0-9+]/', '', $phoneNumber);
        
        // Convert to international format if needed
        if (str_starts_with($cleaned, '09')) {
            $cleaned = '+63' . substr($cleaned, 1);
        } elseif (str_starts_with($cleaned, '9') && strlen($cleaned) === 10) {
            $cleaned = '+63' . $cleaned;
        } elseif (!str_starts_with($cleaned, '+')) {
            $cleaned = '+' . $cleaned;
        }
        
        return $cleaned;
    }

    /**
     * Validate Philippine phone number
     */
    protected function isValidPhilippineNumber(string $phoneNumber): bool
    {
        // Valid formats: +639XXXXXXXXX or 09XXXXXXXXX
        $pattern = '/^(\+639|09)\d{9}$/';
        return preg_match($pattern, $phoneNumber) === 1;
    }

    /**
     * Get SMS balance (for Semaphore)
     */
    public function getBalance(): ?float
    {
        if ($this->provider !== 'semaphore' || !$this->apiKey) {
            return null;
        }

        try {
            $response = Http::get('https://api.semaphore.co/api/v4/account', [
                'apikey' => $this->apiKey,
            ]);

            if ($response->successful()) {
                return $response->json()['credit_balance'] ?? null;
            }
        } catch (\Exception $e) {
            Log::error('Failed to get SMS balance', ['error' => $e->getMessage()]);
        }

        return null;
    }
}
