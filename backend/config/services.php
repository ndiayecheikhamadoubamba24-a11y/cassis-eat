<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'wave' => [
        'merchant_url' => env('WAVE_MERCHANT_URL', 'https://pay.wave.com/m/M_sn_Lsyg0G4NLUje/c/sn'),
    ],

    'paiement' => [
        // Secret partagé pour signer les webhooks prestataires (HMAC SHA-256 du corps brut)
        'webhook_secret' => env('PAIEMENT_WEBHOOK_SECRET'),
        // Autorise la confirmation simulée d'un paiement (uniquement en local)
        'simulation' => env('PAIEMENT_SIMULATION', false),
    ],
];
