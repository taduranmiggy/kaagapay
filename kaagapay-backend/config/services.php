<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as SMS providers, email services, and other integrations.
    |
    */

    'sms' => [
        'provider' => env('SMS_PROVIDER', 'semaphore'), // 'semaphore' or 'twilio'
        'api_key' => env('SMS_API_KEY'),
        'sender_id' => env('SMS_SENDER_ID', 'KAAGAPAY'),
        
        // Twilio specific
        'twilio_account_sid' => env('TWILIO_ACCOUNT_SID'),
        'twilio_number' => env('TWILIO_NUMBER'),
    ],

    'recaptcha' => [
        'site_key' => env('RECAPTCHA_SITE_KEY'),
        'secret_key' => env('RECAPTCHA_SECRET_KEY'),
    ],

];
