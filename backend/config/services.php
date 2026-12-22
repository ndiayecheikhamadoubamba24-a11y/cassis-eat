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

    // Paiements — voir app/Payments. Sans clés, le mode « simulation » s'active (page de paiement de test).
    'paiement' => [
        // auto : utilise Wave / PayDunya si leurs clés sont configurées, sinon la simulation.
        // simulation : force la page de test (jamais en production).
        'mode' => env('PAIEMENT_MODE', 'auto'),
        // URL publique HTTPS de l'API (retours navigateur et webhooks). Par défaut APP_URL.
        'public_url' => env('PAIEMENT_PUBLIC_URL', env('APP_URL')),
        // Lien de retour vers l'application mobile après paiement.
        'app_return_url' => env('PAIEMENT_APP_RETURN_URL', 'delicecarceral://paiement'),
    ],

    'wave' => [
        'api_key' => env('WAVE_API_KEY'),
        'webhook_secret' => env('WAVE_WEBHOOK_SECRET'),
        'base_url' => env('WAVE_BASE_URL', 'https://api.wave.com'),
    ],

    'paydunya' => [
        'master_key' => env('PAYDUNYA_MASTER_KEY'),
        'public_key' => env('PAYDUNYA_PUBLIC_KEY'),
        'private_key' => env('PAYDUNYA_PRIVATE_KEY'),
        'token' => env('PAYDUNYA_TOKEN'),
        'mode' => env('PAYDUNYA_MODE', 'test'), // test (sandbox) | live
        'store_name' => env('PAYDUNYA_STORE_NAME', 'Cassis Eats'),
        // Restriction facultative des moyens proposés sur la page PayDunya, par mode de paiement
        // (identifiants fournis par PayDunya, séparés par des virgules). Vide = tous les moyens.
        'channels' => [
            'orange_money' => env('PAYDUNYA_CHANNELS_ORANGE_MONEY', ''),
            'free_money' => env('PAYDUNYA_CHANNELS_FREE_MONEY', ''),
            'carte' => env('PAYDUNYA_CHANNELS_CARTE', ''),
        ],
    ],
];
