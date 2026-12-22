<?php

use App\Http\Controllers\Api\AbonnementController;
use App\Http\Controllers\Api\AuditLogController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CagnotteController;
use App\Http\Controllers\Api\CommandeController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\DemandeSolidaireController;
use App\Http\Controllers\Api\DetenuController;
use App\Http\Controllers\Api\LivraisonController;
use App\Http\Controllers\Api\PaiementController;
use App\Http\Controllers\Api\PrisonController;
use App\Http\Controllers\Api\ProduitController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

// ---------- Public (lecture seule) ----------
Route::middleware('throttle:20,1')->group(function () {
    Route::post('/auth/register', [AuthController::class, 'register']);
    Route::post('/auth/client', [AuthController::class, 'client']);
    Route::post('/auth/login', [AuthController::class, 'login']);
});
Route::get('/prisons', [PrisonController::class, 'index']);
Route::get('/prisons/{prison}', [PrisonController::class, 'show']);
Route::get('/produits', [ProduitController::class, 'index']);
Route::get('/produits/{produit}', [ProduitController::class, 'show']);
Route::get('/cagnotte/solde', [CagnotteController::class, 'solde']);
Route::get('/cagnotte/mouvements', [CagnotteController::class, 'mouvements']);
Route::get('/demandes-solidaires', [DemandeSolidaireController::class, 'index']);
Route::post('/paiements/webhook/wave', [PaiementController::class, 'webhookWave'])->middleware('throttle:240,1');
Route::post('/paiements/webhook/paydunya', [PaiementController::class, 'webhookPaydunya'])->middleware('throttle:240,1');

// ---------- Authentifié ----------
Route::middleware(['auth:sanctum', 'role:utilisateur,admin,livreur,representant_prison,comptable'])->group(function () {
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::post('/auth/profile', [AuthController::class, 'profile']);
    Route::post('/auth/upload-identity', [AuthController::class, 'uploadIdentity']);

    Route::get('/detenus', [DetenuController::class, 'index']);
    Route::get('/detenus/{detenu}', [DetenuController::class, 'show']);
    Route::post('/detenus', [DetenuController::class, 'store']);

    Route::get('/commandes', [CommandeController::class, 'index']);
    Route::get('/commandes/{id}', [CommandeController::class, 'show']);
    Route::post('/commandes/{id}/annuler', [CommandeController::class, 'annuler']);

    Route::get('/paiements/{reference}', [PaiementController::class, 'show']);

    Route::get('/abonnements', [AbonnementController::class, 'index']);
    Route::get('/abonnements/{abonnement}', [AbonnementController::class, 'show']);

    Route::middleware('role:utilisateur,admin')->group(function () {
        Route::post('/commandes', [CommandeController::class, 'store']);
        Route::post('/cagnotte/contribuer', [CagnotteController::class, 'contribuer']);
        Route::post('/demandes-solidaires', [DemandeSolidaireController::class, 'store']);
        Route::post('/abonnements', [AbonnementController::class, 'store']);
    });

    Route::put('/commandes/{id}/status', [CommandeController::class, 'updateStatus'])->middleware('role:admin,comptable,livreur');

    Route::middleware('role:admin,comptable')->group(function () {
        Route::post('/commandes/{id}/escrow', [CommandeController::class, 'escrow']);
        Route::post('/demandes-solidaires/{demande}/finance', [DemandeSolidaireController::class, 'finance']);
        Route::post('/demandes-solidaires/{demande}/reject', [DemandeSolidaireController::class, 'reject']);
        Route::post('/cagnotte/depense', [CagnotteController::class, 'depense']);
        Route::get('/kpis/dashboard', [DashboardController::class, 'kpis']);
        Route::get('/audit-logs', [AuditLogController::class, 'index']);
    });

    Route::put('/detenus/{detenu}/verify', [DetenuController::class, 'verify'])->middleware('role:admin,representant_prison');

    Route::get('/livraisons', [LivraisonController::class, 'index'])->middleware('role:admin,comptable,livreur,representant_prison');
    Route::get('/livraisons/{id}/preuve/{type}', [LivraisonController::class, 'preuve'])->middleware('role:admin,comptable,livreur,representant_prison');
    Route::post('/livraisons/{livraison}/complete', [LivraisonController::class, 'complete'])->middleware('role:livreur');
    Route::post('/livraisons/{id}/valider', [LivraisonController::class, 'valider'])->middleware('role:representant_prison,admin');

    Route::middleware('role:admin')->group(function () {
        Route::apiResource('prisons', PrisonController::class)->only(['store', 'update', 'destroy']);
        Route::apiResource('produits', ProduitController::class)->only(['store', 'update', 'destroy']);
        Route::put('/detenus/{detenu}', [DetenuController::class, 'update']);
        Route::delete('/detenus/{detenu}', [DetenuController::class, 'destroy']);
        Route::get('/utilisateurs', [UserController::class, 'index']);
        Route::post('/utilisateurs', [UserController::class, 'store']);
        Route::put('/utilisateurs/{user}', [UserController::class, 'update']);
        Route::get('/utilisateurs/{user}/piece-identite', [UserController::class, 'pieceIdentite']);
    });
});
